# MLOps – Git + DVC lab

RandomForest on the iris dataset. Git versions code, `params.yaml` and the
`.dvc` pointers; DVC versions the data (`data/iris.csv`) and model (`model.pkl`).

```
mlops/
├── data/iris.csv.dvc   # DVC pointer to the dataset
├── model.pkl.dvc       # DVC pointer to the trained model
├── metrics.json        # accuracy + params of the current model
├── params.yaml         # hyperparameters
└── src/train.py        # training script
```

## Reproduce

```bash
pip install dvc scikit-learn pandas pyyaml
dvc pull -r mlopsstorage      # fetch data + model
python mlops/src/train.py     # retrain from params.yaml
```

## Task G – Feature branching & GitHub PR

```bash
git switch -c exp/rf-tuned main                 # Goal 1
# edit params.yaml: n_estimators 200, max_depth 8
python mlops/src/train.py
dvc add mlops/model.pkl                          # Goal 2: update model pointer
git add mlops/params.yaml mlops/metrics.json mlops/model.pkl.dvc
git commit -m "exp: tune RF"
dvc push -r mlopsstorage && git push -u origin exp/rf-tuned
gh pr create --base main --head exp/rf-tuned     # Goal 3 -> PR #1
```

## Task H – Resolve a params.yaml conflict

1. **Trigger conflict** – on `main` set `max_depth: 5`, on `exp/rf-tuned` it is `8`;
   `git merge exp/rf-tuned` conflicts in `params.yaml`, `metrics.json`, `model.pkl.dvc`.
2. **Resolve markers** – edited `params.yaml` to keep `n_estimators: 200` and `max_depth: 5`.
3. **Re-sync model** – never hand-merge the `.dvc` hash; regenerate it:
   ```bash
   python mlops/src/train.py
   rm mlops/model.pkl.dvc && dvc add mlops/model.pkl   # dvc refuses files with conflict markers
   ```
4. **Commit merge** – `git add` the three files, `git commit`, `dvc push`, `git push origin main`.

| version | n_estimators | max_depth | accuracy |
|---|---|---|---|
| baseline (`c6e07a1`) | 50 | 3 | 0.9667 |
| exp/rf-tuned | 200 | 8 | 0.9000 |
| merged main | 200 | 5 | 0.9000 |

## GitLab Flow

Feature branches merge into `main`; changes are then **promoted downstream**
through environment branches via pull requests. Nothing is committed directly
to `pre-production` or `production` ("upstream first": a bug fix goes into
`main` first and is promoted down like any other change).

```mermaid
gitGraph
    commit id: "baseline"
    branch pre-production
    branch production
    checkout main
    branch feature/f1-metric
    commit id: "add F1 metric"
    checkout main
    merge feature/f1-metric id: "PR: feature -> main"
    checkout pre-production
    merge main id: "PR: promote to pre-prod"
    checkout production
    merge pre-production id: "PR: release" tag: "v1.0.0"
```

| branch | environment | who merges into it |
|---|---|---|
| `feature/*` | developer | — |
| `main` | development / CI | PR from `feature/*` |
| `pre-production` | staging – model validated here | PR from `main` |
| `production` | serving – tagged releases | PR from `pre-production` |

```bash
# 1. feature -> main
git switch -c feature/f1-metric main
# ...edit, python mlops/src/train.py, dvc add mlops/model.pkl...
git commit -am "feature: report macro F1" && dvc push -r mlopsstorage
git push -u origin feature/f1-metric
gh pr create --base main --head feature/f1-metric
gh pr merge --merge --delete-branch

# 2. main -> pre-production (validate the model on staging)
gh pr create --base pre-production --head main --title "Promote main to pre-production"
gh pr merge --merge

# 3. pre-production -> production, then tag the release
gh pr create --base production --head pre-production --title "Release v1.0.0"
gh pr merge --merge
git switch production && git pull && git tag -a v1.0.0 -m "Release v1.0.0" && git push origin v1.0.0

# deploy exactly what production points to
git switch production && dvc pull -r mlopsstorage
```

Because `model.pkl.dvc` travels with the code, each environment branch pins
an exact model: `git switch pre-production && dvc checkout` gives the staging
model, `git switch production && dvc checkout` gives the released one.

## Time travel (git checkout + dvc checkout)

```bash
git switch --detach c6e07a1 && dvc checkout   # baseline model restored bit-exact
git switch main && dvc checkout               # back to latest
```

## Pitfalls avoided

- **Staging CSVs** – run `dvc add` *before* `git add`; only the `.dvc` file goes to Git
  (undo a mistake with `git rm --cached <file>`).
- **Detached HEAD** – never commit after checking out an old commit; `git switch main` first.
- **Stale binaries** – always run `dvc checkout` after `git checkout`/`switch`; verify with `dvc status`.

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

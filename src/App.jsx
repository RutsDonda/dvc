import { getRedirectResult, signInWithRedirect, signOut } from 'firebase/auth'
import { useEffect, useRef, useState } from 'react'
import { auth, googleprovider } from '../utils/firebase'
import api from '../utils/axios'

function App() {
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [user, setUser] = useState(null)
  const hasInitializedAuth = useRef(false)

  const saveSessionUser = (signedInUser) => {
    // This is only display/profile data for the current browser tab. The
    // credential remains in the HttpOnly `session` cookie and is never placed
    // in web storage where JavaScript or an injected script could read it.
    sessionStorage.setItem('user', JSON.stringify(signedInUser))
    setUser(signedInUser)
  }

  useEffect(() => {
    if (hasInitializedAuth.current) return
    hasInitializedAuth.current = true

    const restoreOrFinishSignIn = async () => {
      try {
        // This resolves only after Firebase returns from Google's sign-in page.
        // Redirect sign-in avoids the COOP popup restriction entirely.
        const result = await getRedirectResult(auth)

        // Do not treat a still-initializing Firebase client as a signed-out
        // user. This is especially important on the first page load after a
        // redirect, when persistence may be restored a moment later.
        await auth.authStateReady()

        // Firebase can restore auth.currentUser before getRedirectResult is
        // available (for example after a reload following Google redirect).
        // In either case, exchange the Firebase ID token for our server session.
        const firebaseUser = result?.user || auth.currentUser

        if (firebaseUser) {
          const token = await firebaseUser.getIdToken()
          if (import.meta.env.DEV) {
            console.info('Firebase ID token (development only):', token)
          }
          const { data: { user } } = await api.post('/auth/login', { token })
          saveSessionUser(user)
          return
        }

        // 401 means there is simply no existing server session yet; it is not
        // an application error and should not be printed in the browser console.
        const response = await api.get('/auth/me', {
          validateStatus: (status) => status === 200 || status === 401,
        })
        if (response.status === 200) {
          saveSessionUser(response.data.user)
        } else {
          sessionStorage.removeItem('user')
          setUser(null)
        }
      } catch (error) {
        console.error('Unable to complete Google sign-in:', error)
        const message = error.response?.data?.message || error.message || 'Google sign-in could not be completed.'
        alert(message)
      } finally {
        setIsSigningIn(false)
      }
    }

    restoreOrFinishSignIn()
  }, [])

  const googlelogin = async () => {
    if (isSigningIn) return

    setIsSigningIn(true)
    try {
      // Clear Firebase's previous app session. The provider's `select_account`
      // setting then lets the user select any Google account on every login.
      await signOut(auth)
      await signInWithRedirect(auth, googleprovider)
    } catch (error) {
      console.error("Google sign-in failed:", error)
      alert(error.message)
    } finally {
      setIsSigningIn(false)
    }
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
      await signOut(auth)
      sessionStorage.removeItem('user')
      setUser(null)
    } catch (error) {
      console.error('Unable to sign out:', error)
      alert(error.response?.data?.message || error.message)
    }
  }
  return (
    <div className='w-full h-screen bg-black flex items-center justify-center'>
      <button
        className='w-50 h-24 bg-white disabled:opacity-60'
        disabled={isSigningIn}
        onClick={googlelogin}
      >
        {isSigningIn ? 'opening google...' : 'continue with google'}
      </button>
      {user && (
        <div className='absolute bottom-8 text-white text-center'>
          <p>Signed in as {user.name || user.email} ({user._id})</p>
          <button className='mt-3 underline' onClick={logout}>Sign out</button>
        </div>
      )}

    </div>
  )
}

export default App

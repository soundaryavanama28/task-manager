import { useEffect, useState } from 'react'
import { getCurrentUser, getSavedToken, clearToken, logout, setLoggedOutHandler } from '../api'
import App from '../App'
import LoginPage from './LoginPage'

// Decides what to show: the login screen, or the app (when logged in)
function AuthGate() {
  const [user, setUser] = useState(null)       // the logged-in person, or null
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    // If the API ever says "Please log in", go back to the login screen
    setLoggedOutHandler(() => setUser(null))

    // Already logged in earlier (pass saved in the browser)? Check it is still valid.
    if (getSavedToken() === '') {
      setChecking(false)
      return
    }

    getCurrentUser()
      .then((currentUser) => setUser(currentUser))
      .catch((err) => {
        if (err.status === 401) clearToken() // pass expired
      })
      .finally(() => setChecking(false))
  }, [])

  async function handleLogout() {
    try {
      await logout()
    } catch {
      // Even if the API can't be reached, log out in the browser
    }
    setUser(null)
  }

  if (checking) {
    return (
      <div className="auth-page">
        <p className="info-message">Loading…</p>
      </div>
    )
  }

  if (!user) {
    return <LoginPage onLoggedIn={setUser} />
  }

  // key = user.id: a different person gets a fresh app (nothing left over)
  return <App key={user.id} user={user} onLogout={handleLogout} />
}

export default AuthGate
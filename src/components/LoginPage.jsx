import { useState } from 'react'
import { login, register } from '../api'
import { LogoIcon } from './Icons'

// ===== How strong is a password? =====
// Each good habit gives one point; the points decide the level.
function checkPasswordStrength(password) {
  const checks = [
    { label: 'At least 8 characters', passed: password.length >= 8 },
    { label: 'Upper & lower case', passed: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: 'A number', passed: /[0-9]/.test(password) },
    { label: 'A symbol (like ! @ # $)', passed: /[^A-Za-z0-9]/.test(password) },
  ]

  const points = checks.filter((check) => check.passed).length + (password.length >= 12 ? 1 : 0)

  let level
  if (password.length < 8) level = { name: 'Too short', key: 'weak', bars: 1 }
  else if (points <= 2) level = { name: 'Weak', key: 'weak', bars: 1 }
  else if (points === 3) level = { name: 'Medium', key: 'medium', bars: 2 }
  else level = { name: 'Strong', key: 'strong', bars: 3 }

  return { checks, level }
}

// Small round tick used in the list on the left
function TickIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="rgba(255,255,255,0.18)" />
      <path d="M7 12.5l3 3 7-7" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// The login screen: a coloured welcome panel on the left, the form on the right.
function LoginPage({ onLoggedIn }) {
  const [mode, setMode] = useState('login') // 'login' or 'signup'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isSignup = mode === 'signup'
  const strength = checkPasswordStrength(password)

  // Switch between "Log in" and "Create account"
  function switchMode() {
    setMode(isSignup ? 'login' : 'signup')
    setError('')
    setPassword('')
    setConfirmPassword('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    // Checks before asking the API
    if (isSignup && name.trim() === '') {
      setError('Please enter your name.')
      return
    }
    if (email.trim() === '' || password === '') {
      setError('Please enter your email and password.')
      return
    }
    if (isSignup && password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (isSignup && strength.level.key === 'weak') {
      setError('Your password is weak. Add upper case letters, numbers or symbols.')
      return
    }
    if (isSignup && password !== confirmPassword) {
      setError('The two passwords do not match.')
      return
    }

    try {
      setBusy(true)
      setError('')
      const user = isSignup
        ? await register(name.trim(), email.trim(), password)
        : await login(email.trim(), password)
      onLoggedIn(user)
    } catch (err) {
      // No status = the API could not be reached at all
      setError(
        err.status
          ? err.message
          : 'Could not connect to the API. Is the API server running on port 4000?'
      )
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      {/* ===== Left: welcome panel ===== */}
      <section className="auth-hero">
        <div className="auth-hero-brand">
          <span className="auth-hero-logo">
            <LogoIcon />
          </span>
          <span>Task Manager</span>
        </div>

        <div className="auth-hero-text">
          <h2>Plan, track and finish work together.</h2>
          <p>One place for your team's projects, tasks and files.</p>

          <ul className="auth-hero-list">
            <li><TickIcon /> Plan and organize every project in one place</li>
            <li><TickIcon /> Assign tasks and collaborate with your team</li>
            <li><TickIcon /> Due dates, overdue alerts and attachments</li>
          </ul>
        </div>

        <p className="auth-hero-footer">Built at thinkbridge</p>
      </section>

      {/* ===== Right: the form ===== */}
      <section className="auth-panel">
        <div className="auth-card">
          {/* Logo shown only on small screens (the left panel is hidden there) */}
          <div className="auth-mobile-brand">
            <span className="auth-hero-logo small">
              <LogoIcon />
            </span>
            <span>Task Manager</span>
          </div>

          <h1 className="auth-title">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="auth-subtitle">
            {isSignup
              ? 'Use your work email. If you were already added to a project, use that same email.'
              : 'Log in to see your projects and tasks.'}
          </p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {isSignup && (
              <label className="form-field">
                <span>Full name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  placeholder="Your full name"
                  autoFocus
                />
              </label>
            )}

            <label className="form-field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="name@thinkbridge.in"
                autoFocus={!isSignup}
              />
            </label>

            <label className="form-field">
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                placeholder={isSignup ? 'Create a password' : 'Your password'}
              />
            </label>

            {/* Password strength (only while creating an account) */}
            {isSignup && password !== '' && (
              <div className="password-strength">
                <div className="strength-bars" aria-hidden="true">
                  {[1, 2, 3].map((bar) => (
                    <span
                      key={bar}
                      className={
                        bar <= strength.level.bars
                          ? `strength-bar filled ${strength.level.key}`
                          : 'strength-bar'
                      }
                    />
                  ))}
                </div>
                <p className={`strength-label ${strength.level.key}`}>
                  Password strength: <strong>{strength.level.name}</strong>
                </p>
                <ul className="strength-checks">
                  {strength.checks.map((check) => (
                    <li key={check.label} className={check.passed ? 'passed' : ''}>
                      {check.passed ? '✓' : '○'} {check.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {isSignup && (
              <label className="form-field">
                <span>Confirm password</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Type the password again"
                />
              </label>
            )}

            {error && <p className="form-error">{error}</p>}

            <button type="submit" className="primary-button auth-submit" disabled={busy}>
              {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}
            </button>
          </form>

          <p className="auth-switch">
            {isSignup ? 'Already have an account?' : 'New here?'}{' '}
            <button type="button" className="auth-switch-button" onClick={switchMode}>
              {isSignup ? 'Log in' : 'Create an account'}
            </button>
          </p>
        </div>
      </section>
    </div>
  )
}

export default LoginPage
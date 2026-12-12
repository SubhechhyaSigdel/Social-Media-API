import { useState } from 'react'
import { api } from '../api'
import { Brand } from './Brand'

const FEATURES = [
  'A distraction-free editor with live preview',
  'Publish drafts the moment they are ready',
  'Search across every post instantly',
]

export default function Auth({ onAuth, notify }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isRegister = mode === 'register'

  function switchMode(next) {
    setMode(next)
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please fill in all fields.')
      return
    }
    if (isRegister && password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (isRegister && password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setBusy(true)
    try {
      if (isRegister) {
        await api.register(email.trim(), password)
        notify('Account created — welcome to Scribe!', 'success')
      }
      const token = await api.login(email.trim(), password)
      onAuth(token.access_token)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      {/* ---------------------------------- left --------------------------------- */}
      <section className="auth__panel">
        <div className="auth__orb auth__orb--one" />
        <div className="auth__orb auth__orb--two" />

        <div className="auth__panel-inner">
          <Brand light size={40} />

          <div className="auth__headline fade-up">
            <h1>
              Write <em>beautifully</em>.
              <br />
              Publish simply.
            </h1>
            <p>
              Scribe is a calm, polished home for your posts — no clutter, no
              noise, just your words.
            </p>
          </div>

          <ul className="auth__features fade-up" style={{ animationDelay: '0.08s' }}>
            {FEATURES.map((feature) => (
              <li key={feature}>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="m5 10.5 3.2 3.2L15 7"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {feature}
              </li>
            ))}
          </ul>

          <p className="auth__quote fade-up" style={{ animationDelay: '0.16s' }}>
            “Simplicity is the ultimate sophistication.”
            <span>— Leonardo da Vinci</span>
          </p>
        </div>
      </section>

      {/* --------------------------------- right -------------------------------- */}
      <section className="auth__form-side">
        <div className="auth__mobile-brand">
          <Brand size={36} />
        </div>

        <div className="auth__card fade-up">
          <div className="auth__tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              className={`auth__tab${!isRegister ? ' is-active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              className={`auth__tab${isRegister ? ' is-active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Create account
            </button>
            <span
              className={`auth__tab-glider${isRegister ? ' is-right' : ''}`}
              aria-hidden="true"
            />
          </div>

          <div className="auth__card-head">
            <h2>{isRegister ? 'Start writing today' : 'Welcome back'}</h2>
            <p>
              {isRegister
                ? 'Your first post is a minute away.'
                : 'Sign in to pick up where you left off.'}
            </p>
          </div>

          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field__label" htmlFor="email">
                Email address
              </label>
              <input
                id="email"
                className="input"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                className="input"
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {isRegister && (
              <div className="field">
                <label className="field__label" htmlFor="confirm">
                  Confirm password
                </label>
                <input
                  id="confirm"
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
            )}

            {error && (
              <div className="form__error" role="alert">
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M10 6.5v4M10 13.5h.01M8.7 2.9 1.6 15.2A1.5 1.5 0 0 0 2.9 17.5h14.2a1.5 1.5 0 0 0 1.3-2.3L11.3 2.9a1.5 1.5 0 0 0-2.6 0Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {error}
              </div>
            )}

            <button className="btn btn--primary btn--block" type="submit" disabled={busy}>
              {busy ? (
                <span className="spinner" aria-label="Working" />
              ) : isRegister ? (
                'Create account'
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          <p className="auth__switch">
            {isRegister ? 'Already have an account?' : "Don't have an account yet?"}{' '}
            <button
              type="button"
              className="link"
              onClick={() => switchMode(isRegister ? 'login' : 'register')}
            >
              {isRegister ? 'Sign in' : 'Create one free'}
            </button>
          </p>
        </div>

        <p className="auth__footnote">FastAPI · React · PostgreSQL</p>
      </section>
    </div>
  )
}

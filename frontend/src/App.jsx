import { useCallback, useEffect, useState } from 'react'
import { getToken, getUserId, setToken } from './api'
import Auth from './components/Auth'
import Dashboard from './components/Dashboard'
import Toasts from './components/Toasts'

export default function App() {
  const [userId, setUserId] = useState(() => (getToken() ? getUserId() : null))
  const [toasts, setToasts] = useState([])

  const notify = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((current) => [...current, { id, message, type }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 4000)
  }, [])

  useEffect(() => {
    const onExpired = () => {
      setUserId(null)
      notify('Session expired — please sign in again.', 'error')
    }
    window.addEventListener('auth-expired', onExpired)
    return () => window.removeEventListener('auth-expired', onExpired)
  }, [notify])

  const handleAuth = useCallback((token) => {
    setToken(token)
    setUserId(getUserId())
  }, [])

  const handleLogout = useCallback(() => {
    setToken(null)
    setUserId(null)
    notify('Signed out. See you soon!', 'success')
  }, [notify])

  return (
    <div className="app-shell">
      {userId === null ? (
        <Auth onAuth={handleAuth} notify={notify} />
      ) : (
        <Dashboard userId={userId} onLogout={handleLogout} notify={notify} />
      )}
      <Toasts toasts={toasts} />
    </div>
  )
}

export default function Toasts({ toasts }) {
  if (toasts.length === 0) return null
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.type}`}>
          <span className={`toast__dot toast__dot--${toast.type}`} />
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  )
}

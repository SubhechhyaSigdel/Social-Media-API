/** Reusable empty state — takes a real icon slot so each view can differ. */
export default function EmptyState({ icon, title, body, action, className = '' }) {
  return (
    <div className={`empty fade-up ${className}`.trim()}>
      {icon && (
        <span className="empty__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <h2>{title}</h2>
      <p>{body}</p>
      {action}
    </div>
  )
}

import Avatar from './Avatar'

/**
 * Compact input-style composer. Clicking opens the full post editor.
 */
export default function Composer({ email, onCreate }) {
  return (
    <div className="composer fade-up">
      <Avatar email={email} size={36} />
      <button type="button" className="composer__trigger" onClick={onCreate}>
        Share something with Scribe…
      </button>
    </div>
  )
}

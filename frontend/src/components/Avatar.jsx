import { displayName, initials } from '../api'

/**
 * Consistent author avatar. Uses the same deterministic gradient as the rest
 * of the app, seeded by the email so every author keeps a stable colour.
 */
export default function Avatar({ email = '', size = 36, className = '' }) {
  const seed = [...email].reduce((total, char) => total + char.charCodeAt(0), 0)
  const hue = 250 + (seed % 40) // purple family — stays on brand

  return (
    <span
      className={`avatar ${className}`.trim()}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        background: `linear-gradient(135deg, hsl(${hue} 72% 62%), hsl(${
          hue + 26
        } 72% 52%))`,
      }}
      aria-hidden="true"
      title={email || undefined}
    >
      {initials(email)}
      <span className="sr-only">{displayName(email)}</span>
    </span>
  )
}

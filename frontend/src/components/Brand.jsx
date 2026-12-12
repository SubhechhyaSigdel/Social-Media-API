export function Logo({ size = 36 }) {
  return (
    <span
      className="logo"
      style={{ width: size, height: size, fontSize: size * 0.5 }}
      aria-hidden="true"
    >
      S
    </span>
  )
}

export function Brand({ size = 36, light = false }) {
  return (
    <span className={`brand${light ? ' brand--light' : ''}`}>
      <Logo size={size} />
      <span className="brand__name">
        Scribe<span className="brand__dot">.</span>
      </span>
    </span>
  )
}

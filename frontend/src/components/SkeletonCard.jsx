/** Loading placeholder that mirrors the real PostCard layout. */
export default function SkeletonCard() {
  return (
    <div className="card card--skeleton" aria-hidden="true">
      <div className="card__head">
        <span className="skeleton" style={{ width: 38, height: 38, borderRadius: '50%' }} />
        <span className="card__who">
          <span className="skeleton" style={{ width: 132, height: 12 }} />
          <span className="skeleton" style={{ width: 96, height: 10, marginTop: 7 }} />
        </span>
      </div>

      <div className="skeleton" style={{ width: '72%', height: 20, marginTop: 12 }} />
      <div className="skeleton" style={{ width: '100%', height: 13, marginTop: 11 }} />
      <div className="skeleton" style={{ width: '94%', height: 13, marginTop: 7 }} />
      <div className="skeleton" style={{ width: '58%', height: 13, marginTop: 7 }} />

      <div className="card__foot">
        <span className="card__actions">
          <span className="skeleton" style={{ width: 58, height: 26, borderRadius: 9 }} />
          <span className="skeleton" style={{ width: 74, height: 26, borderRadius: 9 }} />
          <span className="skeleton" style={{ width: 58, height: 26, borderRadius: 9 }} />
        </span>
      </div>
    </div>
  )
}

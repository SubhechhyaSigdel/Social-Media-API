export default function SkeletonCard() {
  return (
    <div className="card card--skeleton" aria-hidden="true">
      <div className="skeleton" style={{ width: 84, height: 22, borderRadius: 999 }} />
      <div className="skeleton" style={{ width: '78%', height: 22, marginTop: 18 }} />
      <div className="skeleton" style={{ width: '100%', height: 13, marginTop: 16 }} />
      <div className="skeleton" style={{ width: '94%', height: 13, marginTop: 9 }} />
      <div className="skeleton" style={{ width: '62%', height: 13, marginTop: 9 }} />
      <div className="card__foot">
        <span className="skeleton" style={{ width: 150, height: 32, borderRadius: 999 }} />
        <span className="skeleton" style={{ width: 74, height: 13 }} />
      </div>
    </div>
  )
}

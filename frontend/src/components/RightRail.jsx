import { displayName, firstName, tagsFor } from '../api'
import Avatar from './Avatar'

/**
 * Right rail: profile summary, trending topics, suggested authors and
 * community stats. Everything is computed from the posts actually returned
 * by the API — no fabricated data.
 */
export default function RightRail({ email, posts, stats, onNavigate, onTag }) {
  const trending = computeTrending(posts)
  const authors = computeAuthors(posts, email).slice(0, 3)

  return (
    <aside className="rail">
      {/* ------------------------------ profile ----------------------------- */}
      <section className="panel">
        <div className="panel__head">
          <h2>Your profile</h2>
        </div>
        <div className="profile-card">
          <Avatar email={email} size={52} />
          <strong className="profile-card__name">{firstName(email)}</strong>
          <span className="profile-card__email">{email}</span>
          <dl className="profile-card__stats">
            <div>
              <dt>{stats.mine}</dt>
              <dd>Posts</dd>
            </div>
            <div>
              <dt>{stats.published}</dt>
              <dd>Published</dd>
            </div>
            <div>
              <dt>{stats.drafts}</dt>
              <dd>Drafts</dd>
            </div>
          </dl>
          <button className="btn btn--ghost btn--block" onClick={() => onNavigate('profile')}>
            View profile
          </button>
        </div>
      </section>

      {/* ----------------------------- trending ----------------------------- */}
      <section className="panel">
        <div className="panel__head">
          <h2>Trending topics</h2>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M3.5 13.5 7.6 9.4l2.8 2.8 5.6-5.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12.4 6.6h3.6v3.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        {trending.length === 0 ? (
          <p className="panel__note">Topics appear as you publish posts.</p>
        ) : (
          <ul className="trend-list">
            {trending.map((topic, index) => (
              <li key={topic.tag}>
                <button className="trend" onClick={() => onTag(topic.tag)}>
                  <span className="trend__rank">{index + 1}</span>
                  <span className="trend__text">
                    <strong>#{topic.tag}</strong>
                    <span>
                      {topic.count} post{topic.count === 1 ? '' : 's'}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ---------------------------- authors ------------------------------- */}
      <section className="panel">
        <div className="panel__head">
          <h2>Authors to follow</h2>
        </div>
        {authors.length === 0 ? (
          <p className="panel__note">Authors show up once the feed has posts.</p>
        ) : (
          <ul className="author-list">
            {authors.map((author) => (
              <li key={author.email} className="author">
                <Avatar email={author.email} size={36} />
                <span className="author__text">
                  <strong>{displayName(author.email)}</strong>
                  <span>
                    {author.count} post{author.count === 1 ? '' : 's'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ----------------------------- stats -------------------------------- */}
      <section className="panel">
        <div className="panel__head">
          <h2>Community</h2>
        </div>
        <dl className="stat-grid">
          <div className="stat">
            <dt>{stats.total}</dt>
            <dd>Posts</dd>
          </div>
          <div className="stat">
            <dt>{stats.authors}</dt>
            <dd>Authors</dd>
          </div>
          <div className="stat">
            <dt>{stats.publishedRate}%</dt>
            <dd>Published</dd>
          </div>
          <div className="stat">
            <dt>{stats.topTag || '—'}</dt>
            <dd>Top topic</dd>
          </div>
        </dl>
      </section>
    </aside>
  )
}

/** Frequency of real tags across the loaded feed. */
function computeTrending(posts) {
  const counts = new Map()
  posts.forEach((post) => {
    tagsFor(post).forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1))
  })
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, 5)
}

/** Distinct post owners with their post counts, excluding the current user. */
function computeAuthors(posts, email) {
  const counts = new Map()
  posts.forEach((post) => {
    const owner = post.owner?.email
    if (!owner || owner === email) return
    counts.set(owner, (counts.get(owner) || 0) + 1)
  })
  return [...counts.entries()]
    .map(([ownerEmail, count]) => ({ email: ownerEmail, count }))
    .sort((a, b) => b.count - a.count)
}

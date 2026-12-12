import { useEffect, useRef, useState } from 'react'
import { timeAgo } from '../api'

export default function PostCard({ post, isOwner, index, onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function startConfirm() {
    setConfirming(true)
    timer.current = window.setTimeout(() => setConfirming(false), 3000)
  }

  const author = post.owner?.email || 'Unknown'
  const initial = author[0]?.toUpperCase() || '?'

  return (
    <article
      className="card fade-up"
      style={{ animationDelay: `${Math.min(index * 0.05, 0.3)}s` }}
    >
      <div className="card__top">
        <span className={`badge${post.published ? ' badge--live' : ' badge--draft'}`}>
          <span className="badge__dot" />
          {post.published ? 'Published' : 'Draft'}
        </span>

        {isOwner && (
          <div className="card__actions">
            <button
              type="button"
              className="btn btn--ghost btn--icon"
              onClick={onEdit}
              aria-label="Edit post"
              title="Edit"
            >
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M13.6 3.9a1.7 1.7 0 0 1 2.4 2.4L7.4 15 4 16l1-3.4 8.6-8.7Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              className={`btn btn--icon${confirming ? ' btn--danger' : ' btn--ghost'}`}
              onClick={confirming ? onDelete : startConfirm}
              aria-label={confirming ? 'Confirm delete' : 'Delete post'}
              title={confirming ? 'Click again to confirm' : 'Delete'}
            >
              {confirming ? (
                'Sure?'
              ) : (
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M4.5 6h11M8.2 6V4.6a1 1 0 0 1 1-1h1.6a1 1 0 0 1 1 1V6m2.7 0-.5 9.6a1 1 0 0 1-1 .9H7.3a1 1 0 0 1-1-.9L5.8 6m3 3v4.2m2.4-4.2v4.2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>
        )}
      </div>

      <h2 className="card__title">{post.title}</h2>
      <p className="card__body">{post.content}</p>

      <div className="card__foot">
        <span className="card__author">
          <span className="avatar avatar--sm">{initial}</span>
          <span className="card__email">{author}</span>
        </span>
        <time className="card__time" title={new Date(post.created_at).toLocaleString()}>
          {timeAgo(post.created_at)}
        </time>
      </div>
    </article>
  )
}

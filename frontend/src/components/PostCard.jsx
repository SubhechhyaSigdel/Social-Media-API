import { useEffect, useRef, useState } from 'react'
import { displayName, tagsFor, timeAgo } from '../api'
import Avatar from './Avatar'

/**
 * Feed post card.
 *
 * The whole card is navigable (title is the real control, card body is a
 * convenience click target) and owner controls are always reachable via
 * keyboard rather than hover-only.
 */
export default function PostCard({
  post,
  isOwner,
  index = 0,
  liked = false,
  bookmarked = false,
  commentCount = 0,
  onOpen,
  onLike,
  onBookmark,
  onShare,
  onEdit,
  onDelete,
  onTag,
  onAuthor,
}) {
  const [confirming, setConfirming] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function startConfirm() {
    setConfirming(true)
    timer.current = window.setTimeout(() => setConfirming(false), 3000)
  }

  const author = post.owner?.email || 'Unknown'
  const tags = tagsFor(post)

  return (
    <article
      className="card fade-up"
      style={{ animationDelay: `${Math.min(index * 0.04, 0.24)}s` }}
      onClick={(event) => {
        if (event.target.closest('button, a')) return
        onOpen?.(post)
      }}
    >
      <div className="card__head">
        <Avatar email={author} size={36} />
        <div className="card__who">
          {isOwner && onAuthor ? (
            <button
              type="button"
              className="card__name author-name"
              onClick={(event) => {
                event.stopPropagation()
                onAuthor()
              }}
              aria-label={`View ${displayName(author)}'s profile`}
            >
              {displayName(author)}
            </button>
          ) : (
            <span className="card__name">{displayName(author)}</span>
          )}
          <span className="card__meta">
            <time title={new Date(post.created_at).toLocaleString()}>
              {timeAgo(post.created_at)}
            </time>
            {!post.published && isOwner && (
              <>
                <span aria-hidden="true">·</span>
                <span className="card__draft">Draft</span>
              </>
            )}
          </span>
        </div>
      </div>

      <h2 className="card__title">
        <button type="button" className="card__link" onClick={() => onOpen?.(post)}>
          {post.title}
        </button>
      </h2>

      <p className="card__body">{post.content}</p>

      {tags.length > 0 && (
        <ul className="card__tags">
          {tags.map((tag) => (
            <li key={tag}>
              <button
                type="button"
                className="tag"
                onClick={(event) => {
                  event.stopPropagation()
                  if (onTag) onTag(tag)
                  else onOpen?.(post, tag)
                }}
                aria-label={`Show posts tagged ${tag}`}
              >
                #{tag}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="card__foot">
        <div className="card__actions" role="group" aria-label="Post interactions">
          <button
            type="button"
            className={`act${liked ? ' is-on' : ''}`}
            onClick={() => onLike?.(post)}
            aria-pressed={liked}
            aria-label={liked ? 'Unlike post' : 'Like post'}
            title={liked ? 'Unlike' : 'Like'}
          >
            <svg viewBox="0 0 20 20" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M10 16.2S3.8 12.5 3.8 8.1A3.3 3.3 0 0 1 10 6.4a3.3 3.3 0 0 1 6.2 1.7c0 4.4-6.2 8.1-6.2 8.1Z" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            className="act"
            onClick={() => onOpen?.(post, 'comments')}
            aria-label={`Open comments${commentCount ? ` (${commentCount})` : ''}`}
            title="Comments"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M16.5 9.4c0 3.4-2.9 6.1-6.5 6.1a7.7 7.7 0 0 1-2.2-.3L4.2 16.6l1-2.7a5.8 5.8 0 0 1-1.7-4.1c0-3.4 2.9-6.1 6.5-6.1s6.5 2.7 6.5 6.1Z" strokeLinejoin="round" />
            </svg>
            {commentCount > 0 && <span className="act__count">{commentCount}</span>}
          </button>

          <button
            type="button"
            className={`act${bookmarked ? ' is-on' : ''}`}
            onClick={() => onBookmark?.(post)}
            aria-pressed={bookmarked}
            aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark post'}
            title={bookmarked ? 'Remove bookmark' : 'Bookmark'}
          >
            <svg viewBox="0 0 20 20" fill={bookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M5.6 3.9h8.8a.7.7 0 0 1 .7.7v11.1L10 12.7l-5.1 3V4.6a.7.7 0 0 1 .7-.7Z" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            className="act"
            onClick={() => onShare?.(post)}
            aria-label="Copy link to post"
            title="Copy link"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M8.3 11.7a3 3 0 0 0 4.4.3l2-2a3 3 0 0 0-4.2-4.3l-1.1 1.1" strokeLinecap="round" />
              <path d="M11.7 8.3a3 3 0 0 0-4.4-.3l-2 2a3 3 0 0 0 4.2 4.3l1.1-1.1" strokeLinecap="round" />
            </svg>
          </button>

          {isOwner && (
            <>
              <span className="card__divider" aria-hidden="true" />
              <button
                type="button"
                className="act act--owner"
                onClick={onEdit}
                aria-label="Edit post"
                title="Edit"
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M13.6 3.9a1.7 1.7 0 0 1 2.4 2.4L7.4 15 4 16l1-3.4 8.6-8.7Z" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                className={`act act--owner${confirming ? ' is-danger' : ''}`}
                onClick={confirming ? onDelete : startConfirm}
                aria-label={confirming ? 'Confirm delete' : 'Delete post'}
                title={confirming ? 'Click again to confirm' : 'Delete'}
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M4.5 6h11M8.2 6V4.6a1 1 0 0 1 1-1h1.6a1 1 0 0 1 1 1V6m2.7 0-.5 9.6a1 1 0 0 1-1 .9H7.3a1 1 0 0 1-1-.9L5.8 6m3 3v4.2m2.4-4.2v4.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {confirming && <span className="act__count">Sure?</span>}
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

import { useEffect, useRef, useState } from 'react'
import { displayName, readTime, tagsFor, timeAgo } from '../api'
import Avatar from './Avatar'
import useLocalState from '../hooks/useLocalState'
import useFocusTrap from '../hooks/useFocusTrap'

/**
 * Full post reader with a local comment thread.
 *
 * Comments are stored per-post on this device because the Scribe API has no
 * comment endpoint — the control is fully functional rather than decorative.
 */
export default function PostDetail({ post, isOwner, onClose, onEdit, onShare, liked, bookmarked, onLike, onBookmark, userId, onCommentsChange, onTag, onAuthor }) {
  const [comments, setComments] = useLocalState(`scribe.comments.${post.id}`, [])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const closeRef = useRef(null)
  const readerRef = useRef(null)

  /* Let the feed know a thread changed so card comment counts stay in sync. */
  useEffect(() => {
    onCommentsChange?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comments])

  useFocusTrap(readerRef, { onEscape: onClose })

  useEffect(() => {
    closeRef.current?.focus()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  function submitComment(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) {
      setError('Write something first.')
      return
    }
    setError('')
    setComments((current) => [
      {
        id: Math.random().toString(36).slice(2),
        authorId: userId,
        text,
        at: new Date().toISOString(),
      },
      ...current,
    ])
    setDraft('')
  }

  const author = post.owner?.email || 'Unknown'
  const tags = tagsFor(post)

  return (
    <div
      className="modal__overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div ref={readerRef} className="reader" role="dialog" aria-modal="true" aria-label={post.title}>
        <div className="reader__bar">
          <button type="button" className="btn btn--ghost" onClick={onClose} ref={closeRef}>
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M12 5.5 7.5 10l4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back
          </button>

          <div className="reader__bar-actions">
            <button
              type="button"
              className={`act${liked ? ' is-on' : ''}`}
              onClick={() => onLike(post)}
              aria-pressed={liked}
            >
              <svg viewBox="0 0 20 20" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M10 16.2S3.8 12.5 3.8 8.1A3.3 3.3 0 0 1 10 6.4a3.3 3.3 0 0 1 6.2 1.7c0 4.4-6.2 8.1-6.2 8.1Z" strokeLinejoin="round" />
              </svg>
              <span className="act__label">{liked ? 'Liked' : 'Like'}</span>
            </button>
            <button
              type="button"
              className={`act${bookmarked ? ' is-on' : ''}`}
              onClick={() => onBookmark(post)}
              aria-pressed={bookmarked}
            >
              <svg viewBox="0 0 20 20" fill={bookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M5.6 3.9h8.8a.7.7 0 0 1 .7.7v11.1L10 12.7l-5.1 3V4.6a.7.7 0 0 1 .7-.7Z" strokeLinejoin="round" />
              </svg>
              <span className="act__label">{bookmarked ? 'Saved' : 'Save'}</span>
            </button>
            <button type="button" className="act" onClick={() => onShare(post)}>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M8.3 11.7a3 3 0 0 0 4.4.3l2-2a3 3 0 0 0-4.2-4.3l-1.1 1.1" strokeLinecap="round" />
                <path d="M11.7 8.3a3 3 0 0 0-4.4-.3l-2 2a3 3 0 0 0 4.2 4.3l1.1-1.1" strokeLinecap="round" />
              </svg>
              <span className="act__label">Share</span>
            </button>
            {isOwner && (
              <button type="button" className="act act--owner" onClick={() => onEdit(post)}>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M13.6 3.9a1.7 1.7 0 0 1 2.4 2.4L7.4 15 4 16l1-3.4 8.6-8.7Z" strokeLinejoin="round" />
                </svg>
                <span className="act__label">Edit</span>
              </button>
            )}
          </div>
        </div>

        <article className="reader__body">
          <div className="reader__head">
            <h1>{post.title}</h1>
            <div className="reader__byline">
              <Avatar email={author} size={40} />
              <div>
                {isOwner && onAuthor ? (
                  <button
                    type="button"
                    className="reader__byline-name author-name"
                    onClick={onAuthor}
                    aria-label={`View ${displayName(author)}'s profile`}
                  >
                    {displayName(author)}
                  </button>
                ) : (
                  <strong>{displayName(author)}</strong>
                )}
                <span>
                  {timeAgo(post.created_at)} · {readTime(post)}
                </span>
              </div>
            </div>
          </div>

          {tags.length > 0 && (
            <ul className="card__tags reader__tags">
              {tags.map((tag) => (
                <li key={tag}>
                  {onTag ? (
                    <button
                      type="button"
                      className="tag"
                      onClick={() => onTag(tag)}
                      aria-label={`Show posts tagged ${tag}`}
                    >
                      #{tag}
                    </button>
                  ) : (
                    <span className="tag tag--static">#{tag}</span>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="reader__text">{post.content}</div>

          <section className="reader__comments" aria-labelledby="comments-heading">
            <h2 id="comments-heading">
              Comments <span className="reader__count">{comments.length}</span>
            </h2>

            <form className="comment-form" onSubmit={submitComment} noValidate>
              <Avatar email="you" size={34} />
              <div className="comment-form__row">
                <input
                  className="input"
                  type="text"
                  placeholder="Add a comment…"
                  value={draft}
                  maxLength={600}
                  onChange={(event) => setDraft(event.target.value)}
                  aria-label="Add a comment"
                />
                <button className="btn btn--primary" type="submit" disabled={!draft.trim()}>
                  Post
                </button>
              </div>
              {error && (
                <p className="form__error" role="alert">
                  {error}
                </p>
              )}
            </form>

            {comments.length === 0 ? (
              <p className="reader__nocomments">No comments yet — start the conversation.</p>
            ) : (
              <ul className="comment-list">
                {comments.map((comment) => (
                  <li key={comment.id} className="comment">
                    <Avatar email={comment.authorId === userId ? 'you' : 'guest'} size={32} />
                    <div className="comment__bubble">
                      <span className="comment__who">
                        {comment.authorId === userId ? 'You' : 'Someone'}
                        <time title={new Date(comment.at).toLocaleString()}>
                          {timeAgo(comment.at)}
                        </time>
                      </span>
                      <p>{comment.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </article>
      </div>
    </div>
  )
}

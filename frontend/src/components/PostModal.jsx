import { useEffect, useRef, useState } from 'react'

export default function PostModal({ post, onClose, onSave, notify }) {
  const [title, setTitle] = useState(post?.title || '')
  const [content, setContent] = useState(post?.content || '')
  const [published, setPublished] = useState(post?.published ?? true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const titleRef = useRef(null)

  const isEdit = Boolean(post)

  useEffect(() => {
    titleRef.current?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!title.trim()) {
      setError('Give your post a title.')
      return
    }
    if (!content.trim()) {
      setError('Write something before saving.')
      return
    }

    setBusy(true)
    try {
      await onSave(
        { title: title.trim(), content: content.trim(), published },
        post,
      )
    } catch (err) {
      setError(err.message)
      notify(err.message, 'error')
      setBusy(false)
    }
  }

  return (
    <div
      className="modal__overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={isEdit ? 'Edit post' : 'New post'}>
        <div className="modal__head">
          <div>
            <h2>{isEdit ? 'Edit post' : 'New post'}</h2>
            <p>{isEdit ? 'Polish it and save your changes.' : 'Share something worth reading.'}</p>
          </div>
          <button type="button" className="btn btn--ghost btn--icon" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="post-title">
              Title
            </label>
            <input
              id="post-title"
              ref={titleRef}
              className="input input--title"
              type="text"
              placeholder="A title worth clicking on"
              value={title}
              maxLength={140}
              onChange={(e) => setTitle(e.target.value)}
            />
            <span className="field__hint">{title.length}/140</span>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="post-content">
              Content
            </label>
            <textarea
              id="post-content"
              className="textarea"
              rows={8}
              placeholder="Start writing…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          <label className="toggle">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
            />
            <span className="toggle__track" aria-hidden="true">
              <span className="toggle__thumb" />
            </span>
            <span className="toggle__text">
              <strong>{published ? 'Published' : 'Draft'}</strong>
              {published ? ' — visible in your feed' : ' — only you see the badge'}
            </span>
          </label>

          {error && (
            <div className="form__error" role="alert">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M10 6.5v4M10 13.5h.01M8.7 2.9 1.6 15.2A1.5 1.5 0 0 0 2.9 17.5h14.2a1.5 1.5 0 0 0 1.3-2.3L11.3 2.9a1.5 1.5 0 0 0-2.6 0Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {error}
            </div>
          )}

          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? <span className="spinner" aria-label="Saving" /> : isEdit ? 'Save changes' : 'Publish post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

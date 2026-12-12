import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { Brand } from './Brand'
import PostCard from './PostCard'
import PostModal from './PostModal'
import SkeletonCard from './SkeletonCard'

export default function Feed({ userId, onLogout, notify }) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null) // { mode: 'create' | 'edit', post? }
  const [email, setEmail] = useState('')
  const debounce = useRef(null)

  const load = useCallback(async (query = '') => {
    try {
      const data = await api.listPosts(query)
      setPosts(data)
    } catch (err) {
      notify(err.message, 'error')
    }
  }, [notify])

  useEffect(() => {
    setLoading(true)
    load('').finally(() => setLoading(false))
    try {
      const payload = JSON.parse(
        atob(localStorage.getItem('token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/')),
      )
      setEmail(payload.email || '')
    } catch {
      /* email is decorative — ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function onSearch(value) {
    setSearch(value)
    window.clearTimeout(debounce.current)
    debounce.current = window.setTimeout(() => {
      load(value.trim())
    }, 300)
  }

  async function handleSave(values, post) {
    if (post) {
      await api.updatePost(post.id, values)
      notify('Post updated.', 'success')
    } else {
      await api.createPost(values)
      notify('Post published — nice work!', 'success')
    }
    setModal(null)
    await load(search.trim())
  }

  async function handleDelete(post) {
    try {
      await api.deletePost(post.id)
      setPosts((current) => current.filter((p) => p.id !== post.id))
      notify('Post deleted.', 'success')
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const searching = search.trim().length > 0

  return (
    <div className="feed-page">
      <header className="topbar">
        <div className="topbar__inner">
          <Brand size={34} />

          <div className="search">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="m17.5 17.5-3.7-3.7m1.7-4.55a6.25 6.25 0 1 1-12.5 0 6.25 6.25 0 0 1 12.5 0Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
            <input
              className="search__input"
              type="search"
              placeholder="Search posts…"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              aria-label="Search posts"
            />
            {searching && (
              <button
                type="button"
                className="search__clear"
                onClick={() => onSearch('')}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="topbar__actions">
            <button
              className="btn btn--primary"
              onClick={() => setModal({ mode: 'create' })}
            >
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M10 4.2v11.6M4.2 10h11.6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="btn__label">New post</span>
            </button>

            <div className="userchip" title={email || undefined}>
              <span className="avatar">{initialsOf(email)}</span>
              <button type="button" className="link link--muted" onClick={onLogout}>
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="feed">
        <div className="feed__head fade-up">
          <h1>{searching ? `Results for “${search.trim()}”` : 'Your feed'}</h1>
          <p>
            {loading
              ? 'Loading posts…'
              : `${posts.length} post${posts.length === 1 ? '' : 's'}${
                  searching ? ' found' : ' so far'
                }`}
          </p>
        </div>

        {loading ? (
          <div className="feed__grid">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : posts.length === 0 ? (
          <div className="empty fade-up">
            <span className="empty__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 4.5h9.5L19 8v11.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M15 4.5V8h3.5M8.5 12.5h7M8.5 16h4.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <h2>{searching ? 'No posts match your search' : 'Nothing here yet'}</h2>
            <p>
              {searching
                ? 'Try a different keyword — your posts are still here.'
                : 'Create your first post and it will show up right here.'}
            </p>
            {!searching && (
              <button className="btn btn--primary" onClick={() => setModal({ mode: 'create' })}>
                Write your first post
              </button>
            )}
          </div>
        ) : (
          <div className="feed__grid">
            {posts.map((post, index) => (
              <PostCard
                key={post.id}
                post={post}
                isOwner={post.owner_id === userId}
                index={index}
                onEdit={() => setModal({ mode: 'edit', post })}
                onDelete={() => handleDelete(post)}
              />
            ))}
          </div>
        )}
      </main>

      <footer className="footer">
        Scribe · built with FastAPI &amp; React
      </footer>

      {modal && (
        <PostModal
          post={modal.post}
          onClose={() => setModal(null)}
          onSave={handleSave}
          notify={notify}
        />
      )}
    </div>
  )
}

function initialsOf(email = '') {
  const local = email.split('@')[0].replace(/[._-]+/g, ' ').trim()
  const parts = local.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

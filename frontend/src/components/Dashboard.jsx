import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, firstName, tagsFor } from '../api'
import Sidebar from './Sidebar'
import RightRail from './RightRail'
import Composer from './Composer'
import PostCard from './PostCard'
import PostDetail from './PostDetail'
import PostModal from './PostModal'
import EmptyState from './EmptyState'
import Avatar from './Avatar'
import SkeletonCard from './SkeletonCard'
import useLocalState from '../hooks/useLocalState'

const PAGE_SIZE = 6

const VIEWS = {
  home: {
    title: 'Your feed',
    subtitle: 'Everything you follow, in one calm place.',
  },
  explore: {
    title: 'Explore',
    subtitle: 'Browse every post published on Scribe.',
  },
  'my-posts': {
    title: 'My posts',
    subtitle: 'Everything you have written, drafts included.',
  },
  bookmarks: {
    title: 'Bookmarks',
    subtitle: 'Posts you saved to read again later.',
  },
  notifications: {
    title: 'Notifications',
    subtitle: 'Recent activity from your writing.',
  },
  profile: {
    title: 'Profile',
    subtitle: 'Your account, stats and published work.',
  },
}

const EMPTY_ICONS = {
  home: (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M4 6.5h16M4 12h16M4 17.5h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  explore: (
    <svg viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.6" />
      <path d="m14.8 9.2-1.9 4.4-4.4 1.9 1.9-4.4 4.4-1.9Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  ),
  'my-posts': (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M6 4.5h9.5L19 8v11.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M15 4.5V8h3.5M8.5 12.5h7M8.5 16h4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  bookmarks: (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M6.5 4.5h11a1 1 0 0 1 1 1v14l-6.5-4-6.5 4v-14a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  ),
}

export default function Dashboard({ userId, onLogout, notify }) {
  const [view, setView] = useState('home')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null) // { mode, post? }
  const [detail, setDetail] = useState(null)
  const [email, setEmail] = useState('')
  const [busyView, setBusyView] = useState(false)

  const [likes, setLikes] = useLocalState(`scribe.likes.${userId}`, {})
  const [bookmarks, setBookmarks] = useLocalState(`scribe.bookmarks.${userId}`, [])
  const [notifications, setNotifications] = useLocalState(`scribe.notes.${userId}`, [])
  const [readNotes, setReadNotes] = useLocalState(`scribe.notes.read.${userId}`, [])
  /* Bumped whenever a comment thread changes so card counts re-read storage. */
  const [commentVersion, setCommentVersion] = useState(0)

  const debounce = useRef(null)
  const skipRef = useRef(0)
  const sentinel = useRef(null)

  /* ------------------------------ identity ------------------------------ */
  useEffect(() => {
    try {
      const payload = JSON.parse(
        atob(localStorage.getItem('token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/')),
      )
      setEmail(payload.email || '')
    } catch {
      /* email is decorative — ignore */
    }
  }, [])

  /* --------------------------- notifications ---------------------------- */
  const notifyLocal = useCallback(
    (message, kind = 'info') => {
      const item = {
        id: Math.random().toString(36).slice(2),
        message,
        kind,
        at: new Date().toISOString(),
      }
      setNotifications((current) => [item, ...current].slice(0, 50))
      notify(message, kind === 'note' ? 'info' : kind)
    },
    [notify, setNotifications],
  )

  const unreadCount = notifications.filter((n) => !readNotes.includes(n.id)).length

  /* ------------------------------ loading ------------------------------- */
  const load = useCallback(
    async ({ reset = false, query = search.trim(), size = PAGE_SIZE } = {}) => {
      const skip = reset ? 0 : skipRef.current
      try {
        const data = await api.listPosts(query, { limit: size, skip })
        skipRef.current = skip + data.length
        setPosts((current) => (reset ? data : [...current, ...data]))
        setHasMore(data.length === size)
        return data
      } catch (err) {
        notify(err.message, 'error')
        return []
      }
    },
    [notify, search],
  )

  const refresh = useCallback(() => {
    skipRef.current = 0
    return load({ reset: true })
  }, [load])

  useEffect(() => {
    setLoading(true)
    refresh().finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* Views that filter the whole library need more than one page. */
  const needsFullLibrary = view === 'my-posts' || view === 'bookmarks' || view === 'profile'
  useEffect(() => {
    if (!needsFullLibrary || posts.length >= 100) return
    let cancelled = false
    setBusyView(true)
    skipRef.current = posts.length
    load({ size: 100 }).finally(() => {
      if (!cancelled) setBusyView(false)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsFullLibrary])

  /* Infinite scroll — falls back to the button if the observer never fires. */
  useEffect(() => {
    const node = sentinel.current
    if (!node || !hasMore || loading || loadingMore) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setLoadingMore(true)
          load().finally(() => setLoadingMore(false))
        }
      },
      { rootMargin: '400px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, loading, loadingMore, load])

  /* -------------------------------- search ------------------------------ */
  function onSearch(value) {
    setSearch(value)
    window.clearTimeout(debounce.current)
    debounce.current = window.setTimeout(() => {
      skipRef.current = 0
      setLoading(true)
      load({ reset: true, query: value.trim() }).finally(() => setLoading(false))
    }, 300)
  }

  function clearSearch() {
    onSearch('')
  }

  /* ------------------------------- actions ------------------------------ */
  async function handleSave(values, post) {
    if (post) {
      await api.updatePost(post.id, values)
      setPosts((current) =>
        current.map((item) => (item.id === post.id ? { ...item, ...values } : item)),
      )
      setDetail((current) => (current?.id === post.id ? { ...current, ...values } : current))
      notifyLocal('Post updated.', 'success')
    } else {
      const created = await api.createPost(values)
      setModal(null)
      const page = await refresh()
      /* The API serves posts oldest-first, so a new post can land past the
         first page. Surface it at the top so the writer sees it straight away. */
      if (!page.some((item) => item.id === created.id)) {
        try {
          const full = await api.getPost(created.id)
          setPosts((current) => [full, ...current])
          skipRef.current = page.length + 1
        } catch {
          /* fall back to whatever the refresh returned */
        }
      }
      setDetail(null)
      notifyLocal(
        created.published ? 'Post published — nice work!' : 'Draft saved — only you can see it.',
        'success',
      )
      return
    }
    setModal(null)
  }

  async function handleDelete(post) {
    try {
      await api.deletePost(post.id)
      setPosts((current) => current.filter((item) => item.id !== post.id))
      if (detail?.id === post.id) setDetail(null)
      setBookmarks((current) => current.filter((id) => id !== post.id))
      notifyLocal('Post deleted.', 'success')
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  function toggleLike(post) {
    const liked = Boolean(likes[post.id])
    setLikes((current) => {
      const next = { ...current }
      if (liked) delete next[post.id]
      else next[post.id] = true
      return next
    })
    notifyLocal(liked ? 'Like removed.' : `You liked “${post.title}”.`, 'note')
  }

  function toggleBookmark(post) {
    const saved = bookmarks.includes(post.id)
    setBookmarks((current) =>
      saved ? current.filter((id) => id !== post.id) : [post.id, ...current],
    )
    notifyLocal(saved ? 'Bookmark removed.' : 'Saved to bookmarks.', 'note')
  }

  async function sharePost(post) {
    const url = `${window.location.origin}${window.location.pathname}#post-${post.id}`
    try {
      await navigator.clipboard.writeText(url)
      notifyLocal('Link copied to clipboard.', 'success')
    } catch {
      notifyLocal(url, 'info')
    }
  }

  function openDetail(post, focus) {
    setDetail(post)
    if (focus === 'comments') {
      window.setTimeout(() => {
        document.getElementById('comments-heading')?.scrollIntoView({ block: 'center' })
      }, 60)
    }
  }

  /* Deep link: /#post-3 opens that post on load. */
  useEffect(() => {
    const match = window.location.hash.match(/^#post-(\d+)$/)
    if (!match) return
    api
      .getPost(Number(match[1]))
      .then(setDetail)
      .catch(() => {})
  }, [])

  /* ------------------------------ derived ------------------------------- */
  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    let list = posts
    if (view === 'my-posts') list = list.filter((post) => post.owner_id === userId)
    else if (view === 'bookmarks') list = list.filter((post) => bookmarks.includes(post.id))
    if (query) list = list.filter((post) => post.title.toLowerCase().includes(query))
    return list
  }, [posts, view, bookmarks, search, userId])

  const stats = useMemo(() => {
    const mine = posts.filter((post) => post.owner_id === userId)
    const published = mine.filter((post) => post.published).length
    const authors = new Set(posts.map((post) => post.owner?.email).filter(Boolean))
    const tagCounts = new Map()
    posts.forEach((post) =>
      tagsFor(post).forEach((tag) => tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)),
    )
    const topTag = [...tagCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
    const allPublished = posts.filter((post) => post.published).length
    return {
      total: posts.length,
      mine: mine.length,
      published,
      drafts: mine.length - published,
      authors: authors.size,
      publishedRate: posts.length ? Math.round((allPublished / posts.length) * 100) : 0,
      topTag,
    }
  }, [posts, userId])

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    const part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
    return email ? `${part}, ${firstName(email)}` : part
  }, [email])

  const searching = search.trim().length > 0
  const meta = VIEWS[view] || VIEWS.home
  const showComposer = view === 'home' || view === 'explore'

  /* -------------------------------- render ------------------------------ */
  return (
    <div className="dash">
      <Sidebar
        view={view}
        onNavigate={(next) => {
          setView(next)
          if (next === 'notifications') setReadNotes(notifications.map((n) => n.id))
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onLogout={onLogout}
        email={email}
        counts={{ notifications: unreadCount, bookmarks: bookmarks.length }}
        onCreate={() => setModal({ mode: 'create' })}
      />

      <main className="dash__main">
        {/* mobile top bar */}
        <div className="mobilebar">
          <div className="mobilebar__user">
            <Avatar email={email} size={30} />
            <span>{greeting}</span>
          </div>
          <button
            className="btn btn--primary btn--sm"
            onClick={() => setModal({ mode: 'create' })}
            aria-label="New post"
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 4.2v11.6M4.2 10h11.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="feed-head fade-up">
          <div className="feed-head__text">
            {view === 'home' && <p className="feed-head__greeting">{greeting}</p>}
            <h1>{searching ? `Results for “${search.trim()}”` : meta.title}</h1>
            <p className="feed-head__sub">
              {loading
                ? 'Loading posts…'
                : searching
                  ? `${visible.length} match${visible.length === 1 ? '' : 'es'}`
                  : meta.subtitle}
            </p>
          </div>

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
              onChange={(event) => onSearch(event.target.value)}
              aria-label="Search posts"
            />
            {searching && (
              <button type="button" className="search__clear" onClick={clearSearch} aria-label="Clear search">
                ×
              </button>
            )}
          </div>
        </div>

        {showComposer && <Composer email={email} onCreate={() => setModal({ mode: 'create' })} />}

        {view === 'notifications' ? (
          <NotificationsPanel
            notifications={notifications}
            onClear={() => setNotifications([])}
          />
        ) : view === 'profile' ? (
          <ProfilePanel
            email={email}
            posts={visible}
            stats={stats}
            loading={loading || busyView}
            onOpen={openDetail}
            likes={likes}
            bookmarks={bookmarks}
            onLike={toggleLike}
            onBookmark={toggleBookmark}
            onShare={sharePost}
            onCreate={() => setModal({ mode: 'create' })}
            userId={userId}
          />
        ) : loading ? (
          <div className="feed-grid">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={EMPTY_ICONS[view] || EMPTY_ICONS.home}
            title={searching ? 'No posts match your search' : emptyTitle(view)}
            body={searching ? 'Try a different keyword — your posts are still here.' : emptyBody(view)}
            action={
              !searching && view !== 'bookmarks' ? (
                <button className="btn btn--primary" onClick={() => setModal({ mode: 'create' })}>
                  Write your first post
                </button>
              ) : null
            }
          />
        ) : (
          <>
            <div className="feed-grid">
              {visible.map((post, index) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isOwner={post.owner_id === userId}
                  index={index}
                  liked={Boolean(likes[post.id])}
                  bookmarked={bookmarks.includes(post.id)}
                  commentCount={commentCountFor(post.id, commentVersion)}
                  onOpen={openDetail}
                  onLike={toggleLike}
                  onBookmark={toggleBookmark}
                  onShare={sharePost}
                  onEdit={() => setModal({ mode: 'edit', post })}
                  onDelete={() => handleDelete(post)}
                />
              ))}
            </div>

            {hasMore && !searching && (
              <div className="loadmore">
                <button
                  className="btn btn--ghost"
                  disabled={loadingMore}
                  onClick={() => {
                    setLoadingMore(true)
                    load().finally(() => setLoadingMore(false))
                  }}
                >
                  {loadingMore ? 'Loading…' : 'Load more posts'}
                </button>
                <span ref={sentinel} aria-hidden="true" />
              </div>
            )}
          </>
        )}
      </main>

      <RightRail
        email={email}
        posts={posts}
        stats={stats}
        onNavigate={(next) => {
          setView(next)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onTag={(tag) => {
          setView('explore')
          window.scrollTo({ top: 0, behavior: 'smooth' })
          onSearch(tag)
        }}
      />

      {modal && (
        <PostModal
          post={modal.post}
          onClose={() => setModal(null)}
          onSave={handleSave}
          notify={notify}
        />
      )}

      {detail && (
        <PostDetail
          key={detail.id}
          post={detail}
          isOwner={detail.owner_id === userId}
          userId={userId}
          liked={Boolean(likes[detail.id])}
          bookmarked={bookmarks.includes(detail.id)}
          onCommentsChange={() => setCommentVersion((value) => value + 1)}
          onClose={() => {
            setDetail(null)
            if (window.location.hash) window.history.replaceState(null, '', window.location.pathname)
          }}
          onEdit={(post) => {
            setDetail(null)
            setModal({ mode: 'edit', post })
          }}
          onShare={sharePost}
          onLike={toggleLike}
          onBookmark={toggleBookmark}
        />
      )}
    </div>
  )

  /* `version` is only read to re-render when a thread changes. */
  function commentCountFor(postId, version) {
    void version
    try {
      const raw = localStorage.getItem(`scribe.comments.${postId}`)
      return raw ? JSON.parse(raw).length : 0
    } catch {
      return 0
    }
  }
}
function emptyTitle(view) {
  if (view === 'my-posts') return 'You have not written anything yet'
  if (view === 'bookmarks') return 'No bookmarks yet'
  return 'Nothing here yet'
}

function emptyBody(view) {
  if (view === 'my-posts') return 'Drafts and published posts will both show up here.'
  if (view === 'bookmarks') return 'Tap Save on any post to keep it here for later.'
  return 'Create your first post and it will show up right here.'
}

/* --------------------------- notifications ---------------------------- */

function NotificationsPanel({ notifications, onClear }) {
  if (notifications.length === 0) {
    return (
      <EmptyState
        icon={
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M18 9.6a6 6 0 1 0-12 0c0 4.6-1.9 6.1-1.9 6.1h15.8S18 14.2 18 9.6Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M13.9 18.5a2 2 0 0 1-3.8 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        }
        title="No notifications yet"
        body="Activity on your posts — likes, saves and updates — will appear here."
      />
    )
  }

  return (
    <div className="notes fade-up">
      <div className="notes__bar">
        <span>
          {notifications.length} notification{notifications.length === 1 ? '' : 's'}
        </span>
        <button type="button" className="link link--muted" onClick={onClear}>
          Clear all
        </button>
      </div>
      <ul className="notes__list">
        {notifications.map((note) => (
          <li key={note.id} className={`notes__item notes__item--${note.kind}`}>
            <span className="notes__dot" aria-hidden="true" />
            <span className="notes__text">{note.message}</span>
            <time title={new Date(note.at).toLocaleString()}>{relative(note.at)}</time>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ------------------------------ profile ------------------------------- */

function ProfilePanel({
  email,
  posts,
  stats,
  loading,
  onOpen,
  likes,
  bookmarks,
  onLike,
  onBookmark,
  onShare,
  onCreate,
  userId,
}) {
  const own = posts.filter((post) => post.owner_id === userId)

  return (
    <div className="profile fade-up">
      <section className="profile__hero">
        <Avatar email={email} size={76} />
        <div className="profile__id">
          <h2>{email?.split('@')[0] || 'Your profile'}</h2>
          <p>{email}</p>
        </div>
        <dl className="profile__stats">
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
          <div>
            <dt>{Object.keys(likes).length}</dt>
            <dd>Likes given</dd>
          </div>
          <div>
            <dt>{bookmarks.length}</dt>
            <dd>Bookmarks</dd>
          </div>
        </dl>
        <button className="btn btn--primary" onClick={onCreate}>
          New post
        </button>
      </section>

      <h3 className="profile__section">Your posts</h3>

      {loading ? (
        <div className="feed-grid">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : own.length === 0 ? (
        <EmptyState
          icon={
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M6 4.5h9.5L19 8v11.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M15 4.5V8h3.5M8.5 12.5h7M8.5 16h4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          }
          title="Nothing written yet"
          body="Your posts will appear here as soon as you write one."
          action={
            <button className="btn btn--primary" onClick={onCreate}>
              Write your first post
            </button>
          }
        />
      ) : (
        <div className="feed-grid">
          {own.map((post, index) => (
            <PostCard
              key={post.id}
              post={post}
              isOwner
              index={index}
              liked={Boolean(likes[post.id])}
              bookmarked={bookmarks.includes(post.id)}
              onOpen={onOpen}
              onLike={onLike}
              onBookmark={onBookmark}
              onShare={onShare}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function relative(dateString) {
  const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const units = [
    [86400, 'day'],
    [3600, 'hour'],
    [60, 'minute'],
  ]
  for (const [secs, name] of units) {
    if (seconds >= secs) {
      const value = Math.floor(seconds / secs)
      return `${value} ${name}${value > 1 ? 's' : ''} ago`
    }
  }
  return 'just now'
}

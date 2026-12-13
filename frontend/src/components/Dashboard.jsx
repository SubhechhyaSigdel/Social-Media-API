import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, firstName, tagsFor } from '../api'
import Sidebar from './Sidebar'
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
    subtitle: 'Fresh writing from the community.',
  },
  'my-posts': {
    title: 'My posts',
    subtitle: 'Everything you have written, drafts included.',
  },
  bookmarks: {
    title: 'Bookmarks',
    subtitle: 'Posts you saved to read again later.',
  },
  profile: {
    title: 'Profile',
    subtitle: 'Your account and published work.',
  },
}

const EMPTY_ICONS = {
  home: (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M4 6.5h16M4 12h16M4 17.5h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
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
  const [tagFilter, setTagFilter] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [modal, setModal] = useState(null) // { mode, post? }
  const [detail, setDetail] = useState(null)
  const [email] = useState(() => {
    try {
      const payload = JSON.parse(
        atob(localStorage.getItem('token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/')),
      )
      return payload.email || ''
    } catch {
      return ''
    }
  })
  const [busyView, setBusyView] = useState(false)

  const [likes, setLikes] = useLocalState(`scribe.likes.${userId}`, {})
  const [bookmarks, setBookmarks] = useLocalState(`scribe.bookmarks.${userId}`, [])
  /* Bumped whenever a comment thread changes so card counts re-read storage. */
  const [commentVersion, setCommentVersion] = useState(0)

  const debounce = useRef(null)
  const skipRef = useRef(0)
  const sentinel = useRef(null)

  /* ------------------------------ feedback ------------------------------ */
  const notifyLocal = useCallback(
    (message, kind = 'info') => {
      notify(message, kind === 'note' ? 'info' : kind)
    },
    [notify],
  )

  /* ------------------------------ loading ------------------------------- */
  const load = useCallback(
    async ({ reset = false, query = search.trim(), size = PAGE_SIZE } = {}) => {
      const skip = reset ? 0 : skipRef.current
      try {
        const data = await api.listPosts(query, { limit: size, skip })
        skipRef.current = skip + data.length
        setPosts((current) => (reset ? data : [...current, ...data]))
        setHasMore(data.length === size)
        setLoadError(false)
        return data
      } catch (err) {
        setLoadError(true)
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
    // `loading` starts true, so the first fetch only needs to clear it.
    refresh().finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* Views that filter the whole library need more than one page.
     `busyView` is raised by the navigation handler (see below) to avoid
     setting state synchronously inside this effect. */
  const needsFullLibrary =
    view === 'my-posts' || view === 'bookmarks' || view === 'profile' || Boolean(tagFilter)
  useEffect(() => {
    if (!needsFullLibrary || posts.length >= 100) return
    let cancelled = false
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

  function closeDetail() {
    setDetail(null)
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname)
  }

  /* Tags are derived from post text, so filtering happens client-side over
     the loaded library (the full-library effect fetches more when needed). */
  function applyTag(tag) {
    setTagFilter(tag)
    if (view === 'profile') setView('home')
    if (posts.length < 100) setBusyView(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function clearTag() {
    setTagFilter(null)
  }

  function goToProfile() {
    closeDetail()
    setTagFilter(null)
    setView('profile')
    if (posts.length < 100) setBusyView(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function retryLoad() {
    setLoading(true)
    refresh().finally(() => setLoading(false))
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
    if (tagFilter) list = list.filter((post) => tagsFor(post).includes(tagFilter))
    if (query) list = list.filter((post) => post.title.toLowerCase().includes(query))
    return list
  }, [posts, view, bookmarks, search, tagFilter, userId])

  const searching = search.trim().length > 0
  const meta = VIEWS[view] || VIEWS.home
  const showComposer = view === 'home'

  /* -------------------------------- render ------------------------------ */
  return (
    <div className="dash">
      <Sidebar
        view={view}
        onNavigate={(next) => {
          setView(next)
          setTagFilter(null)
          if (
            (next === 'my-posts' || next === 'bookmarks' || next === 'profile') &&
            posts.length < 100
          ) {
            setBusyView(true)
          }
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onLogout={onLogout}
        email={email}
        onCreate={() => setModal({ mode: 'create' })}
      />

      <main className="dash__main">
        {/* mobile top bar */}
        <div className="mobilebar">
          <div className="mobilebar__user">
            <Avatar email={email} size={30} />
            <span>{firstName(email)}</span>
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
            <h1>
              {searching
                ? `Results for “${search.trim()}”`
                : tagFilter
                  ? `#${tagFilter}`
                  : meta.title}
            </h1>
            <p className="feed-head__sub">
              {loading
                ? 'Loading posts…'
                : searching
                  ? `${visible.length} match${visible.length === 1 ? '' : 'es'}`
                  : tagFilter
                    ? `${visible.length} post${visible.length === 1 ? '' : 's'} with this tag`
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

        {tagFilter && (
          <div className="tag-filter fade-up">
            <span>
              Showing posts tagged <strong>#{tagFilter}</strong>
            </span>
            <button type="button" className="tag-filter__clear" onClick={clearTag}>
              Clear
            </button>
          </div>
        )}

        {showComposer && <Composer email={email} onCreate={() => setModal({ mode: 'create' })} />}

        {view === 'profile' ? (
          <ProfilePanel
            email={email}
            posts={visible}
            loading={loading || busyView}
            onOpen={openDetail}
            likes={likes}
            bookmarks={bookmarks}
            onLike={toggleLike}
            onBookmark={toggleBookmark}
            onShare={sharePost}
            onTag={applyTag}
            onCreate={() => setModal({ mode: 'create' })}
            userId={userId}
          />
        ) : loading ? (
          <div className="feed-grid">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : loadError && posts.length === 0 ? (
          <EmptyState
            icon={
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 4.5 3.8 18.5a1 1 0 0 0 .9 1.5h14.6a1 1 0 0 0 .9-1.5L12 4.5ZM12 10v4m0 2.8h.01"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
            title="Couldn't load posts"
            body="Something went wrong reaching the server. Check that it's running, then try again."
            action={
              <button className="btn btn--primary" onClick={retryLoad}>
                Try again
              </button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={EMPTY_ICONS[view] || EMPTY_ICONS.home}
            title={
              searching
                ? 'No posts match your search'
                : tagFilter
                  ? 'No posts with this tag'
                  : emptyTitle(view)
            }
            body={
              searching
                ? 'Try a different keyword — your posts are still here.'
                : tagFilter
                  ? 'Only posts containing #hashtags get tags. Try another topic.'
                  : emptyBody(view)
            }
            action={
              tagFilter ? (
                <button className="btn btn--ghost" onClick={clearTag}>
                  Clear filter
                </button>
              ) : !searching && view !== 'bookmarks' ? (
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
                  onTag={applyTag}
                  onAuthor={goToProfile}
                />
              ))}
            </div>

            {hasMore && !searching && !tagFilter && (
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
          onClose={closeDetail}
          onTag={(tag) => {
            closeDetail()
            applyTag(tag)
          }}
          onAuthor={goToProfile}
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

/* ------------------------------ profile ------------------------------- */

function ProfilePanel({
  email,
  posts,
  loading,
  onOpen,
  likes,
  bookmarks,
  onLike,
  onBookmark,
  onShare,
  onTag,
  onCreate,
  userId,
}) {
  const own = posts.filter((post) => post.owner_id === userId)

  return (
    <div className="profile fade-up">
      <section className="profile__hero">
        <Avatar email={email} size={56} />
        <div className="profile__id">
          <h2>{email?.split('@')[0] || 'Your profile'}</h2>
          <p>{email}</p>
        </div>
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
              onTag={onTag}
            />
          ))}
        </div>
      )}
    </div>
  )
}

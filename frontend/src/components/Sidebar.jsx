import { Brand } from './Brand'
import Avatar from './Avatar'

const ICONS = {
  home: (
    <path
      d="M3.5 9.8 10 4.2l6.5 5.6V16a1.5 1.5 0 0 1-1.5 1.5h-3.2v-4.3H8.2v4.3H5A1.5 1.5 0 0 1 3.5 16V9.8Z"
      strokeLinejoin="round"
    />
  ),
  explore: (
    <>
      <circle cx="10" cy="10" r="6.6" />
      <path d="m12.8 7.2-1.7 3.9-3.9 1.7 1.7-3.9 3.9-1.7Z" strokeLinejoin="round" />
    </>
  ),
  posts: (
    <>
      <path d="M5.2 3.5h6.1L14.8 7v9.5a1 1 0 0 1-1 1H5.2a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
      <path d="M11 3.7V7h3.4M7.3 10.6h5M7.3 13.4h3.4" strokeLinecap="round" />
    </>
  ),
  bookmark: (
    <path d="M5.6 3.6h8.8a.8.8 0 0 1 .8.8v12l-5.2-3.4L4.8 16.4v-12a.8.8 0 0 1 .8-.8Z" strokeLinejoin="round" />
  ),
  bell: (
    <>
      <path d="M10 3.4a4.4 4.4 0 0 0-4.4 4.4c0 3.4-1.4 4.6-1.4 4.6h11.6s-1.4-1.2-1.4-4.6A4.4 4.4 0 0 0 10 3.4Z" strokeLinejoin="round" />
      <path d="M8.5 15a1.7 1.7 0 0 0 3 0" strokeLinecap="round" />
    </>
  ),
  user: (
    <>
      <circle cx="10" cy="7.2" r="3" />
      <path d="M4.4 16.4a5.8 5.8 0 0 1 11.2 0" strokeLinecap="round" />
    </>
  ),
}

export const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'explore', label: 'Explore', icon: 'explore' },
  { id: 'my-posts', label: 'My Posts', icon: 'posts' },
  { id: 'bookmarks', label: 'Bookmarks', icon: 'bookmark' },
  { id: 'notifications', label: 'Notifications', icon: 'bell' },
  { id: 'profile', label: 'Profile', icon: 'user' },
]

function NavIcon({ name }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

/**
 * Left navigation. `counts` is optional per-item badge data (e.g. unread
 * notifications, bookmark total) so the nav reflects real local state.
 */
export default function Sidebar({
  view,
  onNavigate,
  onLogout,
  email,
  counts = {},
  onCreate,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar__inner">
        <button className="sidebar__brand" onClick={() => onNavigate('home')} aria-label="Scribe home">
          <Brand size={32} />
        </button>

        <button className="btn btn--primary sidebar__compose" onClick={onCreate}>
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M10 4.2v11.6M4.2 10h11.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>New post</span>
        </button>

        <nav className="nav" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = view === item.id
            const count = counts[item.id]
            return (
              <button
                key={item.id}
                className={`nav__item${active ? ' is-active' : ''}`}
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
              >
                <span className="nav__icon">
                  <NavIcon name={item.icon} />
                </span>
                <span className="nav__label">{item.label}</span>
                {count > 0 && <span className="nav__badge">{count > 99 ? '99+' : count}</span>}
              </button>
            )
          })}
        </nav>

        <div className="sidebar__foot">
          <div className="sidebar__user">
            <Avatar email={email} size={34} />
            <span className="sidebar__user-text">
              <strong>{email?.split('@')[0] || 'Signed in'}</strong>
              <span>{email}</span>
            </span>
          </div>
          <button className="nav__item nav__item--signout" onClick={onLogout}>
            <span className="nav__icon">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M12.4 6.2V4.8a1.3 1.3 0 0 0-1.3-1.3H5.3a1.3 1.3 0 0 0-1.3 1.3v10.4a1.3 1.3 0 0 0 1.3 1.3h5.8a1.3 1.3 0 0 0 1.3-1.3v-1.4" strokeLinecap="round" />
                <path d="M8.6 10h7.6m-2.4-2.6L16.4 10l-2.6 2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="nav__label">Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  )
}

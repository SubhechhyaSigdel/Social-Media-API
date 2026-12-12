import { useState } from 'react'
import Avatar from './Avatar'

/**
 * Prominent create-post composer at the top of the feed.
 * Collapsed it looks like an input; clicking opens the full editor.
 */
export default function Composer({ email, onCreate }) {
  const [focused, setFocused] = useState(false)

  return (
    <div className={`composer fade-up${focused ? ' is-open' : ''}`}>
      <Avatar email={email} size={40} />
      <div className="composer__main">
        <button
          type="button"
          className="composer__trigger"
          onClick={onCreate}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        >
          What are you writing about?
        </button>
        <div className="composer__hints">
          <span>Drafts stay private until you publish</span>
          <button type="button" className="btn btn--primary btn--sm" onClick={onCreate}>
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 4.2v11.6M4.2 10h11.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Write
          </button>
        </div>
      </div>
    </div>
  )
}

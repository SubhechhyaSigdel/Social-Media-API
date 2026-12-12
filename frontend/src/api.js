// Same-origin base: requests go through the Vite dev proxy (see vite.config.js)
// to the FastAPI backend on :8000, so CORS never applies. In production this is
// the real API origin.
const API_URL = import.meta.env.VITE_API_URL || '/api'

/* ------------------------------ auth helpers ------------------------------ */

export function getToken() {
  return localStorage.getItem('token')
}

export function setToken(token) {
  if (token) localStorage.setItem('token', token)
  else localStorage.removeItem('token')
}

/** Reads the user id out of the JWT payload (no verification — display only). */
export function getUserId() {
  try {
    const token = getToken()
    if (!token) return null
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const data = JSON.parse(atob(payload))
    return data.user_id ?? null
  } catch {
    return null
  }
}

/* -------------------------------- requests ------------------------------- */

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let payload
  if (form) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded'
    payload = new URLSearchParams(form).toString()
  } else if (body) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(API_URL + path, { method, headers, body: payload })
  } catch {
    throw new Error("Can't reach the server. Is the API running on port 8000?")
  }

  if (res.status === 401) {
    setToken(null)
    window.dispatchEvent(new Event('auth-expired'))
    throw new Error('Session expired — please sign in again.')
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`
    try {
      const data = await res.json()
      if (typeof data.detail === 'string') detail = data.detail
      else if (Array.isArray(data.detail) && data.detail[0]?.msg) detail = data.detail[0].msg
    } catch {
      /* keep the default message */
    }
    throw new Error(detail)
  }

  if (res.status === 204) return null
  return res.json()
}

/* ---------------------------------- api ---------------------------------- */

export const api = {
  register: (email, password) =>
    request('/register', { method: 'POST', body: { email, password } }),

  login: (email, password) =>
    request('/login', { method: 'POST', form: { username: email, password } }),

  /** Paginated + searchable. Returns a plain array (the API has no count). */
  listPosts: (search = '', { limit = 10, skip = 0 } = {}) =>
    request(
      `/posts/?limit=${limit}&skip=${skip}&search=${encodeURIComponent(search)}`,
    ),

  getPost: (id) => request(`/posts/${id}`),

  createPost: (data) => request('/posts/', { method: 'POST', body: data }),

  updatePost: (id, data) => request(`/posts/${id}`, { method: 'PUT', body: data }),

  deletePost: (id) => request(`/posts/${id}`, { method: 'DELETE' }),
}

/* ------------------------------- formatting ------------------------------ */

export function timeAgo(dateString) {
  const date = new Date(dateString)
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (Number.isNaN(seconds)) return ''
  const units = [
    [31536000, 'year'],
    [2592000, 'month'],
    [604800, 'week'],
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

export function initials(email = '') {
  const name = email.split('@')[0].replace(/[._-]+/g, ' ').trim()
  const parts = name.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

/** Display name derived from an email: "jane.doe@x.com" → "Jane Doe". */
export function displayName(email = '') {
  return (
    email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0].toUpperCase() + word.slice(1))
      .join(' ') || 'Unknown author'
  )
}

/** "demo@example.com" → "demo" — used for the greeting first name. */
export function firstName(email = '') {
  return displayName(email).split(' ')[0]
}

/**
 * Topic tags. The API has no tags field, so tags are derived from the real
 * post text: explicit #hashtags win, otherwise the title's key words are used.
 */
export function tagsFor(post, max = 3) {
  const text = `${post.title} ${post.content}`
  const hashes = [
    ...new Set(
      (text.match(/#[\p{L}\p{N}_]{2,}/gu) || []).map((tag) => tag.slice(1)),
    ),
  ]
  if (hashes.length > 0) return hashes.slice(0, max)

  const stop = new Set([
    'the', 'and', 'for', 'you', 'your', 'that', 'this', 'with', 'have', 'from',
    'they', 'what', 'when', 'were', 'been', 'will', 'would', 'there', 'their',
    'about', 'into', 'just', 'like', 'some', 'more', 'them', 'then', 'than',
    'here', 'very', 'after', 'before', 'over', 'under', 'hello', 'hey', 'content',
  ])
  const words = post.title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stop.has(word))

  return [...new Set(words)].slice(0, max)
}

/** Rough reading time derived from real content length. */
export function readTime(post) {
  const words = `${post.title} ${post.content}`.trim().split(/\s+/).length
  return `${Math.max(1, Math.round(words / 200))} min read`
}

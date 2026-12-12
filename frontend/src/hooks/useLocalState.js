import { useCallback, useEffect, useState } from 'react'

/**
 * useState backed by localStorage.
 *
 * The Scribe API has no endpoints for likes, bookmarks, comments or
 * notifications, so those interactions are persisted per-user on this device.
 * Values are JSON-safe and scoped by key so they never leak between accounts.
 */
export default function useLocalState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key)
      return raw === null ? initialValue : JSON.parse(raw)
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* quota or private mode — state still works in memory */
    }
  }, [key, value])

  const update = useCallback((next) => {
    setValue((current) => (typeof next === 'function' ? next(current) : next))
  }, [])

  return [value, update]
}

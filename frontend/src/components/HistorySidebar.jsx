import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useState,
} from 'react'
import { deleteSession, getSession, listSessions } from '../api/history'

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diffMs / 60_000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString()
}

/**
 * Sidebar listing past review sessions.
 * Exposes a `refetch()` method via ref so the parent can refresh after a new review.
 *
 * Props:
 *   onSelectSession  {fn(session)}  - called when user clicks a session row
 *   onNewReview      {fn}           - called when user clicks the "+" button
 *   activeSessionId  {number|null}  - ID of the currently displayed session
 */
const HistorySidebar = forwardRef(function HistorySidebar(
  { onSelectSession, onNewReview, activeSessionId },
  ref,
) {
  const [sessions, setSessions] = useState([])
  const [fetching, setFetching] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [fetchError, setFetchError] = useState(false)

  const fetchSessions = useCallback(async () => {
    setFetchError(false)
    try {
      const data = await listSessions()
      setSessions(data)
    } catch {
      setFetchError(true)
    } finally {
      setFetching(false)
    }
  }, [])

  useEffect(() => {
    fetchSessions()
  }, [fetchSessions])

  // Allow the parent to trigger a refresh (e.g. after submitting a new review)
  useImperativeHandle(ref, () => ({ refetch: fetchSessions }), [fetchSessions])

  async function handleSelect(sessionId) {
    try {
      const session = await getSession(sessionId)
      onSelectSession(session)
    } catch {
      alert('Could not load session. Please try again.')
    }
  }

  async function handleDelete(e, sessionId) {
    e.stopPropagation()
    if (!window.confirm('Delete this review session? This cannot be undone.')) return
    setDeletingId(sessionId)
    try {
      await deleteSession(sessionId)
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))
      // Clear the main view if the deleted session was active
      if (activeSessionId === sessionId) onNewReview()
    } catch {
      alert('Failed to delete session.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="flex flex-col h-full bg-gray-950 border-r border-gray-800">
      {/* Header */}
      <div className="px-3 py-2.5 border-b border-gray-800 flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          History
        </span>
        <button
          onClick={onNewReview}
          title="New Review"
          aria-label="Start a new review"
          className="w-6 h-6 rounded flex items-center justify-center text-gray-500 hover:text-white hover:bg-gray-800 transition-colors text-lg leading-none"
        >
          +
        </button>
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-y-auto">
        {fetching && (
          <div className="flex items-center justify-center py-8">
            <div className="w-5 h-5 border-2 border-gray-700 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!fetching && fetchError && (
          <p className="text-center text-red-500 text-xs mt-6 px-3">
            Failed to load history.{' '}
            <button
              className="underline hover:text-red-300"
              onClick={fetchSessions}
            >
              Retry
            </button>
          </p>
        )}

        {!fetching && !fetchError && sessions.length === 0 && (
          <p className="text-center text-gray-700 text-xs mt-8 px-4 leading-relaxed">
            No reviews yet.
            <br />Submit code to start.
          </p>
        )}

        {sessions.map((session) => (
          <button
            key={session.id}
            onClick={() => handleSelect(session.id)}
            className={`w-full text-left px-3 py-2.5 hover:bg-gray-900 transition-colors border-b border-gray-800/40 group relative ${
              activeSessionId === session.id
                ? 'bg-gray-900 border-l-2 border-l-blue-500'
                : ''
            }`}
            title={session.title}
          >
            <p className="text-xs text-gray-300 truncate pr-6 leading-tight font-medium">
              {session.title}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              {session.language && (
                <span className="text-xs text-blue-500/80">{session.language}</span>
              )}
              <span className="text-xs text-gray-700">{timeAgo(session.created_at)}</span>
            </div>

            {/* Delete button — visible on hover */}
            <button
              onClick={(e) => handleDelete(e, session.id)}
              disabled={deletingId === session.id}
              aria-label="Delete session"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center text-gray-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all text-sm rounded"
            >
              {deletingId === session.id ? '…' : '×'}
            </button>
          </button>
        ))}
      </div>
    </div>
  )
})

export default HistorySidebar

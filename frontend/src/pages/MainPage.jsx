import React, { useCallback, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { saveReview } from '../api/reviews'
import CodeEditor from '../components/CodeEditor'
import HistorySidebar from '../components/HistorySidebar'
import ModelLoader from '../components/ModelLoader'
import ReviewPanel from '../components/ReviewPanel'
import { useAuthContext } from '../context/AuthContext'
import useWebLLM from '../hooks/useWebLLM'

export default function MainPage() {
  const { user, logout } = useAuthContext()
  const historyRef = useRef(null)
  const { status: modelStatus, progress, error: modelError, generate } = useWebLLM()

  // Editor state
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('auto')

  // Review state
  const [review, setReview] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeSessionId, setActiveSessionId] = useState(null)

  const isModelReady = modelStatus === 'ready' || modelStatus === 'generating'

  // ── Submit code for review ─────────────────────────────────────────────────────
  const handleRunReview = useCallback(async () => {
    if (!code.trim()) {
      setError('Please enter some code before running a review.')
      return
    }
    if (code.length > 50_000) {
      setError('Code is too long — maximum 50,000 characters.')
      return
    }
    if (!isModelReady) {
      setError('The AI model is still loading. Please wait a moment.')
      return
    }

    setError('')
    setReview('')
    setLoading(true)

    try {
      // Generate review in the browser via WebLLM — tokens stream in as they arrive
      const fullReview = await generate(code, language, (partial) => {
        flushSync(() => setReview(partial))
      })

      // Persist the completed review to the backend for history
      const result = await saveReview(code, language, fullReview, null)
      setActiveSessionId(result.session_id)
      historyRef.current?.refetch()
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(detail || err.message || 'Failed to get a review. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [code, language, generate, isModelReady])

  // ── Load a historical session into the editor and review panel ─────────────────
  const handleSelectSession = useCallback((session) => {
    const userMsg = session.messages.find((m) => m.role === 'user')
    const assistantMsg = [...session.messages].reverse().find((m) => m.role === 'assistant')

    if (userMsg) setCode(userMsg.content)
    if (assistantMsg) setReview(assistantMsg.content)
    setActiveSessionId(session.id)
    setError('')
    if (session.language) setLanguage(session.language)
  }, [])

  // ── Clear everything for a fresh review ────────────────────────────────────────
  const handleNewReview = useCallback(() => {
    setCode('')
    setReview('')
    setError('')
    setActiveSessionId(null)
    setLanguage('auto')
  }, [])

  // ── Keyboard shortcut: Ctrl+Enter / Cmd+Enter ──────────────────────────────────
  function handleKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading && isModelReady) {
      handleRunReview()
    }
  }

  return (
    <div
      className="flex flex-col h-screen bg-gray-950 overflow-hidden"
      onKeyDown={handleKeyDown}
    >
      {/* ── Navbar ─────────────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-4 py-2.5 bg-gray-900 border-b border-gray-800 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xl" aria-hidden>⚡</span>
          <span className="font-semibold text-white text-sm tracking-tight">
            AI Code Reviewer
          </span>
          {/* Model status pill */}
          <span
            className={`text-xs px-2 py-0.5 rounded-full border ${
              modelStatus === 'ready' || modelStatus === 'generating'
                ? 'text-green-400 border-green-800 bg-green-900/20'
                : modelStatus === 'error'
                ? 'text-red-400 border-red-800 bg-red-900/20'
                : 'text-yellow-400 border-yellow-800 bg-yellow-900/20'
            }`}
          >
            {modelStatus === 'loading' && `Loading model… ${progress.percentage}%`}
            {modelStatus === 'ready' && 'Model ready'}
            {modelStatus === 'generating' && 'Generating…'}
            {modelStatus === 'error' && 'Model error'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500">
            Signed in as{' '}
            <span className="text-gray-300 font-medium">{user?.username}</span>
          </span>
          <button
            onClick={logout}
            className="text-xs text-gray-600 hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-gray-800"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* ── Three-column layout ────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* History sidebar */}
        <div className="w-52 shrink-0">
          <HistorySidebar
            ref={historyRef}
            onSelectSession={handleSelectSession}
            onNewReview={handleNewReview}
            activeSessionId={activeSessionId}
          />
        </div>

        {/* Code editor + action bar */}
        <div className="flex-1 flex flex-col border-r border-gray-800 min-w-0">
          {/* Show ModelLoader overlay while model is initialising */}
          {(modelStatus === 'loading' || modelStatus === 'error') ? (
            <div className="flex-1 bg-gray-950">
              <ModelLoader progress={progress} error={modelError} />
            </div>
          ) : (
            <div className="flex-1 overflow-hidden">
              <CodeEditor
                value={code}
                onChange={setCode}
                language={language}
                onLanguageChange={setLanguage}
                disabled={loading}
              />
            </div>
          )}

          {/* Action bar */}
          <div className="px-4 py-3 bg-gray-900 border-t border-gray-800 flex items-center justify-between shrink-0 gap-4">
            <div className="text-xs text-gray-600 min-w-0 truncate">
              {code.length > 0 && (
                <>
                  <span>{code.length.toLocaleString()} chars</span>
                  {code.length > 40_000 && (
                    <span className="ml-2 text-yellow-500">⚠ Approaching 50k limit</span>
                  )}
                </>
              )}
            </div>

            <button
              onClick={handleRunReview}
              disabled={loading || !code.trim() || !isModelReady}
              title={isModelReady ? 'Run Review (Ctrl+Enter)' : 'Waiting for model to load…'}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-600 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 shrink-0"
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Reviewing…
                </>
              ) : (
                '▶ Run Review'
              )}
            </button>
          </div>
        </div>

        {/* Review panel */}
        <div className="flex-1 overflow-hidden min-w-0">
          <ReviewPanel review={review} loading={loading} error={error} />
        </div>
      </div>
    </div>
  )
}

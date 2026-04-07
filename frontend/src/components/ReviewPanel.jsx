import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

function LoadingOverlay() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-950/80 backdrop-blur-sm z-10 gap-3">
      <div className="w-10 h-10 border-[3px] border-blue-500 border-t-transparent rounded-full animate-spin" />
      <p className="text-gray-400 text-sm">Generating review…</p>
      <p className="text-gray-600 text-xs">This may take a few seconds</p>
    </div>
  )
}

/**
 * Displays the LLM review output as formatted markdown.
 *
 * Props:
 *   review   {string}  - markdown text from Claude
 *   loading  {boolean} - shows overlay spinner
 *   error    {string}  - error message to display
 */
export default function ReviewPanel({ review, loading, error }) {
  return (
    <div className="flex flex-col h-full bg-gray-950">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-gray-900 border-b border-gray-800 shrink-0">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
          Review Output
        </span>
        {review && !loading && (
          <span className="text-xs text-green-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full inline-block" />
            Complete
          </span>
        )}
        {loading && (
          <span className="text-xs text-blue-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full inline-block animate-pulse" />
            Reviewing…
          </span>
        )}
      </div>

      {/* Content area — relative so the loading overlay can be positioned absolutely */}
      <div className="relative flex-1 overflow-y-auto">
        {loading && <LoadingOverlay />}

        {/* Error state */}
        {error && !loading && (
          <div className="m-4 px-4 py-3 bg-red-900/30 border border-red-700 rounded-lg text-red-300 text-sm">
            <strong className="block mb-1 font-semibold">Something went wrong</strong>
            {error}
          </div>
        )}

        {/* Empty state */}
        {!review && !loading && !error && (
          <div className="h-full flex flex-col items-center justify-center text-gray-700 gap-3 px-8 text-center select-none">
            <span className="text-5xl">🔍</span>
            <p className="text-sm">
              Paste your code in the editor and click{' '}
              <strong className="text-gray-500">Run Review</strong> to get AI feedback.
            </p>
            <p className="text-xs text-gray-700 mt-1">
              Shortcut: <kbd className="bg-gray-800 text-gray-500 px-1.5 py-0.5 rounded text-xs">Ctrl</kbd>+
              <kbd className="bg-gray-800 text-gray-500 px-1.5 py-0.5 rounded text-xs">Enter</kbd>
            </p>
          </div>
        )}

        {/* Review content */}
        {review && (
          <div className="p-4 review-content">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{review}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  )
}

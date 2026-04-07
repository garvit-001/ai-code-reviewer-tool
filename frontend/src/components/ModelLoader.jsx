import React from 'react'

/**
 * Full-screen overlay shown while the WebLLM model is downloading and initialising.
 *
 * Props:
 *   progress  {object}  - { text: string, percentage: number }
 *   error     {string}  - non-empty when the model failed to load
 */
export default function ModelLoader({ progress, error }) {
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 px-8 text-center">
        <span className="text-4xl">⚠️</span>
        <p className="text-red-400 text-sm font-medium">Failed to load AI model</p>
        <p className="text-gray-500 text-xs max-w-sm">{error}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center h-full gap-5 px-8 text-center">
      {/* Spinner */}
      <div className="w-10 h-10 border-[3px] border-blue-500 border-t-transparent rounded-full animate-spin" />

      {/* Progress bar */}
      <div className="w-full max-w-sm">
        <div className="flex justify-between text-xs text-gray-500 mb-1.5">
          <span className="font-medium text-gray-400">Loading AI model…</span>
          <span>{progress.percentage}%</span>
        </div>
        <div className="w-full bg-gray-800 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${progress.percentage}%` }}
          />
        </div>
        {progress.text && (
          <p className="text-xs text-gray-600 mt-2 truncate" title={progress.text}>
            {progress.text}
          </p>
        )}
      </div>

      <p className="text-xs text-gray-700 max-w-xs leading-relaxed">
        The model runs entirely in your browser using WebGPU.
        <br />
        This download is cached — future loads will be instant.
      </p>
    </div>
  )
}

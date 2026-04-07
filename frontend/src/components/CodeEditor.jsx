import React, { Suspense } from 'react'
import Editor from '@monaco-editor/react'

export const SUPPORTED_LANGUAGES = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'php', label: 'PHP' },
  { value: 'swift', label: 'Swift' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'sql', label: 'SQL' },
  { value: 'shell', label: 'Shell / Bash' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
]

// Default placeholder shown when the editor is empty
const PLACEHOLDER_CODE = `// Paste or type your code here, then click "Run Review"
// Keyboard shortcut: Ctrl+Enter (Cmd+Enter on Mac)

function findDuplicates(arr) {
  var duplicates = []
  for (var i = 0; i <= arr.length; i++) {  // off-by-one bug
    for (var j = i + 1; j < arr.length; j++) {
      if (arr[i] === arr[j] && duplicates.indexOf(arr[i]) == -1) {
        duplicates.push(arr[i])
      }
    }
  }
  return duplicates
}
`

/**
 * Monaco-based code editor with a language selector in the toolbar.
 *
 * Props:
 *   value          {string}   - controlled editor content
 *   onChange       {fn}       - called with new content string
 *   language       {string}   - currently selected language
 *   onLanguageChange {fn}     - called when user picks a different language
 *   disabled       {boolean}  - set readOnly and disable language picker
 */
export default function CodeEditor({ value, onChange, language, onLanguageChange, disabled }) {
  return (
    <div className="flex flex-col h-full bg-gray-950">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 bg-gray-900 border-b border-gray-800 shrink-0">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
          Code Editor
        </span>
        <select
          value={language}
          onChange={(e) => onLanguageChange(e.target.value)}
          disabled={disabled}
          className="text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500 disabled:opacity-40 cursor-pointer"
          aria-label="Select programming language"
        >
          {SUPPORTED_LANGUAGES.map(({ value: v, label }) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Monaco Editor */}
      <div className="flex-1 overflow-hidden">
        <Suspense
          fallback={
            <div className="h-full flex items-center justify-center text-gray-600 text-sm">
              Loading editor…
            </div>
          }
        >
          <Editor
            height="100%"
            language={language === 'auto' ? 'plaintext' : language}
            value={value ?? PLACEHOLDER_CODE}
            onChange={(v) => onChange(v ?? '')}
            theme="vs-dark"
            options={{
              fontSize: 13,
              fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              readOnly: disabled,
              renderLineHighlight: 'gutter',
              padding: { top: 12, bottom: 12 },
              lineNumbersMinChars: 3,
              folding: true,
              automaticLayout: true,
              tabSize: 2,
            }}
          />
        </Suspense>
      </div>
    </div>
  )
}

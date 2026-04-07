import { useCallback, useEffect, useRef, useState } from 'react'
import * as webllm from '@mlc-ai/web-llm'

const MODEL_ID = 'TinySwallow-1.5B'

// Custom model config — TinySwallow-1.5B is Sakana AI's TAID-distilled SLM,
// not in WebLLM's prebuilt list so we point directly to their HuggingFace repo.
const APP_CONFIG = {
  model_list: [
    {
      model: 'https://huggingface.co/SakanaAI/TinySwallow-1.5B-Instruct-q4f32_1-MLC',
      model_id: MODEL_ID,
      model_lib:
        webllm.modelLibURLPrefix +
        webllm.modelVersion +
        '/Qwen2-1.5B-Instruct-q4f32_1-ctx4k_cs1k-webgpu.wasm',
    },
  ],
}

const SYSTEM_PROMPT = `You are an expert code reviewer. When given source code:

1. **Summary** — one sentence explaining what the code does.
2. **Bugs & Errors** — identify logic errors, off-by-one issues, null-pointer risks, etc.
3. **Security** — flag injection risks, hardcoded secrets, insecure defaults, etc.
4. **Performance** — note any obvious inefficiencies or missing optimizations.
5. **Readability & Best Practices** — naming, structure, idiomatic patterns for the language.
6. **Suggestions** — provide corrected snippets where helpful.

Format your response with clear markdown headings and bullet points.
Reference specific line numbers when possible. Be concise and actionable.`

/**
 * Manages the WebLLM engine lifecycle: loading, progress tracking, and inference.
 *
 * Returns:
 *   status     {string}   - 'idle' | 'loading' | 'ready' | 'generating' | 'error'
 *   progress   {object}   - { text: string, percentage: number }
 *   error      {string}   - error message if status === 'error'
 *   generate   {function} - (code, language, onChunk) => Promise<string>
 */
export default function useWebLLM() {
  const engineRef = useRef(null)
  const [status, setStatus] = useState('idle')
  const [progress, setProgress] = useState({ text: '', percentage: 0 })
  const [error, setError] = useState('')

  // Load the model once on mount — cached in the browser after first download
  useEffect(() => {
    let cancelled = false

    async function loadEngine() {
      setStatus('loading')
      try {
        const engine = await webllm.CreateMLCEngine(MODEL_ID, {
          appConfig: APP_CONFIG,
          initProgressCallback: (report) => {
            if (cancelled) return
            setProgress({
              text: report.text,
              percentage: Math.round(report.progress * 100),
            })
          },
        })
        if (cancelled) return

        engineRef.current = engine
        setStatus('ready')
      } catch (err) {
        if (cancelled) return
        const raw = err?.message || ''
        let msg
        if (!navigator.gpu || raw.includes('WebGPU')) {
          msg = 'WebGPU is not supported in this browser. Please use Chrome 113+ or Edge 113+.'
        } else if (
          raw.includes('Device was lost') ||
          raw.includes('GPUDeviceLostInfo') ||
          raw.includes('DEVICE_HUNG') ||
          raw.includes('DEVICE_REMOVED') ||
          raw.includes('insufficient memory')
        ) {
          msg =
            'Your GPU ran out of memory while loading TinySwallow-1.5B. ' +
            'A dedicated GPU with at least 4 GB VRAM is required. ' +
            'The model runs correctly on machines with a discrete GPU (e.g. NVIDIA, AMD).'
        } else {
          msg = raw || 'Failed to load the AI model.'
        }
        setError(msg)
        setStatus('error')
      }
    }

    loadEngine()
    return () => {
      cancelled = true
    }
  }, [])

  /**
   * Stream a code review from the in-browser model.
   *
   * @param {string}   code      - source code to review
   * @param {string}   language  - language hint (or "auto")
   * @param {function} onChunk   - called with the accumulated review text on each token
   * @returns {Promise<string>}  - the full completed review text
   */
  const generate = useCallback(async (code, language, onChunk) => {
    if (!engineRef.current) throw new Error('Model is not loaded yet.')
    setStatus('generating')

    const langLabel = language && language !== 'auto' ? ` (${language})` : ''
    const fence = language && language !== 'auto' ? language : ''
    const userContent =
      `Please review the following code${langLabel}:\n\n` +
      `\`\`\`${fence}\n${code}\n\`\`\``

    try {
      let fullText = ''
      const asyncChunkGenerator = await engineRef.current.chat.completions.create({
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userContent },
        ],
        stream: true,
        max_tokens: 1024,
        temperature: 0.7,
        top_p: 0.95,
        repetition_penalty: 1.2,
        frequency_penalty: 0.5,
      })

      for await (const chunk of asyncChunkGenerator) {
        const delta = chunk.choices[0]?.delta?.content ?? ''
        fullText += delta
        onChunk(fullText)
      }

      setStatus('ready')
      return fullText
    } catch (err) {
      setStatus('ready')
      throw err
    }
  }, [])

  return { status, progress, error, generate }
}

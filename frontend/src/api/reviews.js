import client from './client'

/**
 * Request an AI code review from the backend (generated via OpenAI).
 *
 * @param {string}      code      - source code to review
 * @param {string}      language  - selected language (or "auto")
 * @param {number|null} sessionId - append to an existing session, or null to create a new one
 * @returns {Promise<{session_id: number, review: string, message_id: number}>}
 */
export async function requestReview(code, language = 'auto', sessionId = null) {
  const res = await client.post('/api/reviews/', {
    code,
    language,
    session_id: sessionId,
  })
  return res.data
}

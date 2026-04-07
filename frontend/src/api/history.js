import client from './client'

/** Return all sessions for the current user (newest first). */
export async function listSessions() {
  const res = await client.get('/api/history/sessions')
  return res.data
}

/** Return one session with its messages. */
export async function getSession(sessionId) {
  const res = await client.get(`/api/history/sessions/${sessionId}`)
  return res.data
}

/** Permanently delete a session and all its messages. */
export async function deleteSession(sessionId) {
  await client.delete(`/api/history/sessions/${sessionId}`)
}

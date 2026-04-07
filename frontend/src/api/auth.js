import client from './client'

/**
 * POST /api/auth/login — uses form-encoded body (OAuth2PasswordRequestForm).
 */
export async function loginUser(username, password) {
  const form = new URLSearchParams()
  form.append('username', username)
  form.append('password', password)

  const res = await client.post('/api/auth/login', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return res.data
}

/**
 * POST /api/auth/register — JSON body.
 */
export async function registerUser(username, email, password) {
  console.log('Registering user with:', { username, email, password }) // Avoid logging password
  const res = await client.post('/api/auth/register', { username, email, password })
  console.log('Registration response:', res.data) // Log response for debugging
  return res.data
}

/**
 * GET /api/auth/me — used to validate a stored token on page load.
 */
export async function fetchCurrentUser(token) {
  const res = await client.get('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  return res.data
}

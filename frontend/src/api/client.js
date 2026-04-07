import axios from 'axios'

// When using Vite dev proxy (/api → http://localhost:8000), baseURL can be empty.
// In production set VITE_API_BASE_URL to the deployed backend URL.
const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

const client = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

// ── Request interceptor: attach JWT ──────────────────────────────────────────────
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ── Response interceptor: handle 401 (token expired) ─────────────────────────────
client.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      // Redirect to login page with an expiry notice
      window.location.href = '/?session_expired=1'
    }
    return Promise.reject(error)
  },
)

export default client

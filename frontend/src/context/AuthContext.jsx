import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchCurrentUser, loginUser, registerUser } from '../api/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const navigate = useNavigate()

  // Initialise token from localStorage so the user stays logged in across reloads
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On mount, validate the stored token by fetching /api/auth/me
  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }

    let cancelled = false
    fetchCurrentUser(token)
      .then((u) => { if (!cancelled) setUser(u) })
      .catch(() => {
        // Token expired or invalid — clean up
        if (!cancelled) {
          localStorage.removeItem('token')
          setToken(null)
        }
      })
      .finally(() => { if (!cancelled) setLoading(false) })

    return () => { cancelled = true }
  }, [token])

  const login = useCallback(
    async (username, password) => {
      const data = await loginUser(username, password)
      localStorage.setItem('token', data.access_token)
      setToken(data.access_token)
      const u = await fetchCurrentUser(data.access_token)
      setUser(u)
      navigate('/app')
    },
    [navigate],
  )

  const register = useCallback(
    async (username, email, password) => {
      await registerUser(username, email, password)
      console.log('Registration successful, proceeding to login for:', username)
      // Auto-login after successful registration
      await login(username, password)
    },
    [login],
  )

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
    navigate('/')
  }, [navigate])

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuthContext() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuthContext must be used inside <AuthProvider>')
  return ctx
}

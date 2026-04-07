import React, { useState } from 'react'
import { useAuthContext } from '../context/AuthContext'

const FIELDS = [
  { name: 'username', label: 'Username', type: 'text', placeholder: 'your_username', autoComplete: 'username' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', placeholder: '••••••••', autoComplete: 'new-password' },
  { name: 'confirm', label: 'Confirm Password', type: 'password', placeholder: '••••••••', autoComplete: 'new-password' },
]

export default function RegisterForm() {
  const { register } = useAuthContext()
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const { username, email, password, confirm } = form
    if (!username || !email || !password || !confirm) {
      setError('Please fill in all fields.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setLoading(true)
    try {
      console.log('Attempting registration with:', { username, email, password })
      await register(username.trim(), email.trim(), password)
      console.log('Registration successful for:', username)
      // AuthContext auto-navigates to /app after successful registration + login
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(
        Array.isArray(detail)
          ? detail[0]?.msg ?? 'Validation error'
          : (detail || 'Registration failed. Please try again.'),
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <div className="px-3 py-2 bg-red-900/40 border border-red-700 rounded-lg text-red-300 text-sm">
          {error}
        </div>
      )}

      {FIELDS.map(({ name, label, type, placeholder, autoComplete }) => (
        <div key={name}>
          <label className="block text-sm text-gray-400 mb-1" htmlFor={`reg-${name}`}>
            {label}
          </label>
          <input
            id={`reg-${name}`}
            type={type}
            name={name}
            value={form[name]}
            onChange={handleChange}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
            placeholder={placeholder}
            autoComplete={autoComplete}
            disabled={loading}
          />
        </div>
      ))}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 bg-green-700 hover:bg-green-600 disabled:bg-green-900 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
      >
        {loading && (
          <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        )}
        {loading ? 'Creating account…' : 'Create Account'}
      </button>
    </form>
  )
}

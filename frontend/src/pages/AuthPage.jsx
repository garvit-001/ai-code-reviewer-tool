import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import LoginForm from '../components/LoginForm'
import RegisterForm from '../components/RegisterForm'
import { useAuthContext } from '../context/AuthContext'

export default function AuthPage() {
  const { token } = useAuthContext()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [tab, setTab] = useState('login')

  const sessionExpired = params.get('session_expired') === '1'

  // Redirect authenticated users to the app
  useEffect(() => {
    if (token) navigate('/app', { replace: true })
  }, [token, navigate])

  return (
    <div className="min-h-full flex flex-col items-center justify-center bg-gray-950 px-4 py-12">
      {/* Branding */}
      <div className="mb-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-1">
          <span className="text-3xl" aria-hidden>⚡</span>
          <h1 className="text-3xl font-bold text-white tracking-tight">AI Code Reviewer</h1>
        </div>
        <p className="text-gray-500 text-sm">
          Powered by OpenLLMs &middot; Built for developers
        </p>
      </div>

      {/* Session-expired banner */}
      {sessionExpired && (
        <div className="w-full max-w-md mb-4 px-4 py-2.5 bg-yellow-900/30 border border-yellow-700/60 rounded-lg text-yellow-300 text-sm">
          Your session expired. Please sign in again.
        </div>
      )}

      {/* Auth card */}
      <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Tab switcher */}
        <div className="flex border-b border-gray-800">
          {[
            { key: 'login', label: 'Sign In' },
            { key: 'register', label: 'Create Account' },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                tab === key
                  ? 'text-blue-400 border-b-2 border-blue-500 bg-gray-900'
                  : 'text-gray-500 hover:text-gray-300 bg-gray-950/60'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {tab === 'login' ? <LoginForm /> : <RegisterForm />}
        </div>
      </div>

      {/* Demo hint */}
      <p className="mt-6 text-xs text-gray-700 text-center">
        Demo app — do not store sensitive credentials.
      </p>
    </div>
  )
}

import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'

/**
 * Wraps protected routes. Shows a spinner while auth is being validated,
 * then either renders the route or redirects to the login page.
 */
export default function ProtectedRoute() {
  const { token, loading } = useAuthContext()

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-gray-950">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return token ? <Outlet /> : <Navigate to="/" replace />
}

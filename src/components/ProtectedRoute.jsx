import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, roles, featureKey, allowManager = false }) {
  const { user, loading, hasPermission } = useAuth()

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (roles && roles.length > 0 && !roles.includes(user.user_type)) {
    return <Navigate to="/" replace />
  }

  if (featureKey && !hasPermission(featureKey, allowManager)) {
    return <Navigate to="/" replace />
  }

  return children
}

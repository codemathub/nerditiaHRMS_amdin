import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../api/client'

const AuthContext = createContext(null)

export const ROLES = {
  MASTER_ADMIN: 1,
  MANAGER: 2,
  HR: 3,
  TEAM_LEADER: 4,
  EXECUTIVE: 5,
  GRAPHIC_EXEC: 6,
  SOCIAL_EXEC: 7,
}

export const ROLE_LABELS = {
  1: 'Master Admin',
  2: 'Manager',
  3: 'HR',
  4: 'Team Leader',
  5: 'Employee',
  6: 'Graphic Executive',
  7: 'Social Media Executive',
}

export const CREATION_ROLES = {
  1: 'Admin',
  3: 'HR',
  5: 'Employee',
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me')
      setUser(res.data)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = async (login_user_name, password) => {
    const res = await api.post('/auth/login', { login_user_name, password })
    setUser(res.data.user)
    return res.data.user
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      setUser(null)
    }
  }

  const hasPermission = (key, allowManager = false) => {
    const role = Number(user?.user_type)
    if (role === ROLES.MASTER_ADMIN) return true
    if (allowManager && role === ROLES.MANAGER) return true
    if (role === ROLES.HR) return Boolean(user?.hr_permissions?.[key])
    return false
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser, hasPermission }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

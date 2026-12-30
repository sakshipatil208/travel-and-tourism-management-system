import React, { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/client'
import type { User, UserRole } from '../types'

interface AuthCtx {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (payload: Record<string, string>) => Promise<{ pendingApproval: boolean; message?: string; user: User }>
  logout: () => Promise<void>
  roleHome: (role?: UserRole) => string
}

const AuthContext = createContext<AuthCtx>({
  user: null,
  loading: true,
  login: async () => { throw new Error('Not mounted') },
  register: async () => { throw new Error('Not mounted') },
  logout: async () => {},
  roleHome: () => '/',
})

export function roleHomePath(role?: UserRole | string): string {
  switch (role) {
    case 'ROLE_SUPER_ADMIN': return '/admin'
    case 'ROLE_AGENCY': return '/agency'
    case 'ROLE_HOTEL_PROVIDER': return '/hotel'
    case 'ROLE_TOUR_OPERATOR': return '/operator'
    case 'ROLE_GOVERNMENT': return '/government'
    default: return '/customer'
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('vq_user')
      return saved ? JSON.parse(saved) : null
    } catch { return null }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('vq_access_token')
    if (!token) { setLoading(false); return }
    api.get<User>('/auth/me')
      .then((res) => {
        setUser(res.data)
        localStorage.setItem('vq_user', JSON.stringify(res.data))
      })
      .catch(() => {
        localStorage.removeItem('vq_access_token')
        localStorage.removeItem('vq_refresh_token')
        localStorage.removeItem('vq_user')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem('vq_access_token', data.accessToken)
    localStorage.setItem('vq_refresh_token', data.refreshToken)
    localStorage.setItem('vq_user', JSON.stringify(data.user))
    setUser(data.user)
    return data.user as User
  }

  const register = async (payload: Record<string, string>) => {
    const { data } = await api.post('/auth/register', payload)
    if (!data.pendingApproval && data.accessToken) {
      localStorage.setItem('vq_access_token', data.accessToken)
      localStorage.setItem('vq_refresh_token', data.refreshToken)
      localStorage.setItem('vq_user', JSON.stringify(data.user))
      setUser(data.user)
    }
    return data
  }

  const logout = async () => {
    const refreshToken = localStorage.getItem('vq_refresh_token')
    try { await api.post('/auth/logout', { refreshToken }) } catch {}
    localStorage.removeItem('vq_access_token')
    localStorage.removeItem('vq_refresh_token')
    localStorage.removeItem('vq_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, roleHome: roleHomePath }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

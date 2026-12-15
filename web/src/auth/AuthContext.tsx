import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../api'
import { tokenStore } from '../api/client'
import type { Usuario } from '../types'

interface AuthState {
  user: Usuario | null
  loading: boolean
  expired: boolean
  login: (empresa: string, usuario: string, password: string) => Promise<void>
  logout: () => void
}

const Ctx = createContext<AuthState>(null!)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null)
  const [loading, setLoading] = useState(!!tokenStore.get())
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    if (!tokenStore.get()) return
    api
      .me()
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      setExpired(true)
    }
    window.addEventListener('session-expired', onExpired)
    return () => window.removeEventListener('session-expired', onExpired)
  }, [])

  const login = useCallback(async (empresa: string, usuario: string, password: string) => {
    const res = await api.login({ empresa, usuario, password })
    tokenStore.set(res.token)
    localStorage.setItem('gre_empresa', empresa)
    setExpired(false)
    setUser(res.user)
  }, [])

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  return <Ctx.Provider value={{ user, loading, expired, login, logout }}>{children}</Ctx.Provider>
}

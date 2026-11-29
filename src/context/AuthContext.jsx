import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { api, onUnauthorized, tokenStore } from "../lib/api"

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const qc = useQueryClient()
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(() => !tokenStore.get())

  const applySession = useCallback((data) => {
    if (data?.token) tokenStore.set(data.token)
    if (data?.user) setUser(data.user)
  }, [])

  const logout = useCallback(() => {
    tokenStore.set(null)
    setUser(null)
    qc.removeQueries({ queryKey: ["me"] })
    qc.removeQueries({ queryKey: ["admin"] })
    qc.removeQueries({ queryKey: ["orders"] })
  }, [qc])

  // Restore session on load
  useEffect(() => {
    if (!tokenStore.get()) return
    let alive = true
    api("/auth/me")
      .then((d) => alive && setUser(d.user))
      .catch((err) => {
        if (err.status === 401) tokenStore.set(null)
      })
      .finally(() => alive && setReady(true))
    return () => { alive = false }
  }, [])

  useEffect(() => onUnauthorized(logout), [logout])

  const value = useMemo(
    () => ({
      user,
      ready,
      isStaff: user?.role === "admin" || user?.role === "staff",
      isAdmin: user?.role === "admin",
      async login(email, password) {
        const d = await api("/auth/login", { method: "POST", body: { email, password } })
        applySession(d)
        return d.user
      },
      async register(body) {
        const d = await api("/auth/register", { method: "POST", body })
        applySession(d)
        return d.user
      },
      applySession,
      setUser,
      logout,
    }),
    [user, ready, applySession, logout]
  )

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)

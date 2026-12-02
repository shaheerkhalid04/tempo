import { createContext, useContext, useEffect, useState } from 'react'
import { api } from './api.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  // On first load, ask the server whether the cookie is still valid.
  useEffect(() => {
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false))

    const onLoggedOut = () => setUser(null)
    window.addEventListener('tempo:logged-out', onLoggedOut)
    return () => window.removeEventListener('tempo:logged-out', onLoggedOut)
  }, [])

  async function login(form) {
    const data = await api('/auth/login', { method: 'POST', body: form })
    setUser(data.user)
  }

  async function signup(form) {
    const data = await api('/auth/signup', { method: 'POST', body: form })
    setUser(data.user)
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, setUser, checking, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

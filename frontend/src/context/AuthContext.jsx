import { useCallback, useEffect, useMemo, useState } from 'react'

import { fetchCurrentUser, loginUser, registerUser } from '../api/auth'
import { setUnauthorizedHandler } from '../api/axios'
import { clearStoredToken, getStoredToken, setStoredToken } from '../utils/authStorage'
import { AuthContext } from './authContextInstance'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()))

  const clearAuthSession = useCallback(() => {
    clearStoredToken()
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(clearAuthSession)
    return () => setUnauthorizedHandler(null)
  }, [clearAuthSession])

  useEffect(() => {
    const storedToken = getStoredToken()
    if (!storedToken) {
      return undefined
    }

    let cancelled = false

    async function restoreSession() {
      try {
        const currentUser = await fetchCurrentUser()
        if (!cancelled) {
          setToken(storedToken)
          setUser(currentUser)
        }
      } catch (error) {
        if (!cancelled) {
          if (error?.response?.status === 401) {
            clearAuthSession()
          } else {
            setUser(null)
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    restoreSession()

    return () => {
      cancelled = true
    }
  }, [clearAuthSession])

  const login = useCallback(
    async ({ email, password }) => {
      const tokenData = await loginUser({ email, password })
      const accessToken = tokenData?.access_token
      if (!accessToken) {
        throw new Error('Authentication server did not return an access token.')
      }

      setStoredToken(accessToken)
      setToken(accessToken)

      try {
        const profile = await fetchCurrentUser()
        setUser(profile)
        return profile
      } catch (error) {
        clearAuthSession()
        throw error
      }
    },
    [clearAuthSession],
  )

  const register = useCallback(async ({ username, email, password }) => {
    return registerUser({ username, email, password })
  }, [])

  const logout = useCallback(() => {
    clearAuthSession()
  }, [clearAuthSession])

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
    }),
    [user, token, isLoading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

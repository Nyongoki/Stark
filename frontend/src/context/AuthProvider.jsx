import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  apiRequest,
  clearTokens,
  getAccessToken,
  getErrorMessage,
  getRefreshToken,
  saveTokens,
} from '../api/client.js'
import { AuthContext } from './authContext.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading')
  const [sessionError, setSessionError] = useState('')

  useEffect(() => {
    let active = true

    const handleExpiredSession = () => {
      if (active) {
        setUser(null)
        setStatus('ready')
      }
    }

    window.addEventListener('stark:auth-expired', handleExpiredSession)

    async function restoreSession() {
      if (!getAccessToken() && !getRefreshToken()) {
        setStatus('ready')
        return
      }

      try {
        const profile = await apiRequest('/auth/me/')
        if (active) {
          setUser(profile)
        }
      } catch (error) {
        if (active) {
          setUser(null)
          setSessionError(getErrorMessage(error))
        }
      } finally {
        if (active) {
          setStatus('ready')
        }
      }
    }

    restoreSession()

    return () => {
      active = false
      window.removeEventListener('stark:auth-expired', handleExpiredSession)
    }
  }, [])

  const login = useCallback(async (email, password) => {
    setSessionError('')
    const tokens = await apiRequest('/auth/token/', {
      method: 'POST',
      body: { email, password },
      auth: false,
    })

    saveTokens(tokens)
    try {
      const profile = await apiRequest('/auth/me/')
      setUser(profile)
      setStatus('ready')
      return profile
    } catch (error) {
      clearTokens()
      throw error
    }
  }, [])

  const register = useCallback((details) => {
    return apiRequest('/auth/register/', {
      method: 'POST',
      body: details,
      auth: false,
    })
  }, [])

  const logout = useCallback(async () => {
    const refresh = getRefreshToken()
    try {
      if (refresh) {
        await apiRequest('/auth/token/blacklist/', {
          method: 'POST',
          body: { refresh },
          auth: false,
        })
      }
    } finally {
      clearTokens()
      setUser(null)
      setStatus('ready')
    }
  }, [])

  const clearSessionError = useCallback(() => setSessionError(''), [])

  const value = useMemo(
    () => ({
      user,
      status,
      sessionError,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      clearSessionError,
    }),
    [user, status, sessionError, login, register, logout, clearSessionError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

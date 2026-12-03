const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
).replace(/\/$/, '')

const ACCESS_TOKEN_KEY = 'stark.accessToken'
const REFRESH_TOKEN_KEY = 'stark.refreshToken'
let refreshRequest

export class ApiError extends Error {
  constructor(status, data) {
    super(getResponseMessage(data) || 'The request could not be completed.')
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

function getResponseMessage(data) {
  if (typeof data === 'string') {
    return data
  }

  if (typeof data?.detail === 'string') {
    return data.detail
  }

  if (typeof data?.non_field_errors?.[0] === 'string') {
    return data.non_field_errors[0]
  }

  return ''
}

async function readResponse(response) {
  if (response.status === 204) {
    return null
  }

  const responseText = await response.text()
  if (!responseText) {
    return null
  }

  try {
    return JSON.parse(responseText)
  } catch {
    return responseText
  }
}

function notifyAuthenticationExpired() {
  window.dispatchEvent(new Event('stark:auth-expired'))
}

export function getAccessToken() {
  return sessionStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken() {
  return sessionStorage.getItem(REFRESH_TOKEN_KEY)
}

export function saveTokens(tokens) {
  if (!tokens?.access || !tokens?.refresh) {
    throw new Error('The authentication response did not include both tokens.')
  }

  sessionStorage.setItem(ACCESS_TOKEN_KEY, tokens.access)
  sessionStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh)
}

export function clearTokens() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_TOKEN_KEY)
}

async function refreshAccessToken() {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      const refresh = getRefreshToken()
      if (!refresh) {
        throw new ApiError(401, {
          detail: 'Your session has expired. Please sign in again.',
        })
      }

      const response = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      })
      const data = await readResponse(response)

      if (!response.ok) {
        clearTokens()
        if (response.status === 401) {
          notifyAuthenticationExpired()
        }
        throw new ApiError(response.status, data)
      }

      saveTokens({
        access: data.access,
        refresh: data.refresh || refresh,
      })
    })().finally(() => {
      refreshRequest = undefined
    })
  }

  return refreshRequest
}

async function sendRequest(path, options, retried = false) {
  const { auth = true, body, headers: suppliedHeaders, ...fetchOptions } = options
  const headers = new Headers(suppliedHeaders)
  const accessToken = auth ? getAccessToken() : null

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...fetchOptions,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await readResponse(response)

  if (response.status === 401 && auth && !retried) {
    if (getRefreshToken()) {
      await refreshAccessToken()
      return sendRequest(path, options, true)
    }

    clearTokens()
    notifyAuthenticationExpired()
  }

  if (!response.ok) {
    throw new ApiError(response.status, data)
  }

  return data
}

export function apiRequest(path, options = {}) {
  return sendRequest(path, options)
}

export function getErrorMessage(error) {
  if (error instanceof ApiError) {
    return error.message
  }
  if (error instanceof TypeError) {
    return 'Unable to reach the server. Check your connection and try again.'
  }
  return error?.message || 'Something went wrong. Please try again.'
}

export function getFieldError(errors, fieldName) {
  const value = errors?.[fieldName]
  if (Array.isArray(value)) {
    return value.join(' ')
  }
  return typeof value === 'string' ? value : ''
}

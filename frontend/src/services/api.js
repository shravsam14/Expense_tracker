import axios from 'axios'

const TOKEN_KEY = 'expensetracker_token'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token, rememberMe = false) {
  clearStoredToken()
  if (!token) return
  if (rememberMe) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    sessionStorage.setItem(TOKEN_KEY, token)
  }
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

let unauthorizedHandler = null

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

const RAW_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim()

function resolveApiBaseUrl() {
  if (RAW_API_BASE_URL) {
    const cleaned = RAW_API_BASE_URL.replace(/\/+$/, '')
    return /\/api$/i.test(cleaned) ? cleaned : `${cleaned}/api`
  }

  if (import.meta.env.PROD) {
    console.error(
      '[ExpenseTracker] VITE_API_BASE_URL is not configured for production build.',
    )
  }

  // Local Vite development proxies /api to http://localhost:8080 via vite.config.js
  return '/api'
}

export const API_BASE_URL = resolveApiBaseUrl()

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
]

function isPublicAuthRequest(url = '') {
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path))
}

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken()
    if (token && !isPublicAuthRequest(config.url || '')) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const requestUrl = error.config?.url || ''

    if (status === 401 && !isPublicAuthRequest(requestUrl)) {
      clearStoredToken()
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler()
      }
    }
    return Promise.reject(error)
  },
)

export function extractApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (data && typeof data === 'object') {
    return {
      message: data.message || fallbackMessage,
      validationErrors: data.validationErrors || {},
      status: error.response.status,
    }
  }
  if (error?.request && !error?.response) {
    return {
      message: 'Unable to reach the server. Please verify the backend is running.',
      validationErrors: {},
      status: 0,
    }
  }
  return {
    message: error?.message || fallbackMessage,
    validationErrors: {},
    status: 0,
  }
}

export default api

import axios from 'axios'
import { API_BASE_URL, validateApiConfiguration } from '../config/env'
import { clearStoredToken, getStoredToken } from './tokenStorage'

let unauthorizedHandler = null
let activeMemoryToken = null

export function setMemoryToken(token) {
  activeMemoryToken = token || null
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null
    }
  }
}

const api = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
})

function normalizeEndpointPath(baseUrl, requestUrl) {
  const raw = String(requestUrl || '').trim()
  if (!raw || /^https?:\/\//i.test(raw)) return raw
  let path = raw.startsWith('/') ? raw : `/${raw}`
  if (/\/api$/i.test(baseUrl) && /^\/api(\/|$)/i.test(path)) {
    path = path.replace(/^\/api/i, '') || '/'
  }
  return path
}

api.interceptors.request.use(
  async (config) => {
    const configCheck = validateApiConfiguration()
    if (!configCheck.ok) {
      return Promise.reject(new Error(configCheck.reason))
    }
    config.baseURL = configCheck.baseUrl
    config.url = normalizeEndpointPath(configCheck.baseUrl, config.url)

    const token = activeMemoryToken || (await getStoredToken())
    if (token) {
      if (typeof config.headers?.set === 'function') {
        config.headers.set('Authorization', `Bearer ${token}`)
      } else {
        config.headers = {
          ...(config.headers || {}),
          Authorization: `Bearer ${token}`,
        }
      }
    }
    return config
  },
  (error) => Promise.reject(error),
)

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status
    const requestUrl = String(error?.config?.url || '')
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register')

    if (status === 401 && !isAuthEndpoint) {
      activeMemoryToken = null
      await clearStoredToken()
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler('Your session expired. Please sign in again.')
      }
    }
    return Promise.reject(error)
  },
)

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const status = error?.response?.status
  const payload = error?.response?.data

  if (payload && typeof payload === 'object') {
    const validationErrors =
      payload.validationErrors && typeof payload.validationErrors === 'object'
        ? payload.validationErrors
        : {}
    const default401Message =
      status === 401
        ? 'Your session has expired or credentials are invalid. Please sign in again.'
        : fallback
    return {
      status,
      message: payload.message || default401Message,
      validationErrors,
    }
  }

  if (status === 401) {
    return {
      status: 401,
      message: 'Authentication failed or your session has expired. Please sign in again.',
      validationErrors: {},
    }
  }

  if (error?.code === 'ECONNABORTED') {
    return {
      status: 0,
      message: `Request timed out connecting to ${API_BASE_URL || 'configured backend'}. Verify your Spring Boot server is running on port 8080.`,
      validationErrors: {},
    }
  }

  if (!error?.response) {
    const rawMessage = String(error?.message || '')
    if (
      error?.code === 'ERR_NETWORK' ||
      rawMessage.includes('Network Error') ||
      rawMessage.includes('ECONNREFUSED')
    ) {
      return {
        status: 0,
        message: `Cannot reach server at ${API_BASE_URL || 'configured backend'}. Ensure your phone and PC share the same network, Spring Boot is running on port 8080, and Windows Firewall allows port 8080.`,
        validationErrors: {},
      }
    }
    if (rawMessage) {
      return {
        status: 0,
        message: rawMessage,
        validationErrors: {},
      }
    }
  }

  return {
    status: status || 0,
    message: fallback,
    validationErrors: {},
  }
}

export default api

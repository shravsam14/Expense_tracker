const RAW_API_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || '').trim()
const APP_ENV = (process.env.EXPO_PUBLIC_ENV || (__DEV__ ? 'development' : 'production')).trim()

const PRODUCTION_FALLBACK_URL = 'https://api.expensetracker.app/api'

function normalizeBaseUrl(rawUrl) {
  if (!rawUrl) {
    return APP_ENV === 'production' ? PRODUCTION_FALLBACK_URL : ''
  }
  return rawUrl.replace(/\/+$/, '')
}

export const API_BASE_URL = normalizeBaseUrl(RAW_API_URL)
export const MOBILE_ENV = APP_ENV

export function isLocalhostUrl(url = API_BASE_URL) {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url || '')
}

export function validateApiConfiguration() {
  if (!API_BASE_URL) {
    return {
      ok: false,
      reason:
        'EXPO_PUBLIC_API_BASE_URL is not configured in mobile/.env. Set your machine LAN or hotspot IP (e.g., http://<LAN-IP>:8080/api).',
    }
  }
  if (isLocalhostUrl(API_BASE_URL)) {
    return {
      ok: false,
      reason:
        'EXPO_PUBLIC_API_BASE_URL must not point to localhost or 127.0.0.1 on mobile devices. Use your LAN IPv4 address or HTTPS backend URL.',
    }
  }
  return { ok: true, baseUrl: API_BASE_URL }
}

/**
 * Resolves a server-relative photo path (e.g., /api/settings/profile/photo?v=...)
 * against the configured Spring Boot origin without duplicating /api.
 */
export function resolveBackendAssetUrl(relativePath) {
  if (!relativePath || !API_BASE_URL) return ''
  if (/^https?:\/\//i.test(relativePath)) return relativePath
  const origin = API_BASE_URL.replace(/\/api$/i, '')
  const normalizedPath = relativePath.startsWith('/') ? relativePath : `/${relativePath}`
  return `${origin}${normalizedPath}`
}

import api from './api'

export async function loginUser({ email, password, rememberMe }) {
  const { data } = await api.post('/auth/login', {
    email,
    password,
    rememberMe,
  })
  return data
}

export async function registerUser({ fullName, email, password }) {
  const { data } = await api.post('/auth/register', {
    fullName,
    email,
    password,
  })
  return data
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me')
  return data
}

export async function requestPasswordReset(email) {
  const { data } = await api.post('/auth/forgot-password', { email })
  return data
}

export async function validateResetToken(token) {
  const { data } = await api.get('/auth/reset-password/validate', {
    params: { token },
  })
  return data
}

export async function confirmPasswordReset({ token, newPassword, confirmPassword }) {
  const { data } = await api.post('/auth/reset-password', {
    token,
    newPassword,
    confirmPassword,
  })
  return data
}

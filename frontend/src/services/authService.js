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

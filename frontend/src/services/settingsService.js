import api from './api'

export async function fetchSettings() {
  const { data } = await api.get('/settings')
  return data
}

export async function updateSettings(payload) {
  const { data } = await api.put('/settings', payload)
  return data
}

export async function fetchProfile() {
  const { data } = await api.get('/settings/profile')
  return data
}

export async function updateProfile(payload) {
  const { data } = await api.put('/settings/profile', payload)
  return data
}

export async function uploadProfilePhoto(file) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post('/settings/profile/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function fetchProfilePhotoBlobUrl() {
  const response = await api.get('/settings/profile/photo', {
    responseType: 'blob',
  })
  return URL.createObjectURL(response.data)
}

export async function deleteProfilePhoto() {
  const { data } = await api.delete('/settings/profile/photo')
  return data
}

export async function changePassword(payload) {
  const { data } = await api.put('/settings/password', payload)
  return data
}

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

export async function uploadProfilePhoto(asset) {
  const uri = asset?.uri
  if (!uri) {
    throw new Error('No image selected.')
  }

  const rawName = asset.fileName || uri.split('/').pop() || 'profile-photo.jpg'
  const lower = rawName.toLowerCase()
  const mimeType =
    asset.mimeType || (lower.endsWith('.png') ? 'image/png' : 'image/jpeg')

  const formData = new FormData()
  formData.append('file', {
    uri,
    name: rawName,
    type: mimeType,
  })

  const { data } = await api.post('/settings/profile/photo', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return data
}

export async function deleteProfilePhoto() {
  const { data } = await api.delete('/settings/profile/photo')
  return data
}

export async function changePassword(payload) {
  const { data } = await api.put('/settings/password', payload)
  return data
}

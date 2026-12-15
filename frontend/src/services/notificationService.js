import api from './api'

export async function fetchNotifications() {
  const { data } = await api.get('/notifications')
  return data
}

export async function fetchUnreadNotifications() {
  const { data } = await api.get('/notifications/unread')
  return data
}

export async function markNotificationRead(id) {
  const { data } = await api.patch(`/notifications/${id}/read`)
  return data
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch('/notifications/read-all')
  return data
}

export async function deleteNotification(id) {
  await api.delete(`/notifications/${id}`)
}

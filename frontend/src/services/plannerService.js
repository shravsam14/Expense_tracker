import api from './api'

export async function fetchPlannedTransactions(filters = {}) {
  const params = {}
  if (filters.startDate) params.startDate = filters.startDate
  if (filters.endDate) params.endDate = filters.endDate
  if (filters.type) params.type = filters.type
  if (filters.status) params.status = filters.status
  const { data } = await api.get('/planner', { params })
  return data
}

export async function createPlannedTransaction(payload) {
  const { data } = await api.post('/planner', payload)
  return data
}

export async function updatePlannedTransaction(id, payload) {
  const { data } = await api.put(`/planner/${id}`, payload)
  return data
}

export async function updatePlannedStatus(id, status = 'COMPLETED') {
  const { data } = await api.patch(`/planner/${id}/complete`, { status })
  return data
}

export async function deletePlannedTransaction(id) {
  await api.delete(`/planner/${id}`)
}

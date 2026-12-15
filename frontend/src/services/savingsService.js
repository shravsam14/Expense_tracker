import api from './api'

export async function fetchSavingsGoals() {
  const { data } = await api.get('/savings')
  return data
}

export async function createSavingsGoal(payload) {
  const { data } = await api.post('/savings', payload)
  return data
}

export async function updateSavingsGoal(id, payload) {
  const { data } = await api.put(`/savings/${id}`, payload)
  return data
}

export async function deleteSavingsGoal(id) {
  await api.delete(`/savings/${id}`)
}

export async function recordSavingsTransaction(goalId, payload) {
  const { data } = await api.post(`/savings/${goalId}/transactions`, payload)
  return data
}

export async function fetchSavingsTransactions(goalId) {
  const { data } = await api.get(`/savings/${goalId}/transactions`)
  return data
}

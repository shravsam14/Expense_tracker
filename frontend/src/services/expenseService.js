import api from './api'

function cleanParams(filters = {}) {
  const params = {}
  if (filters.category) params.category = filters.category
  if (filters.paymentMethod) params.paymentMethod = filters.paymentMethod
  if (filters.startDate) params.startDate = filters.startDate
  if (filters.endDate) params.endDate = filters.endDate
  if (filters.search?.trim()) params.search = filters.search.trim()
  if (filters.sortBy) params.sortBy = filters.sortBy
  if (filters.sortDir) params.sortDir = filters.sortDir
  return params
}

export async function fetchExpenses(filters = {}) {
  const { data } = await api.get('/expenses', {
    params: cleanParams(filters),
  })
  return data
}

export async function createExpense(payload) {
  const { data } = await api.post('/expenses', payload)
  return data
}

export async function updateExpense(id, payload) {
  const { data } = await api.put(`/expenses/${id}`, payload)
  return data
}

export async function deleteExpense(id) {
  await api.delete(`/expenses/${id}`)
}

import api from './api'

function cleanParams(filters = {}) {
  const params = {}
  if (filters.category) params.category = filters.category
  if (filters.startDate) params.startDate = filters.startDate
  if (filters.endDate) params.endDate = filters.endDate
  if (filters.search?.trim()) params.search = filters.search.trim()
  if (filters.sortBy) params.sortBy = filters.sortBy
  if (filters.sortDir) params.sortDir = filters.sortDir
  return params
}

export async function fetchIncomes(filters = {}) {
  const { data } = await api.get('/incomes', {
    params: cleanParams(filters),
  })
  return data
}

export async function createIncome(payload) {
  const { data } = await api.post('/incomes', payload)
  return data
}

export async function updateIncome(id, payload) {
  const { data } = await api.put(`/incomes/${id}`, payload)
  return data
}

export async function deleteIncome(id) {
  await api.delete(`/incomes/${id}`)
}

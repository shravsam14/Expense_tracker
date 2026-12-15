import api from './api'

function cleanParams(params = {}) {
  const query = {}
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query[key] = typeof value === 'string' ? value.trim() : value
    }
  })
  return query
}

// --- Expense Endpoints (/api/expenses) ---

export async function listExpenses(filters = {}) {
  const { data } = await api.get('/expenses', { params: cleanParams(filters) })
  return data
}

export async function getExpenseById(id) {
  const { data } = await api.get(`/expenses/${id}`)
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

// --- Income Endpoints (/api/incomes) ---

export async function listIncomes(filters = {}) {
  const { data } = await api.get('/incomes', { params: cleanParams(filters) })
  return data
}

export async function getIncomeById(id) {
  const { data } = await api.get(`/incomes/${id}`)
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

// --- Optional Family Member Suggestions (graceful fallback if user has no family) ---

export async function fetchFamilyMemberNames() {
  try {
    const { data: families } = await api.get('/family')
    if (!Array.isArray(families) || families.length === 0) {
      return { hasFamily: false, names: [] }
    }
    const memberLists = await Promise.all(
      families.map((fam) =>
        api
          .get(`/family/${fam.id}/members`)
          .then((res) => (Array.isArray(res.data) ? res.data : []))
          .catch(() => []),
      ),
    )
    const seen = new Set()
    const names = []
    memberLists.flat().forEach((member) => {
      const label = (member.displayName || member.fullName || '').trim()
      if (label && !seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase())
        names.push(label)
      }
    })
    return { hasFamily: true, names }
  } catch {
    return { hasFamily: false, names: [] }
  }
}

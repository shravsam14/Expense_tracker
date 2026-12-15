import api from './api'

export async function fetchLoans() {
  const { data } = await api.get('/loans')
  return data
}

export async function createLoan(payload) {
  const { data } = await api.post('/loans', payload)
  return data
}

export async function updateLoan(id, payload) {
  const { data } = await api.put(`/loans/${id}`, payload)
  return data
}

export async function deleteLoan(id) {
  await api.delete(`/loans/${id}`)
}

export async function recordEmiPayment(loanId, payload) {
  const { data } = await api.post(`/loans/${loanId}/payments`, payload)
  return data
}

export async function fetchEmiPayments(loanId) {
  const { data } = await api.get(`/loans/${loanId}/payments`)
  return data
}

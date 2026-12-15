import api from './api'

export async function fetchDashboardOverview() {
  const { data } = await api.get('/dashboard/overview')
  return data
}

export async function fetchRecentTransactions() {
  const { data } = await api.get('/dashboard/recent-transactions')
  return data
}

export async function fetchUpcomingPayments() {
  const { data } = await api.get('/dashboard/upcoming-payments')
  return data
}

export async function fetchSavingsProgress() {
  const { data } = await api.get('/dashboard/savings-progress')
  return data
}

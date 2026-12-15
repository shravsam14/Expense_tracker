import api from './api'
import { fetchBudgets } from './budgetService'

export async function fetchDashboardOverview() {
  const { data } = await api.get('/dashboard/overview')
  return data
}

export async function fetchWeeklySpending() {
  const { data } = await api.get('/dashboard/weekly-spending')
  return data
}

export async function fetchCategoryBreakdown() {
  const { data } = await api.get('/dashboard/category-breakdown')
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

export async function fetchDashboardAll() {
  const [overview, weekly, categories, recent, upcoming, savings, budgets] =
    await Promise.all([
      fetchDashboardOverview(),
      fetchWeeklySpending(),
      fetchCategoryBreakdown(),
      fetchRecentTransactions(),
      fetchUpcomingPayments(),
      fetchSavingsProgress(),
      fetchBudgets(),
    ])
  return { overview, weekly, categories, recent, upcoming, savings, budgets }
}

import api from './api'

function buildQueryParams({ period, startDate, endDate, months, familyId, reportType } = {}) {
  const params = {}
  if (period) params.period = period
  if (startDate) params.startDate = startDate
  if (endDate) params.endDate = endDate
  if (months) params.months = months
  if (familyId) params.familyId = familyId
  if (reportType) params.reportType = reportType
  return params
}

export async function fetchAnalyticsSummary(filters) {
  const { data } = await api.get('/analytics/summary', { params: buildQueryParams(filters) })
  return data
}

export async function fetchIncomeVsExpenses(filters) {
  const { data } = await api.get('/analytics/income-vs-expenses', {
    params: buildQueryParams(filters),
  })
  return data
}

export async function fetchCategorySpending(filters) {
  const { data } = await api.get('/analytics/category-spending', {
    params: buildQueryParams(filters),
  })
  return data
}

export async function fetchMonthlyTrends(months = 6) {
  const { data } = await api.get('/analytics/monthly-trends', {
    params: buildQueryParams({ months }),
  })
  return data
}

export async function fetchSavingsTrends() {
  const { data } = await api.get('/analytics/savings-trends')
  return data
}

export async function fetchMemberComparison(familyId) {
  const { data } = await api.get('/analytics/member-comparison', {
    params: buildQueryParams({ familyId }),
  })
  return data
}

export async function fetchCustomRangeReport(filters) {
  const { data } = await api.get('/analytics/custom-range', {
    params: buildQueryParams(filters),
  })
  return data
}

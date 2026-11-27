
import API from './api'

// Get Dashboard Summary
export const getDashboardSummary = () =>
  API.get('/api/v1/dashboard/summary').then((res) => res.data)

// Get Dashboard Trends
export const getDashboardTrends = (days = 7) =>
  API.get('/api/v1/dashboard/trends', {
    params: { days },
  }).then((res) => res.data)

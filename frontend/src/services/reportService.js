
import API from './api'

// Get all reports of logged-in user
export const getReports = (category = '') => {
  return API.get('/api/v1/reports', {
    params: category ? { category } : {},
  }).then((res) => res.data)
}

// Get report details
export const getReportDetails = (reportId) => {
  return API.get(`/api/v1/reports/${reportId}`).then((res) => res.data)
}

// Delete report
export const deleteReport = (reportId) => {
  return API.delete(`/api/v1/reports/${reportId}`).then((res) => res.data)
}

// Export report as CSV or PDF
export const exportReport = (reportId, format) => {
  const supportedFormats = ['csv', 'pdf']

  if (!supportedFormats.includes(format?.toLowerCase())) {
    throw new Error('Unsupported export format')
  }

  return API.get(
    `/api/v1/reports/${reportId}/export/${format.toLowerCase()}`,
    {
      responseType: 'blob',
    }
  ).then((res) => res.data)
}



// import API from './api'

// export const getReports = (category = '') => {
//   return API.get('/api/v1/reports', {
//     params: category ? { category } : {},
//   }).then((res) => res.data)
// }

// export const getReportDetails = (reportId) => {
//   return API.get(`/api/v1/reports/${reportId}`).then((res) => res.data)
// }

// export const deleteReport = (reportId) => {
//   return API.delete(`/api/v1/reports/${reportId}`).then((res) => res.data)
// }

// export const exportReport = (reportId, format) => {
//   return API.get(`/api/v1/reports/${reportId}/export`, {
//     params: { format },
//     responseType: 'blob',
//   }).then((res) => res.data)
// }
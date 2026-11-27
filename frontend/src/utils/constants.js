

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '')

export const ENDPOINTS = {
  bot: '/api/v1/detect/bot',
  fakeAccount: '/api/v1/detect/fake-account',
  fakeFollowers: '/api/v1/detect/fake-followers',
  fakeLikes: '/api/v1/detect/fake-likes',
  fakeEngagement: '/api/v1/detect/fake-engagement',

  // Spam Comment Detection
 // spamComment: '/api/v1/detect/spam',
 spamComment: '/api/v1/detect/spam-comment',

  coordinated: '/api/v1/detect/coordinated-activity',

  network: '/api/v1/analyze/network',
  riskScore: '/api/v1/analyze/risk-score',

  report: '/api/v1/reports/detection',
  reportsList: '/api/v1/reports',
  dashboard: '/api/v1/dashboard/summary',
  dashboardTrends: '/api/v1/dashboard/trends',

  // Notifications
  notifications: '/api/v1/notifications',
  notificationRead: (id) => `/api/v1/notifications/${id}/read`,
  notificationReadAll: '/api/v1/notifications/read-all',
  notificationDelete: (id) => `/api/v1/notifications/${id}`,

  // Authentication
  authRegister: '/api/v1/auth/register',
  authLogin: '/api/v1/auth/login',
  authMe: '/api/v1/auth/me',
  authLogout: '/api/v1/auth/logout',
  authUpdateProfile: '/api/v1/auth/update-profile',
  authChangePassword: '/api/v1/auth/change-password',
}

export const RISK_LEVELS = ['Low', 'Medium', 'High']

export const RISK_COLORS = {
  Low: '#16a37a',
  Medium: '#e6a23c',
  High: '#ef5b65',
}

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024


// export const API_BASE_URL = (
//   import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
// ).replace(/\/$/, '')

// export const ENDPOINTS = {
//   bot: '/api/v1/detect/bot',
//   fakeAccount: '/api/v1/detect/fake-account',
//   fakeFollowers: '/api/v1/detect/fake-followers',
//   fakeLikes: '/api/v1/detect/fake-likes',
//   fakeEngagement: '/api/v1/detect/fake-engagement',
//   spamComment: '/api/v1/detect/spam-comment',
//   coordinated: '/api/v1/detect/coordinated-activity',

//   network: '/api/v1/analyze/network',
//   riskScore: '/api/v1/analyze/risk-score',

//   report: '/api/v1/reports/detection',
//   reportsList: '/api/v1/reports',
//   dashboard: '/api/v1/dashboard/summary',
//   dashboardTrends: '/api/v1/dashboard/trends',

//   // Notifications
//   notifications: '/api/v1/notifications',
//   notificationRead: (id) => `/api/v1/notifications/${id}/read`,
//   notificationReadAll: '/api/v1/notifications/read-all',
//   notificationDelete: (id) => `/api/v1/notifications/${id}`,

//   authRegister: '/api/v1/auth/register',
//   authLogin: '/api/v1/auth/login',
//   authMe: '/api/v1/auth/me',
//   authLogout: '/api/v1/auth/logout',
//   authUpdateProfile: '/api/v1/auth/update-profile',
//   authChangePassword: '/api/v1/auth/change-password',
// }

// export const RISK_LEVELS = ['Low', 'Medium', 'High']

// export const RISK_COLORS = {
//   Low: '#16a37a',
//   Medium: '#e6a23c',
//   High: '#ef5b65',
// }

// export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// export const MAX_IMAGE_BYTES = 5 * 1024 * 1024




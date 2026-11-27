

import API from './api'
import { ENDPOINTS } from '../utils/constants'

const post = (url, body) => API.post(url, body).then((r) => r.data)

// 1. Bot account detection
export const detectBot = (payload) =>
  post(ENDPOINTS.bot, payload)

// 2. Fake account - profile image detection
export const detectFakeAccount = (file) => {
  const formData = new FormData()
  formData.append('file', file)

  return API.post(ENDPOINTS.fakeAccount, formData).then((r) => r.data)
}

// 3. Fake followers detection
export const detectFakeFollowers = (payload) =>
  post(ENDPOINTS.fakeFollowers, payload)

// 4. Fake likes detection
export const detectFakeLikes = (payload) =>
  post(ENDPOINTS.fakeLikes, payload)

// 5. Fake engagement detection
export const detectFakeEngagement = (payload) =>
  post(ENDPOINTS.fakeEngagement, payload)

// 6. Spam comment detection
export const detectSpamComment = (payload = {}) => {
  const comment = String(payload?.comment ?? '').trim()

  console.log('[Spam Detection] Received payload:', payload)
  console.log('[Spam Detection] Comment:', JSON.stringify(comment))

  if (!comment) {
    return Promise.reject(
      new Error('Please enter a comment before analysis.')
    )
  }

  return post(ENDPOINTS.spamComment, { comment })
}

// 7. Coordinated activity detection
export const detectCoordinatedActivity = (payload) =>
  post(ENDPOINTS.coordinated, payload)

// 8. Network analysis
export const analyzeNetwork = (connections) =>
  post(ENDPOINTS.network, { connections })

// 9. Combined risk score
export const analyzeRiskScore = (payload) =>
  post(ENDPOINTS.riskScore, payload)

// 10. Save detection report
export const createDetectionReport = (payload) =>
  post(ENDPOINTS.report, payload)

// 11. Dashboard summary
export const getDashboardSummary = () =>
  API.get(ENDPOINTS.dashboard).then((r) => r.data)



// import API from './api'
// import { ENDPOINTS } from '../utils/constants'

// const post = (url, body) => API.post(url, body).then((r) => r.data)

// // 1. Bot account detection (pretrained Random Forest)
// export const detectBot = (payload) =>
//   post(ENDPOINTS.bot, payload)

// // 2. Fake account - profile image (multipart/form-data)
// export const detectFakeAccount = (file) => {
//   const formData = new FormData()
//   formData.append('file', file)

//   return API.post(ENDPOINTS.fakeAccount, formData).then((r) => r.data)
// }

// // 3. Fake followers detection
// export const detectFakeFollowers = (payload) =>
//   post(ENDPOINTS.fakeFollowers, payload)

// // 4. Fake likes detection
// export const detectFakeLikes = (payload) =>
//   post(ENDPOINTS.fakeLikes, payload)

// // 5. Fake engagement detection
// export const detectFakeEngagement = (payload) =>
//   post(ENDPOINTS.fakeEngagement, payload)

// // 6. Spam comment detection
// // Backend expects: { "comment": "your comment text" }
// export const detectSpamComment = (payload) =>
//   post(ENDPOINTS.spamComment, {
//     comment: String(payload?.comment || '').trim(),
//   })

// // 7. Coordinated activity detection
// export const detectCoordinatedActivity = (payload) =>
//   post(ENDPOINTS.coordinated, payload)

// // 8. Network analysis (NetworkX)
// export const analyzeNetwork = (connections) =>
//   post(ENDPOINTS.network, { connections })

// // 9. Combined risk score
// export const analyzeRiskScore = (payload) =>
//   post(ENDPOINTS.riskScore, payload)

// // 10. Save a detection report
// export const createDetectionReport = (payload) =>
//   post(ENDPOINTS.report, payload)

// // 11. Dashboard summary (GET)
// export const getDashboardSummary = () =>
//   API.get(ENDPOINTS.dashboard).then((r) => r.data)



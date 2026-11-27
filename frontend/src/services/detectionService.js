import API from './api'
import { ENDPOINTS } from '../utils/constants'

const post = (url, body) => API.post(url, body).then((r) => r.data)

// 1. Bot account detection (pretrained Random Forest)
export const detectBot = (payload) => post(ENDPOINTS.bot, payload)

// 2. Fake account - profile image (multipart/form-data, field name "file")
export const detectFakeAccount = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return API.post(ENDPOINTS.fakeAccount, formData).then((r) => r.data)
}

// 3-5. Rule-based ratio estimates
export const detectFakeFollowers = (payload) => post(ENDPOINTS.fakeFollowers, payload)
export const detectFakeLikes = (payload) => post(ENDPOINTS.fakeLikes, payload)
export const detectFakeEngagement = (payload) => post(ENDPOINTS.fakeEngagement, payload)

// 6. Spam comment (pretrained model)
export const detectSpamComment = (comment) => post(ENDPOINTS.spamComment, { comment })

// 7. Coordinated activity
export const detectCoordinatedActivity = (payload) => post(ENDPOINTS.coordinated, payload)

// 8. Network analysis (NetworkX)
export const analyzeNetwork = (connections) => post(ENDPOINTS.network, { connections })

// 9. Combined risk score
export const analyzeRiskScore = (payload) => post(ENDPOINTS.riskScore, payload)

// 10. Save a detection report to PostgreSQL
export const createDetectionReport = (payload) => post(ENDPOINTS.report, payload)

// 11. Dashboard summary (GET)
export const getDashboardSummary = () => API.get(ENDPOINTS.dashboard).then((r) => r.data)
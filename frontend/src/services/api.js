
import axios from 'axios'
import { API_BASE_URL } from '../utils/constants'

const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
})

// Attach login token to every API request
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')

    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => Promise.reject(error),
)

// Handle API errors
function readableError(err) {
  if (err.code === 'ECONNABORTED') {
    return 'The request timed out. The model may still be loading - try again.'
  }

  if (!err.response) {
    return `Cannot reach the backend at ${API_BASE_URL}. Check that the server is running and CORS is enabled.`
  }

  const { status, data } = err.response
  const detail = data?.detail

  if (typeof detail === 'string') {
    return `${detail} (HTTP ${status})`
  }

  if (Array.isArray(detail)) {
    return detail
      .map((d) => `${(d.loc || []).filter((p) => p !== 'body').join('.') || 'request'}: ${d.msg}`)
      .join('; ')
  }

  return `Request failed (HTTP ${status})`
}

API.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(new Error(readableError(err))),
)

export default API






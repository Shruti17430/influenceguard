// import { API_BASE_URL, ENDPOINTS } from '../utils/constants'

// // 1. Register
// export const registerUser = async (userData) => {
//   const res = await fetch(`${API_BASE_URL}${ENDPOINTS.authRegister}`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(userData),
//   })
//   const data = await res.json()
//   if (!res.ok) throw new Error(data.detail?.[0]?.msg || data.detail || 'Registration failed')
//   return data
// }

// // 2. Login
// export const loginUser = async (email, password) => {
//   const res = await fetch(`${API_BASE_URL}${ENDPOINTS.authLogin}`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ email, password }),
//   })
//   const data = await res.json()
//   if (!res.ok) throw new Error(data.detail || 'Login failed. Check your credentials.')
//   return data
// }

// // 3. Get Me (Token verify)
// export const getCurrentUser = async (token) => {
//   const res = await fetch(`${API_BASE_URL}${ENDPOINTS.authMe}`, {
//     method: 'GET',
//     headers: { Authorization: `Bearer ${token}` },
//   })
//   const data = await res.json()
//   if (!res.ok) throw new Error('Invalid token')
//   return data
// }

// // 4. Logout
// export const logoutUser = () => {
//   localStorage.removeItem('token')
//   localStorage.removeItem('user')
// }




import { API_BASE_URL, ENDPOINTS } from '../utils/constants'

// 1. Register
export const registerUser = async (userData) => {
  const res = await fetch(`${API_BASE_URL}${ENDPOINTS.authRegister}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  })

  const data = await res.json()

  if (!res.ok) {
    throw new Error(
      data.detail?.[0]?.msg || data.detail || 'Registration failed'
    )
  }

  return data
}

// 2. Login
export const loginUser = async (email, password) => {
  const res = await fetch(`${API_BASE_URL}${ENDPOINTS.authLogin}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.detail || 'Login failed. Check your credentials.')
  }

  return data
}

// 3. Get Current User
export const getCurrentUser = async (token) => {
  const res = await fetch(`${API_BASE_URL}${ENDPOINTS.authMe}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await res.json()

  if (!res.ok) {
    throw new Error(
      typeof data.detail === 'string'
        ? data.detail
        : 'Unable to verify authentication token'
    )
  }

  return data
}

// 4. Logout
export const logoutUser = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

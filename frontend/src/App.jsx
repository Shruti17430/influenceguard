import { useState, useEffect } from 'react'
import { ResultsProvider } from './context/ResultsContext'
import { AuthProvider } from './context/AuthContext'
import MainLayout from './components/layout/MainLayout'

import Dashboard from './pages/Dashboard'
import AccountAnalysis from './pages/AccountAnalysis'
import BotDetection from './pages/BotDetection'
import FakeEngagement from './pages/FakeEngagement'
import NetworkAnalysis from './pages/NetworkAnalysis'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

import Login from './pages/Login'
import Signup from './pages/Signup'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

import './styles/theme.css'

const PAGES = {
  dashboard: Dashboard, account: AccountAnalysis, bot: BotDetection,
  engagement: FakeEngagement, network: NetworkAnalysis, reports: Reports, settings: Settings,
}

const AUTH_PAGES = {
  login: Login, signup: Signup, 'forgot-password': ForgotPassword, 'reset-password': ResetPassword,
}

const getCurrentRoute = () => {
  const hash = window.location.hash.replace(/^#\/?/, '')
  const route = hash.split('?')[0]
  const token = localStorage.getItem('token')

  if (PAGES[route] && !token) return { type: 'auth', page: 'login' }
  if (AUTH_PAGES[route] && token && (route === 'login' || route === 'signup')) return { type: 'app', page: 'dashboard' }
  if (AUTH_PAGES[route]) return { type: 'auth', page: route }
  if (PAGES[route]) return { type: 'app', page: route }

  return token ? { type: 'app', page: 'dashboard' } : { type: 'auth', page: 'login' }
}

function Shell() {
  const [route, setRoute] = useState(getCurrentRoute)

  useEffect(() => {
    const handleHashChange = () => setRoute(getCurrentRoute())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const navigate = (page) => { window.location.hash = `/${page}` }

  if (route.type === 'auth') {
    const AuthPage = AUTH_PAGES[route.page]
    return <AuthPage />
  }

  const Page = PAGES[route.page] || Dashboard
  return (
    <MainLayout active={route.page} onNavigate={navigate}>
      <Page onNavigate={navigate} />
    </MainLayout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ResultsProvider>
        <Shell />
      </ResultsProvider>
    </AuthProvider>
  )
}


// import { useState, useEffect } from 'react'
// import { ResultsProvider } from './context/ResultsContext'
// import MainLayout from './components/layout/MainLayout'

// import Dashboard from './pages/Dashboard'
// import AccountAnalysis from './pages/AccountAnalysis'
// import BotDetection from './pages/BotDetection'
// import FakeEngagement from './pages/FakeEngagement'
// import NetworkAnalysis from './pages/NetworkAnalysis'
// import Reports from './pages/Reports'
// import Settings from './pages/Settings'

// // Authentication Pages
// import Login from './pages/Login'
// import Signup from './pages/Signup'
// import ForgotPassword from './pages/ForgotPassword'
// import ResetPassword from './pages/ResetPassword'

// import './styles/theme.css'

// // Main Application Pages
// const PAGES = {
//   dashboard: Dashboard,
//   account: AccountAnalysis,
//   bot: BotDetection,
//   engagement: FakeEngagement,
//   network: NetworkAnalysis,
//   reports: Reports,
//   settings: Settings,
// }

// // Authentication Pages
// const AUTH_PAGES = {
//   login: Login,
//   signup: Signup,
//   'forgot-password': ForgotPassword,
//   'reset-password': ResetPassword,
// }

// // Get current route from URL hash
// const getCurrentRoute = () => {
//   const hash = window.location.hash.replace(/^#\/?/, '')

//   // Remove query parameters from route
//   const route = hash.split('?')[0]

//   // Authentication routes
//   if (AUTH_PAGES[route]) {
//     return {
//       type: 'auth',
//       page: route,
//     }
//   }

//   // Application routes
//   if (PAGES[route]) {
//     return {
//       type: 'app',
//       page: route,
//     }
//   }

//   // Default route: Login
//   return {
//     type: 'auth',
//     page: 'login',
//   }
// }

// function Shell() {
//   const [route, setRoute] = useState(getCurrentRoute)

//   // Listen for URL hash changes
//   useEffect(() => {
//     const handleHashChange = () => {
//       setRoute(getCurrentRoute())
//     }

//     window.addEventListener('hashchange', handleHashChange)

//     return () => {
//       window.removeEventListener('hashchange', handleHashChange)
//     }
//   }, [])

//   // Navigation function
//   const navigate = (page) => {
//     window.location.hash = `/${page}`
//   }

//   // Render Authentication Pages
//   if (route.type === 'auth') {
//     const AuthPage = AUTH_PAGES[route.page]

//     return <AuthPage />
//   }

//   // Render Main Application Pages
//   const Page = PAGES[route.page] || Dashboard

//   return (
//     <MainLayout
//       active={route.page}
//       onNavigate={navigate}
//     >
//       <Page onNavigate={navigate} />
//     </MainLayout>
//   )
// }

// function App() {
//   return (
//     <ResultsProvider>
//       <Shell />
//     </ResultsProvider>
//   )
// }

// export default App
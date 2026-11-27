




import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react'

const ResultsContext = createContext(null)

const DEFAULT_PROFILE = {
  name: 'Akanksha Shirsath',
  email: 'admin@influenceguard.ai',
  role: 'Admin',
}

// Safe localStorage loader
const loadStorage = (key, fallback = []) => {
  try {
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) : fallback
  } catch {
    return fallback
  }
}

// Load profile
const loadProfile = () => {
  try {
    return {
      ...DEFAULT_PROFILE,
      ...JSON.parse(localStorage.getItem('ig_profile') || '{}'),
    }
  } catch {
    return DEFAULT_PROFILE
  }
}

export function ResultsProvider({ children }) {

  // Load saved data when application starts
  const [latest, setLatest] = useState(() =>
    loadStorage('ig_latest', {})
  )

  const [reports, setReports] = useState(() =>
    loadStorage('ig_reports', [])
  )

  const [history, setHistory] = useState(() =>
    loadStorage('ig_history', [])
  )

  const [profile, setProfileState] = useState(loadProfile)

  // Save latest analysis
  useEffect(() => {
    try {
      localStorage.setItem('ig_latest', JSON.stringify(latest))
    } catch (error) {
      console.error('Failed to save latest results:', error)
    }
  }, [latest])

  // Save reports
  useEffect(() => {
    try {
      localStorage.setItem('ig_reports', JSON.stringify(reports))
    } catch (error) {
      console.error('Failed to save reports:', error)
    }
  }, [reports])

  // Save analysis history
  useEffect(() => {
    try {
      localStorage.setItem('ig_history', JSON.stringify(history))
    } catch (error) {
      console.error('Failed to save history:', error)
    }
  }, [history])

  // Save latest result for a particular analysis type
  const saveResult = useCallback((key, data) => {
    setLatest((previous) => ({
      ...previous,
      [key]: {
        data,
        at: new Date().toISOString(),
      },
    }))
  }, [])

  // Add report
  const addReport = useCallback(
    (request, response, type = 'Full Analysis') => {
      const report = {
        id: Date.now(),
        at: new Date().toISOString(),
        type,
        request,
        response,
      }

      setReports((previous) => [report, ...previous])
    },
    []
  )

  // Add analysis to dashboard history
  const logAnalysis = useCallback((entry) => {
    const analysis = {
      id: `${Date.now()}-${Math.random()}`,
      at: new Date().toISOString(),
      ...entry,
    }

    setHistory((previous) => [analysis, ...previous])
  }, [])

  // Update profile
  const setProfile = useCallback((newProfile) => {
    setProfileState(newProfile)

    try {
      localStorage.setItem(
        'ig_profile',
        JSON.stringify(newProfile)
      )
    } catch (error) {
      console.error('Failed to save profile:', error)
    }
  }, [])

  return (
    <ResultsContext.Provider
      value={{
        latest,
        saveResult,
        reports,
        addReport,
        history,
        logAnalysis,
        profile,
        setProfile,
      }}
    >
      {children}
    </ResultsContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useResults = () => useContext(ResultsContext)
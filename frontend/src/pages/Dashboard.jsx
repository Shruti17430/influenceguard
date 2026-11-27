 
import { useState, useEffect, useCallback } from 'react'

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

import {
  Activity,
  AlertTriangle,
  FileText,
  RefreshCw,
  Lock,
  Gauge,
} from 'lucide-react'

import useFetch from '../hooks/useFetch'
import {
  getDashboardSummary,
  getDashboardTrends,
} from '../services/dashboardService'
import { getReports } from '../services/reportService'
import Donut from '../components/charts/Donut'
import { dateLabel } from '../utils/result'

const STATUS = {
  High: ['High Risk', 'high'],
  Medium: ['Suspicious', 'medium'],
  Low: ['Safe', 'low'],
}

const AV = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6']
const RECENT_LIMIT = 5

const firstDefined = (...values) =>
  values.find((value) => value !== null && value !== undefined)

const firstTruthy = (...values) => values.find(Boolean)

// Normalize API response arrays
function extractList(response, key) {
  if (Array.isArray(response)) return response

  const result =
    response?.[key] ??
    response?.items ??
    response?.data?.[key] ??
    response?.data?.items ??
    response?.data

  return Array.isArray(result) ? result : []
}

// Convert backend report into table row
function toRow(report, index) {
  const reportData = report.report_data || {}

  const summary =
    reportData.detection_summary ||
    reportData.summary ||
    report.detection_summary ||
    {}

  // Backend account_username is the preferred field
  const account = firstTruthy(
    report.account_username,
    reportData.account_username,
    report.account_id,
    reportData.account_id,
    report.account,
    report.username,
    report.account_name,
    report.instagram_username,
    report.target,
    report.profile_name,
    reportData.username,
    reportData.account_name,
    reportData.profile_name,
  ) || 'Unknown Account'

  const risk =
    summary.risk_analysis ||
    reportData.risk_analysis ||
    report.risk_analysis ||
    reportData.analysis?.risk_analysis ||
    reportData.analysis?.risk ||
    reportData.results?.risk_analysis ||
    reportData.results?.risk ||
    {}

  const rawScore = firstDefined(
    risk.risk_score,
    risk.score,
    risk.overall_score,
    summary.risk_score,
    summary.overall_risk_score,
    reportData.risk_score,
    reportData.overall_risk_score,
    reportData.score,
    reportData.analysis?.risk_score,
    reportData.analysis?.score,
    reportData.results?.risk_score,
    reportData.results?.score,
    report.risk_score,
    report.overall_risk_score,
    report.riskScore,
    report.score,
  )

  const score =
    rawScore !== undefined &&
    rawScore !== '' &&
    !Number.isNaN(Number(rawScore))
      ? Number(rawScore)
      : null

  let level = null

  const text = firstTruthy(
    risk.risk_classification,
    risk.risk_level,
    risk.classification,
    summary.risk_classification,
    reportData.risk_classification,
    reportData.risk_level,
    report.level,
    report.risk_level,
    report.status,
    report.risk_status,
  )

  if (typeof text === 'string') {
    const value = text.toLowerCase()

    if (value.includes('high') || value.includes('critical')) {
      level = 'High'
    } else if (
      value.includes('medium') ||
      value.includes('suspicious')
    ) {
      level = 'Medium'
    } else if (
      value.includes('low') ||
      value.includes('safe')
    ) {
      level = 'Low'
    }
  }

  if (!level) {
    const bot = summary.bot_detection || {}
    const spam = summary.spam_detection || {}
    const coord = summary.coordination || {}
    const coordAct = summary.coordinated_activity || {}

    const high =
      bot.is_bot === true ||
      bot.risk_level === 'High' ||
      spam.spam_detected === true ||
      coord.coordinated_activity_detected === true ||
      coordAct.detected === true

    const medium = [
      bot,
      summary.fake_followers,
      summary.fake_likes,
      summary.fake_engagement,
    ].some((item) => item?.risk_level === 'Medium')

    if (high) {
      level = 'High'
    } else if (medium) {
      level = 'Medium'
    } else if (score !== null) {
      level = score <= 30 ? 'Low' : score <= 60 ? 'Medium' : 'High'
    } else {
      level = 'Low'
    }
  }

  const at = firstDefined(
    report.created_at,
    report.date,
    report.timestamp,
    report.generated_at,
    report.created_on,
    report.at,
  )

  return {
    id: report.id ?? report.report_id ?? index,
    account,
    score,
    level,
    at,
  }
}

export default function Dashboard({ onNavigate }) {
  // Dashboard summary
  const { data, loading, error, reload } = useFetch(
    getDashboardSummary
  )

  // Normalize summary response
  const summaryData = data?.data ?? data ?? {}

  // Dashboard trends
  const [trendData, setTrendData] = useState([])
  const [trendsLoading, setTrendsLoading] = useState(false)
  const [trendsError, setTrendsError] = useState(null)

  const fetchTrends = useCallback(async () => {
    setTrendsLoading(true)
    setTrendsError(null)

    try {
      const response = await getDashboardTrends(7)
      const trends = extractList(response, 'trends')

      setTrendData(trends)
    } catch (err) {
      console.error('Failed to fetch dashboard trends:', err)
      setTrendsError(err.message)
      setTrendData([])
    } finally {
      setTrendsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTrends()
  }, [fetchTrends])

  // Recent saved reports
  const [backendReports, setBackendReports] = useState([])
  const [reportsLoading, setReportsLoading] = useState(false)
  const [reportsError, setReportsError] = useState(null)

  const fetchRecentReports = useCallback(async () => {
    setReportsLoading(true)
    setReportsError(null)

    try {
      const response = await getReports()
      const reportsList = extractList(response, 'reports')

      setBackendReports(reportsList)
    } catch (err) {
      console.error('Failed to fetch recent reports:', err)
      setReportsError(err.message)
      setBackendReports([])
    } finally {
      setReportsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRecentReports()
  }, [fetchRecentReports])

  // Summary cards
  const reports = Number(summaryData.total_reports ?? 0)
  const checks = Number(summaryData.total_checks ?? 0)
  const issues = Number(summaryData.total_issues_detected ?? 0)

  const averageRiskScore = Number(
    summaryData.average_risk_score ?? 0
  )

  const stats = [
    {
      label: 'Total Checks',
      value: checks,
      icon: Activity,
      color: 'blue',
      note: 'All completed analyses',
    },
    {
      label: 'Suspicious Found',
      value: issues,
      icon: AlertTriangle,
      color: 'purple',
      note: 'Detection issues found',
    },
    {
      label: 'Average Risk Score',
      value: `${averageRiskScore}%`,
      icon: Gauge,
      color: 'green',
      note: 'Average risk score',
    },
    {
      label: 'Reports Saved',
      value: reports,
      icon: FileText,
      color: 'pink',
      note: 'Stored in database',
    },
  ]

  // Risk distribution
  const riskDistribution =
    summaryData.risk_distribution || {}

  const buckets = {
    Low: Number(riskDistribution.low ?? riskDistribution.Low ?? 0),
    Medium: Number(
      riskDistribution.medium ?? riskDistribution.Medium ?? 0
    ),
    High: Number(
      riskDistribution.high ?? riskDistribution.High ?? 0
    ),
  }

  const bucketTotal =
    buckets.Low + buckets.Medium + buckets.High

  const pct = (value) =>
    bucketTotal === 0
      ? 0
      : Math.round((value / bucketTotal) * 100)

  // Trends chart
  const trend = trendData.map((item) => ({
    name: item.date ? dateLabel(item.date) : '-',
    checks: Number(item.checks ?? 0),
    suspicious: Number(item.issues ?? item.suspicious ?? 0),
  }))

  // Latest 5 saved reports
  const recentHistory = backendReports
    .slice(0, RECENT_LIMIT)
    .map(toRow)

  const handleRefresh = () => {
    reload()
    fetchTrends()
    fetchRecentReports()
  }

  return (
    <div className="page-stack">

      {/* SUMMARY ERROR */}
      {error && (
        <div className="error-box">
          <AlertTriangle size={16} />
          {error}
          <button className="view-all" onClick={reload}>
            Retry
          </button>
        </div>
      )}

      {/* STAT CARDS */}
      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div
              className={`stat-card ${stat.color}`}
              key={stat.label}
            >
              <div className="stat-icon">
                <Icon size={20} />
              </div>

              <div>
                <span>{stat.label}</span>

                <h3>
                  {loading
                    ? '...'
                    : typeof stat.value === 'number'
                      ? stat.value.toLocaleString('en-IN')
                      : stat.value}
                </h3>

                <small>{stat.note}</small>
              </div>
            </div>
          )
        })}
      </section>

      {/* RISK OVERVIEW + TRENDS */}
      <section className="dash-grid">

        {/* RISK OVERVIEW */}
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Risk Overview</h3>
            </div>
          </div>

          <div className="risk-row">
            <Donut
              size={150}
              segments={[
                { value: buckets.Low, color: '#10b981' },
                { value: buckets.Medium, color: '#f59e0b' },
                { value: buckets.High, color: '#ef4444' },
              ]}
            >
              <strong>{averageRiskScore}%</strong>
              <span>Average Risk Score</span>
            </Donut>

            <div className="legend">
              {[
                ['Low Risk', 'Low', '#10b981'],
                ['Medium Risk', 'Medium', '#f59e0b'],
                ['High Risk', 'High', '#ef4444'],
              ].map(([name, key, color]) => (
                <div key={key}>
                  <span>
                    <i style={{ background: color }} />
                    {name}
                  </span>

                  <strong>{pct(buckets[key])}%</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* DETECTION TRENDS */}
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Detection Trends</h3>
              <p>Last 7 days</p>
            </div>
          </div>

          <div className="chart-area">
            {trendsLoading ? (
              <p className="muted-text center-text">
                Loading trends...
              </p>
            ) : trendsError ? (
              <p className="muted-text center-text">
                Unable to load trends.
              </p>
            ) : trend.length === 0 ? (
              <p className="muted-text center-text">
                No trend data available.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={trend}
                  margin={{
                    top: 10,
                    right: 10,
                    left: -20,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid
                    stroke="#18234d"
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    stroke="#8d98c4"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                  />

                  <YAxis
                    allowDecimals={false}
                    stroke="#8d98c4"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                  />

                  <Tooltip
                    contentStyle={{
                      background: '#0d1638',
                      border: '1px solid #223067',
                      borderRadius: 8,
                    }}
                  />

                  <Line
                    type="monotone"
                    dataKey="checks"
                    name="Total Checks"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />

                  <Line
                    type="monotone"
                    dataKey="suspicious"
                    name="Suspicious"
                    stroke="#a855f7"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* RECENT ANALYSIS + BANNER */}
      <section className="dash-grid">

        {/* RECENT ANALYSIS */}
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Analysis</h3>
            </div>

            <div className="row-gap">
              <button
                className="view-all"
                onClick={handleRefresh}
                disabled={
                  loading || reportsLoading || trendsLoading
                }
              >
                <RefreshCw size={13} />
                {reportsLoading || trendsLoading
                  ? 'Refreshing...'
                  : 'Refresh'}
              </button>

              <button
                className="view-all"
                onClick={() => onNavigate('reports')}
              >
                View All
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Risk Score</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {recentHistory.map((item, index) => {
                  const [txt, cls] =
                    STATUS[item.level] || ['-', '']

                  return (
                    <tr key={item.id}>
                      <td>
                        <span
                          className="mini-av"
                          style={{
                            background: AV[index % AV.length],
                          }}
                        >
                          {String(item.account)[0]?.toUpperCase()}
                        </span>

                        {item.account}
                      </td>

                      <td>
                        <strong className={`txt-${cls}`}>
                          {item.score !== null
                            ? `${Math.round(item.score)}/100`
                            : '—'}
                        </strong>
                      </td>

                      <td>
                        <span className={`risk-badge ${cls}`}>
                          {txt}
                        </span>
                      </td>

                      <td>
                        {item.at ? dateLabel(item.at) : '-'}
                      </td>
                    </tr>
                  )
                })}

                {recentHistory.length === 0 && (
                  <tr>
                    <td colSpan="4" className="empty-row">
                      {reportsLoading
                        ? 'Loading recent analysis...'
                        : reportsError
                          ? 'Unable to load recent reports.'
                          : 'No saved reports yet. Run an analysis and save its report.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* BANNER */}
        <div className="banner">
          <div className="banner-shield">
            <Lock size={46} />
          </div>

          <div>
            <h3>Stay Ahead of Fake Engagement!</h3>

            <p>
              Use InfluenceGuard AI to detect bots, fake followers
              and suspicious activity with advanced AI.
            </p>

            <button
              className="primary-btn small"
              onClick={() => onNavigate('account')}
            >
              Analyze Account
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}


// import { useState, useEffect, useCallback } from 'react'
// import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
// import { Activity, AlertTriangle, ShieldCheck, FileText, RefreshCw, Lock } from 'lucide-react'

// import useFetch from '../hooks/useFetch'
// import { getDashboardSummary, getDashboardTrends } from '../services/dashboardService'
// import { getReports } from '../services/reportService'
// import Donut from '../components/charts/Donut'
// import { dateLabel } from '../utils/result'

// const STATUS = { High: ['High Risk', 'high'], Medium: ['Suspicious', 'medium'], Low: ['Safe', 'low'] }
// const AV = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6']
// const RECENT_LIMIT = 5 // Recent Analysis mein kitni rows dikhani hain

// const firstDefined = (...v) => v.find((x) => x !== null && x !== undefined)
// const firstTruthy = (...v) => v.find(Boolean)

// // One backend report -> one table row
// function toRow(report, index) {
//   const reportData = report.report_data || {}
//   const summary = reportData.detection_summary || reportData.summary || report.detection_summary || {}

//   const account = firstTruthy(
//     report.account_id, reportData.account_id, report.account, report.username, report.account_name,
//     report.instagram_username, report.target, report.profile_name, reportData.username,
//     reportData.account_name, reportData.profile_name,
//   ) || 'Unknown Account'

//   const risk = summary.risk_analysis || reportData.risk_analysis || report.risk_analysis ||
//     reportData.analysis?.risk_analysis || reportData.analysis?.risk ||
//     reportData.results?.risk_analysis || reportData.results?.risk || {}

//   const rawScore = firstDefined(
//     risk.risk_score, risk.score, risk.overall_score, summary.risk_score, summary.overall_risk_score,
//     reportData.risk_score, reportData.overall_risk_score, reportData.score, reportData.analysis?.risk_score,
//     reportData.analysis?.score, reportData.results?.risk_score, reportData.results?.score,
//     report.risk_score, report.overall_risk_score, report.riskScore, report.score,
//   )
//   const score = rawScore !== undefined && rawScore !== '' && !Number.isNaN(Number(rawScore)) ? Number(rawScore) : null

//   let level = null
//   const text = firstTruthy(
//     risk.risk_classification, risk.risk_level, risk.classification, summary.risk_classification,
//     reportData.risk_classification, reportData.risk_level, report.level, report.risk_level,
//     report.status, report.risk_status,
//   )
//   if (typeof text === 'string') {
//     const t = text.toLowerCase()
//     if (t.includes('high') || t.includes('critical')) level = 'High'
//     else if (t.includes('medium') || t.includes('suspicious')) level = 'Medium'
//     else if (t.includes('low') || t.includes('safe')) level = 'Low'
//   }

//   if (!level) {
//     const bot = summary.bot_detection || {}
//     const spam = summary.spam_detection || {}
//     const coord = summary.coordination || {}
//     const coordAct = summary.coordinated_activity || {}
//     const high = bot.is_bot === true || bot.risk_level === 'High' || spam.spam_detected === true ||
//       coord.coordinated_activity_detected === true || coordAct.detected === true
//     const medium = [bot, summary.fake_followers, summary.fake_likes, summary.fake_engagement].some((x) => x?.risk_level === 'Medium')
//     if (high) level = 'High'
//     else if (medium) level = 'Medium'
//     else if (score !== null) level = score <= 30 ? 'Low' : score <= 60 ? 'Medium' : 'High'
//     else level = 'Low'
//   }

//   const at = firstDefined(report.created_at, report.date, report.timestamp, report.generated_at, report.created_on, report.at)
//   return { id: report.id ?? report.report_id ?? index, account, score, level, at }
// }

// export default function Dashboard({ onNavigate }) {
//   // ---- Summary API ----
//   const { data, loading, error, reload } = useFetch(getDashboardSummary)

//   // ---- Trends API ----
//   const [trendData, setTrendData] = useState([])
//   const [trendsLoading, setTrendsLoading] = useState(false)
//   const [trendsError, setTrendsError] = useState(null)

//   const fetchTrends = useCallback(async () => {
//     setTrendsLoading(true)
//     setTrendsError(null)
//     try {
//       const response = await getDashboardTrends(7)
//       const trends = Array.isArray(response) ? response
//         : response?.trends || response?.data?.trends || response?.items || response?.data?.items || response?.data || []
//       setTrendData(Array.isArray(trends) ? trends : [])
//     } catch (err) {
//       console.error('Failed to fetch dashboard trends:', err)
//       setTrendsError(err.message)
//       setTrendData([])
//     } finally {
//       setTrendsLoading(false)
//     }
//   }, [])

//   useEffect(() => { fetchTrends() }, [fetchTrends])

//   // ---- Recent Analysis: reports from the backend ----
//   const [backendReports, setBackendReports] = useState([])
//   const [reportsLoading, setReportsLoading] = useState(false)

//   const fetchRecentReports = useCallback(async () => {
//     setReportsLoading(true)
//     try {
//       const response = await getReports()
//       const list = Array.isArray(response) ? response
//         : response?.reports || response?.items || response?.data?.reports || response?.data?.items || response?.data || []
//       setBackendReports(Array.isArray(list) ? list : [])
//     } catch (err) {
//       console.error('Failed to fetch recent reports:', err)
//     } finally {
//       setReportsLoading(false)
//     }
//   }, [])

//   useEffect(() => { fetchRecentReports() }, [fetchRecentReports])

//   // ---- Summary cards ----
//   const reports = Number(data?.total_reports ?? 0)
//   const checks = Number(data?.total_checks ?? 0)
//   const issues = Number(data?.total_issues_detected ?? 0)
//   const clean = Math.max(checks - issues, 0)

//   const stats = [
//     { label: 'Total Checks', value: checks, icon: Activity, color: 'blue', note: 'All detection checks' },
//     { label: 'Suspicious Found', value: issues, icon: AlertTriangle, color: 'purple', note: 'Issues detected' },
//     { label: 'Safe Checks', value: clean, icon: ShieldCheck, color: 'green', note: 'No issue found' },
//     { label: 'Reports Saved', value: reports, icon: FileText, color: 'pink', note: 'Stored in database' },
//   ]

//   // ---- Risk overview (backend data) ----
//   const riskDistribution = data?.risk_distribution || data?.data?.risk_distribution || {}
//   const buckets = {
//     Low: Number(riskDistribution.low ?? 0),
//     Medium: Number(riskDistribution.medium ?? 0),
//     High: Number(riskDistribution.high ?? 0),
//   }
//   const bucketTotal = buckets.Low + buckets.Medium + buckets.High
//   const pct = (v) => (bucketTotal === 0 ? 0 : Math.round((v / bucketTotal) * 100))
//   const overall = Number(data?.average_risk_score ?? data?.data?.average_risk_score ?? 0)

//   // ---- Trend chart (backend data) ----
//   const trend = trendData.map((item) => ({
//     name: item.date ? dateLabel(item.date) : '-',
//     checks: Number(item.checks ?? 0),
//     suspicious: Number(item.issues ?? item.suspicious ?? 0),
//   }))

//   // ---- Recent rows (filter hata diya: ab saari reports dikhengi) ----
//   const recentHistory = backendReports.slice(0, RECENT_LIMIT).map(toRow)

//   const handleRefresh = () => { reload(); fetchTrends(); fetchRecentReports() }

//   return (
//     <div className="page-stack">
//       {error && (
//         <div className="error-box">
//           <AlertTriangle size={16} />
//           {error}
//           <button className="view-all" onClick={reload}>Retry</button>
//         </div>
//       )}

//       {/* STAT CARDS */}
//       <section className="stats-grid">
//         {stats.map((s) => {
//           const Icon = s.icon
//           return (
//             <div className={`stat-card ${s.color}`} key={s.label}>
//               <div className="stat-icon"><Icon size={20} /></div>
//               <div>
//                 <span>{s.label}</span>
//                 <h3>{loading ? '...' : s.value.toLocaleString('en-IN')}</h3>
//                 <small>{s.note}</small>
//               </div>
//             </div>
//           )
//         })}
//       </section>

//       {/* RISK OVERVIEW + TRENDS */}
//       <section className="dash-grid">
//         <div className="panel">
//           <div className="panel-heading"><div><h3>Risk Overview</h3></div></div>
//           <div className="risk-row">
//             <Donut size={150} segments={[
//               { value: buckets.Low, color: '#10b981' },
//               { value: buckets.Medium, color: '#f59e0b' },
//               { value: buckets.High, color: '#ef4444' },
//             ]}>
//               <strong>{overall}%</strong>
//               <span>Overall Risk Level</span>
//             </Donut>
//             <div className="legend">
//               {[['Low Risk', 'Low', '#10b981'], ['Medium Risk', 'Medium', '#f59e0b'], ['High Risk', 'High', '#ef4444']].map(([name, key, color]) => (
//                 <div key={key}>
//                   <span><i style={{ background: color }} />{name}</span>
//                   <strong>{pct(buckets[key])}%</strong>
//                 </div>
//               ))}
//             </div>
//           </div>
//         </div>

//         <div className="panel">
//           <div className="panel-heading"><div><h3>Detection Trends</h3><p>Last 7 days</p></div></div>
//           <div className="chart-area">
//             {trendsLoading ? (
//               <p className="muted-text center-text">Loading trends...</p>
//             ) : trendsError ? (
//               <p className="muted-text center-text">Unable to load trends.</p>
//             ) : trend.length === 0 ? (
//               <p className="muted-text center-text">No trend data available.</p>
//             ) : (
//               <ResponsiveContainer width="100%" height="100%">
//                 <LineChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
//                   <CartesianGrid stroke="#18234d" strokeDasharray="3 3" vertical={false} />
//                   <XAxis dataKey="name" stroke="#8d98c4" tickLine={false} axisLine={false} fontSize={11} />
//                   <YAxis allowDecimals={false} stroke="#8d98c4" tickLine={false} axisLine={false} fontSize={11} />
//                   <Tooltip contentStyle={{ background: '#0d1638', border: '1px solid #223067', borderRadius: 8 }} />
//                   <Line type="monotone" dataKey="checks" name="Total Checks" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
//                   <Line type="monotone" dataKey="suspicious" name="Suspicious" stroke="#a855f7" strokeWidth={2} dot={{ r: 3 }} />
//                 </LineChart>
//               </ResponsiveContainer>
//             )}
//           </div>
//         </div>
//       </section>

//       {/* RECENT ANALYSIS + BANNER */}
//       <section className="dash-grid">
//         <div className="panel">
//           <div className="panel-heading">
//             <div><h3>Recent Analysis</h3></div>
//             <div className="row-gap">
//               <button className="view-all" onClick={handleRefresh} disabled={loading || reportsLoading || trendsLoading}>
//                 <RefreshCw size={13} /> {reportsLoading || trendsLoading ? 'Refreshing...' : 'Refresh'}
//               </button>
//               <button className="view-all" onClick={() => onNavigate('reports')}>View All</button>
//             </div>
//           </div>

//           <div className="table-wrap">
//             <table>
//               <thead>
//                 <tr><th>Account</th><th>Risk Score</th><th>Status</th><th>Date</th></tr>
//               </thead>
//               <tbody>
//                 {recentHistory.map((h, i) => {
//                   const [txt, cls] = STATUS[h.level] || ['-', '']
//                   return (
//                     <tr key={h.id}>
//                       <td>
//                         <span className="mini-av" style={{ background: AV[i % AV.length] }}>
//                           {String(h.account)[0]?.toUpperCase()}
//                         </span>
//                         {h.account}
//                       </td>
//                       <td><strong className={`txt-${cls}`}>{h.score !== null ? `${Math.round(h.score)}/100` : '—'}</strong></td>
//                       <td><span className={`risk-badge ${cls}`}>{txt}</span></td>
//                       <td>{h.at ? dateLabel(h.at) : '-'}</td>
//                     </tr>
//                   )
//                 })}
//                 {recentHistory.length === 0 && (
//                   <tr>
//                     <td colSpan="4" className="empty-row">
//                       {reportsLoading ? 'Loading recent analysis...' : 'No analysis yet. Run one from Account Analysis.'}
//                     </td>
//                   </tr>
//                 )}
//               </tbody>
//             </table>
//           </div>
//         </div>

//         <div className="banner">
//           <div className="banner-shield"><Lock size={46} /></div>
//           <div>
//             <h3>Stay Ahead of Fake Engagement!</h3>
//             <p>Use InfluenceGuard AI to detect bots, fake followers and suspicious activity with advanced AI.</p>
//             <button className="primary-btn small" onClick={() => onNavigate('account')}>Analyze Account</button>
//           </div>
//         </div>
//       </section>
//     </div>
//   )
// }
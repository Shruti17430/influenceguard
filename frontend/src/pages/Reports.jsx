import { useState, useEffect } from 'react'
import {
  Download,
  Plus,
  X,
  Trash2,
  FileDown,
  Eye,
  ShieldCheck,
  AlertTriangle,
  Activity,
  FileText,
} from 'lucide-react'

import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

import MethodTag from '../components/common/MethodTag'
import ResultView from '../components/common/ResultView'
import { createDetectionReport } from '../services/detectionService'

import {
  getReports,
  getReportDetails,
  deleteReport,
  exportReport,
} from '../services/reportService'

import { useResults } from '../context/ResultsContext'
import { dateLabel } from '../utils/result'
import { downloadFile, toCSV } from '../utils/formatters'

import '../styles/results.css'

// ==================================================
// CONSTANTS
// ==================================================

const LEVELS = ['Low', 'Medium', 'High']

const TYPES = [
  'Full Analysis',
  'Bot Detection',
  'Engagement',
]

const TABS = [
  ['all', 'All Reports'],
  ['account', 'Account Reports'],
  ['detection', 'Detection Reports'],
  ['engagement', 'Engagement Reports'],
]

const CATEGORY_LABELS = {
  account: 'Full Analysis',
  detection: 'Bot Detection',
  engagement: 'Engagement',
}

// ==================================================
// CATEGORY
// ==================================================

const getCategory = (report) => {
  const category = String(
    report?.category ||
    report?.report_category ||
    '',
  ).toLowerCase()

  if (['account', 'detection', 'engagement'].includes(category)) {
    return category
  }

  const type = String(
    report?.type ||
    report?.report_type ||
    '',
  ).toLowerCase()

  if (type.includes('engagement')) return 'engagement'

  if (type.includes('bot') || type.includes('detection')) {
    return 'detection'
  }

  return 'account'
}

// ==================================================
// STATUS
// ==================================================

const getReportStatus = (item) => {
  const status =
    item?.status ||
    item?.report_status ||
    item?.report_data?.report_status ||
    item?.report_data?.status ||
    item?.result?.report_status ||
    item?.result?.status ||
    item?.report?.report_status ||
    item?.report?.report_data?.report_status ||
    item?.data?.report_status ||
    item?.data?.status

  if (!status) return 'Completed'

  return String(status)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

// ==================================================
// DETECTION RESULTS EXTRACTION
// ==================================================

const extractDetectionResults = (data) => {
  if (!data || typeof data !== 'object') {
    return null
  }

  const candidates = [
    data?.report?.report_data?.detection_summary,
    data?.report?.report_data?.detection_results,
    data?.report_data?.detection_summary,
    data?.report_data?.detection_results,
    data?.detection_summary,
    data?.detection_results,
    data?.report?.detection_summary,
    data?.report?.detection_results,
    data?.result?.detection_summary,
    data?.result?.detection_results,
    data?.result?.report_data?.detection_summary,
    data?.result?.report_data?.detection_results,
    data?.data?.report?.report_data?.detection_summary,
    data?.data?.report?.report_data?.detection_results,
    data?.data?.report_data?.detection_summary,
    data?.data?.report_data?.detection_results,
    data?.data?.detection_summary,
    data?.data?.detection_results,
    data?.data?.report?.detection_summary,
    data?.data?.report?.detection_results,
    data?.data?.result?.detection_summary,
    data?.data?.result?.detection_results,
  ]

  for (const candidate of candidates) {
    if (
      candidate &&
      typeof candidate === 'object' &&
      !Array.isArray(candidate) &&
      Object.keys(candidate).length > 0
    ) {
      return candidate
    }
  }

  const searchNested = (obj, depth = 0) => {
    if (!obj || typeof obj !== 'object' || depth > 8) {
      return null
    }

    if (
      obj.detection_summary &&
      typeof obj.detection_summary === 'object' &&
      !Array.isArray(obj.detection_summary) &&
      Object.keys(obj.detection_summary).length > 0
    ) {
      return obj.detection_summary
    }

    if (
      obj.detection_results &&
      typeof obj.detection_results === 'object' &&
      !Array.isArray(obj.detection_results) &&
      Object.keys(obj.detection_results).length > 0
    ) {
      return obj.detection_results
    }

    for (const value of Object.values(obj)) {
      if (value && typeof value === 'object') {
        const found = searchNested(value, depth + 1)
        if (found) return found
      }
    }

    return null
  }

  return searchNested(data)
}

// ==================================================
// NORMALIZE REPORT (THE "8" FIX)
// ==================================================

const normalizeReport = (item, index) => {
  const category = getCategory(item)

  const rawAccountId =
    item?.account_id ||
    item?.username ||
    item?.request?.account_id ||
    item?.report_data?.account_id ||
    item?.report?.account_id ||
    item?.response?.account_id ||
    item?.response?.report_data?.account_id ||
    item?.response?.report?.report_data?.account_id ||
    'Unknown'

  // Agar account ID sirf number hai (jaise 8), toh usko Invalid bana do
  const isNumeric = !isNaN(rawAccountId) && String(rawAccountId).trim() !== ''
  const accountId = isNumeric ? 'Invalid Account' : rawAccountId

  const detectionResults =
    extractDetectionResults(item) ||
    item?.detection_results ||
    item?.results ||
    {}

  return {
    id: item?.id || item?.report_id || `backend-${index}`,
    at: item?.created_at || item?.date || item?.timestamp || new Date().toISOString(),
    request: {
      account_id: accountId,
      detection_results: detectionResults,
    },
    response: item,
    type: item?.type || item?.report_type || CATEGORY_LABELS[category],
    category,
    status: getReportStatus(item),
    isBackend: true,
  }
}

// ==================================================
// GET REPORT ARRAY
// ==================================================

const getReportArray = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.reports)) return data.reports
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.result?.reports)) return data.result.reports
  if (Array.isArray(data?.data?.reports)) return data.data.reports
  if (Array.isArray(data?.result)) return data.result
  return []
}

// ==================================================
// REPORT DATA HELPERS
// ==================================================

const getReportRoot = (data) => {
  if (!data) return {}
  return data?.data?.report || data?.report || data?.data || data
}

const getReportData = (data) => {
  const root = getReportRoot(data)
  return (
    root?.report_data ||
    root?.data?.report_data ||
    root?.result?.report_data ||
    root?.report?.report_data ||
    root?.report_data ||
    root
  )
}

// ==================================================
// RISK HELPERS
// ==================================================

const getRiskLevel = (data) => {
  const summary = extractDetectionResults(data) || {}
  const riskAnalysis =
    summary?.risk_analysis ||
    getReportData(data)?.risk_analysis ||
    data?.risk_analysis ||
    {}

  return (
    riskAnalysis?.risk_classification ||
    riskAnalysis?.risk_level ||
    riskAnalysis?.classification ||
    'Not Available'
  )
}

const getRiskScore = (data) => {
  const summary = extractDetectionResults(data) || {}
  const riskAnalysis =
    summary?.risk_analysis ||
    getReportData(data)?.risk_analysis ||
    data?.risk_analysis ||
    {}

  return riskAnalysis?.risk_score ?? riskAnalysis?.score ?? null
}

// ==================================================
// BOT DETECTION
// ==================================================

const getBotStatus = (result) => {
  if (!result || typeof result !== 'object') return 'Not Available'

  if (result.is_bot === true) return 'Bot Detected'
  if (result.is_bot === false) return 'Human (Not Detected)'
  if (result.bot_detected === true) return 'Bot Detected'
  if (result.bot_detected === false) return 'Human (Not Detected)'

  const predictedClass = result.predicted_class
  if (predictedClass === 1 || predictedClass === '1') return 'Bot Detected'
  if (predictedClass === 0 || predictedClass === '0') return 'Human (Not Detected)'

  const predictedLabel = String(
    result.predicted_label ||
    result.label ||
    result.prediction ||
    '',
  ).toLowerCase().trim()

  if (
    predictedLabel.includes('bot') ||
    predictedLabel.includes('fake') ||
    predictedLabel.includes('automated')
  ) return 'Bot Detected'

  if (
    predictedLabel.includes('human') ||
    predictedLabel.includes('real')
  ) return 'Human (Not Detected)'

  return 'Not Available'
}

// ==================================================
// BOT PROBABILITY
// ==================================================

const formatBotProbability = (result) => {
  if (!result || typeof result !== 'object') return null

  let probability =
    result.bot_probability ??
    result.bot_prob ??
    result.probability ??
    result.class_probabilities?.['1'] ??
    result.class_probabilities?.[1] ??
    result.probabilities?.bot

  if (
    probability === undefined ||
    probability === null ||
    probability === ''
  ) return null

  probability = Number(probability)
  if (!Number.isFinite(probability)) return null
  if (probability >= 0 && probability <= 1) probability *= 100

  return `${Number(probability.toFixed(1))}% Bot Probability`
}

// ==================================================
// DETECTION ROWS
// ==================================================

const getDetectionRows = (data) => {
  const summary = extractDetectionResults(data) || {}

  const modules = [
    { key: 'fake_likes', label: 'Fake Likes Detection', scoreKeys: ['risk_score', 'score'] },
    { key: 'bot_detection', label: 'Bot Detection', scoreKeys: [] },
    { key: 'fake_followers', label: 'Fake Followers Detection', scoreKeys: ['risk_score', 'score'] },
    { key: 'coordination', label: 'Coordination Detection', scoreKeys: [] },
    { key: 'spam_detection', label: 'Spam Detection', scoreKeys: [] },
    { key: 'fake_engagement', label: 'Fake Engagement Detection', scoreKeys: ['risk_score', 'score'] },
  ]

  return modules.map((module) => {
    const result = summary?.[module.key] || {}
    let status = 'Not Available'
    let score = null

    if (module.key === 'bot_detection') {
      status = getBotStatus(result)
      score = formatBotProbability(result)
    } else if (module.key === 'coordination') {
      const detected = result?.coordinated_activity_detected ?? result?.is_coordinated ?? result?.detected
      if (detected === true) status = 'Detected'
      else if (detected === false) status = 'Not Detected'
    } else if (module.key === 'spam_detection') {
      const detected = result?.spam_detected ?? result?.is_spam ?? result?.detected
      if (detected === true) status = 'Detected'
      else if (detected === false) status = 'Not Detected'
    } else {
      status = result?.risk_level || result?.risk_classification || result?.classification || 'Not Available'
      for (const key of module.scoreKeys) {
        if (result?.[key] !== undefined && result?.[key] !== null) {
          score = result[key]
          break
        }
      }
    }

    return { key: module.key, label: module.label, status, score }
  })
}

// ==================================================
// DETECTION BADGE
// ==================================================

const getDetectionBadgeClass = (status) => {
  const normalized = String(status).toLowerCase()
  if (normalized.includes('human') || normalized.includes('not detected') || normalized === 'low') return 'success'
  if (normalized.includes('bot detected') || normalized.includes('spam detected') || normalized === 'detected' || normalized.includes('high')) return 'warning'
  if (normalized.includes('medium')) return 'warning'
  return 'neutral'
}

// ==================================================
// RISK BADGE
// ==================================================

const getRiskBadgeClass = (level) => {
  const normalized = String(level).toLowerCase()
  if (normalized.includes('low')) return 'low'
  if (normalized.includes('high')) return 'high'
  if (normalized.includes('medium')) return 'medium'
  return 'medium'
}

// ==================================================
// PROFESSIONAL PDF
// ==================================================

const generateProfessionalPDF = (report, details = null) => {
  const source = details || report?.response || {}
  const reportData = getReportData(source)
  const detectionSummary = extractDetectionResults(source) || {}

  const accountId = reportData?.account_id || report?.request?.account_id || report?.response?.account_id || 'Unknown'
  const reportId = reportData?.id || reportData?.report_id || report?.id || 'N/A'
  const riskAnalysis = detectionSummary?.risk_analysis || reportData?.risk_analysis || {}
  const riskScore = riskAnalysis?.risk_score ?? riskAnalysis?.score ?? null
  const riskLevel = riskAnalysis?.risk_classification || riskAnalysis?.risk_level || riskAnalysis?.classification || 'Not Available'
  const totalChecks = reportData?.total_checks ?? source?.total_checks ?? Object.keys(detectionSummary).length
  const issuesDetected = reportData?.issues_detected ?? source?.issues_detected ?? 0
  const createdAt = reportData?.created_at || report?.at || new Date().toISOString()

  const detectionRows = getDetectionRows(source)

  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 15

  doc.setFillColor(15, 23, 42)
  doc.rect(0, 0, pageWidth, 42, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('InfluenceGuard AI', margin, 17)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'normal')
  doc.text('Influencer Account Detection Report', margin, 27)
  doc.setFontSize(9)
  doc.text(`Report ID: ${reportId}`, margin, 35)
  doc.text(`Generated: ${dateLabel(createdAt)}`, pageWidth - margin, 35, { align: 'right' })

  let y = 52

  doc.setTextColor(30, 41, 59)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Account Information', margin, y)
  y += 5

  autoTable(doc, {
    startY: y,
    head: [['Account ID', 'Report Type', 'Report Status']],
    body: [[accountId, report?.type || reportData?.report_type || 'Detection Report', reportData?.report_status || report?.status || 'Completed']],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: 'bold' },
    margin: { left: margin, right: margin },
  })

  y = doc.lastAutoTable.finalY + 12

  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Risk Overview', margin, y)
  y += 5

  autoTable(doc, {
    startY: y,
    head: [['Overall Risk Score', 'Risk Classification', 'Total Checks', 'Issues Detected']],
    body: [[riskScore !== null ? `${riskScore}/100` : 'Not Available', riskLevel, String(totalChecks), String(issuesDetected)]],
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 5, halign: 'center' },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
    margin: { left: margin, right: margin },
  })

  y = doc.lastAutoTable.finalY + 12

  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Detection Summary', margin, y)
  y += 5

  autoTable(doc, {
    startY: y,
    head: [['Detection Module', 'Result', 'Score / Details']],
    body: detectionRows.map((row) => [row.label, row.status, row.score !== null && row.score !== undefined ? String(row.score) : 'N/A']),
    theme: 'striped',
    styles: { fontSize: 9, cellPadding: 4, textColor: [30, 41, 59] },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 248, 252] },
    columnStyles: { 0: { cellWidth: 65 }, 1: { cellWidth: 65 }, 2: { halign: 'center' } },
    margin: { left: margin, right: margin },
  })

  y = doc.lastAutoTable.finalY + 12

  if (y > 240) { doc.addPage(); y = 20 }

  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Conclusion', margin, y)
  y += 8

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  const conclusion = `This account has been assessed as ${riskLevel} based on the detection results available in this report. ${issuesDetected} issue(s) were reported across ${totalChecks} detection checks.`
  doc.text(conclusion, margin, y, { maxWidth: pageWidth - margin * 2 })
  y += 18

  if (y > 260) { doc.addPage(); y = 20 }

  doc.setFillColor(241, 245, 249)
  doc.rect(margin, y, pageWidth - margin * 2, 25, 'F')
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.text('Disclaimer', margin + 4, y + 6)
  doc.setFont('helvetica', 'normal')
  doc.text('This report summarizes the supplied detection results. It does not independently verify Instagram account activity or live data.', margin + 4, y + 12, { maxWidth: pageWidth - margin * 2 - 8 })

  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(120, 120, 120)
    doc.text('InfluenceGuard AI | Detection Report', margin, pageHeight - 8)
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 8, { align: 'right' })
  }

  doc.save(`InfluenceGuard-Report-${reportId}.pdf`)
}

// ==================================================
// REPORTS PAGE
// ==================================================

export default function Reports() {
  const { reports: contextReports, addReport } = useResults()

  const [backendReports, setBackendReports] = useState([])
  const [fetching, setFetching] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [tab, setTab] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [view, setView] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsError, setDetailsError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const [exportingId, setExportingId] = useState(null)

  const [f, setF] = useState({
    account_id: '',
    type: 'Full Analysis',
    is_bot: true,
    bot_risk: 'High',
    spam: true,
    followers_risk: 'Medium',
    coordinated: true,
  })

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (key, value) => setF((prev) => ({ ...prev, [key]: value }))

  const fetchBackendReports = async (category = tab) => {
    setFetching(true)
    setFetchError('')
    try {
      const apiCategory = category === 'all' ? '' : category
      const data = await getReports(apiCategory)
      const formattedData = getReportArray(data).map((item, index) => normalizeReport(item, index))
      setBackendReports(formattedData)
    } catch (err) {
      console.error('Backend reports error:', err)
      setFetchError(err.message || 'Failed to fetch reports.')
      setBackendReports([])
    } finally {
      setFetching(false)
    }
  }

  useEffect(() => {
    fetchBackendReports(tab)
  }, [tab])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setResult(null)

    if (!f.account_id.trim()) {
      setError('Account ID is required.')
      return
    }

    const payload = {
      account_id: f.account_id.trim(),
      detection_results: {
        bot_detection: { is_bot: f.is_bot, risk_level: f.bot_risk },
        spam_detection: { spam_detected: f.spam },
        fake_followers: { risk_level: f.followers_risk },
        coordination: { coordinated_activity_detected: f.coordinated },
      },
    }

    setLoading(true)
    try {
      const data = await createDetectionReport(payload)
      setResult(data)
      addReport(payload, data, f.type)
      await fetchBackendReports(tab)
    } catch (err) {
      console.error('Create report error:', err)
      setResult(null)
      setError(err.message || 'Failed to create report.')
    } finally {
      setLoading(false)
    }
  }

  const allReports = [
    ...backendReports,
    ...contextReports.filter(
      (localReport) =>
        !backendReports.some(
          (backendReport) => String(backendReport.id) === String(localReport.id),
        ),
    ),
  ]

  // FILTER REPORTS
  const rows = allReports.filter((report) => {
    // "8" wali invalid reports ko yahan se hata diya
    if (report.request?.account_id === 'Invalid Account') {
      return false
    }

    if (tab === 'all') return true
    if (report.isBackend) return report.category === tab
    const type = report.type?.toLowerCase() || ''
    if (tab === 'account') return type.includes('full') || type.includes('account')
    if (tab === 'detection') return type.includes('bot') || type.includes('detection')
    if (tab === 'engagement') return type.includes('engagement')
    return true
  })

  const handleView = async (report) => {
    setView(report)
    setDetailsError('')
    setDetailsLoading(false)
    if (!report.isBackend) return
    setDetailsLoading(true)
    try {
      const details = await getReportDetails(report.id)
      setView((prev) => ({ ...prev, details }))
    } catch (err) {
      console.error('Report details error:', err)
      setDetailsError(err.message || 'Unable to fetch report details.')
    } finally {
      setDetailsLoading(false)
    }
  }

  const handleDelete = async (report) => {
    if (!report.isBackend) {
      alert('This report is stored locally and cannot be deleted through the backend.')
      return
    }
    const confirmed = window.confirm(`Are you sure you want to delete report ${report.id}?`)
    if (!confirmed) return
    setDeletingId(report.id)
    try {
      await deleteReport(report.id)
      setBackendReports((prev) => prev.filter((r) => r.id !== report.id))
      if (view?.id === report.id) setView(null)
    } catch (err) {
      alert(err.message || 'Failed to delete report.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleExport = async (report, format) => {
    setExportingId(`${report.id}-${format}`)
    try {
      if (format === 'pdf') {
        let details = report.response || {}
        if (report.isBackend) {
          try {
            const fetchedDetails = await getReportDetails(report.id)
            if (fetchedDetails) details = fetchedDetails
          } catch (detailsError) {
            console.warn('Could not fetch report details. Using available report data.', detailsError)
          }
        }
        generateProfessionalPDF(report, details)
        return
      }

      if (format === 'csv') {
        if (!report.isBackend) {
          alert('CSV export is available for backend reports only.')
          return
        }
        const blob = await exportReport(report.id, 'csv')
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `InfluenceGuard-Report-${report.id}.csv`
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.URL.revokeObjectURL(url)
      }
    } catch (err) {
      console.error('Export error:', err)
      alert(`${format.toUpperCase()} download failed: ${err.message || 'Unknown error'}`)
    } finally {
      setExportingId(null)
    }
  }

  const exportAllCsv = () => {
    if (!rows.length) return
    const csv = toCSV(
      rows.map((report) => ({
        date: dateLabel(report.at),
        account: report.request?.account_id || 'Unknown',
        type: report.type,
        status: report.status || 'Completed',
        report_id: report.id,
      })),
    )
    downloadFile('reports.csv', csv, 'text/csv')
  }

  const bool = (key) => (
    <select value={String(f[key])} onChange={(e) => set(key, e.target.value === 'true')}>
      <option value="true">Yes</option>
      <option value="false">No</option>
    </select>
  )

  const level = (key) => (
    <select value={f[key]} onChange={(e) => set(key, e.target.value)}>
      {LEVELS.map((l) => <option key={l}>{l}</option>)}
    </select>
  )

  const reportSource = view?.details || view?.response || {}
  const reportData = getReportData(reportSource)
  const detectionResults = extractDetectionResults(reportSource) || {}

  const reportAccount =
    reportData?.account_id ||
    view?.request?.account_id ||
    view?.response?.account_id ||
    'Unknown'

  const reportId = reportData?.id || reportData?.report_id || view?.id || 'N/A'
  const riskScore = getRiskScore(reportSource)
  const riskLevel = getRiskLevel(reportSource)
  const detectionRows = getDetectionRows(reportSource)

  const totalChecks =
    reportData?.total_checks ??
    reportData?.report?.total_checks ??
    view?.response?.total_checks ??
    Object.keys(detectionResults).length

  const issuesDetected =
    reportData?.issues_detected ??
    reportData?.report?.issues_detected ??
    view?.response?.issues_detected ??
    0

  const reportStatus =
    reportData?.report_status ||
    reportData?.status ||
    view?.status ||
    'Completed'

  return (
    <div className="page-stack">

      {/* REPORTS TABLE */}
      <section className="panel">
        <div className="panel-heading">
          <div className="tabs flat">
            {TABS.map(([key, label]) => (
              <button key={key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
                {label}
              </button>
            ))}
          </div>

          <div className="row-gap">
            <button className="view-all" onClick={() => setShowForm((s) => !s)}>
              <Plus size={14} /> New Report
            </button>
            <button className="primary-btn small" onClick={exportAllCsv} disabled={!rows.length}>
              <Download size={13} /> Export CSV
            </button>
          </div>
        </div>

        {fetchError && <div className="form-error">{fetchError}</div>}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Account</th>
                <th>Report Type</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {fetching ? (
                <tr>
                  <td colSpan="5" className="empty-row">Loading reports from backend...</td>
                </tr>
              ) : rows.length > 0 ? (
                rows.map((report) => {
                  const status = report.status || 'Completed'
                  return (
                    <tr key={`${report.isBackend ? 'backend' : 'local'}-${report.id}`}>
                      <td>{dateLabel(report.at)}</td>
                      <td>
                        <strong>
                          {report.request?.account_id === 'Invalid Account'
                            ? 'Unknown Account'
                            : (report.request?.account_id ||
                               report.response?.account_id ||
                               report.response?.report_data?.account_id ||
                               'Unknown')}
                        </strong>
                      </td>
                      <td>
                        {report.type === 'detection_report_aggregation'
                          ? 'Full Analysis'
                          : (report.type || 'Full Analysis')}
                      </td>
                      <td>
                        <span className="risk-badge">{status}</span>
                      </td>
                      <td>
                        <div className="row-gap">
                          <button className="view-all" onClick={() => handleView(report)} title="View report">
                            <Eye size={14} /> View
                          </button>
                          <button
                            className="view-all"
                            onClick={() => handleExport(report, 'pdf')}
                            disabled={exportingId === `${report.id}-pdf`}
                            title="Download PDF"
                          >
                            <FileDown size={14} />
                            {exportingId === `${report.id}-pdf` ? 'Downloading...' : 'PDF'}
                          </button>
                          {report.isBackend && (
                            <>
                              <button
                                className="view-all"
                                onClick={() => handleExport(report, 'csv')}
                                disabled={exportingId === `${report.id}-csv`}
                                title="Download CSV"
                              >
                                <Download size={14} /> CSV
                              </button>
                              <button
                                className="view-all"
                                onClick={() => handleDelete(report)}
                                disabled={deletingId === report.id}
                                title="Delete report"
                              >
                                <Trash2 size={14} />
                                {deletingId === report.id ? 'Deleting...' : 'Delete'}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan="5" className="empty-row">No reports found. Create a new report or check backend connection.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* CREATE REPORT FORM */}
      {showForm && (
        <form className="panel detector" onSubmit={submit}>
          <div className="panel-heading">
            <div>
              <h3>Create Detection Report</h3>
              <p>Saves the report through the backend.</p>
            </div>
            <MethodTag type="stored" />
          </div>

          <div className="info-line">
            Detection results are NOT saved automatically. Only reports saved here are stored and counted on the Dashboard.
          </div>

          <div className="form-grid">
            <label className="fld">
              <span>Account ID</span>
              <input value={f.account_id} onChange={(e) => set('account_id', e.target.value)} placeholder="Enter account ID" />
            </label>
            <label className="fld">
              <span>Report type</span>
              <select value={f.type} onChange={(e) => set('type', e.target.value)}>
                {TYPES.map((type) => <option key={type}>{type}</option>)}
              </select>
            </label>
            <label className="fld">
              <span>Is bot</span>{bool('is_bot')}
            </label>
            <label className="fld">
              <span>Bot risk level</span>{level('bot_risk')}
            </label>
            <label className="fld">
              <span>Spam detected</span>{bool('spam')}
            </label>
            <label className="fld">
              <span>Fake followers risk</span>{level('followers_risk')}
            </label>
            <label className="fld">
              <span>Coordinated activity detected</span>{bool('coordinated')}
            </label>
          </div>

          {error && <div className="form-error">{error}</div>}

          <button className="primary-btn" disabled={loading}>
            {loading ? 'Saving...' : 'Generate & Save Report'}
          </button>

          {result && <ResultView data={result} method="stored" title="Report saved" />}
        </form>
      )}

      {/* REPORT MODAL */}
      {view && (
        <div className="modal-back" onClick={() => setView(null)}>
          <div className="modal report-modal" onClick={(e) => e.stopPropagation()}>

            <div className="report-header">
              <div className="report-header-title">
                <div className="report-logo">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h2>Influencer Account Detection Report</h2>
                  <p>Account: <strong>{reportAccount}</strong></p>
                </div>
              </div>
              <button className="icon-button" onClick={() => setView(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="report-meta">
              <span>
                <FileText size={14} />
                Report ID: {reportId}
              </span>
              <span>{dateLabel(view.at)}</span>
            </div>

            {detailsLoading && (
              <div className="empty-row">Loading report details...</div>
            )}

            {detailsError && (
              <div className="form-error">{detailsError}</div>
            )}

            {!detailsLoading && (
              <div className="professional-report">

                <section className="report-risk-overview">
                  <div className="report-risk-card">
                    <div className="report-risk-icon">
                      <Activity size={20} />
                    </div>
                    <div>
                      <span className="report-label">Overall Risk Score</span>
                      <div className="report-score">
                        {riskScore !== null ? `${riskScore}/100` : 'N/A'}
                      </div>
                      <span className={`report-risk-badge ${getRiskBadgeClass(riskLevel)}`}>
                        {riskLevel}
                      </span>
                    </div>
                  </div>

                  <div className="report-stat-card">
                    <span className="report-label">Total Checks</span>
                    <strong>{totalChecks}</strong>
                    <span className="report-stat-caption">Detection modules</span>
                  </div>

                  <div className="report-stat-card">
                    <span className="report-label">Issues Detected</span>
                    <strong>{issuesDetected}</strong>
                    <span className="report-stat-caption">Identified issues</span>
                  </div>
                </section>

                <section className="report-block">
                  <div className="report-section-title">
                    <div className="report-section-icon">
                      <ShieldCheck size={18} />
                    </div>
                    <div>
                      <h3>Detection Summary</h3>
                      <p>Results from the available detection modules</p>
                    </div>
                  </div>

                  <div className="report-table-wrap">
                    <table className="professional-report-table">
                      <thead>
                        <tr>
                          <th>Detection Module</th>
                          <th>Result</th>
                          <th>Score / Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detectionRows.map((row) => (
                          <tr key={row.key}>
                            <td><strong>{row.label}</strong></td>
                            <td>
                              <span className={`report-result-badge ${getDetectionBadgeClass(row.status)}`}>
                                {row.status}
                              </span>
                            </td>
                            <td>
                              {row.score !== null && row.score !== undefined ? row.score : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="report-block">
                  <div className="report-section-title">
                    <div className="report-section-icon">
                      <AlertTriangle size={18} />
                    </div>
                    <div>
                      <h3>Risk Assessment</h3>
                      <p>Overall assessment based on available results</p>
                    </div>
                  </div>

                  <div className="report-assessment">
                    <div className="report-assessment-score">
                      <span>Risk Score</span>
                      <strong>
                        {riskScore !== null ? `${riskScore}/100` : 'Not Available'}
                      </strong>
                    </div>

                    <div className="report-assessment-description">
                      <span className="report-label">Risk Classification</span>
                      <span className={`report-risk-badge ${getRiskBadgeClass(riskLevel)}`}>
                        {riskLevel}
                      </span>
                      <p>This classification is based on the detection results received from the backend.</p>
                    </div>
                  </div>
                </section>

                <section className="report-block">
                  <div className="report-section-title">
                    <div className="report-section-icon">
                      <FileText size={18} />
                    </div>
                    <div>
                      <h3>Report Information</h3>
                      <p>Details of this saved report</p>
                    </div>
                  </div>

                  <div className="report-information-grid">
                    <div className="report-information-item">
                      <span>Report ID</span>
                      <strong>{reportId}</strong>
                    </div>
                    <div className="report-information-item">
                      <span>Account</span>
                      <strong>{reportAccount}</strong>
                    </div>
                    <div className="report-information-item">
                      <span>Report Type</span>
                      <strong>{view.type || 'Detection Report'}</strong>
                    </div>
                    <div className="report-information-item">
                      <span>Total Checks</span>
                      <strong>{totalChecks}</strong>
                    </div>
                    <div className="report-information-item">
                      <span>Issues Detected</span>
                      <strong>{issuesDetected}</strong>
                    </div>
                    <div className="report-information-item">
                      <span>Report Status</span>
                      <strong>{reportStatus}</strong>
                    </div>
                    <div className="report-information-item">
                      <span>Created Date</span>
                      <strong>{dateLabel(view.at)}</strong>
                    </div>
                  </div>
                </section>

                <section className="report-conclusion">
                  <div className="report-conclusion-icon">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h3>Conclusion</h3>
                    <p>
                      This account has been assessed as
                      <strong> {riskLevel}</strong> based on the
                      detection results available in this report.
                    </p>
                  </div>
                </section>

                <div className="report-disclaimer">
                  <strong>Disclaimer:</strong> This report summarizes the supplied detection results. It does not independently verify Instagram account activity or live data.
                </div>

              </div>
            )}

            <div className="report-modal-actions">
              <button
                className="primary-btn small"
                onClick={() => handleExport(view, 'pdf')}
                disabled={exportingId === `${view.id}-pdf`}
              >
                <FileDown size={14} />
                {exportingId === `${view.id}-pdf` ? 'Downloading...' : 'Download PDF'}
              </button>

              {view.isBackend && (
                <>
                  <button
                    className="primary-btn small"
                    onClick={() => handleExport(view, 'csv')}
                    disabled={exportingId === `${view.id}-csv`}
                  >
                    <Download size={14} />
                    {exportingId === `${view.id}-csv` ? 'Downloading...' : 'Download CSV'}
                  </button>

                  <button
                    className="view-all"
                    onClick={() => handleDelete(view)}
                    disabled={deletingId === view.id}
                  >
                    <Trash2 size={14} /> Delete Report
                  </button>
                </>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  )
}


// import { useState, useEffect } from 'react'
// import {
//   Download,
//   Plus,
//   X,
//   Trash2,
//   FileDown,
//   Eye,
//   ShieldCheck,
//   AlertTriangle,
//   Activity,
//   FileText,
// } from 'lucide-react'

// import jsPDF from 'jspdf'
// import autoTable from 'jspdf-autotable'

// import MethodTag from '../components/common/MethodTag'
// import ResultView from '../components/common/ResultView'
// import { createDetectionReport } from '../services/detectionService'

// import {
//   getReports,
//   getReportDetails,
//   deleteReport,
//   exportReport,
// } from '../services/reportService'

// import { useResults } from '../context/ResultsContext'
// import { dateLabel } from '../utils/result'
// import { downloadFile, toCSV } from '../utils/formatters'

// import '../styles/results.css'

// // ==================================================
// // CONSTANTS
// // ==================================================

// const LEVELS = ['Low', 'Medium', 'High']

// const TYPES = [
//   'Full Analysis',
//   'Bot Detection',
//   'Engagement',
// ]

// const TABS = [
//   ['all', 'All Reports'],
//   ['account', 'Account Reports'],
//   ['detection', 'Detection Reports'],
//   ['engagement', 'Engagement Reports'],
// ]

// const CATEGORY_LABELS = {
//   account: 'Full Analysis',
//   detection: 'Bot Detection',
//   engagement: 'Engagement',
// }

// // ==================================================
// // CATEGORY
// // ==================================================

// const getCategory = (report) => {
//   const category = String(
//     report?.category ||
//     report?.report_category ||
//     '',
//   ).toLowerCase()

//   if (['account', 'detection', 'engagement'].includes(category)) {
//     return category
//   }

//   const type = String(
//     report?.type ||
//     report?.report_type ||
//     '',
//   ).toLowerCase()

//   if (type.includes('engagement')) return 'engagement'

//   if (type.includes('bot') || type.includes('detection')) {
//     return 'detection'
//   }

//   return 'account'
// }

// // ==================================================
// // STATUS
// // ==================================================

// const getReportStatus = (item) => {
//   const status =
//     item?.status ||
//     item?.report_status ||
//     item?.report_data?.report_status ||
//     item?.report_data?.status ||
//     item?.result?.report_status ||
//     item?.result?.status ||
//     item?.report?.report_status ||
//     item?.report?.report_data?.report_status ||
//     item?.data?.report_status ||
//     item?.data?.status

//   if (!status) return 'Completed'

//   return String(status)
//     .replace(/_/g, ' ')
//     .replace(/\b\w/g, (char) => char.toUpperCase())
// }

// // ==================================================
// // DETECTION RESULTS EXTRACTION
// // ==================================================

// const extractDetectionResults = (data) => {
//   if (!data || typeof data !== 'object') {
//     return null
//   }

//   const candidates = [
//     data?.report?.report_data?.detection_summary,
//     data?.report?.report_data?.detection_results,
//     data?.report_data?.detection_summary,
//     data?.report_data?.detection_results,
//     data?.detection_summary,
//     data?.detection_results,
//     data?.report?.detection_summary,
//     data?.report?.detection_results,
//     data?.result?.detection_summary,
//     data?.result?.detection_results,
//     data?.result?.report_data?.detection_summary,
//     data?.result?.report_data?.detection_results,
//     data?.data?.report?.report_data?.detection_summary,
//     data?.data?.report?.report_data?.detection_results,
//     data?.data?.report_data?.detection_summary,
//     data?.data?.report_data?.detection_results,
//     data?.data?.detection_summary,
//     data?.data?.detection_results,
//     data?.data?.report?.detection_summary,
//     data?.data?.report?.detection_results,
//     data?.data?.result?.detection_summary,
//     data?.data?.result?.detection_results,
//   ]

//   for (const candidate of candidates) {
//     if (
//       candidate &&
//       typeof candidate === 'object' &&
//       !Array.isArray(candidate) &&
//       Object.keys(candidate).length > 0
//     ) {
//       return candidate
//     }
//   }

//   const searchNested = (obj, depth = 0) => {
//     if (!obj || typeof obj !== 'object' || depth > 8) {
//       return null
//     }

//     if (
//       obj.detection_summary &&
//       typeof obj.detection_summary === 'object' &&
//       !Array.isArray(obj.detection_summary) &&
//       Object.keys(obj.detection_summary).length > 0
//     ) {
//       return obj.detection_summary
//     }

//     if (
//       obj.detection_results &&
//       typeof obj.detection_results === 'object' &&
//       !Array.isArray(obj.detection_results) &&
//       Object.keys(obj.detection_results).length > 0
//     ) {
//       return obj.detection_results
//     }

//     for (const value of Object.values(obj)) {
//       if (value && typeof value === 'object') {
//         const found = searchNested(value, depth + 1)

//         if (found) return found
//       }
//     }

//     return null
//   }

//   return searchNested(data)
// }

// // ==================================================
// // NORMALIZE REPORT
// // ==================================================

// const normalizeReport = (item, index) => {
//   const category = getCategory(item)

//   const accountId =
//     item?.account_id ||
//     item?.username ||
//     item?.request?.account_id ||
//     item?.report_data?.account_id ||
//     item?.report?.account_id ||
//     'Unknown'

//   const detectionResults =
//     extractDetectionResults(item) ||
//     item?.detection_results ||
//     item?.results ||
//     {}

//   return {
//     id:
//       item?.id ||
//       item?.report_id ||
//       `backend-${index}`,

//     at:
//       item?.created_at ||
//       item?.date ||
//       item?.timestamp ||
//       new Date().toISOString(),

//     request: item?.request || {
//       account_id: accountId,
//       detection_results: detectionResults,
//     },

//     response: item,

//     type:
//       item?.type ||
//       item?.report_type ||
//       CATEGORY_LABELS[category],

//     category,

//     status: getReportStatus(item),

//     isBackend: true,
//   }
// }

// // ==================================================
// // GET REPORT ARRAY
// // ==================================================

// const getReportArray = (data) => {
//   if (Array.isArray(data)) return data

//   if (Array.isArray(data?.reports)) return data.reports

//   if (Array.isArray(data?.items)) return data.items

//   if (Array.isArray(data?.data)) return data.data

//   if (Array.isArray(data?.result?.reports)) {
//     return data.result.reports
//   }

//   if (Array.isArray(data?.data?.reports)) {
//     return data.data.reports
//   }

//   if (Array.isArray(data?.result)) {
//     return data.result
//   }

//   return []
// }

// // ==================================================
// // REPORT DATA HELPERS
// // ==================================================

// const getReportRoot = (data) => {
//   if (!data) return {}

//   return (
//     data?.data?.report ||
//     data?.report ||
//     data?.data ||
//     data
//   )
// }

// const getReportData = (data) => {
//   const root = getReportRoot(data)

//   return (
//     root?.report_data ||
//     root?.data?.report_data ||
//     root?.result?.report_data ||
//     root?.report?.report_data ||
//     root?.report_data ||
//     root
//   )
// }

// // ==================================================
// // RISK HELPERS
// // ==================================================

// const getRiskLevel = (data) => {
//   const summary = extractDetectionResults(data) || {}

//   const riskAnalysis =
//     summary?.risk_analysis ||
//     getReportData(data)?.risk_analysis ||
//     data?.risk_analysis ||
//     {}

//   return (
//     riskAnalysis?.risk_classification ||
//     riskAnalysis?.risk_level ||
//     riskAnalysis?.classification ||
//     'Not Available'
//   )
// }

// const getRiskScore = (data) => {
//   const summary = extractDetectionResults(data) || {}

//   const riskAnalysis =
//     summary?.risk_analysis ||
//     getReportData(data)?.risk_analysis ||
//     data?.risk_analysis ||
//     {}

//   return (
//     riskAnalysis?.risk_score ??
//     riskAnalysis?.score ??
//     null
//   )
// }

// // ==================================================
// // BOT DETECTION
// // ==================================================

// const getBotStatus = (result) => {
//   if (!result || typeof result !== 'object') {
//     return 'Not Available'
//   }

//   if (result.is_bot === true) return 'Bot Detected'
//   if (result.is_bot === false) return 'Human (Not Detected)'

//   if (result.bot_detected === true) return 'Bot Detected'
//   if (result.bot_detected === false) return 'Human (Not Detected)'

//   const predictedClass = result.predicted_class

//   if (predictedClass === 1 || predictedClass === '1') {
//     return 'Bot Detected'
//   }

//   if (predictedClass === 0 || predictedClass === '0') {
//     return 'Human (Not Detected)'
//   }

//   const predictedLabel = String(
//     result.predicted_label ||
//     result.label ||
//     result.prediction ||
//     '',
//   ).toLowerCase().trim()

//   if (
//     predictedLabel.includes('bot') ||
//     predictedLabel.includes('fake') ||
//     predictedLabel.includes('automated')
//   ) {
//     return 'Bot Detected'
//   }

//   if (
//     predictedLabel.includes('human') ||
//     predictedLabel.includes('real')
//   ) {
//     return 'Human (Not Detected)'
//   }

//   return 'Not Available'
// }

// // ==================================================
// // BOT PROBABILITY
// // ==================================================

// const formatBotProbability = (result) => {
//   if (!result || typeof result !== 'object') {
//     return null
//   }

//   let probability =
//     result.bot_probability ??
//     result.bot_prob ??
//     result.probability ??
//     result.class_probabilities?.['1'] ??
//     result.class_probabilities?.[1] ??
//     result.probabilities?.bot

//   if (
//     probability === undefined ||
//     probability === null ||
//     probability === ''
//   ) {
//     return null
//   }

//   probability = Number(probability)

//   if (!Number.isFinite(probability)) {
//     return null
//   }

//   if (probability >= 0 && probability <= 1) {
//     probability *= 100
//   }

//   return `${Number(probability.toFixed(1))}% Bot Probability`
// }

// // ==================================================
// // DETECTION ROWS
// // ==================================================

// const getDetectionRows = (data) => {
//   const summary = extractDetectionResults(data) || {}

//   const modules = [
//     {
//       key: 'fake_likes',
//       label: 'Fake Likes Detection',
//       scoreKeys: ['risk_score', 'score'],
//     },
//     {
//       key: 'bot_detection',
//       label: 'Bot Detection',
//       scoreKeys: [],
//     },
//     {
//       key: 'fake_followers',
//       label: 'Fake Followers Detection',
//       scoreKeys: ['risk_score', 'score'],
//     },
//     {
//       key: 'coordination',
//       label: 'Coordination Detection',
//       scoreKeys: [],
//     },
//     {
//       key: 'spam_detection',
//       label: 'Spam Detection',
//       scoreKeys: [],
//     },
//     {
//       key: 'fake_engagement',
//       label: 'Fake Engagement Detection',
//       scoreKeys: ['risk_score', 'score'],
//     },
//   ]

//   return modules.map((module) => {
//     const result = summary?.[module.key] || {}

//     let status = 'Not Available'
//     let score = null

//     if (module.key === 'bot_detection') {
//       status = getBotStatus(result)
//       score = formatBotProbability(result)
//     } else if (module.key === 'coordination') {
//       const detected =
//         result?.coordinated_activity_detected ??
//         result?.is_coordinated ??
//         result?.detected

//       if (detected === true) status = 'Detected'
//       else if (detected === false) status = 'Not Detected'
//     } else if (module.key === 'spam_detection') {
//       const detected =
//         result?.spam_detected ??
//         result?.is_spam ??
//         result?.detected

//       if (detected === true) status = 'Detected'
//       else if (detected === false) status = 'Not Detected'
//     } else {
//       status =
//         result?.risk_level ||
//         result?.risk_classification ||
//         result?.classification ||
//         'Not Available'

//       for (const key of module.scoreKeys) {
//         if (
//           result?.[key] !== undefined &&
//           result?.[key] !== null
//         ) {
//           score = result[key]
//           break
//         }
//       }
//     }

//     return {
//       key: module.key,
//       label: module.label,
//       status,
//       score,
//     }
//   })
// }

// // ==================================================
// // DETECTION BADGE
// // ==================================================

// const getDetectionBadgeClass = (status) => {
//   const normalized = String(status).toLowerCase()

//   if (
//     normalized.includes('human') ||
//     normalized.includes('not detected') ||
//     normalized === 'low'
//   ) {
//     return 'success'
//   }

//   if (
//     normalized.includes('bot detected') ||
//     normalized.includes('spam detected') ||
//     normalized === 'detected' ||
//     normalized.includes('high')
//   ) {
//     return 'warning'
//   }

//   if (normalized.includes('medium')) {
//     return 'warning'
//   }

//   return 'neutral'
// }

// // ==================================================
// // RISK BADGE
// // ==================================================

// const getRiskBadgeClass = (level) => {
//   const normalized = String(level).toLowerCase()

//   if (normalized.includes('low')) return 'low'
//   if (normalized.includes('high')) return 'high'
//   if (normalized.includes('medium')) return 'medium'

//   return 'medium'
// }

// // ==================================================
// // PROFESSIONAL PDF
// // ==================================================

// const generateProfessionalPDF = (report, details = null) => {
//   const source = details || report?.response || {}

//   const reportData = getReportData(source)

//   const detectionSummary =
//     extractDetectionResults(source) || {}

//   const accountId =
//     reportData?.account_id ||
//     report?.request?.account_id ||
//     'Unknown'

//   const reportId =
//     reportData?.id ||
//     reportData?.report_id ||
//     report?.id ||
//     'N/A'

//   const riskAnalysis =
//     detectionSummary?.risk_analysis ||
//     reportData?.risk_analysis ||
//     {}

//   const riskScore =
//     riskAnalysis?.risk_score ??
//     riskAnalysis?.score ??
//     null

//   const riskLevel =
//     riskAnalysis?.risk_classification ||
//     riskAnalysis?.risk_level ||
//     riskAnalysis?.classification ||
//     'Not Available'

//   const totalChecks =
//     reportData?.total_checks ??
//     source?.total_checks ??
//     Object.keys(detectionSummary).length

//   const issuesDetected =
//     reportData?.issues_detected ??
//     source?.issues_detected ??
//     0

//   const createdAt =
//     reportData?.created_at ||
//     report?.at ||
//     new Date().toISOString()

//   const detectionRows = getDetectionRows(source)

//   const doc = new jsPDF()

//   const pageWidth = doc.internal.pageSize.getWidth()
//   const pageHeight = doc.internal.pageSize.getHeight()
//   const margin = 15

//   doc.setFillColor(15, 23, 42)
//   doc.rect(0, 0, pageWidth, 42, 'F')

//   doc.setTextColor(255, 255, 255)

//   doc.setFontSize(20)
//   doc.setFont('helvetica', 'bold')
//   doc.text('InfluenceGuard AI', margin, 17)

//   doc.setFontSize(12)
//   doc.setFont('helvetica', 'normal')
//   doc.text(
//     'Influencer Account Detection Report',
//     margin,
//     27,
//   )

//   doc.setFontSize(9)
//   doc.text(`Report ID: ${reportId}`, margin, 35)

//   doc.text(
//     `Generated: ${dateLabel(createdAt)}`,
//     pageWidth - margin,
//     35,
//     { align: 'right' },
//   )

//   let y = 52

//   doc.setTextColor(30, 41, 59)
//   doc.setFontSize(14)
//   doc.setFont('helvetica', 'bold')
//   doc.text('Account Information', margin, y)

//   y += 5

//   autoTable(doc, {
//     startY: y,
//     head: [
//       ['Account ID', 'Report Type', 'Report Status'],
//     ],
//     body: [
//       [
//         accountId,
//         report?.type ||
//           reportData?.report_type ||
//           'Detection Report',
//         reportData?.report_status ||
//           report?.status ||
//           'Completed',
//       ],
//     ],
//     theme: 'grid',
//     styles: {
//       fontSize: 9,
//       cellPadding: 4,
//     },
//     headStyles: {
//       fillColor: [37, 99, 235],
//       textColor: [255, 255, 255],
//       fontStyle: 'bold',
//     },
//     margin: {
//       left: margin,
//       right: margin,
//     },
//   })

//   y = doc.lastAutoTable.finalY + 12

//   doc.setFontSize(14)
//   doc.setFont('helvetica', 'bold')
//   doc.text('Risk Overview', margin, y)

//   y += 5

//   autoTable(doc, {
//     startY: y,
//     head: [[
//       'Overall Risk Score',
//       'Risk Classification',
//       'Total Checks',
//       'Issues Detected',
//     ]],
//     body: [[
//       riskScore !== null ? `${riskScore}/100` : 'Not Available',
//       riskLevel,
//       String(totalChecks),
//       String(issuesDetected),
//     ]],
//     theme: 'grid',
//     styles: {
//       fontSize: 10,
//       cellPadding: 5,
//       halign: 'center',
//     },
//     headStyles: {
//       fillColor: [37, 99, 235],
//       textColor: [255, 255, 255],
//       fontStyle: 'bold',
//       halign: 'center',
//     },
//     margin: {
//       left: margin,
//       right: margin,
//     },
//   })

//   y = doc.lastAutoTable.finalY + 12

//   doc.setFontSize(14)
//   doc.setFont('helvetica', 'bold')
//   doc.text('Detection Summary', margin, y)

//   y += 5

//   autoTable(doc, {
//     startY: y,
//     head: [
//       ['Detection Module', 'Result', 'Score / Details'],
//     ],
//     body: detectionRows.map((row) => [
//       row.label,
//       row.status,
//       row.score !== null && row.score !== undefined
//         ? String(row.score)
//         : 'N/A',
//     ]),
//     theme: 'striped',
//     styles: {
//       fontSize: 9,
//       cellPadding: 4,
//       textColor: [30, 41, 59],
//     },
//     headStyles: {
//       fillColor: [37, 99, 235],
//       textColor: [255, 255, 255],
//       fontStyle: 'bold',
//     },
//     alternateRowStyles: {
//       fillColor: [245, 248, 252],
//     },
//     columnStyles: {
//       0: { cellWidth: 65 },
//       1: { cellWidth: 65 },
//       2: { halign: 'center' },
//     },
//     margin: {
//       left: margin,
//       right: margin,
//     },
//   })

//   y = doc.lastAutoTable.finalY + 12

//   if (y > 240) {
//     doc.addPage()
//     y = 20
//   }

//   doc.setFontSize(14)
//   doc.setFont('helvetica', 'bold')
//   doc.text('Conclusion', margin, y)

//   y += 8

//   doc.setFontSize(10)
//   doc.setFont('helvetica', 'normal')

//   const conclusion =
//     `This account has been assessed as ${riskLevel} ` +
//     `based on the detection results available in this report. ` +
//     `${issuesDetected} issue(s) were reported across ` +
//     `${totalChecks} detection checks.`

//   doc.text(conclusion, margin, y, {
//     maxWidth: pageWidth - margin * 2,
//   })

//   y += 18

//   if (y > 260) {
//     doc.addPage()
//     y = 20
//   }

//   doc.setFillColor(241, 245, 249)

//   doc.rect(
//     margin,
//     y,
//     pageWidth - margin * 2,
//     25,
//     'F',
//   )

//   doc.setFontSize(8)
//   doc.setFont('helvetica', 'bold')
//   doc.text('Disclaimer', margin + 4, y + 6)

//   doc.setFont('helvetica', 'normal')

//   doc.text(
//     'This report summarizes the supplied detection results. It does not independently verify Instagram account activity or live data.',
//     margin + 4,
//     y + 12,
//     {
//       maxWidth: pageWidth - margin * 2 - 8,
//     },
//   )

//   const pageCount = doc.internal.getNumberOfPages()

//   for (let i = 1; i <= pageCount; i++) {
//     doc.setPage(i)

//     doc.setFontSize(8)
//     doc.setTextColor(120, 120, 120)

//     doc.text(
//       'InfluenceGuard AI | Detection Report',
//       margin,
//       pageHeight - 8,
//     )

//     doc.text(
//       `Page ${i} of ${pageCount}`,
//       pageWidth - margin,
//       pageHeight - 8,
//       { align: 'right' },
//     )
//   }

//   doc.save(`InfluenceGuard-Report-${reportId}.pdf`)
// }

// // ==================================================
// // REPORTS PAGE
// // ==================================================

// export default function Reports() {
//   const {
//     reports: contextReports,
//     addReport,
//   } = useResults()

//   const [backendReports, setBackendReports] = useState([])
//   const [fetching, setFetching] = useState(true)
//   const [fetchError, setFetchError] = useState('')

//   const [tab, setTab] = useState('all')
//   const [showForm, setShowForm] = useState(false)
//   const [view, setView] = useState(null)

//   const [detailsLoading, setDetailsLoading] = useState(false)
//   const [detailsError, setDetailsError] = useState('')

//   const [deletingId, setDeletingId] = useState(null)
//   const [exportingId, setExportingId] = useState(null)

//   const [f, setF] = useState({
//     account_id: '',
//     type: 'Full Analysis',
//     is_bot: true,
//     bot_risk: 'High',
//     spam: true,
//     followers_risk: 'Medium',
//     coordinated: true,
//   })

//   const [result, setResult] = useState(null)
//   const [error, setError] = useState('')
//   const [loading, setLoading] = useState(false)

//   // INPUT HANDLER

//   const set = (key, value) => {
//     setF((prev) => ({
//       ...prev,
//       [key]: value,
//     }))
//   }

//   // FETCH REPORTS

//   const fetchBackendReports = async (category = tab) => {
//     setFetching(true)
//     setFetchError('')

//     try {
//       const apiCategory =
//         category === 'all' ? '' : category

//       const data = await getReports(apiCategory)

//       console.log('Backend Reports API Response:', data)

//       const formattedData = getReportArray(data).map(
//         (item, index) => normalizeReport(item, index),
//       )

//       console.log('Formatted Backend Reports:', formattedData)

//       setBackendReports(formattedData)
//     } catch (err) {
//       console.error('Backend reports error:', err)

//       setFetchError(
//         err.message || 'Failed to fetch reports.',
//       )

//       setBackendReports([])
//     } finally {
//       setFetching(false)
//     }
//   }

//   useEffect(() => {
//     fetchBackendReports(tab)
//   }, [tab])

//   // CREATE REPORT

//   const submit = async (e) => {
//     e.preventDefault()

//     setError('')
//     setResult(null)

//     if (!f.account_id.trim()) {
//       setError('Account ID is required.')
//       return
//     }

//     const payload = {
//       account_id: f.account_id.trim(),

//       detection_results: {
//         bot_detection: {
//           is_bot: f.is_bot,
//           risk_level: f.bot_risk,
//         },
//         spam_detection: {
//           spam_detected: f.spam,
//         },
//         fake_followers: {
//           risk_level: f.followers_risk,
//         },
//         coordination: {
//           coordinated_activity_detected: f.coordinated,
//         },
//       },
//     }

//     setLoading(true)

//     try {
//       const data = await createDetectionReport(payload)

//       setResult(data)

//       addReport(payload, data, f.type)

//       await fetchBackendReports(tab)
//     } catch (err) {
//       console.error('Create report error:', err)

//       setResult(null)

//       setError(
//         err.message || 'Failed to create report.',
//       )
//     } finally {
//       setLoading(false)
//     }
//   }

//   // MERGE REPORTS

//   const allReports = [
//     ...backendReports,

//     ...contextReports.filter(
//       (localReport) =>
//         !backendReports.some(
//           (backendReport) =>
//             String(backendReport.id) ===
//             String(localReport.id),
//         ),
//     ),
//   ]

//   // DEBUG REPORT SOURCE

//   console.log('Reports Debug:', {
//     backendReports,
//     backendReportsCount: backendReports.length,

//     contextReports,
//     contextReportsCount: contextReports.length,

//     totalVisibleReports: allReports.length,

//     backendReportIds: backendReports.map((r) => r.id),
//     contextReportIds: contextReports.map((r) => r.id),
//   })

//   // FILTER REPORTS

//   const rows = allReports.filter((report) => {
//     if (tab === 'all') return true

//     if (report.isBackend) {
//       return report.category === tab
//     }

//     const type = report.type?.toLowerCase() || ''

//     if (tab === 'account') {
//       return (
//         type.includes('full') ||
//         type.includes('account')
//       )
//     }

//     if (tab === 'detection') {
//       return (
//         type.includes('bot') ||
//         type.includes('detection')
//       )
//     }

//     if (tab === 'engagement') {
//       return type.includes('engagement')
//     }

//     return true
//   })

//   // VIEW REPORT

//   const handleView = async (report) => {
//     setView(report)

//     setDetailsError('')
//     setDetailsLoading(false)

//     if (!report.isBackend) return

//     setDetailsLoading(true)

//     try {
//       const details = await getReportDetails(report.id)

//       setView((prev) => ({
//         ...prev,
//         details,
//       }))
//     } catch (err) {
//       console.error('Report details error:', err)

//       setDetailsError(
//         err.message || 'Unable to fetch report details.',
//       )
//     } finally {
//       setDetailsLoading(false)
//     }
//   }

//   // DELETE REPORT

//   const handleDelete = async (report) => {
//     if (!report.isBackend) {
//       alert(
//         'This report is stored locally and cannot be deleted through the backend.',
//       )
//       return
//     }

//     const confirmed = window.confirm(
//       `Are you sure you want to delete report ${report.id}?`,
//     )

//     if (!confirmed) return

//     setDeletingId(report.id)

//     try {
//       await deleteReport(report.id)

//       setBackendReports((prev) =>
//         prev.filter((r) => r.id !== report.id),
//       )

//       if (view?.id === report.id) {
//         setView(null)
//       }
//     } catch (err) {
//       alert(err.message || 'Failed to delete report.')
//     } finally {
//       setDeletingId(null)
//     }
//   }

//   // EXPORT REPORT

//   const handleExport = async (report, format) => {
//     setExportingId(`${report.id}-${format}`)

//     try {
//       if (format === 'pdf') {
//         let details = report.response || {}

//         if (report.isBackend) {
//           try {
//             const fetchedDetails = await getReportDetails(report.id)

//             if (fetchedDetails) {
//               details = fetchedDetails
//             }
//           } catch (detailsError) {
//             console.warn(
//               'Could not fetch report details. Using available report data.',
//               detailsError,
//             )
//           }
//         }

//         generateProfessionalPDF(report, details)
//         return
//       }

//       if (format === 'csv') {
//         if (!report.isBackend) {
//           alert('CSV export is available for backend reports only.')
//           return
//         }

//         const blob = await exportReport(report.id, 'csv')
//         const url = window.URL.createObjectURL(blob)

//         const link = document.createElement('a')
//         link.href = url
//         link.download = `InfluenceGuard-Report-${report.id}.csv`

//         document.body.appendChild(link)
//         link.click()
//         link.remove()

//         window.URL.revokeObjectURL(url)
//       }
//     } catch (err) {
//       console.error('Export error:', err)

//       alert(
//         `${format.toUpperCase()} download failed: ${
//           err.message || 'Unknown error'
//         }`,
//       )
//     } finally {
//       setExportingId(null)
//     }
//   }

//   // EXPORT ALL CSV

//   const exportAllCsv = () => {
//     if (!rows.length) return

//     const csv = toCSV(
//       rows.map((report) => ({
//         date: dateLabel(report.at),
//         account: report.request?.account_id || 'Unknown',
//         type: report.type,
//         status: report.status || 'Completed',
//         report_id: report.id,
//       })),
//     )

//     downloadFile(
//       'reports.csv',
//       csv,
//       'text/csv',
//     )
//   }

//   // FORM COMPONENTS

//   const bool = (key) => (
//     <select
//       value={String(f[key])}
//       onChange={(e) =>
//         set(key, e.target.value === 'true')
//       }
//     >
//       <option value="true">Yes</option>
//       <option value="false">No</option>
//     </select>
//   )

//   const level = (key) => (
//     <select
//       value={f[key]}
//       onChange={(e) => set(key, e.target.value)}
//     >
//       {LEVELS.map((l) => (
//         <option key={l}>{l}</option>
//       ))}
//     </select>
//   )

//   // REPORT VIEW DATA

//   const reportSource =
//     view?.details ||
//     view?.response ||
//     {}

//   const reportData = getReportData(reportSource)

//   const detectionResults =
//     extractDetectionResults(reportSource) || {}

//   const reportAccount =
//     reportData?.account_id ||
//     view?.request?.account_id ||
//     'Unknown'

//   const reportId =
//     reportData?.id ||
//     reportData?.report_id ||
//     view?.id ||
//     'N/A'

//   const riskScore = getRiskScore(reportSource)
//   const riskLevel = getRiskLevel(reportSource)
//   const detectionRows = getDetectionRows(reportSource)

//   const totalChecks =
//     reportData?.total_checks ??
//     reportData?.report?.total_checks ??
//     view?.response?.total_checks ??
//     Object.keys(detectionResults).length

//   const issuesDetected =
//     reportData?.issues_detected ??
//     reportData?.report?.issues_detected ??
//     view?.response?.issues_detected ??
//     0

//   const reportStatus =
//     reportData?.report_status ||
//     reportData?.status ||
//     view?.status ||
//     'Completed'

//   // ==================================================
//   // UI
//   // ==================================================

//   return (
//     <div className="page-stack">

//       {/* REPORTS TABLE */}

//       <section className="panel">

//         <div className="panel-heading">

//           <div className="tabs flat">
//             {TABS.map(([key, label]) => (
//               <button
//                 key={key}
//                 className={tab === key ? 'on' : ''}
//                 onClick={() => setTab(key)}
//               >
//                 {label}
//               </button>
//             ))}
//           </div>

//           <div className="row-gap">

//             <button
//               className="view-all"
//               onClick={() => setShowForm((s) => !s)}
//             >
//               <Plus size={14} />
//               New Report
//             </button>

//             <button
//               className="primary-btn small"
//               onClick={exportAllCsv}
//               disabled={!rows.length}
//             >
//               <Download size={13} />
//               Export CSV
//             </button>

//           </div>
//         </div>

//         {fetchError && (
//           <div className="form-error">
//             {fetchError}
//           </div>
//         )}

//         <div className="table-wrap">

//           <table>

//             <thead>
//               <tr>
//                 <th>Date</th>
//                 <th>Account</th>
//                 <th>Report Type</th>
//                 <th>Status</th>
//                 <th>Action</th>
//               </tr>
//             </thead>

//             <tbody>

//               {fetching ? (
//                 <tr>
//                   <td colSpan="5" className="empty-row">
//                     Loading reports from backend...
//                   </td>
//                 </tr>
//               ) : rows.length > 0 ? (

//                 rows.map((report) => {
//                   const status =
//                     report.status || 'Completed'

//                   return (
//                     <tr
//                       key={`${report.isBackend ? 'backend' : 'local'}-${report.id}`}
//                     >

//                       <td>
//                         {dateLabel(report.at)}
//                       </td>

//                       <td>
//                         <strong>
//                           {report.request?.account_id ||
//                             report.response?.account_id ||
//                             'Unknown'}
//                         </strong>
//                       </td>

//                       <td>
//                         {report.type}
//                       </td>

//                       <td>
//                         <span className="risk-badge">
//                           {status}
//                         </span>
//                       </td>

//                       <td>
//                         <div className="row-gap">

//                           <button
//                             className="view-all"
//                             onClick={() => handleView(report)}
//                             title="View report"
//                           >
//                             <Eye size={14} />
//                             View
//                           </button>

//                           <button
//                             className="view-all"
//                             onClick={() => handleExport(report, 'pdf')}
//                             disabled={
//                               exportingId === `${report.id}-pdf`
//                             }
//                             title="Download PDF"
//                           >
//                             <FileDown size={14} />
//                             {exportingId === `${report.id}-pdf`
//                               ? 'Downloading...'
//                               : 'PDF'}
//                           </button>

//                           {report.isBackend && (
//                             <>
//                               <button
//                                 className="view-all"
//                                 onClick={() => handleExport(report, 'csv')}
//                                 disabled={
//                                   exportingId === `${report.id}-csv`
//                                 }
//                                 title="Download CSV"
//                               >
//                                 <Download size={14} />
//                                 CSV
//                               </button>

//                               <button
//                                 className="view-all"
//                                 onClick={() => handleDelete(report)}
//                                 disabled={deletingId === report.id}
//                                 title="Delete report"
//                               >
//                                 <Trash2 size={14} />
//                                 {deletingId === report.id
//                                   ? 'Deleting...'
//                                   : 'Delete'}
//                               </button>
//                             </>
//                           )}

//                         </div>
//                       </td>

//                     </tr>
//                   )
//                 })

//               ) : (

//                 <tr>
//                   <td colSpan="5" className="empty-row">
//                     No reports found. Create a new report
//                     or check backend connection.
//                   </td>
//                 </tr>

//               )}

//             </tbody>
//           </table>
//         </div>
//       </section>

//       {/* CREATE REPORT FORM */}

//       {showForm && (
//         <form
//           className="panel detector"
//           onSubmit={submit}
//         >

//           <div className="panel-heading">

//             <div>
//               <h3>Create Detection Report</h3>

//               <p>
//                 Saves the report through the backend.
//               </p>
//             </div>

//             <MethodTag type="stored" />

//           </div>

//           <div className="info-line">
//             Detection results are NOT saved automatically.
//             Only reports saved here are stored and counted on the Dashboard.
//           </div>

//           <div className="form-grid">

//             <label className="fld">
//               <span>Account ID</span>

//               <input
//                 value={f.account_id}
//                 onChange={(e) =>
//                   set('account_id', e.target.value)
//                 }
//                 placeholder="Enter account ID"
//               />
//             </label>

//             <label className="fld">
//               <span>Report type</span>

//               <select
//                 value={f.type}
//                 onChange={(e) =>
//                   set('type', e.target.value)
//                 }
//               >
//                 {TYPES.map((type) => (
//                   <option key={type}>
//                     {type}
//                   </option>
//                 ))}
//               </select>
//             </label>

//             <label className="fld">
//               <span>Is bot</span>
//               {bool('is_bot')}
//             </label>

//             <label className="fld">
//               <span>Bot risk level</span>
//               {level('bot_risk')}
//             </label>

//             <label className="fld">
//               <span>Spam detected</span>
//               {bool('spam')}
//             </label>

//             <label className="fld">
//               <span>Fake followers risk</span>
//               {level('followers_risk')}
//             </label>

//             <label className="fld">
//               <span>Coordinated activity detected</span>
//               {bool('coordinated')}
//             </label>

//           </div>

//           {error && (
//             <div className="form-error">
//               {error}
//             </div>
//           )}

//           <button
//             className="primary-btn"
//             disabled={loading}
//           >
//             {loading
//               ? 'Saving...'
//               : 'Generate & Save Report'}
//           </button>

//           {result && (
//             <ResultView
//               data={result}
//               method="stored"
//               title="Report saved"
//             />
//           )}

//         </form>
//       )}

//       {/* REPORT MODAL */}

//       {view && (
//         <div
//           className="modal-back"
//           onClick={() => setView(null)}
//         >

//           <div
//             className="modal report-modal"
//             onClick={(e) => e.stopPropagation()}
//           >

//             <div className="report-header">

//               <div className="report-header-title">
//                 <div className="report-logo">
//                   <ShieldCheck size={24} />
//                 </div>

//                 <div>
//                   <h2>Influencer Account Detection Report</h2>

//                   <p>
//                     Account: <strong>{reportAccount}</strong>
//                   </p>
//                 </div>
//               </div>

//               <button
//                 className="icon-button"
//                 onClick={() => setView(null)}
//               >
//                 <X size={18} />
//               </button>

//             </div>

//             <div className="report-meta">
//               <span>
//                 <FileText size={14} />
//                 Report ID: {reportId}
//               </span>

//               <span>
//                 {dateLabel(view.at)}
//               </span>
//             </div>

//             {detailsLoading && (
//               <div className="empty-row">
//                 Loading report details...
//               </div>
//             )}

//             {detailsError && (
//               <div className="form-error">
//                 {detailsError}
//               </div>
//             )}

//             {!detailsLoading && (

//               <div className="professional-report">

//                 <section className="report-risk-overview">

//                   <div className="report-risk-card">

//                     <div className="report-risk-icon">
//                       <Activity size={20} />
//                     </div>

//                     <div>
//                       <span className="report-label">
//                         Overall Risk Score
//                       </span>

//                       <div className="report-score">
//                         {riskScore !== null
//                           ? `${riskScore}/100`
//                           : 'N/A'}
//                       </div>

//                       <span
//                         className={`report-risk-badge ${getRiskBadgeClass(riskLevel)}`}
//                       >
//                         {riskLevel}
//                       </span>
//                     </div>

//                   </div>

//                   <div className="report-stat-card">

//                     <span className="report-label">
//                       Total Checks
//                     </span>

//                     <strong>{totalChecks}</strong>

//                     <span className="report-stat-caption">
//                       Detection modules
//                     </span>

//                   </div>

//                   <div className="report-stat-card">

//                     <span className="report-label">
//                       Issues Detected
//                     </span>

//                     <strong>{issuesDetected}</strong>

//                     <span className="report-stat-caption">
//                       Identified issues
//                     </span>

//                   </div>

//                 </section>

//                 <section className="report-block">

//                   <div className="report-section-title">
//                     <div className="report-section-icon">
//                       <ShieldCheck size={18} />
//                     </div>

//                     <div>
//                       <h3>Detection Summary</h3>

//                       <p>
//                         Results from the available detection modules
//                       </p>
//                     </div>
//                   </div>

//                   <div className="report-table-wrap">

//                     <table className="professional-report-table">

//                       <thead>
//                         <tr>
//                           <th>Detection Module</th>
//                           <th>Result</th>
//                           <th>Score / Details</th>
//                         </tr>
//                       </thead>

//                       <tbody>
//                         {detectionRows.map((row) => (
//                           <tr key={row.key}>

//                             <td>
//                               <strong>{row.label}</strong>
//                             </td>

//                             <td>
//                               <span
//                                 className={`report-result-badge ${getDetectionBadgeClass(row.status)}`}
//                               >
//                                 {row.status}
//                               </span>
//                             </td>

//                             <td>
//                               {row.score !== null &&
//                               row.score !== undefined
//                                 ? row.score
//                                 : '—'}
//                             </td>

//                           </tr>
//                         ))}
//                       </tbody>

//                     </table>

//                   </div>

//                 </section>

//                 <section className="report-block">

//                   <div className="report-section-title">
//                     <div className="report-section-icon">
//                       <AlertTriangle size={18} />
//                     </div>

//                     <div>
//                       <h3>Risk Assessment</h3>

//                       <p>
//                         Overall assessment based on available results
//                       </p>
//                     </div>
//                   </div>

//                   <div className="report-assessment">

//                     <div className="report-assessment-score">
//                       <span>Risk Score</span>

//                       <strong>
//                         {riskScore !== null
//                           ? `${riskScore}/100`
//                           : 'Not Available'}
//                       </strong>
//                     </div>

//                     <div className="report-assessment-description">
//                       <span className="report-label">
//                         Risk Classification
//                       </span>

//                       <span
//                         className={`report-risk-badge ${getRiskBadgeClass(riskLevel)}`}
//                       >
//                         {riskLevel}
//                       </span>

//                       <p>
//                         This classification is based on the detection
//                         results received from the backend.
//                       </p>
//                     </div>

//                   </div>

//                 </section>

//                 <section className="report-block">

//                   <div className="report-section-title">
//                     <div className="report-section-icon">
//                       <FileText size={18} />
//                     </div>

//                     <div>
//                       <h3>Report Information</h3>

//                       <p>
//                         Details of this saved report
//                       </p>
//                     </div>
//                   </div>

//                   <div className="report-information-grid">

//                     <div className="report-information-item">
//                       <span>Report ID</span>
//                       <strong>{reportId}</strong>
//                     </div>

//                     <div className="report-information-item">
//                       <span>Account</span>
//                       <strong>{reportAccount}</strong>
//                     </div>

//                     <div className="report-information-item">
//                       <span>Report Type</span>
//                       <strong>{view.type || 'Detection Report'}</strong>
//                     </div>

//                     <div className="report-information-item">
//                       <span>Total Checks</span>
//                       <strong>{totalChecks}</strong>
//                     </div>

//                     <div className="report-information-item">
//                       <span>Issues Detected</span>
//                       <strong>{issuesDetected}</strong>
//                     </div>

//                     <div className="report-information-item">
//                       <span>Report Status</span>
//                       <strong>{reportStatus}</strong>
//                     </div>

//                     <div className="report-information-item">
//                       <span>Created Date</span>
//                       <strong>{dateLabel(view.at)}</strong>
//                     </div>

//                   </div>

//                 </section>

//                 <section className="report-conclusion">

//                   <div className="report-conclusion-icon">
//                     <ShieldCheck size={20} />
//                   </div>

//                   <div>
//                     <h3>Conclusion</h3>

//                     <p>
//                       This account has been assessed as
//                       <strong> {riskLevel}</strong> based on the
//                       detection results available in this report.
//                     </p>
//                   </div>

//                 </section>

//                 <div className="report-disclaimer">
//                   <strong>Disclaimer:</strong> This report summarizes
//                   the supplied detection results. It does not independently
//                   verify Instagram account activity or live data.
//                 </div>

//               </div>
//             )}

//             <div className="report-modal-actions">

//               <button
//                 className="primary-btn small"
//                 onClick={() => handleExport(view, 'pdf')}
//                 disabled={exportingId === `${view.id}-pdf`}
//               >
//                 <FileDown size={14} />

//                 {exportingId === `${view.id}-pdf`
//                   ? 'Downloading...'
//                   : 'Download PDF'}
//               </button>

//               {view.isBackend && (
//                 <>
//                   <button
//                     className="primary-btn small"
//                     onClick={() => handleExport(view, 'csv')}
//                     disabled={exportingId === `${view.id}-csv`}
//                   >
//                     <Download size={14} />

//                     {exportingId === `${view.id}-csv`
//                       ? 'Downloading...'
//                       : 'Download CSV'}
//                   </button>

//                   <button
//                     className="view-all"
//                     onClick={() => handleDelete(view)}
//                     disabled={deletingId === view.id}
//                   >
//                     <Trash2 size={14} />
//                     Delete Report
//                   </button>
//                 </>
//               )}

//             </div>

//           </div>
//         </div>
//       )}

//     </div>
//   )
// }





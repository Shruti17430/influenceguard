export const formatNumber = (n) =>
  typeof n === 'number' ? n.toLocaleString('en-IN') : n ?? '-'

export const formatCompact = (n) =>
  typeof n === 'number'
    ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
    : n ?? '-'

export const formatPercent = (n, digits = 0) =>
  typeof n === 'number' ? `${n.toFixed(digits)}%` : n ?? '-'

export const riskLevel = (score) => (score >= 75 ? 'High' : score >= 45 ? 'Medium' : 'Low')

export const downloadFile = (filename, content, mime = 'text/plain') => {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export const toCSV = (rows) => {
  if (!rows?.length) return ''
  const cols = Object.keys(rows[0])
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n')
}

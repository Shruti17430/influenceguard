export const flatten = (obj, prefix = '') =>
  Object.entries(obj ?? {}).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) return flatten(v, key)
    return [[key, v]]
  })

export const prettyKey = (k) => k.split('.').map((p) => p.replace(/_/g, ' ')).join(' › ')

// Finds a headline score (0-100) and a risk level if the response contains them.
export function findHeadline(data) {
  if (!data || typeof data !== 'object') return {}
  const rows = flatten(data)
  const num = rows.find(([k, v]) => typeof v === 'number' && /(probab|risk_score|score|confidence)/i.test(k))
  const lvl = rows.find(([, v]) => typeof v === 'string' && /^(low|medium|high)$/i.test(v))
  let score = num ? num[1] : undefined
  if (score !== undefined && score <= 1 && /probab|confidence/i.test(num[0])) score *= 100
  return {
    score: score !== undefined ? Math.max(0, Math.min(100, score)) : undefined,
    scoreKey: num?.[0],
    level: lvl ? lvl[1][0].toUpperCase() + lvl[1].slice(1).toLowerCase() : undefined,
  }
}

// Look for communities (array of arrays) anywhere in the response.
export function findCommunities(data) {
  const entry = flatten(data).find(([k]) => /communit/i.test(k))
  if (!entry) return null
  const v = entry[1]
  if (Array.isArray(v) && v.length && v.every((g) => Array.isArray(g))) return v.map((g) => g.map(String))
  return null
}

export const timeLabel = (iso) => new Date(iso).toLocaleTimeString()
export const dateLabel = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

// ---- helpers used by the new dashboard-style pages ----
export const findNumber = (data, re) => {
  const e = flatten(data).find(([k, v]) => typeof v === 'number' && re.test(k))
  return e ? e[1] : undefined
}
export const findBool = (data, re) => {
  const e = flatten(data).find(([k, v]) => typeof v === 'boolean' && re.test(k))
  return e ? e[1] : undefined
}
export const LEVEL_SCORE = { Low: 15, Medium: 50, High: 85 }
export const levelFromScore = (s) => (s >= 75 ? 'High' : s >= 45 ? 'Medium' : 'Low')

// One 0-100 number + level for any detector response (uses the API score if present, else the level).
export function summarize(data) {
  if (!data) return { score: undefined, level: undefined }
  const { score, level } = findHeadline(data)
  const s = score ?? (level ? LEVEL_SCORE[level] : undefined)
  return { score: s, level: level ?? (s !== undefined ? levelFromScore(s) : undefined) }
}

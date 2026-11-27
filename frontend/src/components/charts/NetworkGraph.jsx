import { useMemo } from 'react'

const W = 720
const H = 420
const PALETTE = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#94a3b8']

// Union-find: connected components computed from the input edges (used when the API gives no communities).
function components(edges) {
  const parent = {}
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])))
  edges.forEach(({ source, target }) => {
    parent[source] ??= source
    parent[target] ??= target
    parent[find(source)] = find(target)
  })
  const groups = {}
  Object.keys(parent).forEach((n) => { (groups[find(n)] ||= []).push(n) })
  return Object.values(groups)
}

export default function NetworkGraph({ edges, communities }) {
  const { groups, source } = useMemo(() => {
    if (communities?.length) return { groups: communities, source: 'communities from API' }
    return { groups: components(edges), source: 'connected components (computed in browser)' }
  }, [edges, communities])

  const { pos, colorOf, hub } = useMemo(() => {
    const pos = {}
    const colorOf = {}
    groups.forEach((g, gi) => {
      const cx = W * ((gi + 1) / (groups.length + 1))
      const r = Math.min(130, 34 + g.length * 14)
      g.forEach((n, i) => {
        const a = (i / g.length) * Math.PI * 2 - Math.PI / 2
        pos[n] = { x: cx + (g.length === 1 ? 0 : r * Math.cos(a)), y: H / 2 + (g.length === 1 ? 0 : r * Math.sin(a)) }
        colorOf[n] = PALETTE[gi % PALETTE.length]
      })
    })
    const deg = {}
    edges.forEach((e) => { deg[e.source] = (deg[e.source] || 0) + 1; deg[e.target] = (deg[e.target] || 0) + 1 })
    const hub = Object.entries(deg).sort((a, b) => b[1] - a[1])[0]?.[0]
    return { pos, colorOf, hub }
  }, [groups, edges])

  return (
    <div>
      <div className="graph-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="graph-svg">
          {edges.map((e, i) => pos[e.source] && pos[e.target] && (
            <line key={i} x1={pos[e.source].x} y1={pos[e.source].y} x2={pos[e.target].x} y2={pos[e.target].y} stroke="#3b4a86" strokeWidth="1.5" />
          ))}
          {Object.entries(pos).map(([n, p]) => (
            <g key={n}>
              <circle cx={p.x} cy={p.y} r={n === hub ? 22 : 14} fill={colorOf[n]} opacity="0.18" />
              <circle cx={p.x} cy={p.y} r={n === hub ? 13 : 8} fill={colorOf[n]} stroke="#0a1130" strokeWidth="2" />
              <text x={p.x} y={p.y + 30} textAnchor="middle" fontSize="11" fill="#8d98c4">{n}</text>
            </g>
          ))}
        </svg>
      </div>
      <p className="muted-text">Node colours show {source}. Groups: {groups.length}.</p>
    </div>
  )
}

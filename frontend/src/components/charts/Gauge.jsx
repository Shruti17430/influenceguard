// Half-circle risk gauge (0-100) with green -> yellow -> red track.
export default function Gauge({ value = 0, level }) {
  const v = Math.max(0, Math.min(100, value))
  const theta = Math.PI * (1 - v / 100)
  const mx = 100 + 80 * Math.cos(theta)
  const my = 100 - 80 * Math.sin(theta)
  return (
    <div className="gauge-wrap">
      <svg viewBox="0 0 200 118">
        <defs>
          <linearGradient id="gaugeGrad" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="14" strokeLinecap="round" />
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="url(#gaugeGrad)" strokeWidth="14" strokeLinecap="round" />
        <circle cx={mx} cy={my} r="9" fill="#fff" stroke="#0a1130" strokeWidth="4" />
      </svg>
      <div className="gauge-text">
        <strong>{Math.round(v)}</strong><span>/ 100</span>
        {level && <em className={`lvl ${level.toLowerCase()}`}>{level} Risk</em>}
      </div>
    </div>
  )
}

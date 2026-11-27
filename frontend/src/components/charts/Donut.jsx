// Simple SVG donut. segments: [{ value, color }]. Children are drawn in the centre.
export default function Donut({ segments, size = 150, thickness = 11, children }) {
  const r = 50 - thickness / 2
  const C = 2 * Math.PI * r
  const total = segments.reduce((s, x) => s + x.value, 0)
  let acc = 0
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={thickness} />
        {total > 0 && segments.map((s, i) => {
          const len = (s.value / total) * C
          const el = (
            <circle
              key={i} cx="50" cy="50" r={r} fill="none" stroke={s.color} strokeWidth={thickness}
              strokeLinecap="round" strokeDasharray={`${Math.max(len - 2, 0)} ${C}`} strokeDashoffset={-acc}
              transform="rotate(-90 50 50)"
            />
          )
          acc += len
          return el
        })}
      </svg>
      <div className="donut-center">{children}</div>
    </div>
  )
}

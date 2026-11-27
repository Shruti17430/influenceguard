export default function RiskBadge({ level }) {
  return <span className={`risk-badge ${String(level).toLowerCase()}`}>{level}</span>
}

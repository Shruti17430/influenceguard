import RiskBadge from './RiskBadge'
import MethodTag from './MethodTag'
import { flatten, prettyKey, findHeadline } from '../../utils/result'

function Value({ v }) {
  if (v === null || v === undefined) {
    return <span className="muted-text">-</span>
  }

  if (typeof v === 'boolean') {
    return (
      <span className={`pill ${v ? 'pill-yes' : 'pill-no'}`}>
        {v ? 'Yes' : 'No'}
      </span>
    )
  }

  if (typeof v === 'string' && /^(low|medium|high)$/i.test(v)) {
    return (
      <RiskBadge
        level={v[0].toUpperCase() + v.slice(1).toLowerCase()}
      />
    )
  }

  if (typeof v === 'number') {
    return <strong>{Number.isInteger(v) ? v : v.toFixed(3)}</strong>
  }

  if (Array.isArray(v)) {
    if (v.every((x) => x === null || typeof x !== 'object')) {
      return <span>{v.length ? v.join(', ') : '-'}</span>
    }

    return <pre className="mini-pre">{JSON.stringify(v, null, 2)}</pre>
  }

  return <span>{String(v)}</span>
}

export default function ResultView({
  data,
  method,
  title = 'Result',
}) {
  if (!data) return null

  const { score, level } = findHeadline(data)

  const rows =
    typeof data === 'object'
      ? flatten(data)
      : [['value', data]]

  const color =
    level === 'High'
      ? '#ef5b65'
      : level === 'Medium'
        ? '#e6a23c'
        : '#16a37a'

  return (
    <div className="result-box">
      <div className="result-head">
        <h4>{title}</h4>

        {method && <MethodTag type={method} />}
      </div>

      {(score !== undefined || level) && (
        <div className="headline">
          {score !== undefined && (
            <div className="gauge">
              <strong>{score.toFixed(1)}%</strong>

              <div className="gauge-bar">
                <div
                  style={{
                    width: `${score}%`,
                    background: color,
                  }}
                />
              </div>
            </div>
          )}

          {level && <RiskBadge level={level} />}
        </div>
      )}

      <table className="kv-table">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}>
              <th>{prettyKey(k)}</th>

              <td>
                <Value v={v} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
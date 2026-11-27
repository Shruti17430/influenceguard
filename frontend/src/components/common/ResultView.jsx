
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

  // Special display for Spam Comment Detection
  const spamResult = data.result

  if (
    spamResult &&
    typeof spamResult === 'object' &&
    spamResult.predicted_label !== undefined
  ) {
    const label = String(spamResult.predicted_label).toLowerCase()
    const isSpam = label === 'spam'
    const confidence = Number(spamResult.confidence)

    return (
      <div className="result-box">
        <div className="result-head">
          <h4>Spam Detection Result</h4>
          {method && <MethodTag type={method} />}
        </div>

        <div className="headline">
          <span className={`pill ${isSpam ? 'pill-no' : 'pill-yes'}`}>
            {isSpam ? 'Spam Detected' : 'Not Spam'}
          </span>

          {Number.isFinite(confidence) && (
            <div className="gauge">
              <strong>{confidence.toFixed(2)}%</strong>
              <div className="gauge-bar">
                <div
                  style={{
                    width: `${Math.min(100, Math.max(0, confidence))}%`,
                    background: isSpam ? '#ef5b65' : '#16a37a',
                  }}
                />
              </div>
              <small>Model Confidence</small>
            </div>
          )}
        </div>

        <table className="kv-table">
          <tbody>
            <tr>
              <th>Prediction</th>
              <td>
                <strong>{label.toUpperCase()}</strong>
              </td>
            </tr>

            <tr>
              <th>Original Comment</th>
              <td>{spamResult.comment || '-'}</td>
            </tr>

            <tr>
              <th>Analysis Type</th>
              <td>{spamResult.analysis_type || '-'}</td>
            </tr>

            <tr>
              <th>Message</th>
              <td>{data.message || '-'}</td>
            </tr>
          </tbody>
        </table>
      </div>
    )
  }

  // Existing display for all other detections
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


// import RiskBadge from './RiskBadge'
// import MethodTag from './MethodTag'
// import { flatten, prettyKey, findHeadline } from '../../utils/result'

// function Value({ v }) {
//   if (v === null || v === undefined) {
//     return <span className="muted-text">-</span>
//   }

//   if (typeof v === 'boolean') {
//     return (
//       <span className={`pill ${v ? 'pill-yes' : 'pill-no'}`}>
//         {v ? 'Yes' : 'No'}
//       </span>
//     )
//   }

//   if (typeof v === 'string' && /^(low|medium|high)$/i.test(v)) {
//     return (
//       <RiskBadge
//         level={v[0].toUpperCase() + v.slice(1).toLowerCase()}
//       />
//     )
//   }

//   if (typeof v === 'number') {
//     return <strong>{Number.isInteger(v) ? v : v.toFixed(3)}</strong>
//   }

//   if (Array.isArray(v)) {
//     if (v.every((x) => x === null || typeof x !== 'object')) {
//       return <span>{v.length ? v.join(', ') : '-'}</span>
//     }

//     return <pre className="mini-pre">{JSON.stringify(v, null, 2)}</pre>
//   }

//   return <span>{String(v)}</span>
// }

// export default function ResultView({
//   data,
//   method,
//   title = 'Result',
// }) {
//   if (!data) return null

//   const { score, level } = findHeadline(data)

//   const rows =
//     typeof data === 'object'
//       ? flatten(data)
//       : [['value', data]]

//   const color =
//     level === 'High'
//       ? '#ef5b65'
//       : level === 'Medium'
//         ? '#e6a23c'
//         : '#16a37a'

//   return (
//     <div className="result-box">
//       <div className="result-head">
//         <h4>{title}</h4>

//         {method && <MethodTag type={method} />}
//       </div>

//       {(score !== undefined || level) && (
//         <div className="headline">
//           {score !== undefined && (
//             <div className="gauge">
//               <strong>{score.toFixed(1)}%</strong>

//               <div className="gauge-bar">
//                 <div
//                   style={{
//                     width: `${score}%`,
//                     background: color,
//                   }}
//                 />
//               </div>
//             </div>
//           )}

//           {level && <RiskBadge level={level} />}
//         </div>
//       )}

//       <table className="kv-table">
//         <tbody>
//           {rows.map(([k, v]) => (
//             <tr key={k}>
//               <th>{prettyKey(k)}</th>

//               <td>
//                 <Value v={v} />
//               </td>
//             </tr>
//           ))}
//         </tbody>
//       </table>
//     </div>
//   )
// }
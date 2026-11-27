import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import MethodTag from '../components/common/MethodTag'
import ResultView from '../components/common/ResultView'
import { detectCoordinatedActivity } from '../services/detectionService'
import { useResults } from '../context/ResultsContext'

// Demo rows from the backend guide
const DEMO = [
  { account_id: 'user_101', timestamp: '2026-11-18T10:00', text: 'Win a free prize now' },
  { account_id: 'user_102', timestamp: '2026-11-18T10:02', text: 'Win a free prize now' },
  { account_id: 'user_103', timestamp: '2026-11-18T10:03', text: 'Win a free prize now' },
]
const EMPTY = { account_id: '', timestamp: '', text: '' }

export default function CoordinatedActivity() {
  const { saveResult } = useResults()
  const [rows, setRows] = useState(DEMO)
  const [isDemo, setIsDemo] = useState(true)
  const [windowMin, setWindowMin] = useState(5)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const edit = (i, k, v) => { setIsDemo(false); setRows((r) => r.map((x, idx) => (idx === i ? { ...x, [k]: v } : x))) }
  const add = () => { setIsDemo(false); setRows((r) => [...r, { ...EMPTY }]) }
  const remove = (i) => { setIsDemo(false); setRows((r) => r.filter((_, idx) => idx !== i)) }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (rows.length < 2) return setError('Add at least two activities.')
    if (rows.some((r) => !r.account_id.trim() || !r.timestamp || !r.text.trim())) return setError('Fill account id, time and text in every row.')
    if (!(Number(windowMin) > 0)) return setError('Time window must be greater than 0.')
    const payload = {
      activities: rows.map((r) => ({
        account_id: r.account_id.trim(),
        // datetime-local gives "YYYY-MM-DDTHH:mm"; backend example uses seconds too
        timestamp: r.timestamp.length === 16 ? `${r.timestamp}:00` : r.timestamp,
        text: r.text.trim(),
      })),
      time_window_minutes: Number(windowMin),
    }
    setLoading(true)
    try {
      const data = await detectCoordinatedActivity(payload)
      setResult(data); saveResult('coordinated', data)
    } catch (err) {
      setResult(null); setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="panel detector" onSubmit={submit}>
      <div className="panel-heading">
        <div><h3>Coordinated Activity Detection</h3><p>Accounts posting similar text within a short time window.</p></div>
        <MethodTag type="rule" />
      </div>
      {isDemo && <div className="info-line">Demo data from the backend guide is loaded. Edit it or add your own rows.</div>}

      {rows.map((r, i) => (
        <div className="activity-row" key={i}>
          <input placeholder="account_id" value={r.account_id} onChange={(e) => edit(i, 'account_id', e.target.value)} />
          <input type="datetime-local" value={r.timestamp} onChange={(e) => edit(i, 'timestamp', e.target.value)} />
          <input placeholder="text" value={r.text} onChange={(e) => edit(i, 'text', e.target.value)} />
          <button type="button" className="icon-button" onClick={() => remove(i)} title="Remove"><Trash2 size={16} /></button>
        </div>
      ))}

      <div className="row-actions">
        <button type="button" className="view-all" onClick={add}><Plus size={15} /> Add activity</button>
        <label className="inline-fld">Time window (minutes)
          <input type="number" min="1" value={windowMin} onChange={(e) => setWindowMin(e.target.value)} />
        </label>
      </div>

      {error && <div className="form-error">{error}</div>}
      <button className="primary-btn" disabled={loading}>{loading ? 'Analyzing...' : 'Detect Coordination'}</button>
      {result && <ResultView data={result} method="rule" />}
    </form>
  )
}
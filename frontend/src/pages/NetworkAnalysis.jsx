import { useState } from 'react'
import { Check } from 'lucide-react'
import MethodTag from '../components/common/MethodTag'
import NetworkGraph from '../components/charts/NetworkGraph'
import { analyzeNetwork } from '../services/detectionService'
import { useResults } from '../context/ResultsContext'
import { findCommunities, flatten, prettyKey } from '../utils/result'

// Demo connections from the backend guide, one per line.
const DEMO = `user_101,user_102
user_102,user_103
user_103,user_104
user_201,user_202`

// Accepts "a,b", "a -> b" or "a b" per line.
function parse(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [source, target] = l.split(/\s*(?:,|->|\s)\s*/).filter(Boolean)
    return { source, target }
  })
}

export default function NetworkAnalysis() {
  const { saveResult } = useResults()
  const [text, setText] = useState(DEMO)
  const [isDemo, setIsDemo] = useState(true)
  const [edges, setEdges] = useState([])
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const connections = parse(text)
    if (!connections.length || connections.some((c) => !c.source || !c.target)) {
      return setError('Enter one connection per line, like: user_101,user_102')
    }
    setLoading(true)
    try {
      const data = await analyzeNetwork(connections)
      setEdges(connections); setResult(data); saveResult('network', data)
    } catch (err) {
      setResult(null); setError(err.message)
    } finally { setLoading(false) }
  }

  const communities = result ? findCommunities(result) : null
  const nodes = new Set(edges.flatMap((e) => [e.source, e.target]))
  // Clusters = API communities if present, else count of connected pieces computed from edges.
  const clusters = communities ? communities.length : (() => {
    const p = {}; const find = (x) => (p[x] === x ? x : (p[x] = find(p[x])))
    edges.forEach(({ source, target }) => { p[source] ??= source; p[target] ??= target; p[find(source)] = find(target) })
    return new Set(Object.keys(p).map(find)).size
  })()
  const apiRows = result ? flatten(result).filter(([, v]) => !Array.isArray(v)).slice(0, 8) : []

  return (
    <div className="page-stack">
      <section className="dash-grid net-grid">
        <div className="panel">
          <div className="panel-heading"><div><h3>Network Graph</h3><p>Drawn from the connections you submit</p></div><MethodTag type="rule" /></div>
          {result ? <NetworkGraph edges={edges} communities={communities} /> : <p className="muted-text center-text">Submit connections to draw the network.</p>}
        </div>

        <div className="panel">
          <div className="panel-heading"><div><h3>Network Summary</h3></div></div>
          <ul className="result-list">
            <li><span>Total Connections</span><b>{result ? edges.length : '-'}</b></li>
            <li><span>Accounts in Network</span><b>{result ? nodes.size : '-'}</b></li>
            <li><span>Clusters Found</span><b>{result ? clusters : '-'}</b></li>
          </ul>
          {result && (
            <>
              <h4 className="sub-title">Key Findings (from API)</h4>
              <ul className="result-list">
                {apiRows.map(([k, v]) => (
                  <li key={k}><span><Check size={14} />{prettyKey(k)}</span><b>{typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(3)) : String(v)}</b></li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>

      <form className="panel detector" onSubmit={submit}>
        <div className="panel-heading"><div><h3>Connections</h3><p>Source, target - one per line.</p></div></div>
        {isDemo && <div className="info-line">Demo connections from the backend guide are loaded. Replace them with your own.</div>}
        <textarea className="text-area" rows={6} value={text} onChange={(e) => { setText(e.target.value); setIsDemo(false) }} />
        {error && <div className="form-error">{error}</div>}
        <button className="primary-btn" disabled={loading}>{loading ? 'Analyzing...' : 'Analyze Network'}</button>
      </form>
    </div>
  )
}

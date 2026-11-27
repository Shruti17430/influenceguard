// import { useState, useEffect } from 'react'
// import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
// import { Bot, Check } from 'lucide-react'
// import DetectorForm from '../components/detectors/DetectorForm'
// import Donut from '../components/charts/Donut'
// import { detectBot } from '../services/detectionService'
// import { useResults } from '../context/ResultsContext'
// import { summarize, findBool } from '../utils/result'

// const YES_NO = [{ value: 1, label: 'Yes' }, { value: 0, label: 'No' }]

// const FIELDS = [
//   { name: 'has_custom_cover_image', label: 'Has custom cover image', type: 'select', options: YES_NO },
//   { name: 'description_length', label: 'Description length', type: 'number' },
//   { name: 'favourites_count', label: 'Favourites count', type: 'number' },
//   { name: 'followers_count', label: 'Followers count', type: 'number' },
//   { name: 'friends_count', label: 'Friends count', type: 'number' },
//   {
//     name: 'followers_to_friends_ratio', label: 'Followers to friends ratio', type: 'computed', help: 'Calculated automatically',
//     compute: (v) => (Number(v.friends_count) > 0 ? Number((Number(v.followers_count) / Number(v.friends_count)).toFixed(4)) : 0),
//   },
//   { name: 'has_location', label: 'Has location', type: 'select', options: YES_NO },
//   { name: 'username_digit_count', label: 'Username digit count', type: 'number' },
//   { name: 'username_length', label: 'Username length', type: 'number' },
//   { name: 'statuses_count', label: 'Statuses (posts) count', type: 'number' },
//   { name: 'is_verified', label: 'Is verified', type: 'select', options: [{ value: 0, label: 'No' }, { value: 1, label: 'Yes' }] },
//   { name: 'account_age_days', label: 'Account age (days)', type: 'number' },
// ]

// export default function BotDetection() {
//   const { saveResult, history, logAnalysis } = useResults()
//   const [open, setOpen] = useState(false)
//   const [label, setLabel] = useState('')
  
//   const [formData, setFormData] = useState({})

  
//   const handleLabelChange = (e) => {
//     const typedName = e.target.value
//     setLabel(typedName)

//     const savedData = JSON.parse(localStorage.getItem('accountsData') || '{}')
    
    
//     if (savedData[typedName]) {
//       const data = savedData[typedName]
//       setFormData({
//         followers_count: data.followers || '',
//         friends_count: data.following || '',
//         statuses_count: data.posts || '',
//         account_age_days: data.age_days || '',
//         description_length: data.bio_length || '',
//         favourites_count: data.favourites || '',
//         has_custom_cover_image: data.has_cover !== undefined ? data.has_cover : 0,
//         has_location: data.has_location !== undefined ? data.has_location : 0,
//         is_verified: data.verified !== undefined ? data.verified : 0,
//         username_length: typedName.replace('@', '').length,
//         username_digit_count: typedName.replace(/\D/g, '').length
//       })
//     } else {
      
//       setFormData({})
//     }
//   }

//   const scans = history.filter((h) => h.kind === 'Bot')
//   const total = scans.length
//   const bots = scans.filter((s) => s.flagged).length
//   const suspicious = scans.filter((s) => !s.flagged && s.level === 'Medium').length
//   const safe = total - bots - suspicious
//   const rate = total ? ((bots / total) * 100).toFixed(1) : '0.0'
//   const trend = [...scans].reverse().map((s, i) => ({ name: `#${i + 1}`, score: Math.round(s.score) }))
//   const avg = total ? Math.round(scans.reduce((a, s) => a + s.score, 0) / total) : 0

//   const onResult = (data) => {
//     saveResult('bot', data)
//     const { score, level } = summarize(data)
//     const flagged = findBool(data, /is_bot|^bot$/i) ?? level === 'High'
//     logAnalysis({ account: label.trim() || `Account ${total + 1}`, kind: 'Bot', score: score ?? 0, level: level || 'Low', flagged })
//   }

//   return (
//     <div className="page-stack">
//       <section className="dash-grid">
//         <div className="panel hero">
//           <div className="hero-icon"><Bot size={34} /></div>
//           <div>
//             <h3>Bot Detection</h3>
//             <p>Scan an account's features and find out if it is a bot (Random Forest model).</p>
//             <button className="primary-btn small" onClick={() => setOpen((o) => !o)}>{open ? 'Hide Form' : 'Start Scan'}</button>
//           </div>
//         </div>

//         <div className="panel">
//           <div className="panel-heading"><div><h3>Scan Results</h3><p>This session</p></div></div>
//           <div className="risk-row">
//             <div className="legend wide">
//               <div><span><i style={{ background: '#3b82f6' }} />Total Accounts Scanned</span><strong>{total}</strong></div>
//               <div><span><i style={{ background: '#ef4444' }} />Bots Found</span><strong>{bots}</strong></div>
//               <div><span><i style={{ background: '#f59e0b' }} />Suspicious Accounts</span><strong>{suspicious}</strong></div>
//               <div><span><i style={{ background: '#10b981' }} />Safe Accounts</span><strong>{safe}</strong></div>
//             </div>
//             <Donut size={130} segments={[{ value: safe, color: '#10b981' }, { value: suspicious, color: '#f59e0b' }, { value: bots, color: '#ef4444' }]}>
//               <strong>{rate}%</strong><span>Bot Rate</span>
//             </Donut>
//           </div>
//         </div>
//       </section>

//       {open && (
//         <>
//           <label className="fld"><span>Account name (optional, only for your history)</span>
//             <input value={label} onChange={handleLabelChange} placeholder="Type username to auto-fill..." /></label>
          
//           <DetectorForm
//             title="Bot Account Detection"
//             subtitle="Enter account features. The model predicts whether the account is a bot."
//             fields={FIELDS}
//             initial={formData} 
//             call={detectBot}
//             onResult={onResult}
//             submitLabel="Detect Bot"
//           />
//         </>
//       )}

//       <section className="dash-grid">
//         <div className="panel">
//           <div className="panel-heading"><div><h3>Bot Activity Trend</h3><p>Bot probability of each scan</p></div></div>
//           <div className="chart-area short">
//             {trend.length === 0 ? <p className="muted-text center-text">No scans yet.</p> : (
//               <ResponsiveContainer width="100%" height="100%">
//                 <AreaChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
//                   <defs><linearGradient id="botg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.5} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient></defs>
//                   <CartesianGrid stroke="#18234d" strokeDasharray="3 3" vertical={false} />
//                   <XAxis dataKey="name" stroke="#8d98c4" tickLine={false} axisLine={false} fontSize={11} />
//                   <YAxis domain={[0, 100]} stroke="#8d98c4" tickLine={false} axisLine={false} fontSize={11} />
//                   <Tooltip contentStyle={{ background: '#0d1638', border: '1px solid #223067', borderRadius: 8 }} />
//                   <Area type="monotone" dataKey="score" name="Bot %" stroke="#8b5cf6" strokeWidth={2} fill="url(#botg)" />
//                 </AreaChart>
//               </ResponsiveContainer>
//             )}
//           </div>
//         </div>

//         <div className="panel">
//           <div className="panel-heading"><div><h3>Key Insights</h3></div></div>
//           <ul className="result-list">
//             {total === 0 && <li><span className="muted-text">Run a scan to see insights.</span></li>}
//             {total > 0 && <li><span><Check size={14} />Average bot probability: {avg}%</span></li>}
//             {total > 0 && <li><span><Check size={14} />{bots === 0 ? 'No bot accounts found in this session' : `${bots} of ${total} scanned accounts flagged as bots`}</span></li>}
//             {suspicious > 0 && <li><span><Check size={14} />{suspicious} account(s) show suspicious behaviour</span></li>}
//           </ul>
//         </div>
//       </section>
//     </div>
//   )
// }



import { useState, useEffect } from 'react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { Bot, Check } from 'lucide-react'
import DetectorForm from '../components/detectors/DetectorForm'
import Donut from '../components/charts/Donut'
import { detectBot } from '../services/detectionService'
import { useResults } from '../context/ResultsContext'
import { summarize, findBool } from '../utils/result'

const YES_NO = [{ value: 1, label: 'Yes' }, { value: 0, label: 'No' }]

const FIELDS = [
  { name: 'has_custom_cover_image', label: 'Has custom cover image', type: 'select', options: YES_NO },
  { name: 'description_length', label: 'Description length', type: 'number' },
  { name: 'favourites_count', label: 'Favourites count', type: 'number' },
  { name: 'followers_count', label: 'Followers count', type: 'number' },
  { name: 'friends_count', label: 'Friends count', type: 'number' },
  {
    name: 'followers_to_friends_ratio', label: 'Followers to friends ratio', type: 'computed', help: 'Calculated automatically',
    compute: (v) => (Number(v.friends_count) > 0 ? Number((Number(v.followers_count) / Number(v.friends_count)).toFixed(4)) : 0),
  },
  { name: 'has_location', label: 'Has location', type: 'select', options: YES_NO },
  { name: 'username_digit_count', label: 'Username digit count', type: 'number' },
  { name: 'username_length', label: 'Username length', type: 'number' },
  { name: 'statuses_count', label: 'Statuses (posts) count', type: 'number' },
  { name: 'is_verified', label: 'Is verified', type: 'select', options: [{ value: 0, label: 'No' }, { value: 1, label: 'Yes' }] },
  { name: 'account_age_days', label: 'Account age (days)', type: 'number' },
]

export default function BotDetection() {
  const { saveResult, history, logAnalysis } = useResults()
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState('')

  const [formData, setFormData] = useState({})

  const scans = history.filter((h) => h.kind === 'Bot')
  const total = scans.length
  const bots = scans.filter((s) => s.flagged).length
  const suspicious = scans.filter((s) => !s.flagged && s.level === 'Medium').length
  const safe = total - bots - suspicious
  const rate = total ? ((bots / total) * 100).toFixed(1) : '0.0'
  const trend = [...scans].reverse().map((s, i) => ({ name: `#${i + 1}`, score: Math.round(s.score) }))
  const avg = total ? Math.round(scans.reduce((a, s) => a + s.score, 0) / total) : 0

  const onResult = (data) => {
    saveResult('bot', data)
    const { score, level } = summarize(data)
    const flagged = findBool(data, /is_bot|^bot$/i) ?? level === 'High'
    logAnalysis({ account: label.trim() || `Account ${total + 1}`, kind: 'Bot', score: score ?? 0, level: level || 'Low', flagged })
  }

  return (
    <div className="page-stack">
      <section className="dash-grid">
        <div className="panel hero">
          <div className="hero-icon"><Bot size={34} /></div>
          <div>
            <h3>Bot Detection</h3>
            <p>Scan an account's features and find out if it is a bot (Random Forest model).</p>
            <button className="primary-btn small" onClick={() => setOpen((o) => !o)}>{open ? 'Hide Form' : 'Start Scan'}</button>
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading"><div><h3>Scan Results</h3><p>This session</p></div></div>
          <div className="risk-row">
            <div className="legend wide">
              <div><span><i style={{ background: '#3b82f6' }} />Total Accounts Scanned</span><strong>{total}</strong></div>
              <div><span><i style={{ background: '#ef4444' }} />Bots Found</span><strong>{bots}</strong></div>
              <div><span><i style={{ background: '#f59e0b' }} />Suspicious Accounts</span><strong>{suspicious}</strong></div>
              <div><span><i style={{ background: '#10b981' }} />Safe Accounts</span><strong>{safe}</strong></div>
            </div>
            <Donut size={130} segments={[{ value: safe, color: '#10b981' }, { value: suspicious, color: '#f59e0b' }, { value: bots, color: '#ef4444' }]}>
              <strong>{rate}%</strong><span>Bot Rate</span>
            </Donut>
          </div>
        </div>
      </section>

      {open && (
        <DetectorForm
          title="Bot Account Detection"
          subtitle="Enter account features. The model predicts whether the account is a bot."
          fields={FIELDS}
          initial={formData}
          call={detectBot}
          onResult={onResult}
          submitLabel="Detect Bot"
        />
      )}

      <section className="dash-grid">
        <div className="panel">
          <div className="panel-heading"><div><h3>Bot Activity Trend</h3><p>Bot probability of each scan</p></div></div>
          <div className="chart-area short">
            {trend.length === 0 ? <p className="muted-text center-text">No scans yet.</p> : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs><linearGradient id="botg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.5} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="#18234d" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" stroke="#8d98c4" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#8d98c4" tickLine={false} axisLine={false} fontSize={11} />
                  <Tooltip contentStyle={{ background: '#0d1638', border: '1px solid #223067', borderRadius: 8 }} />
                  <Area type="monotone" dataKey="score" name="Bot %" stroke="#8b5cf6" strokeWidth={2} fill="url(#botg)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading"><div><h3>Key Insights</h3></div></div>
          <ul className="result-list">
            {total === 0 && <li><span className="muted-text">Run a scan to see insights.</span></li>}
            {total > 0 && <li><span><Check size={14} />Average bot probability: {avg}%</span></li>}
            {total > 0 && <li><span><Check size={14} />{bots === 0 ? 'No bot accounts found in this session' : `${bots} of ${total} scanned accounts flagged as bots`}</span></li>}
            {suspicious > 0 && <li><span><Check size={14} />{suspicious} account(s) show suspicious behaviour</span></li>}
          </ul>
        </div>
      </section>
    </div>
  )
}



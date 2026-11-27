// import { useState } from 'react'
// import { API_BASE_URL } from '../utils/constants'
// import { getDashboardSummary } from '../services/detectionService'
// import { useResults } from '../context/ResultsContext'

// const TABS = [['general', 'General Settings'], ['notifications', 'Notifications'], ['security', 'Security & Privacy'], ['api', 'API Access'], ['billing', 'Billing & Plan']]
// const initials = (n) => n.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')

// function Toggle({ label, k, disabled }) {
//   const [on, setOn] = useState(() => { try { return (localStorage.getItem(`ig_${k}`) ?? '1') === '1' } catch { return true } })
//   const flip = () => { const v = !on; setOn(v); try { localStorage.setItem(`ig_${k}`, v ? '1' : '0') } catch { /* ignore */ } }
//   return (
//     <div className="toggle-row"><span>{label}</span>
//       <button type="button" className={`toggle ${on ? 'on' : ''}`} onClick={flip} disabled={disabled}><i /></button></div>
//   )
// }

// export default function Settings() {
//   const { profile, setProfile } = useResults()
//   const [tab, setTab] = useState('general')
//   const [editing, setEditing] = useState(false)
//   const [draft, setDraft] = useState(profile)
//   const [status, setStatus] = useState(null)
//   const [hint, setHint] = useState('')

//   const test = async () => {
//     setStatus({ state: 'testing' })
//     try { await getDashboardSummary(); setStatus({ state: 'ok' }) } catch (e) { setStatus({ state: 'fail', message: e.message }) }
//   }
//   const unavailable = (what) => setHint(`${what} needs login / authentication APIs on the backend, which do not exist yet.`)

//   const show = (name) => ({ general: ['profile', 'prefs', 'security'], notifications: ['prefs'], security: ['security'], api: ['api'], billing: ['billing'] }[tab].includes(name))

//   return (
//     <div className="settings-grid">
//       <div className="panel settings-tabs">
//         {TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
//       </div>

//       <div className="page-stack">
//         {show('profile') && (
//           <section className="panel">
//             <div className="panel-heading"><div><h3>Profile Information</h3></div>
//               <button className="view-all" onClick={() => { if (editing) setProfile(draft); setEditing(!editing) }}>{editing ? 'Save' : 'Edit Profile'}</button></div>
//             <div className="profile-row">
//               <div className="avatar-lg">{initials(profile.name)}</div>
//               {editing ? (
//                 <div className="form-grid">
//                   <label className="fld"><span>Name</span><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
//                   <label className="fld"><span>Email</span><input value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></label>
//                 </div>
//               ) : (<div><strong>{profile.name}</strong><p className="muted-text">{profile.email}</p></div>)}
//             </div>
//             <p className="muted-text">Profile is stored in this browser only.</p>
//           </section>
//         )}

//         {show('prefs') && (
//           <section className="panel">
//             <div className="panel-heading"><div><h3>Preferences</h3></div></div>
//             <Toggle label="Email Notifications" k="email" />
//             <Toggle label="Real-time Alerts" k="alerts" />
//             <Toggle label="Dark Mode" k="dark" disabled />
//           </section>
//         )}

//         {show('security') && (
//           <section className="panel">
//             <div className="panel-heading"><div><h3>Security</h3></div></div>
//             <div className="sec-list">
//               <button onClick={() => unavailable('Change Password')}>Change Password</button>
//               <button onClick={() => unavailable('Two-Factor Authentication')}>Two-Factor Authentication</button>
//               <button onClick={() => unavailable('Login Activity')}>Login Activity</button>
//             </div>
//             {hint && <div className="info-line">{hint}</div>}
//           </section>
//         )}

//         {show('api') && (
//           <section className="panel">
//             <div className="panel-heading"><div><h3>Backend Connection</h3><p>Controlled by VITE_API_URL in the .env file (restart `npm run dev` after changing it).</p></div></div>
//             <div className="mini-stats">
//               <div><span>API base URL</span><strong>{API_BASE_URL}</strong></div>
//               <div><span>Swagger docs</span><strong><a href={`${API_BASE_URL}/docs`} target="_blank" rel="noreferrer">{API_BASE_URL}/docs</a></strong></div>
//             </div>
//             <button className="primary-btn" onClick={test} disabled={status?.state === 'testing'}>{status?.state === 'testing' ? 'Testing...' : 'Test Connection'}</button>
//             {status?.state === 'ok' && <p className="ok-line">Connected - the backend responded.</p>}
//             {status?.state === 'fail' && <div className="form-error" style={{ marginTop: 14 }}>{status.message}</div>}
//           </section>
//         )}

//         {show('billing') && (
//           <section className="panel"><div className="panel-heading"><div><h3>Billing & Plan</h3></div></div>
//             <p className="muted-text">No billing API is connected.</p></section>
//         )}
//       </div>
//     </div>
//   )
// }


import { useState } from 'react'
import { API_BASE_URL } from '../utils/constants'
import { getDashboardSummary } from '../services/detectionService'
import { useResults } from '../context/ResultsContext'
import { useAuth } from '../context/AuthContext'

const TABS = [['general', 'General Settings'], ['notifications', 'Notifications'], ['security', 'Security & Privacy'], ['api', 'API Access'], ['billing', 'Billing & Plan']]
const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')

function Toggle({ label, k, disabled }) {
  const [on, setOn] = useState(() => { try { return (localStorage.getItem(`ig_${k}`) ?? '1') === '1' } catch { return true } })
  const flip = () => { const v = !on; setOn(v); try { localStorage.setItem(`ig_${k}`, v ? '1' : '0') } catch { /* ignore */ } }
  return (
    <div className="toggle-row"><span>{label}</span>
      <button type="button" className={`toggle ${on ? 'on' : ''}`} onClick={flip} disabled={disabled}><i /></button></div>
  )
}

export default function Settings() {
  const { profile: base, setProfile, clearData, history, reports } = useResults()
  const { user } = useAuth() // logged-in user from your backend
  const profile = { ...base, name: user?.name || user?.username || base.name, email: user?.email || base.email }
  const [tab, setTab] = useState('general')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(profile)
  const [status, setStatus] = useState(null)
  const [hint, setHint] = useState('')

  const test = async () => {
    setStatus({ state: 'testing' })
    try { await getDashboardSummary(); setStatus({ state: 'ok' }) } catch (e) { setStatus({ state: 'fail', message: e.message }) }
  }
  const unavailable = (what) => setHint(`${what} is not connected to the frontend yet.`)

  const show = (name) => ({ general: ['profile', 'prefs', 'security'], notifications: ['prefs'], security: ['security'], api: ['api'], billing: ['billing'] }[tab].includes(name))

  return (
    <div className="settings-grid">
      <div className="panel settings-tabs">
        {TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      <div className="page-stack">
        {show('profile') && (
          <section className="panel">
            <div className="panel-heading"><div><h3>Profile Information</h3></div>
              <button className="view-all" disabled={!!user} title={user ? 'Needs the update-profile API to be connected' : ''} onClick={() => { if (editing) setProfile(draft); setEditing(!editing) }}>{editing ? 'Save' : 'Edit Profile'}</button></div>
            <div className="profile-row">
              <div className="avatar-lg">{initials(profile.name)}</div>
              {editing ? (
                <div className="form-grid">
                  <label className="fld"><span>Name</span><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
                  <label className="fld"><span>Email</span><input value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></label>
                </div>
              ) : (<div><strong>{profile.name}</strong><p className="muted-text">{profile.email}</p></div>)}
            </div>
            <p className="muted-text">{user ? 'Profile comes from your login account.' : 'Profile is stored in this browser only.'}</p>
          </section>
        )}

        {show('prefs') && (
          <section className="panel">
            <div className="panel-heading"><div><h3>Preferences</h3></div></div>
            <Toggle label="Email Notifications" k="email" />
            <Toggle label="Real-time Alerts" k="alerts" />
            <Toggle label="Dark Mode" k="dark" disabled />
            <div className="toggle-row"><span>Saved in this browser: {history.length} analyses, {reports.length} reports</span>
              <button type="button" className="view-all" onClick={() => { if (window.confirm('Clear saved analyses, reports and trend data from this browser?')) clearData() }}>Clear saved data</button></div>
          </section>
        )}

        {show('security') && (
          <section className="panel">
            <div className="panel-heading"><div><h3>Security</h3></div></div>
            <div className="sec-list">
              <button onClick={() => unavailable('Change Password')}>Change Password</button>
              <button onClick={() => unavailable('Two-Factor Authentication')}>Two-Factor Authentication</button>
              <button onClick={() => unavailable('Login Activity')}>Login Activity</button>
            </div>
            {hint && <div className="info-line">{hint}</div>}
          </section>
        )}

        {show('api') && (
          <section className="panel">
            <div className="panel-heading"><div><h3>Backend Connection</h3><p>Controlled by VITE_API_URL in the .env file (restart `npm run dev` after changing it).</p></div></div>
            <div className="mini-stats">
              <div><span>API base URL</span><strong>{API_BASE_URL}</strong></div>
              <div><span>Swagger docs</span><strong><a href={`${API_BASE_URL}/docs`} target="_blank" rel="noreferrer">{API_BASE_URL}/docs</a></strong></div>
            </div>
            <button className="primary-btn" onClick={test} disabled={status?.state === 'testing'}>{status?.state === 'testing' ? 'Testing...' : 'Test Connection'}</button>
            {status?.state === 'ok' && <p className="ok-line">Connected - the backend responded.</p>}
            {status?.state === 'fail' && <div className="form-error" style={{ marginTop: 14 }}>{status.message}</div>}
          </section>
        )}

        {show('billing') && (
          <section className="panel"><div className="panel-heading"><div><h3>Billing & Plan</h3></div>
            </div><p className="muted-text">No billing API is connected.</p></section>
        )}
      </div>
    </div>
  )
}
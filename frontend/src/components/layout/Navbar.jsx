import { useEffect, useState } from 'react'
import { Menu, Bell } from 'lucide-react'
import { getDashboardSummary } from '../../services/detectionService'

// "System Online" pill: pings the existing dashboard-summary endpoint (no new API).
export default function Navbar({ title, subtitle, onMenuClick }) {
  const [online, setOnline] = useState(null)

  useEffect(() => {
    let alive = true
    const ping = () => getDashboardSummary().then(() => alive && setOnline(true)).catch(() => alive && setOnline(false))
    ping()
    const t = setInterval(ping, 30000)
    return () => { alive = false; clearInterval(t) }
  }, [])

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="mobile-menu" onClick={onMenuClick}><Menu size={22} /></button>
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </div>
      <div className="topbar-actions">
        <span className={`sys-pill ${online === false ? 'off' : ''}`}>
          <i />{online === null ? 'Checking...' : online ? 'System Online' : 'Backend Offline'}
        </span>
        <button className="bell" title="Notifications"><Bell size={18} /><b /></button>
      </div>
    </header>
  )
}

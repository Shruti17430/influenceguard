import { useState } from 'react'
import Sidebar, { MENU } from './Sidebar'
import Navbar from './Navbar'

export default function MainLayout({ active, onNavigate, children }) {
  const [open, setOpen] = useState(false)
  const current = MENU.find((m) => m.key === active) || MENU[0]

  return (
    <div className="app-shell">
      <Sidebar active={active} onNavigate={(k) => { onNavigate(k); setOpen(false) }} open={open} onClose={() => setOpen(false)} />
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      <main className="main-area">
        <Navbar title={current.title} subtitle={current.sub} onMenuClick={() => setOpen(true)} />
        <div className="dashboard-content">
          {children}
          <footer className="footer-note">
            © 2026 InfluenceGuard AI. All rights reserved.
            <span>Powered by AI Detection</span>
          </footer>
        </div>
      </main>
    </div>
  )
}




import { useState } from 'react'
// Only icons that already work in your app are imported from lucide-react.
// The rest are small inline SVGs below, so a missing icon can never blank the page.
import { ShieldCheck, Lock, Bot, Network } from 'lucide-react'

import { loginUser } from '../services/authService'
import { useAuth } from '../context/AuthContext'
import '../styles/LoginUI.css'

// Where "Forgot password?" goes. Change this if your App.jsx uses a different route name
// for the ForgotPassword page (e.g. '#/forgot').
const FORGOT_PASSWORD_ROUTE = '#/forgot-password'

// ---------- small inline icons ----------
const Svg = ({ size = 17, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const MailIcon = (p) => <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></Svg>
const EyeIcon = (p) => <Svg {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></Svg>
const EyeOffIcon = (p) => <Svg {...p}><path d="M3 3l18 18" /><path d="M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.7A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 4.2-.9" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></Svg>
const ArrowIcon = (p) => <Svg {...p}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></Svg>
const SparkIcon = (p) => <Svg {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /></Svg>
const CircleCheckIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5" /></Svg>
const AlertIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 8v5" /><path d="M12 16.5h.01" /></Svg>

// Small decorative risk ring (pure SVG, no extra file needed)
function RiskRing({ value = 23, size = 104, stroke = 11 }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="lg-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(148,163,220,0.16)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#22c55e" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${(value / 100) * c} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ filter: 'drop-shadow(0 0 6px rgba(34,197,94,0.55))' }}
        />
      </svg>
      <div className="lg-ring-text">
        <strong>{value}%</strong>
        <span>Overall risk</span>
      </div>
    </div>
  )
}

function Login() {
  const { login } = useAuth()

  const [email, setEmail] = useState(localStorage.getItem('rememberedEmail') || '')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(Boolean(localStorage.getItem('rememberedEmail')))
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // ---- LOGIC: unchanged ----
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please enter email and password.')
      return
    }

    setLoading(true)

    try {
      const data = await loginUser(email.trim(), password)

      if (!data?.access_token || !data?.user) {
        throw new Error('Invalid login response from server.')
      }

      // only the email is remembered, never the password
      if (remember) {
        localStorage.setItem('rememberedEmail', email.trim())
      } else {
        localStorage.removeItem('rememberedEmail')
      }

      login(data.user, data.access_token)
      window.location.hash = '#/dashboard'
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="lg-page">
      <main className="lg-shell">
        {/* LEFT: brand panel */}
        <section className="lg-brand">
          <div className="lg-logo">
            <div className="lg-logo-icon"><ShieldCheck size={22} /></div>
            InfluenceGuard AI
          </div>

          <span className="lg-chip"><SparkIcon size={13} /> AI-powered influence integrity</span>

          <h1>
            Spot fake engagement <span>before it costs you.</span>
          </h1>

          <p className="lg-lead">
            Detect bots, fake followers and coordinated activity across social
            accounts, with one clear risk score for every profile you analyse.
          </p>

          <div className="lg-preview">
            <RiskRing value={23} />
            <ul className="lg-points">
              <li><Bot size={17} /><div>Bot detection<small>Model-based account scoring</small></div></li>
              <li><CircleCheckIcon /><div>Fake engagement<small>Followers, likes &amp; comments</small></div></li>
              <li><Network size={17} /><div>Network analysis<small>Spot suspicious clusters</small></div></li>
            </ul>
          </div>

          <div className="lg-foot"><Lock size={13} /> Secure analyst workspace. Detect · Analyze · Protect</div>
        </section>

        {/* RIGHT: form panel */}
        <section className="lg-form-side">
          <form className="lg-form" onSubmit={handleSubmit} noValidate>
            <div>
              <div className="lg-eyebrow">ANALYST PORTAL</div>
              <h2>Welcome back</h2>
            </div>
            <p className="lg-sub">Sign in to continue to your InfluenceGuard workspace.</p>

            <label className="lg-field">
              Email address
              <span className="lg-input">
                <MailIcon />
                <input
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </span>
            </label>

            <label className="lg-field">
              Password
              <span className="lg-input">
                <Lock size={17} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="lg-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </span>
            </label>

            <div className="lg-row">
              <label>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember me
              </label>
              <a className="lg-link" href={FORGOT_PASSWORD_ROUTE}>Forgot password?</a>
            </div>

            {error && (
              <div className="lg-error"><AlertIcon size={16} />{error}</div>
            )}

            <button type="submit" className="lg-submit" disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
              {!loading && <ArrowIcon size={18} />}
            </button>

            <p className="lg-switch">
              Don't have an account?
              <a href="#/signup">Create Account</a>
            </p>
          </form>
        </section>
      </main>
    </div>
  )
}

export default Login

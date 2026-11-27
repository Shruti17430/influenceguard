import { useState } from 'react'
import {
  ShieldCheck,
  Mail,
  Lock,
  ArrowRight,
  Sparkles,
} from 'lucide-react'
import '../styles/LoginUI.css'

// Where "Sign In" goes. Change if your login route has a different name.
const LOGIN_ROUTE = '#/login'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  // ---- LOGIC: same as your original ForgotPassword.jsx ----
  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!email) {
      alert('Please enter your email address')
      return
    }

    setLoading(true)

    try {
      console.log('Forgot Password Email:', email)

      // Backend API integration will be added later
      alert('Forgot password API is not connected yet')
    } catch (error) {
      console.error(error)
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

          <span className="lg-chip"><Sparkles size={13} /> AI-powered influence integrity</span>

          <h1>
            Locked out? <span>We'll get you back in.</span>
          </h1>

          <p className="lg-lead">
            Enter the email you registered with and we'll send you a secure link
            to reset your password.
          </p>

          <div className="lg-foot" style={{ marginTop: 'auto' }}>
            <Lock size={13} /> Secure analyst workspace. Detect · Analyze · Protect
          </div>
        </section>

        {/* RIGHT: form panel */}
        <section className="lg-form-side">
          <form className="lg-form" onSubmit={handleSubmit} noValidate>
            <div>
              <div className="lg-eyebrow">ACCOUNT RECOVERY</div>
              <h2>Forgot password?</h2>
            </div>
            <p className="lg-sub">
              Enter your registered email address and we'll send you a password reset link.
            </p>

            <label className="lg-field">
              Email address
              <span className="lg-input">
                <Mail size={17} />
                <input
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </span>
            </label>

            <button type="submit" className="lg-submit" disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Link'}
              {!loading && <ArrowRight size={18} />}
            </button>

            <p className="lg-switch">
              Remember your password?
              <a href={LOGIN_ROUTE}>Sign In</a>
            </p>
          </form>
        </section>
      </main>
    </div>
  )
}

export default ForgotPassword



// import { useState } from 'react'
// import '../styles/Auth.css'

// function ForgotPassword() {
//   const [email, setEmail] = useState('')
//   const [loading, setLoading] = useState(false)

//   const handleSubmit = async (e) => {
//     e.preventDefault()

//     if (!email) {
//       alert('Please enter your email address')
//       return
//     }

//     setLoading(true)

//     try {
//       console.log('Forgot Password Email:', email)

//       // Backend API integration will be added later
//       alert('Forgot password API is not connected yet')
//     } catch (error) {
//       console.error(error)
//       alert('Something went wrong')
//     } finally {
//       setLoading(false)
//     }
//   }

//   return (
//     <div className="auth-container">
//       <div className="auth-card">

//         <div className="auth-logo">
//           <div className="auth-logo-icon">IG</div>
//           <h2>InfluenceGuard AI</h2>
//         </div>

//         <div className="auth-heading">
//           <h1>Forgot Password?</h1>
//           <p>
//             Enter your registered email address
//             and we'll send you a password reset link.
//           </p>
//         </div>

//         <form onSubmit={handleSubmit}>

//           <div className="form-group">
//             <label>Email Address</label>

//             <input
//               type="email"
//               placeholder="Enter your email"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               required
//             />
//           </div>

//           <button
//             type="submit"
//             className="auth-submit-btn"
//             disabled={loading}
//           >
//             {loading ? 'Sending...' : 'Send Reset Link'}
//           </button>

//         </form>

//         <div className="auth-footer">
//           Remember your password?

//           <a href="#/login">
//             Sign In
//           </a>
//         </div>

//       </div>
//     </div>
//   )
// }

// export default ForgotPassword
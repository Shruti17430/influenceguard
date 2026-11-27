import { useState } from 'react'
import {
  ShieldCheck,
  User,
  AtSign,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  Bot,
  CheckCircle2,
  Network,
  AlertCircle,
} from 'lucide-react'

import { registerUser } from '../services/authService'
import { checkEmail } from '../utils/emailCheck'
import '../styles/LoginUI.css'

function Signup() {
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // ---- LOGIC: unchanged from your original Signup.jsx ----
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Check email format and common typing mistakes
    const emailErr = checkEmail(email)

    if (emailErr) {
      setError(emailErr)
      return
    }

    // Check password match
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      await registerUser({
        name: name.trim(),
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirm_password: confirmPassword,
      })

      alert('Account created successfully! Please sign in.')

      window.location.hash = '#/login'
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        'Something went wrong. Please try again.'
      )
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
            Protect your reach from <span>fake engagement.</span>
          </h1>

          <p className="lg-lead">
            Create your analyst account and start checking profiles for bots, fake
            followers and suspicious activity in seconds.
          </p>

          <div className="lg-preview" style={{ gridTemplateColumns: '1fr' }}>
            <ul className="lg-points">
              <li><Bot size={17} /><div>Bot detection<small>Model-based account scoring</small></div></li>
              <li><CheckCircle2 size={17} /><div>Fake engagement<small>Followers, likes &amp; comments</small></div></li>
              <li><Network size={17} /><div>Network analysis<small>Spot suspicious clusters</small></div></li>
            </ul>
          </div>

          <div className="lg-foot"><Lock size={13} /> Secure analyst workspace. Detect · Analyze · Protect</div>
        </section>

        {/* RIGHT: form panel */}
        <section className="lg-form-side">
          <form className="lg-form" onSubmit={handleSubmit}>
            <div>
              <div className="lg-eyebrow">CREATE YOUR ACCOUNT</div>
              <h2>Create account</h2>
            </div>
            <p className="lg-sub">Sign up to get started with InfluenceGuard AI.</p>

            <label className="lg-field">
              Full name
              <span className="lg-input">
                <User size={17} />
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </span>
            </label>

            <label className="lg-field">
              Username
              <span className="lg-input">
                <AtSign size={17} />
                <input
                  type="text"
                  placeholder="Choose a username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
              </span>
            </label>

            <label className="lg-field">
              Email address
              <span className="lg-input">
                <Mail size={17} />
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </span>
            </label>

            <label className="lg-field">
              Password
              <span className="lg-input">
                <Lock size={17} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="lg-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>

            <label className="lg-field">
              Confirm password
              <span className="lg-input">
                <Lock size={17} />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="lg-eye"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>

            {error && (
              <div className="lg-error"><AlertCircle size={16} />{error}</div>
            )}

            <button type="submit" className="lg-submit" disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
              {!loading && <ArrowRight size={18} />}
            </button>

            <p className="lg-switch">
              Already have an account?
              <a href="#/login">Sign In</a>
            </p>
          </form>
        </section>
      </main>
    </div>
  )
}

export default Signup

// import { useState } from 'react'
// import {
//   ShieldCheck,
//   User,
//   AtSign,
//   Mail,
//   Lock,
//   Eye,
//   EyeOff,
//   ArrowRight,
//   Fingerprint,
// } from 'lucide-react'

// import { registerUser } from '../services/authService'
// import { checkEmail } from '../utils/emailCheck'
// import '../styles/Signup.css'

// function Signup() {
//   const [name, setName] = useState('')
//   const [username, setUsername] = useState('')
//   const [email, setEmail] = useState('')
//   const [password, setPassword] = useState('')
//   const [confirmPassword, setConfirmPassword] = useState('')

//   const [showPassword, setShowPassword] = useState(false)
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false)

//   const [loading, setLoading] = useState(false)
//   const [error, setError] = useState('')

//   const handleSubmit = async (e) => {
//     e.preventDefault()
//     setError('')

//     // Check email format and common typing mistakes
//     const emailErr = checkEmail(email)

//     if (emailErr) {
//       setError(emailErr)
//       return
//     }

//     // Check password match
//     if (password !== confirmPassword) {
//       setError('Passwords do not match.')
//       return
//     }

//     setLoading(true)

//     try {
//       await registerUser({
//         name: name.trim(),
//         username: username.trim(),
//         email: email.trim().toLowerCase(),
//         password,
//         confirm_password: confirmPassword,
//       })

//       alert('Account created successfully! Please sign in.')

//       window.location.hash = '#/login'
//     } catch (err) {
//       setError(
//         err.response?.data?.detail ||
//         err.response?.data?.message ||
//         err.message ||
//         'Something went wrong. Please try again.'
//       )
//     } finally {
//       setLoading(false)
//     }
//   }

//   return (
//     <div className="signup-page">
//       <div className="signup-background-glow" />

//       <main className="signup-container">

//         {/* LOGO */}
//         <div className="signup-logo">
//           <div className="signup-logo-icon">
//             <ShieldCheck size={30} />
//           </div>

//           <div>
//             <h2>
//               InfluenceGuard <span>AI</span>
//             </h2>
//             <p>Detect. Analyze. Protect.</p>
//           </div>
//         </div>

//         {/* HEADING */}
//         <div className="signup-heading">
//           <span className="signup-eyebrow">
//             CREATE YOUR ACCOUNT
//           </span>

//           <h1>
//             Create <span>Account</span>
//           </h1>

//           <p>
//             Sign up to get started with InfluenceGuard AI.
//           </p>
//         </div>

//         {/* ERROR MESSAGE */}
//         {error && (
//           <div className="signup-error">
//             <ShieldCheck size={17} />
//             <span>{error}</span>
//           </div>
//         )}

//         {/* SIGNUP FORM */}
//         <form className="signup-form" onSubmit={handleSubmit}>

//           {/* FULL NAME */}
//           <div className="signup-field">
//             <label>
//               <User size={16} />
//               Full Name
//             </label>

//             <input
//               type="text"
//               placeholder="Enter your full name"
//               value={name}
//               onChange={(e) => setName(e.target.value)}
//               autoComplete="name"
//               required
//             />
//           </div>

//           {/* USERNAME */}
//           <div className="signup-field">
//             <label>
//               <AtSign size={16} />
//               Username
//             </label>

//             <input
//               type="text"
//               placeholder="Choose a username"
//               value={username}
//               onChange={(e) => setUsername(e.target.value)}
//               autoComplete="username"
//               required
//             />
//           </div>

//           {/* EMAIL */}
//           <div className="signup-field">
//             <label>
//               <Mail size={16} />
//               Email Address
//             </label>

//             <input
//               type="email"
//               placeholder="Enter your email address"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               autoComplete="email"
//               required
//             />
//           </div>

//           {/* PASSWORD */}
//           <div className="signup-field">
//             <label>
//               <Lock size={16} />
//               Password
//             </label>

//             <div className="signup-password-wrap">
//               <input
//                 type={showPassword ? 'text' : 'password'}
//                 placeholder="Create a password"
//                 value={password}
//                 onChange={(e) => setPassword(e.target.value)}
//                 autoComplete="new-password"
//                 required
//               />

//               <button
//                 type="button"
//                 className="signup-eye-btn"
//                 onClick={() => setShowPassword(!showPassword)}
//                 aria-label={
//                   showPassword ? 'Hide password' : 'Show password'
//                 }
//               >
//                 {showPassword ? (
//                   <EyeOff size={19} />
//                 ) : (
//                   <Eye size={19} />
//                 )}
//               </button>
//             </div>
//           </div>

//           {/* CONFIRM PASSWORD */}
//           <div className="signup-field">
//             <label>
//               <Lock size={16} />
//               Confirm Password
//             </label>

//             <div className="signup-password-wrap">
//               <input
//                 type={showConfirmPassword ? 'text' : 'password'}
//                 placeholder="Confirm your password"
//                 value={confirmPassword}
//                 onChange={(e) => setConfirmPassword(e.target.value)}
//                 autoComplete="new-password"
//                 required
//               />

//               <button
//                 type="button"
//                 className="signup-eye-btn"
//                 onClick={() =>
//                   setShowConfirmPassword(!showConfirmPassword)
//                 }
//                 aria-label={
//                   showConfirmPassword ? 'Hide password' : 'Show password'
//                 }
//               >
//                 {showConfirmPassword ? (
//                   <EyeOff size={19} />
//                 ) : (
//                   <Eye size={19} />
//                 )}
//               </button>
//             </div>
//           </div>

//           {/* SUBMIT BUTTON */}
//           <button
//             type="submit"
//             className="signup-submit"
//             disabled={loading}
//           >
//             {loading ? 'Creating Account...' : 'Create Account'}

//             {!loading && <ArrowRight size={19} />}
//           </button>

//         </form>

//         {/* SECURITY SECTION */}
//         <div className="signup-divider">
//           <span />
//           <p>SECURE REGISTRATION</p>
//           <span />
//         </div>

//         <div className="signup-security">
//           <Fingerprint size={19} />
//           <span>Your account information is protected.</span>
//         </div>

//         {/* LOGIN LINK */}
//         <div className="signup-login">
//           Already have an account?
//           <a href="#/login">Sign In</a>
//         </div>

//       </main>

//       {/* FOOTER */}
//       <footer className="signup-footer">
//         <ShieldCheck size={16} />
//         Secure Analyst Workspace · Powered by AI
//       </footer>

//     </div>
//   )
// }

// export default Signup






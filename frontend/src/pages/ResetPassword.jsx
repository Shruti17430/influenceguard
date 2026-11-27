import { useState } from 'react'
import '../styles/Auth.css'

function ResetPassword() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  // Read token from hash URL
  const hash = window.location.hash

  const queryString = hash.includes('?')
    ? hash.split('?')[1]
    : ''

  const params = new URLSearchParams(queryString)
  const token = params.get('token')

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!token) {
      alert('Invalid or missing reset token')
      return
    }

    if (password !== confirmPassword) {
      alert('Passwords do not match')
      return
    }

    if (password.length < 8) {
      alert('Password must be at least 8 characters long')
      return
    }

    setLoading(true)

    try {
      const resetData = {
        token,
        password,
        confirm_password: confirmPassword,
      }

      console.log('Reset Password Data:', resetData)

      // Backend API integration will be added later
      alert('Reset password API is not connected yet')
    } catch (error) {
      console.error(error)
      alert('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">

        <div className="auth-logo">
          <div className="auth-logo-icon">IG</div>
          <h2>InfluenceGuard AI</h2>
        </div>

        <div className="auth-heading">
          <h1>Reset Password</h1>
          <p>Create a new password for your account</p>
        </div>

        {!token && (
          <div className="auth-error">
            Reset token is missing. Please request a new password reset link.
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <div className="form-group">
            <label>New Password</label>

            <div className="password-input">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>Confirm New Password</label>

            <input
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading || !token}
          >
            {loading ? 'Resetting Password...' : 'Reset Password'}
          </button>

        </form>

        <div className="auth-footer">
          <a href="#/login">
            Back to Sign In
          </a>
        </div>

      </div>
    </div>
  )
}

export default ResetPassword
import { useEffect, useState } from 'react'
import { supabase } from '../config/supabase'
import { AuthLayout, CardLogo } from './components/AuthComponents'

export default function ForgotPassword({ onLogin, initialStep = 1 }) {
  const [step, setStep] = useState(initialStep)
  const [email, setEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [demoHint, setDemoHint] = useState('')
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    setStep(initialStep)
  }, [initialStep])

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  const handleSendResetEmail = async (e) => {
    if (e) e.preventDefault()
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address')
      return
    }
    setError('')
    setLoading(true)
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      })
      if (resetError) {
        setError(resetError.message || 'Failed to send password reset email')
      } else {
        setDemoHint(`A password reset link has been sent to ${email.trim()}. Check your inbox and click the link to set a new password.`)
        setStep(2)
        setCountdown(30)
      }
    } catch {
      setError('Unable to connect to Supabase')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (!newPassword || newPassword.length < 8 || !/\d/.test(newPassword) || !/[a-zA-Z]/.test(newPassword)) {
      setError('Use at least 8 characters, with letters and numbers')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setError('')
    setLoading(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
      if (updateError) {
        setError(updateError.message || 'Failed to update password')
      } else {
        await supabase.auth.signOut()
        setStep(4)
      }
    } catch {
      setError('Unable to connect to Supabase')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout onLogin={() => onLogin()}>
      <section className="auth-card" aria-labelledby="fp-title">
        <CardLogo />
        {step === 1 && (
          <>
            <h1 id="fp-title">Forgot Password</h1>
            <p className="forgot-subtext">Enter your registered email and we&apos;ll send you a password reset link.</p>
            <form onSubmit={handleSendResetEmail} noValidate>
              <label className="auth-field">
                <span>Email Address</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError('') }}
                  autoComplete="email"
                  placeholder="Enter your registered email"
                  autoFocus
                />
              </label>
              {error && <p className="form-message form-message--error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? 'Sending Link...' : 'Send Reset Link'}
              </button>
            </form>
            <div className="forgot-footer-actions">
              <button className="forgot-back-link" type="button" onClick={() => onLogin()}>
                ← Back to Sign In
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1 id="fp-title">Check Your Email</h1>
            <p className="forgot-subtext">We sent a password reset link to <strong>{email}</strong>.</p>
            {demoHint && <div className="forgot-hint-box">{demoHint}</div>}
            <div className="resend-row">
              <button
                type="button"
                className="resend-btn"
                onClick={() => { setStep(1); setError('') }}
              >
                Change Email
              </button>
              <button
                type="button"
                className="resend-btn"
                disabled={countdown > 0 || loading}
                onClick={handleSendResetEmail}
              >
                {countdown > 0 ? `Resend in ${countdown}s` : 'Resend Link'}
              </button>
            </div>
            {error && <p className="form-message form-message--error" role="alert">{error}</p>}
            <button className="auth-submit" type="button" onClick={() => onLogin()}>
              Back to Sign In
            </button>
          </>
        )}

        {step === 3 && (
          <>
            <h1 id="fp-title">New Password</h1>
            <p className="forgot-subtext">Set a secure new password for your account.</p>
            <form onSubmit={handleResetPassword} noValidate>
              <label className="auth-field">
                <span>New Password</span>
                <span className="auth-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => { setNewPassword(e.target.value); setError('') }}
                    placeholder="Enter new password"
                    autoFocus
                  />
                  <button className="password-toggle-new" type="button" onClick={() => setShowPassword(v => !v)}>
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </span>
                <small className="pw-hint">Minimum 8 characters with letter and number</small>
              </label>
              <label className="auth-field" style={{ marginTop: '12px' }}>
                <span>Confirm New Password</span>
                <span className="auth-input-wrap">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); setError('') }}
                    placeholder="Re-enter new password"
                  />
                  <button className="password-toggle-new" type="button" onClick={() => setShowConfirm(v => !v)}>
                    {showConfirm ? 'Hide' : 'Show'}
                  </button>
                </span>
              </label>
              {error && <p className="form-message form-message--error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
            <div className="forgot-footer-actions">
              <button className="forgot-back-link" type="button" onClick={() => onLogin()}>
                ← Back to Sign In
              </button>
            </div>
          </>
        )}

        {step === 4 && (
          <div style={{ textAlign: 'center', padding: '10px 0 6px' }}>
            <div style={{ width: '56px', height: '56px', margin: '0 auto 16px', background: '#e9f7e5', color: '#54ae44', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', fontWeight: 'bold' }}>
              ✓
            </div>
            <h1 id="fp-title" style={{ marginBottom: '10px' }}>Password Updated!</h1>
            <p className="forgot-subtext" style={{ marginBottom: '24px' }}>
              Your password has been successfully reset. You can now sign in with your new password.
            </p>
            <button className="auth-submit" type="button" onClick={() => onLogin('Password updated successfully. Please sign in.')}>
              Back to Sign In
            </button>
          </div>
        )}
      </section>
    </AuthLayout>
  )
}

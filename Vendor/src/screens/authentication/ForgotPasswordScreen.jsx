import { useEffect, useRef, useState } from 'react'
import API_BASE_URL from '../../config/api'
import { AuthLayout, CardLogo } from '../../components/common/AuthComponents'

const EyeIcon = ({ open }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {open
      ? <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>
      : <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a15.7 15.7 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 3-.4" /></>}
  </svg>
)

function ForgotPassword({ onLogin }) {
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [resendSeconds, setResendSeconds] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [infoMessage, setInfoMessage] = useState('')
  const otpInputRefs = useRef([])

  useEffect(() => {
    if (resendSeconds <= 0) return undefined
    const timer = setInterval(() => {
      setResendSeconds(prev => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendSeconds])

  const sendOtpRequest = async () => {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address')
      return
    }
    setError('')
    setInfoMessage('')
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/auth/send-reset-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, role: 'vendor' }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.success === false) {
        const retryHeader = Number(response.headers.get('Retry-After') || data?.retryAfterSeconds || 0)
        if (response.status === 429 && retryHeader > 0) {
          setResendSeconds(retryHeader)
        }
        setError(data?.message || 'Failed to send verification OTP')
        return
      }
      setResendSeconds(Number(data?.cooldownSeconds || 60))
      setInfoMessage(`6-digit OTP sent to ${cleanEmail}.`)
      setStep(2)
    } catch {
      setError('Unable to send OTP. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSendOtp = async (e) => {
    e.preventDefault()
    await sendOtpRequest()
  }

  const handleOtpBoxChange = (index, rawValue) => {
    const digits = rawValue.replace(/\D/g, '')
    if (!digits) {
      const next = otp.padEnd(6, ' ').split('')
      next[index] = ' '
      setOtp(next.join('').replace(/\s+$/, ''))
      setError('')
      return
    }
    if (digits.length > 1) {
      const pasted = digits.slice(0, 6)
      setOtp(pasted)
      setError('')
      const focusIdx = Math.min(pasted.length, 5)
      otpInputRefs.current[focusIdx]?.focus()
      return
    }
    const next = otp.padEnd(6, ' ').split('')
    next[index] = digits[0]
    setOtp(next.join('').replace(/\s/g, '').slice(0, 6))
    setError('')
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpBoxKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        event.preventDefault()
        const next = otp.padEnd(6, ' ').split('')
        next[index - 1] = ' '
        setOtp(next.join('').replace(/\s/g, ''))
        otpInputRefs.current[index - 1]?.focus()
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      otpInputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < 5) {
      otpInputRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpPaste = (event) => {
    const pasted = (event.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    event.preventDefault()
    setOtp(pasted)
    setError('')
    otpInputRefs.current[Math.min(pasted.length, 5)]?.focus()
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter the 6-digit OTP')
      return
    }
    setError('')
    setLoading(true)
    try {
      const cleanEmail = email.trim().toLowerCase()
      const response = await fetch(`${API_BASE_URL}/auth/verify-reset-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, otp }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.success === false) {
        setError(data?.message || 'Invalid or expired OTP')
        return
      }
      setResetToken(data?.data?.resetToken || '')
      setStep(3)
    } catch {
      setError('Unable to verify OTP. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (!newPassword || !confirmPassword) {
      setError('Please enter and retype your new password')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (newPassword.length < 8 || !/\d/.test(newPassword) || !/[a-zA-Z]/.test(newPassword)) {
      setError('Use at least 8 characters, including a letter and a number')
      return
    }
    setError('')
    setLoading(true)
    try {
      const cleanEmail = email.trim().toLowerCase()
      const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'email',
          identifier: cleanEmail,
          resetToken,
          password: newPassword,
          role: 'vendor',
        }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.success === false) {
        setError(data?.message || 'Failed to update password')
        return
      }
      setStep(4)
    } catch {
      setError('Unable to reset password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout onLogin={() => onLogin()}>
      <section className="auth-card" aria-labelledby="fp-title">
        <CardLogo />
        <p className="auth-kicker">Vendor Portal</p>

        {step === 1 && (
          <>
            <h1 id="fp-title">Forgot Password</h1>
            <p className="forgot-subtext">Enter your registered email and we&apos;ll send you a 6-digit OTP.</p>
            <form onSubmit={handleSendOtp} noValidate>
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
                {loading ? 'Sending OTP...' : 'Send OTP'}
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
            <h1 id="fp-title">Enter 6-Digit OTP</h1>
            <p className="forgot-subtext">
              {infoMessage || `Enter the 6-digit OTP sent to ${email.trim().toLowerCase()}.`}
            </p>
            <form onSubmit={handleVerifyOtp} noValidate>
              <div className="auth-field">
                <span>Verification Code</span>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '4px' }}>
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <input
                      key={index}
                      ref={(el) => { otpInputRefs.current[index] = el }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={otp[index] || ''}
                      onChange={(e) => handleOtpBoxChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpBoxKeyDown(index, e)}
                      onPaste={handleOtpPaste}
                      aria-label={`OTP digit ${index + 1}`}
                      autoFocus={index === 0}
                      style={{
                        width: '44px',
                        height: '46px',
                        padding: 0,
                        textAlign: 'center',
                        fontSize: '18px',
                        fontWeight: 600,
                      }}
                    />
                  ))}
                </div>
              </div>
              {error && <p className="form-message form-message--error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={loading || otp.length !== 6}>
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>
            </form>
            <div className="forgot-footer-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
              <button className="forgot-back-link" type="button" onClick={() => { setStep(1); setError('') }}>
                ← Change Email
              </button>
              <button
                className="forgot-back-link"
                type="button"
                disabled={loading || resendSeconds > 0}
                onClick={sendOtpRequest}
              >
                {resendSeconds > 0 ? `Resend OTP (${resendSeconds}s)` : 'Resend OTP'}
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h1 id="fp-title">Set New Password</h1>
            <p className="forgot-subtext">Create a strong new password for your vendor account.</p>
            <form onSubmit={handleResetPassword} noValidate>
              <label className="auth-field">
                <span>New Password</span>
                <span className="auth-input-wrap">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => { setNewPassword(e.target.value); setError('') }}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    autoFocus
                  />
                  <button
                    className="password-toggle-new"
                    type="button"
                    onClick={() => setShowNewPassword(c => !c)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    <EyeIcon open={showNewPassword} />
                  </button>
                </span>
              </label>
              <label className="auth-field">
                <span>Retype New Password</span>
                <span className="auth-input-wrap">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); setError('') }}
                    placeholder="Retype new password"
                    autoComplete="new-password"
                  />
                  <button
                    className="password-toggle-new"
                    type="button"
                    onClick={() => setShowConfirmPassword(c => !c)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    <EyeIcon open={showConfirmPassword} />
                  </button>
                </span>
              </label>
              {error && <p className="form-message form-message--error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? 'Updating Password...' : 'Change Password'}
              </button>
            </form>
          </>
        )}

        {step === 4 && (
          <div style={{ textAlign: 'center', padding: '10px 0 6px' }}>
            <div style={{ width: '56px', height: '56px', margin: '0 auto 16px', background: '#e9f7e5', color: '#54ae44', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', fontWeight: 'bold' }}>
              ✓
            </div>
            <h1 id="fp-title" style={{ marginBottom: '10px' }}>Password Changed</h1>
            <p className="forgot-subtext" style={{ marginBottom: '24px' }}>
              Your password has been updated successfully. You can now sign in with your new password.
            </p>
            <button className="auth-submit" type="button" onClick={() => onLogin('Password changed successfully. Sign in with your new password.')}>
              Back to Sign In
            </button>
          </div>
        )}
      </section>
    </AuthLayout>
  )
}

export default ForgotPassword

import { useState } from 'react'
import bookBazarMark from '../../assets/BookBazar logo.svg'
import { supabase, fetchAuthorProfile } from '../../config/supabase'
import { AuthLayout, AuthCardTopbar } from '../../components/auth/AuthLayout'
import LegalPoliciesModal from '../../components/common/LegalPoliciesModal'

export default function Login({ onSignedIn, onSignup, notice, onForgotPassword }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [legalPolicy, setLegalPolicy] = useState(null)
  const [pendingAuthor, setPendingAuthor] = useState(null)
  const upd = f => e => { setForm(p => ({ ...p, [f]: e.target.value })); setError('') }

  const submit = async e => {
    e.preventDefault()
    if (!form.email.trim() || !form.password.trim()) { setError('Please enter your email and password.'); return }
    setLoading(true)
    setError('')
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: form.email.trim(),
        password: form.password,
      })
      if (signInError) {
        setError(signInError.message || 'Invalid credentials.')
        return
      }
      const authorProfile = await fetchAuthorProfile(data.user)
      if (!authorProfile) {
        await supabase.auth.signOut()
        setError('No author account found for this email.')
        return
      }
      if (authorProfile.status === 'pending') {
        await supabase.auth.signOut()
        setPendingAuthor(authorProfile)
        return
      }
      if (authorProfile.status === 'rejected') {
        await supabase.auth.signOut()
        setError(
          authorProfile.rejectionReason
            ? `Application rejected: ${authorProfile.rejectionReason}`
            : 'Your author application was not approved.'
        )
        return
      }
      onSignedIn(authorProfile)
    } catch {
      setError('Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (pendingAuthor) {
    return (
      <AuthLayout onLogin={() => setPendingAuthor(null)}>
        <section className="auth-card author-signup-card author-signup-success" aria-labelledby="author-pending-title">
          <img className="auth-card-logo" src={bookBazarMark} alt="Book Bazar" />
          <p className="auth-kicker">Author Portal</p>
          <div className="author-signup-success-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <h1 id="author-pending-title">Application Submitted</h1>
          <p>Your author application for <strong>{pendingAuthor.name || pendingAuthor.penName}</strong> is under review. We&apos;ll reach out to <strong>{pendingAuthor.email}</strong> within 1–2 business days.</p>
          <button className="auth-submit" type="button" onClick={() => setPendingAuthor(null)}>Back To Sign In</button>
        </section>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout onLogin={() => {}}>
      <section className="auth-card" aria-labelledby="al-title">
        <AuthCardTopbar mode="login" onSignIn={() => {}} onSignUp={onSignup} />
        <p className="auth-kicker">Author Portal</p>
        <h1 id="al-title">Sign in to Book Bazar</h1>
        {notice && <p className="form-message form-message--success" role="status">{notice}</p>}
        <form onSubmit={submit} noValidate>
          <label className="auth-field"><span>Email Address</span>
            <input type="email" value={form.email} onChange={upd('email')} autoComplete="username" placeholder="Enter your email" /></label>
          <label className="auth-field"><span>Password</span>
            <span className="auth-input-wrap">
              <input type={showPw ? 'text' : 'password'} value={form.password} onChange={upd('password')} autoComplete="current-password" placeholder="Enter your password" />
              <button className="password-toggle-new" type="button" onClick={() => setShowPw(v => !v)}>{showPw ? 'Hide' : 'Show'}</button>
            </span></label>
          <div className="auth-actions">
            <button className="forgot-link" type="button" onClick={onForgotPassword}>Forgot Password?</button>
          </div>
          {error && <p className="form-message form-message--error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Signing In...' : 'Sign In'}</button>
        </form>
        <div className="bb-legal-footer-links">
          <span>By continuing, you agree to BookBazar&apos;s</span>
          <button type="button" className="bb-legal-inline-btn" onClick={() => setLegalPolicy('terms')}>Legal &amp; Policies</button>
        </div>
      </section>
      <LegalPoliciesModal open={Boolean(legalPolicy)} initialPolicy={legalPolicy || 'terms'} allowSwitch onClose={() => setLegalPolicy(null)} />
    </AuthLayout>
  )
}

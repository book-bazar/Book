import { useState } from 'react'

import bookBazarMark from '../../assets/BookBazar logo.svg'
import { AuthLayout, AuthCardTopbar } from '../../components/common/AuthComponents'
import LegalPoliciesModal from '../../components/common/LegalPoliciesModal'
import { loginVendor } from '../../services/vendorService'

function Login({ onSignedIn, onSignup, notice, onForgotPassword }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [legalPolicy, setLegalPolicy] = useState(null)
  const [pendingVendor, setPendingVendor] = useState(null)
  const upd = f => e => { setForm(p => ({ ...p, [f]: e.target.value })); setError('') }

  const submit = async e => {
    e.preventDefault()
    if (!form.email.trim() || !form.password.trim()) { setError('Please enter your email and password.'); return }
    try {
      const res = await loginVendor(form)
      if (res.ok && res.data?.vendor) {
        localStorage.setItem('vendorUser', JSON.stringify(res.data.vendor))
        onSignedIn(res.data.vendor)
      } else if (res.pending && res.vendor) {
        setPendingVendor(res.vendor)
      } else {
        setError(res.message || 'Invalid credentials.')
      }
    } catch { setError('Unable to connect to the server.') }
  }

  if (pendingVendor) {
    return (
      <AuthLayout onLogin={() => setPendingVendor(null)}>
        <section className="auth-card vendor-pending-card" style={{ textAlign: 'center' }} aria-labelledby="vendor-pending-title">
          <img className="auth-card-logo" src={bookBazarMark} alt="Book Bazar" />
          <p className="auth-kicker">Vendor Portal</p>
          <div style={{ width: '56px', height: '56px', margin: '0 auto 16px', background: '#4CAF50', color: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <h1 id="vendor-pending-title">Application Submitted</h1>
          <p>Your vendor application for <strong>{pendingVendor.storeName || pendingVendor.ownerName}</strong> is under review. We&apos;ll reach out to <strong>{pendingVendor.email}</strong> within 1–2 business days.</p>
          <button className="auth-submit" type="button" onClick={() => setPendingVendor(null)}>Back To Sign In</button>
        </section>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout onLogin={() => {}}>
      <section className="auth-card" aria-labelledby="vl-title">
        <AuthCardTopbar mode="login" onSignIn={() => {}} onSignUp={onSignup} />
        <p className="auth-kicker">Vendor Portal</p>
        <h1 id="vl-title">Sign in to Book Bazar</h1>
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
          <button className="auth-submit" type="submit">Sign In</button>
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

export default Login

import { useState } from 'react'

import { AuthLayout, AuthCardTopbar } from '../../components/common/AuthComponents'
import { loginVendor } from '../../services/vendorService'

function Login({ onSignedIn, onSignup, notice, onForgotPassword }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const upd = f => e => { setForm(p => ({ ...p, [f]: e.target.value })); setError('') }

  const submit = async e => {
    e.preventDefault()
    if (!form.email.trim() || !form.password.trim()) { setError('Please enter your email and password.'); return }
    try {
      const res = await loginVendor(form)
      if (res.ok && res.data?.vendor) {
        localStorage.setItem('vendorUser', JSON.stringify(res.data.vendor))
        onSignedIn(res.data.vendor)
      } else {
        setError(res.message || 'Invalid credentials.')
      }
    } catch { setError('Unable to connect to the server.') }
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
      </section>
    </AuthLayout>
  )
}

export default Login

import { useState } from 'react'
import { supabase, fetchAuthorProfile } from '../../config/supabase'
import { AuthLayout, AuthCardTopbar } from '../../components/auth/AuthLayout'

export default function Login({ onSignedIn, onSignup, notice, onForgotPassword }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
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
        setError('Your author application is still under review.')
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
      </section>
    </AuthLayout>
  )
}

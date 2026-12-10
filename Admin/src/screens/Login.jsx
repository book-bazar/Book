import { useState } from 'react'
import { adminModuleOptions, isPrimaryAdmin } from '../constants'
import { supabase } from '../config/supabase'
import { AuthLayout, CardLogo } from './components/AuthComponents'

export default function Login({ onSignedIn, notice, onForgotPassword }) {
  const [form, setForm] = useState({ email: 'admin@bookbazar.com', password: 'admin123' })
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      const email = form.email.trim()
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password: form.password,
      })
      if (authError || !authData?.user) {
        setError(authError?.message || 'Invalid credentials')
        return
      }

      const { data: adminRow, error: adminError } = await supabase
        .from('admins')
        .select('*')
        .or(`auth_user_id.eq.${authData.user.id},email.ilike.${email}`)
        .maybeSingle()

      if (adminError || !adminRow) {
        await supabase.auth.signOut()
        setError('Access denied: Not an admin account')
        return
      }

      if (!adminRow.auth_user_id) {
        await supabase
          .from('admins')
          .update({ auth_user_id: authData.user.id })
          .eq('id', adminRow.id)
      }

      const loginUser = {
        id: adminRow.id,
        auth_user_id: authData.user.id,
        name: adminRow.name,
        email: adminRow.email,
        role: adminRow.role || 'admin',
        phone: adminRow.phone || '',
        modules: Array.isArray(adminRow.modules) ? adminRow.modules : [],
      }

      const loginModules = Array.isArray(loginUser.modules) ? loginUser.modules : null
      const modulesToStore = isPrimaryAdmin(loginUser) && (!loginModules || loginModules.length === 0)
        ? adminModuleOptions
        : loginModules

      if (authData.session?.access_token) {
        localStorage.setItem('token', authData.session.access_token)
      }
      localStorage.setItem('adminUser', JSON.stringify({ ...loginUser, modules: modulesToStore }))
      if (modulesToStore) {
        localStorage.setItem('adminModules', JSON.stringify(modulesToStore))
      } else {
        localStorage.removeItem('adminModules')
      }
      onSignedIn()
    } catch {
      setError('Failed to connect to Supabase')
    }
  }

  return (
    <AuthLayout onLogin={() => {}}>
      <section className="auth-card login-card-new" aria-labelledby="login-title">
        <CardLogo icon />
        <h1 id="login-title">Sign in to Book Bazar</h1>
        {notice && <p className="form-message form-message--success" role="status">{notice}</p>}
        <form onSubmit={handleSubmit} noValidate>
          <label className="auth-field">
            <span>Email Address</span>
            <input
              type="email"
              value={form.email}
              onChange={updateField('email')}
              autoComplete="username"
              placeholder="Enter your email"
            />
          </label>
          <label className="auth-field">
            <span>Password</span>
            <span className="auth-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={updateField('password')}
                autoComplete="current-password"
                placeholder="Enter your password"
              />
              <button
                className="password-toggle-new"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </span>
          </label>
          <div className="auth-actions">
            <button className="forgot-link" type="button" onClick={onForgotPassword}>
              Forgot Password?
            </button>
          </div>
          {error && <p className="form-message form-message--error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit">Sign In</button>
        </form>
      </section>
    </AuthLayout>
  )
}

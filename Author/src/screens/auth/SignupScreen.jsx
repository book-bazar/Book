import { useEffect, useRef, useState } from 'react'
import bookBazarMark from '../../assets/BookBazar logo.svg'
import API_BASE_URL from '../../config/api'
import { supabase } from '../../config/supabase'
import { AuthLayout, AuthCardTopbar } from '../../components/auth/AuthLayout'
import LegalPoliciesModal from '../../components/common/LegalPoliciesModal'

const signupSteps = ['Personal Information', 'Writing Profile']
const personNamePattern = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u
const hasDistinctLetters = value => new Set(value.toLocaleLowerCase().match(/\p{L}/gu) || []).size >= 2

const getSignupApiBases = () => {
  const bases = [API_BASE_URL]
  if (
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
    !String(API_BASE_URL).includes('localhost:5004')
  ) {
    bases.push('http://localhost:5004/api')
  }
  return bases
}

const fetchSignupApi = async (path, options = {}) => {
  let lastError = null
  for (const base of getSignupApiBases()) {
    const maxAttempts = base === API_BASE_URL ? 2 : 1
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const res = await fetch(`${base}${path}`, options)
        if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 1500))
          continue
        }
        return res
      } catch (err) {
        lastError = err
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 1500))
        }
      }
    }
  }
  throw lastError || new Error('Unable to reach the BookBazar API server.')
}

export default function Signup({ onLogin }) {
  useEffect(() => {
    fetch(`${API_BASE_URL}/health`).catch(() => {})
  }, [])
  const [step, setStep] = useState(1)
  const [agreedTerms, setAgreedTerms] = useState(false)
  const [termsError, setTermsError] = useState(false)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    penName: '',
    password: '',
    genre: '',
    experience: '',
    publishedBooks: '',
    bio: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [confirmPassword, setConfirmPassword] = useState('')
  const [emailOtp, setEmailOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpSending, setOtpSending] = useState(false)
  const [otpVerifying, setOtpVerifying] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [verifiedEmail, setVerifiedEmail] = useState('')
  const [otpMessage, setOtpMessage] = useState('')
  const [resendSeconds, setResendSeconds] = useState(0)
  const [fieldErrors, setFieldErrors] = useState({ penName: '', email: '', phone: '' })
  const [legalPolicy, setLegalPolicy] = useState(null)
  const otpInputRefs = useRef([])

  useEffect(() => {
    if (resendSeconds <= 0) return undefined
    const timer = setInterval(() => {
      setResendSeconds(prev => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendSeconds])

  const handleOtpBoxChange = (index, rawValue) => {
    const digits = rawValue.replace(/\D/g, '')
    if (!digits) {
      const next = emailOtp.padEnd(6, ' ').split('')
      next[index] = ' '
      setEmailOtp(next.join('').replace(/\s+$/, ''))
      setError('')
      return
    }
    if (digits.length > 1) {
      const pasted = digits.slice(0, 6)
      setEmailOtp(pasted)
      setError('')
      const focusIdx = Math.min(pasted.length, 5)
      otpInputRefs.current[focusIdx]?.focus()
      return
    }
    const next = emailOtp.padEnd(6, ' ').split('')
    next[index] = digits[0]
    setEmailOtp(next.join('').replace(/\s/g, '').slice(0, 6))
    setError('')
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpBoxKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      const currentChar = emailOtp[index]
      if (!currentChar && index > 0) {
        event.preventDefault()
        const next = emailOtp.padEnd(6, ' ').split('')
        next[index - 1] = ' '
        setEmailOtp(next.join('').replace(/\s/g, ''))
        otpInputRefs.current[index - 1]?.focus()
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      otpInputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < 5) {
      otpInputRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpPaste = event => {
    const pasted = (event.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    event.preventDefault()
    setEmailOtp(pasted)
    setError('')
    const focusIdx = Math.min(pasted.length, 5)
    otpInputRefs.current[focusIdx]?.focus()
  }

  const updateField = field => event => {
    let value = event.target.value
    if (field === 'phone' || field === 'publishedBooks') {
      value = value.replace(/\D/g, '')
      if (field === 'phone') value = value.slice(0, 10)
    }
    if (field === 'email') {
      const normalized = value.trim().toLowerCase()
      if (normalized !== verifiedEmail) {
        setEmailVerified(false)
        setVerifiedEmail('')
        setOtpSent(false)
        setEmailOtp('')
        setOtpMessage('')
        setResendSeconds(0)
      }
    }
    setForm(current => ({ ...current, [field]: value }))
    if (field === 'penName' || field === 'email' || field === 'phone') {
      setFieldErrors(current => ({ ...current, [field]: '' }))
    }
    setError('')
  }

  const checkAuthorFieldUnique = async (field, rawValue) => {
    const val = String(rawValue || '').trim()
    if (!val) return false
    if (field === 'penName') {
      const { data } = await supabase.from('authors').select('id').ilike('pen_name', val).limit(1).maybeSingle()
      const msg = data ? 'This pen name already exists.' : ''
      setFieldErrors(current => ({ ...current, penName: msg }))
      return Boolean(data)
    }
    if (field === 'email') {
      const clean = val.toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return false
      const { data } = await supabase.from('authors').select('id').eq('email', clean).limit(1).maybeSingle()
      const msg = data ? 'An author account with this email already exists.' : ''
      setFieldErrors(current => ({ ...current, email: msg }))
      return Boolean(data)
    }
    if (field === 'phone') {
      if (!/^\d{10}$/.test(val)) return false
      const { data } = await supabase.from('authors').select('id').eq('phone', val).limit(1).maybeSingle()
      const msg = data ? 'This mobile number already exists.' : ''
      setFieldErrors(current => ({ ...current, phone: msg }))
      return Boolean(data)
    }
    return false
  }

  const handleSendEmailOtp = async () => {
    const cleanEmail = form.email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter A Valid Email Address.')
      return
    }
    setError('')
    setOtpMessage('')
    setOtpSending(true)
    try {
      const emailExists = await checkAuthorFieldUnique('email', cleanEmail)
      if (emailExists) {
        setError('An author account with this email already exists.')
        return
      }
      const res = await fetchSignupApi('/auth/send-author-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.success === false) {
        const retryHeader = Number(res.headers.get('Retry-After') || data?.retryAfterSeconds || 0)
        if (res.status === 429 && retryHeader > 0) {
          setResendSeconds(retryHeader)
        }
        setError(data?.message || 'Unable to send verification OTP.')
        return
      }
      setOtpSent(true)
      setEmailVerified(false)
      setResendSeconds(Number(data?.cooldownSeconds || 60))
      setOtpMessage(`6-digit OTP sent to ${cleanEmail}. Check your inbox or spam folder.`)
    } catch {
      setError('Unable to send verification OTP. Please try again.')
    } finally {
      setOtpSending(false)
    }
  }

  const handleVerifyEmailOtp = async () => {
    const cleanEmail = form.email.trim().toLowerCase()
    if (!/^\d{6}$/.test(emailOtp)) {
      setError('Enter the 6-digit email verification OTP.')
      return
    }
    setError('')
    setOtpMessage('')
    setOtpVerifying(true)
    try {
      const res = await fetchSignupApi('/auth/verify-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, otp: emailOtp }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.success === false) {
        setError(data?.message || 'Invalid or expired OTP.')
        return
      }
      setEmailVerified(true)
      setVerifiedEmail(cleanEmail)
      setOtpMessage('Email verified!')
    } catch {
      setError('Unable to verify OTP. Please try again.')
    } finally {
      setOtpVerifying(false)
    }
  }

  const nextStep = event => {
    event.preventDefault()
    if (step === 1 && (!form.fullName.trim() || !form.penName.trim() || !form.email.trim() || !form.password)) {
      setError('Please Complete All Required Fields.')
      return
    }
    if (step === 1 && (!personNamePattern.test(form.fullName.trim()) || !hasDistinctLetters(form.fullName))) {
      setError('Enter A Valid Full Name Using Letters Only.')
      return
    }
    if (step === 1 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Enter A Valid Email Address.')
      return
    }
    if (step === 1 && (!emailVerified || verifiedEmail !== form.email.trim().toLowerCase())) {
      setError('Please Verify Your Email With The 6-Digit OTP Before Continuing.')
      return
    }
    if (step === 1 && form.phone && !/^\d{10}$/.test(form.phone)) {
      setError('Enter A 10-Digit Phone Number.')
      return
    }
    if (step === 1 && !confirmPassword) {
      setError('Please Confirm Your Password.')
      return
    }
    if (step === 1 && form.password !== confirmPassword) {
      setError('Passwords Do Not Match.')
      return
    }
    if (step === 1 && form.password.length < 6) {
      setError('Password Must Be At Least 6 Characters.')
      return
    }
    if (step === 1 && (fieldErrors.penName || fieldErrors.email || fieldErrors.phone)) {
      setError(fieldErrors.penName || fieldErrors.email || fieldErrors.phone)
      return
    }
    setError('')
    setStep(current => current + 1)
  }

  const finish = async event => {
    event.preventDefault()
    if (!form.genre || !form.experience || !form.bio.trim()) {
      setError('Please Complete All Required Fields.')
      return
    }
    if (!agreedTerms) {
      setTermsError(true)
      return
    }

    setTermsError(false)
    setError('')
    setSubmitting(true)
    try {
      const cleanEmail = form.email.trim().toLowerCase()
      const response = await fetchSignupApi('/authors/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.fullName.trim(),
          penName: form.penName.trim(),
          email: cleanEmail,
          phone: form.phone.trim(),
          password: form.password,
          bio: form.bio.trim(),
          genre: form.genre,
          experience: form.experience,
          publishedBooks: Number(form.publishedBooks || 0),
        }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || payload?.success === false) {
        setError(payload?.message || 'Unable To Submit Your Application. Please Try Again.')
        return
      }
      setSuccess(true)
    } catch {
      setError('Unable To Submit Your Application. Please Try Again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <AuthLayout onLogin={onLogin}>
        <section className="auth-card author-signup-card author-signup-success" aria-labelledby="author-signup-success-title">
          <img className="auth-card-logo" src={bookBazarMark} alt="Book Bazar" />
          <p className="auth-kicker">Author Portal</p>
          <div className="author-signup-success-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <h1 id="author-signup-success-title">Application Submitted</h1>
          <p>Your author application for <strong>{form.fullName}</strong> is under review. We&apos;ll reach out to <strong>{form.email}</strong> within 1–2 business days.</p>
          <button className="auth-submit" type="button" onClick={onLogin}>Back To Sign In</button>
        </section>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout onLogin={onLogin}>
      <section className="auth-card signup-card author-signup-card" aria-labelledby="author-signup-title">
        <AuthCardTopbar mode="signup" onSignIn={onLogin} onSignUp={() => {}} />
        <p className="auth-kicker">Author Portal</p>
        <h1 id="author-signup-title">Create Your Author Account</h1>

        <div className="step-indicator author-signup-step-indicator" aria-label={`Step ${step} Of ${signupSteps.length}`}>
          {signupSteps.map((label, index) => {
            const stepNumber = index + 1
            return (
              <div
                className={`step-item ${stepNumber <= step ? 'active' : ''}`}
                key={label}
                aria-current={stepNumber === step ? 'step' : undefined}
              >
                <span>{stepNumber}</span>
                <strong>{label}</strong>
                {index < signupSteps.length - 1 && <i />}
              </div>
            )
          })}
        </div>

        <form className="author-signup-form" onSubmit={step === 2 ? finish : nextStep} noValidate>
          {step === 1 && (
            <div className="signup-grid author-signup-grid">
              <label className="auth-field">
                <span>Full Name <em>*</em></span>
                <input value={form.fullName} onChange={updateField('fullName')} placeholder="Your Full Name" autoComplete="name" />
              </label>
              <label className="auth-field">
                <span>Pen Name <em>*</em></span>
                <input
                  value={form.penName}
                  onChange={updateField('penName')}
                  onBlur={() => checkAuthorFieldUnique('penName', form.penName)}
                  placeholder="J.D. Writer"
                  autoComplete="nickname"
                />
                {fieldErrors.penName && (
                  <small style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                    {fieldErrors.penName}
                  </small>
                )}
              </label>
              <label className="auth-field author-signup-email-field">
                <span>Email Address <em>*</em></span>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="email"
                    value={form.email}
                    onChange={updateField('email')}
                    onBlur={() => checkAuthorFieldUnique('email', form.email)}
                    placeholder="jane@example.com"
                    autoComplete="email"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="auth-submit"
                    onClick={handleSendEmailOtp}
                    disabled={otpSending || emailVerified || resendSeconds > 0}
                    style={{ width: 'auto', minWidth: '124px', padding: '0 16px', height: '44px', marginTop: 0, whiteSpace: 'nowrap' }}
                  >
                    {emailVerified
                      ? 'Verified'
                      : otpSending
                        ? 'Sending...'
                        : resendSeconds > 0
                          ? `Resend (${resendSeconds}s)`
                          : otpSent
                            ? 'Resend OTP'
                            : 'Send OTP'}
                  </button>
                </div>
                {fieldErrors.email && (
                  <small style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                    {fieldErrors.email}
                  </small>
                )}
                {otpSent && !emailVerified && otpMessage && !fieldErrors.email && (
                  <small style={{ color: '#16a34a', fontWeight: 500, marginTop: '6px', display: 'block' }}>
                    {otpMessage}
                  </small>
                )}
              </label>
              <div className="auth-field">
                <span>Email Verification OTP (6-Digit) <em>*</em></span>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: '6px', flex: '1 1 220px', minWidth: 0 }}>
                    {[0, 1, 2, 3, 4, 5].map(index => (
                      <input
                        key={index}
                        ref={el => { otpInputRefs.current[index] = el }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={emailOtp[index] || ''}
                        onChange={event => handleOtpBoxChange(index, event.target.value)}
                        onKeyDown={event => handleOtpBoxKeyDown(index, event)}
                        onPaste={handleOtpPaste}
                        disabled={emailVerified}
                        aria-label={`OTP digit ${index + 1}`}
                        style={{
                          flex: '1 1 34px',
                          minWidth: '34px',
                          maxWidth: '42px',
                          height: '44px',
                          padding: 0,
                          textAlign: 'center',
                          fontSize: '18px',
                          fontWeight: 600,
                        }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    className="auth-submit"
                    onClick={handleVerifyEmailOtp}
                    disabled={otpVerifying || emailVerified || emailOtp.length !== 6}
                    style={{ width: 'auto', minWidth: '90px', padding: '0 16px', height: '44px', marginTop: 0, whiteSpace: 'nowrap' }}
                  >
                    {emailVerified ? 'Done' : otpVerifying ? 'Checking...' : 'Verify'}
                  </button>
                </div>
                {otpMessage && (
                  <small style={{ color: '#16a34a', fontWeight: 500, marginTop: '4px', display: 'block' }}>
                    {otpMessage}
                  </small>
                )}
              </div>
              <label className="auth-field">
                <span>Phone Number</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.phone}
                  onChange={updateField('phone')}
                  onBlur={() => checkAuthorFieldUnique('phone', form.phone)}
                  placeholder="10-digit phone number"
                  autoComplete="tel-national"
                />
                {fieldErrors.phone && (
                  <small style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                    {fieldErrors.phone}
                  </small>
                )}
              </label>
              <label className="auth-field">
                <span>Password <em>*</em></span>
                <span className="auth-input-wrap">
                  <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={updateField('password')} placeholder="Create A Password" autoComplete="new-password" />
                  <button
                    className="password-toggle-new"
                    type="button"
                    onClick={() => setShowPassword(current => !current)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      {showPassword
                        ? <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>
                        : <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a15.7 15.7 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 3-.4" /></>}
                    </svg>
                  </button>
                </span>
              </label>
              <label className="auth-field">
                <span>Confirm Password <em>*</em></span>
                <span className="auth-input-wrap">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={event => {
                      setConfirmPassword(event.target.value)
                      setError('')
                    }}
                    placeholder="Confirm Your Password"
                    autoComplete="new-password"
                  />
                  <button
                    className="password-toggle-new"
                    type="button"
                    onClick={() => setShowConfirmPassword(current => !current)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    aria-pressed={showConfirmPassword}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      {showConfirmPassword
                        ? <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>
                        : <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a15.7 15.7 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 3-.4" /></>}
                    </svg>
                  </button>
                </span>
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="signup-grid author-signup-grid">
              <label className="auth-field">
                <span>Primary Genre <em>*</em></span>
                <select value={form.genre} onChange={updateField('genre')}>
                  <option value="">Select A Genre</option>
                  {['Fiction', 'Non-Fiction', 'Mystery & Thriller', 'Romance', 'Science Fiction', 'Fantasy', 'Horror', 'Biography', 'Self-Help', 'Poetry', "Children's", 'History'].map(genre => (
                    <option key={genre} value={genre}>{genre}</option>
                  ))}
                </select>
              </label>
              <label className="auth-field">
                <span>Years Of Writing Experience <em>*</em></span>
                <select value={form.experience} onChange={updateField('experience')}>
                  <option value="">Select Experience</option>
                  {['Less than 1 year', '1–3 years', '3–5 years', '5–10 years', '10+ years'].map(experience => (
                    <option key={experience} value={experience}>{experience}</option>
                  ))}
                </select>
              </label>
              <label className="auth-field">
                <span>Number Of Published Books</span>
                <input type="text" inputMode="numeric" pattern="[0-9]*" value={form.publishedBooks} onChange={updateField('publishedBooks')} placeholder="0" />
              </label>
              <label className="auth-field author-signup-full">
                <span>Short Biography <em>*</em></span>
                <textarea value={form.bio} onChange={updateField('bio')} placeholder="Tell Readers About Yourself, Your Writing Journey, And What Inspires You…" rows={4} />
              </label>
              <div className="author-signup-checks author-signup-full">
                <label className="author-signup-check">
                  <input type="checkbox" checked={agreedTerms} required aria-invalid={termsError} onChange={event => { setAgreedTerms(event.target.checked); setTermsError(false) }} />
                  <span>I Agree To The <a href="#" onClick={event => { event.preventDefault(); event.stopPropagation(); setLegalPolicy('terms') }}>Terms &amp; Conditions</a>, <a href="#" onClick={event => { event.preventDefault(); event.stopPropagation(); setLegalPolicy('privacy') }}>Privacy Policy</a>, <a href="#" onClick={event => { event.preventDefault(); event.stopPropagation(); setLegalPolicy('security') }}>Data Security Policy</a> &amp; <a href="#" onClick={event => { event.preventDefault(); event.stopPropagation(); setLegalPolicy('payment') }}>Payment Terms</a> <em>*</em></span>
                </label>
                {termsError && <p className="author-signup-terms-error" role="alert">You Must Accept The Terms.</p>}
              </div>
            </div>
          )}

          {error && <p className="form-message form-message--error author-signup-error" role="alert">{error}</p>}

          <div className="signup-buttons author-signup-buttons">
            {step === 1 ? (
              <button className="secondary-submit" type="button" onClick={onLogin}>Sign In</button>
            ) : (
              <button className="back-submit" type="button" onClick={() => setStep(current => current - 1)}>Back</button>
            )}
            <button className="auth-submit" type="submit" disabled={submitting}>
              {step === 2 ? (submitting ? 'Submitting...' : 'Submit Application') : 'Next'}
            </button>
          </div>
        </form>
      </section>
      <LegalPoliciesModal open={Boolean(legalPolicy)} initialPolicy={legalPolicy || 'terms'} onClose={() => setLegalPolicy(null)} />
    </AuthLayout>
  )
}

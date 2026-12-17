import { useEffect, useRef, useState } from 'react'

import bookBazarMark from '../../assets/BookBazar logo.svg'
import { AuthLayout, AuthCardTopbar } from '../../components/common/AuthComponents'
import LegalPoliciesModal from '../../components/common/LegalPoliciesModal'
import { AuthInput } from '../../components/forms/AuthFields'
import { registerVendor, sendVendorSignupEmailOtp, verifySignupEmailOtp } from '../../services/vendorService'
import { supabase } from '../../config/supabase'

const signupSteps = ['Account', 'Store Info']

const initialSignup = { ownerName: '', email: '', phone: '', password: '', confirmPassword: '', storeName: '', address: '', city: '', state: '', pincode: '', taxId: '', category: '' }
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const personNamePattern = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u
const businessNamePattern = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} &.'’()-]*$/u
const addressPattern = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}\s,.'/#-]*$/u
const hasDistinctLetters = value => new Set(value.toLocaleLowerCase().match(/\p{L}/gu) || []).size >= 2
const gstinPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

function StepIndicator({ step }) {
  return (
    <div className="step-indicator" aria-label={`Step ${step} of 2`}>
      {signupSteps.map((label, i) => (
        <div className={`step-item ${i + 1 <= step ? 'active' : ''}`} key={label}>
          <span>{i + 1}</span><strong>{label}</strong>{i < signupSteps.length - 1 && <i />}
        </div>
      ))}
    </div>
  )
}

function Signup({ onLogin }) {
  const [step, setStep]   = useState(1)
  const [form, setForm]   = useState(initialSignup)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [otp, setOtp] = useState(Array(6).fill(''))
  const [otpSent, setOtpSent] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [otpBusy, setOtpBusy] = useState(false)
  const [otpFeedback, setOtpFeedback] = useState('')
  const [resendSeconds, setResendSeconds] = useState(0)
  const [fieldErrors, setFieldErrors] = useState({ storeName: '', email: '', phone: '' })
  const [legalPolicy, setLegalPolicy] = useState(null)
  const otpInputRefs = useRef([])
  const otpVerificationInProgress = useRef(false)

  useEffect(() => {
    if (resendSeconds <= 0) return undefined
    const timer = setInterval(() => {
      setResendSeconds(prev => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendSeconds])
  const upd = field => event => {
    let value = event.target.value
    if (field === 'phone') value = value.replace(/\D/g, '').slice(0, 10)
    if (field === 'pincode') value = value.replace(/\D/g, '').slice(0, 6)
    if (field === 'taxId') value = value.toUpperCase()
    setForm(current => ({ ...current, [field]: value }))
    if (field === 'storeName' || field === 'email' || field === 'phone') {
      setFieldErrors(current => ({ ...current, [field]: '' }))
    }
    setError('')
    if (field === 'email') {
      setOtp(Array(6).fill(''))
      setOtpSent(false)
      setEmailVerified(false)
      setOtpFeedback('')
      setResendSeconds(0)
    }
  }

  const checkVendorFieldUnique = async (field, rawValue) => {
    const val = String(rawValue || '').trim()
    if (!val) return false
    if (field === 'storeName') {
      const { data } = await supabase.from('vendors').select('id').ilike('store_name', val).limit(1).maybeSingle()
      const msg = data ? 'This vendor name already exists.' : ''
      setFieldErrors(current => ({ ...current, storeName: msg }))
      return Boolean(data)
    }
    if (field === 'email') {
      const clean = val.toLowerCase()
      if (!emailPattern.test(clean)) return false
      const { data } = await supabase.from('vendors').select('id').eq('email', clean).limit(1).maybeSingle()
      const msg = data ? 'A vendor account with this email already exists.' : ''
      setFieldErrors(current => ({ ...current, email: msg }))
      return Boolean(data)
    }
    if (field === 'phone') {
      if (!/^\d{10}$/.test(val)) return false
      const { data } = await supabase.from('vendors').select('id').eq('phone', val).limit(1).maybeSingle()
      const msg = data ? 'This mobile number already exists.' : ''
      setFieldErrors(current => ({ ...current, phone: msg }))
      return Boolean(data)
    }
    return false
  }

  const verifyEmailOtp = async enteredOtp => {
    if (otpVerificationInProgress.current || emailVerified) return
    otpVerificationInProgress.current = true
    setOtpBusy(true)
    setError('')
    setOtpFeedback('Checking verification code...')
    try {
      const response = await verifySignupEmailOtp(form.email.trim(), enteredOtp)
      const data = await response.json()
      if (!response.ok) {
        setEmailVerified(false)
        setError(data.message || 'The verification code could not be confirmed.')
        return
      }
      setEmailVerified(true)
      setOtpFeedback('Email verified successfully.')
    } catch {
      setError('Unable to connect to the server. Please try again.')
    } finally {
      otpVerificationInProgress.current = false
      setOtpBusy(false)
    }
  }

  const sendEmailOtp = async () => {
    if (!emailPattern.test(form.email.trim())) {
      setError('Enter a valid email address before requesting a code.')
      return
    }
    setError('')
    setOtpFeedback('')
    setOtpBusy(true)
    try {
      const emailExists = await checkVendorFieldUnique('email', form.email)
      if (emailExists) {
        setError('A vendor account with this email already exists.')
        return
      }
      const response = await sendVendorSignupEmailOtp(form.email.trim())
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        const retryHeader = Number(response.headers.get('Retry-After') || data?.retryAfterSeconds || 0)
        if (response.status === 429 && retryHeader > 0) {
          setResendSeconds(retryHeader)
        }
        setError(data.message || 'Unable to send the verification code.')
        return
      }
      setOtp(Array(6).fill(''))
      setOtpSent(true)
      setEmailVerified(false)
      setResendSeconds(Number(data?.cooldownSeconds || 60))
      setOtpFeedback(data.data?.mode === 'demo' && data.data?.otp
        ? `Demo OTP: ${data.data.otp}`
        : `6-digit OTP sent to ${form.email.trim().toLowerCase()}. Check your inbox or spam folder.`)
      otpInputRefs.current[0]?.focus()
    } catch {
      setError('Unable to connect to the server. Please try again.')
    } finally {
      setOtpBusy(false)
    }
  }

  const updateOtpDigit = (index, value) => {
    const digits = value.replace(/\D/g, '')
    if (!digits) {
      setOtp(current => current.map((digit, position) => position === index ? '' : digit))
      return
    }
    const pastedDigits = digits.slice(0, 6 - index)
    const nextOtp = [...otp]
    pastedDigits.split('').forEach((digit, offset) => { nextOtp[index + offset] = digit })
    setOtp(nextOtp)
    setOtpFeedback('')
    otpInputRefs.current[Math.min(index + pastedDigits.length, 5)]?.focus()
    if (nextOtp.join('').length === 6) verifyEmailOtp(nextOtp.join(''))
  }

  const handleOtpPaste = event => {
    const pastedDigits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pastedDigits) return
    event.preventDefault()
    const nextOtp = Array.from({ length: 6 }, (_, index) => pastedDigits[index] || '')
    setOtp(nextOtp)
    setOtpFeedback('')
    otpInputRefs.current[Math.min(pastedDigits.length, 5)]?.focus()
    if (pastedDigits.length === 6) verifyEmailOtp(nextOtp.join(''))
  }

  const nextStep = e => {
    e.preventDefault()
    const req = step === 1
      ? ['ownerName', 'storeName', 'email', 'phone', 'password', 'confirmPassword']
      : ['address', 'city', 'state', 'pincode']
    if (req.some(f => !form[f].trim())) { setError('Please complete all required fields.'); return }
    if (step === 1 && (!personNamePattern.test(form.ownerName.trim()) || !hasDistinctLetters(form.ownerName))) {
      setError('Enter a valid full name using letters only.')
      return
    }
    if (step === 1 && !emailPattern.test(form.email.trim())) {
      setError('Enter a valid email address.')
      return
    }
    if (step === 1 && !/^\d{10}$/.test(form.phone)) {
      setError('Enter a 10-digit phone number.')
      return
    }
    if (step === 1 && !emailVerified) {
      setError('Verify your email address before continuing.')
      return
    }
    if (step === 1 && form.password !== form.confirmPassword) { setError('Passwords do not match.'); return }
    if (step === 1 && (fieldErrors.storeName || fieldErrors.email || fieldErrors.phone)) {
      setError(fieldErrors.storeName || fieldErrors.email || fieldErrors.phone)
      return
    }
    if (step === 2 && (!businessNamePattern.test(form.storeName.trim()) || !hasDistinctLetters(form.storeName))) {
      setError('Enter a valid vendor name using letters or numbers.')
      return
    }
    if (step === 2 && (!addressPattern.test(form.address.trim()) || form.address.trim().length < 5 || !hasDistinctLetters(form.address))) {
      setError('Enter a valid address with at least 5 characters.')
      return
    }
    if (step === 2 && [form.city, form.state].some(value => !personNamePattern.test(value.trim()) || !hasDistinctLetters(value))) {
      setError('Enter a valid city and state using letters only.')
      return
    }
    if (step === 2 && !/^\d{6}$/.test(form.pincode)) {
      setError('Enter a 6-digit PIN code.')
      return
    }
    if (step === 2 && form.category.trim() && (!businessNamePattern.test(form.category.trim()) || !hasDistinctLetters(form.category))) {
      setError('Enter a valid category using letters or numbers.')
      return
    }
    if (step === 2 && form.taxId.trim() && !gstinPattern.test(form.taxId.trim())) {
      setError('Enter a valid 15-character GSTIN or leave this field empty.')
      return
    }
    if (step === 1) {
      setError('')
      setStep(2)
      return
    }
    finish(e)
  }

  const finish = async e => {
    e?.preventDefault()
    setError('')
    try {
      const res = await registerVendor(form)
      if (res.status === 409 || (res.message || '').toLowerCase().includes('exist')) {
        setError(res.message || 'An account with this email already exists.')
        return
      }
      if (!res.ok) {
        setError(res.message || 'Unable to submit your application. Please try again.')
        return
      }
      setSuccess(true)
    } catch {
      setError('Unable to connect to the server. Please try again.')
    }
  }

  if (success) return (
    <AuthLayout onLogin={onLogin}>
      <section className="auth-card vendor-pending-card" style={{ textAlign: 'center' }} aria-labelledby="vendor-signup-success-title">
        <img className="auth-card-logo" src={bookBazarMark} alt="Book Bazar" />
        <p className="auth-kicker">Vendor Portal</p>
        <div style={{ width: '56px', height: '56px', margin: '0 auto 16px', background: '#4CAF50', color: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        </div>
        <h1 id="vendor-signup-success-title">Application Submitted</h1>
        <p>Your vendor application for <strong>{form.storeName || form.ownerName}</strong> is under review. We&apos;ll reach out to <strong>{form.email}</strong> within 1–2 business days.</p>
        <button className="auth-submit" type="button" onClick={onLogin}>Back To Sign In</button>
      </section>
      <LegalPoliciesModal open={Boolean(legalPolicy)} initialPolicy={legalPolicy || 'terms'} onClose={() => setLegalPolicy(null)} />
    </AuthLayout>
  )

  return (
    <AuthLayout onLogin={onLogin}>
      <section className="auth-card signup-card" aria-labelledby="vs-title">
        <AuthCardTopbar mode="signup" onSignIn={onLogin} onSignUp={() => {}} />
        <p className="auth-kicker">Vendor Portal</p>
        <h1 id="vs-title">{step === 2 ? 'Set Up Your Vendor Account' : 'Create Your Vendor Account'}</h1>
        <StepIndicator step={step} />
        <form onSubmit={nextStep} noValidate>
          {step === 1 && <div className="signup-grid">
            <AuthInput label="Full Name"        value={form.ownerName}        onChange={upd('ownerName')}        placeholder="Your Full Name"     required autoComplete="name" />
            <AuthInput label="Vendor Name"      value={form.storeName}        onChange={upd('storeName')}        onBlur={() => checkVendorFieldUnique('storeName', form.storeName)} error={fieldErrors.storeName} placeholder="Your Vendor Name"    required maxLength={80} />
            <label className="auth-field vendor-signup-email-field">
              <span>Email Address <em>*</em></span>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="email"
                  value={form.email}
                  onChange={upd('email')}
                  onBlur={() => checkVendorFieldUnique('email', form.email)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  readOnly={emailVerified}
                  disabled={otpBusy}
                  style={{ flex: 1 }}
                />
                <button
                  className="auth-submit"
                  type="button"
                  onClick={sendEmailOtp}
                  disabled={otpBusy || emailVerified || resendSeconds > 0}
                  style={{ width: 'auto', minWidth: '124px', padding: '0 16px', height: '44px', marginTop: 0, whiteSpace: 'nowrap' }}
                >
                  {emailVerified
                    ? 'Verified'
                    : otpBusy && !otpSent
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
              {otpSent && !emailVerified && otpFeedback && !fieldErrors.email && (
                <small style={{ color: '#16a34a', fontWeight: 500, marginTop: '6px', display: 'block' }} role="status">
                  {otpFeedback}
                </small>
              )}
            </label>
            <div className="auth-field">
              <span>Email Verification OTP (6-Digit) <em>*</em></span>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '6px', flex: '1 1 220px', minWidth: 0 }}>
                  {Array.from({ length: 6 }, (_, index) => (
                    <input
                      key={index}
                      ref={element => { otpInputRefs.current[index] = element }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      aria-label={`Verification digit ${index + 1}`}
                      maxLength={index === 0 ? 6 : 1}
                      value={otp[index]}
                      onChange={event => updateOtpDigit(index, event.target.value)}
                      onKeyDown={event => {
                        if (event.key === 'Backspace' && !otp[index] && index > 0) {
                          otpInputRefs.current[index - 1]?.focus()
                        }
                      }}
                      onPaste={handleOtpPaste}
                      disabled={emailVerified}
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
                  className="auth-submit"
                  type="button"
                  onClick={() => verifyEmailOtp(otp.join(''))}
                  disabled={otpBusy || emailVerified || otp.join('').length !== 6}
                  style={{ width: 'auto', minWidth: '90px', padding: '0 16px', height: '44px', marginTop: 0, whiteSpace: 'nowrap' }}
                >
                  {emailVerified ? 'Done' : otpBusy && otpSent ? 'Checking...' : 'Verify'}
                </button>
              </div>
              {emailVerified && otpFeedback && (
                <small style={{ color: '#16a34a', fontWeight: 500, marginTop: '6px', display: 'block' }} role="status">
                  {otpFeedback}
                </small>
              )}
            </div>
            <AuthInput label="Phone Number"     value={form.phone}            onChange={upd('phone')}            onBlur={() => checkVendorFieldUnique('phone', form.phone)} error={fieldErrors.phone} placeholder="10-digit phone number" required inputMode="numeric" maxLength={10} autoComplete="tel-national" />
            <AuthInput label="Password" type="password" value={form.password} onChange={upd('password')}        placeholder="Create A Password"  required />
            <AuthInput label="Confirm Password" type="password" value={form.confirmPassword} onChange={upd('confirmPassword')} placeholder="Repeat Password" required />
          </div>}
          {step === 2 && <div className="signup-grid">
            <AuthInput label="Category"       value={form.category}  onChange={upd('category')}  placeholder="Books & Stationery" />
            <AuthInput label="Address"        value={form.address}   onChange={upd('address')}   placeholder="Street Address"   required maxLength={200} />
            <AuthInput label="City"           value={form.city}      onChange={upd('city')}      placeholder="City"             required />
            <AuthInput label="State"          value={form.state}     onChange={upd('state')}     placeholder="State"            required />
            <AuthInput label="Pincode"        value={form.pincode}   onChange={upd('pincode')}   placeholder="560001"           required inputMode="numeric" maxLength={6} />
            <AuthInput label="GST / Tax ID"   value={form.taxId}     onChange={upd('taxId')}     placeholder="15-character GSTIN (optional)" maxLength={15} />
            <div className="bb-legal-footer-links" style={{ gridColumn: '1 / -1', justifyContent: 'flex-start', borderTop: 'none', paddingTop: 0, marginTop: '4px' }}>
              <span>By submitting, you agree to BookBazar’s</span>
              <button type="button" className="bb-legal-inline-btn" onClick={() => setLegalPolicy('terms')}>Terms &amp; Conditions</button>
              <span>,</span>
              <button type="button" className="bb-legal-inline-btn" onClick={() => setLegalPolicy('privacy')}>Privacy Policy</button>
              <span>,</span>
              <button type="button" className="bb-legal-inline-btn" onClick={() => setLegalPolicy('security')}>Data Security Policy</button>
              <span>&amp;</span>
              <button type="button" className="bb-legal-inline-btn" onClick={() => setLegalPolicy('payment')}>Payment Terms</button>
            </div>
          </div>}
          {error && <p className="form-message form-message--error" role="alert">{error}</p>}
          <div className="signup-buttons">
            <button className="secondary-submit" type="button" onClick={onLogin}>Sign In</button>
            {step > 1 && <button className="back-submit" type="button" onClick={() => setStep(s => s - 1)}>Back</button>}
            <button className="auth-submit" type="submit">{step === 2 ? 'Submit Application' : 'Next'}</button>
          </div>
        </form>
      </section>
      <LegalPoliciesModal open={Boolean(legalPolicy)} initialPolicy={legalPolicy || 'terms'} onClose={() => setLegalPolicy(null)} />
    </AuthLayout>
  )
}

export default Signup

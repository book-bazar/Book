import { useState } from 'react'
import {
  AuthHeader,
  AuthLayout,
  CardLogo,
  StepIndicator,
  AuthInput,
  FileInput,
  initialSignup,
} from './components/AuthComponents'

export default function Signup({ onLogin, onComplete }) {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(initialSignup)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setError('')
  }

  const nextStep = (event) => {
    event.preventDefault()
    const required = step === 1
      ? ['storeName', 'ownerName', 'email', 'phone', 'password', 'confirmPassword']
      : ['address', 'city', 'state', 'pincode']
    if (required.some((field) => !form[field].trim())) {
      setError('Please complete all required fields.')
      return
    }
    if (step === 1 && form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setError('')
    setStep((current) => current + 1)
  }

  const selectFile = (field) => (event) => {
    const file = event.target.files[0]
    if (file) {
      setForm((current) => ({
        ...current,
        documents: { ...current.documents, [field]: file.name },
      }))
    }
  }

  const finish = (event) => {
    event.preventDefault()
    setSuccess(true)
    onComplete()
  }

  if (success) {
    return (
      <AuthLayout onLogin={onLogin}>
        <section className="auth-card success-card">
          <CardLogo />
          <div className="success-mark">✓</div>
          <h1>Application received</h1>
          <p>Your store details are ready for review. This frontend-only success state will connect to account creation once the backend is added.</p>
          <button className="auth-submit" type="button" onClick={onLogin}>Back to Login</button>
        </section>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout onLogin={onLogin}>
      <section className="auth-card signup-card" aria-labelledby="signup-title">
        <CardLogo />
        <h1 id="signup-title">{step === 2 ? 'Set up your BB Store' : 'Signup to your BB Store'}</h1>
        <StepIndicator step={step} />
        <form onSubmit={step === 3 ? finish : nextStep} noValidate>
          {step === 1 && (
            <div className="signup-grid">
              <AuthInput label="Vendor Name" value={form.storeName} onChange={updateField('storeName')} required />
              <AuthInput label="Owner Name" value={form.ownerName} onChange={updateField('ownerName')} required />
              <AuthInput label="Email Address" type="email" value={form.email} onChange={updateField('email')} required />
              <AuthInput label="Phone Number" value={form.phone} onChange={updateField('phone')} required />
              <AuthInput label="Password" type="password" value={form.password} onChange={updateField('password')} required />
              <AuthInput label="Confirm Password" type="password" value={form.confirmPassword} onChange={updateField('confirmPassword')} required />
            </div>
          )}
          {step === 2 && (
            <div className="signup-grid">
              <AuthInput label="Address" value={form.address} onChange={updateField('address')} required />
              <AuthInput label="City" value={form.city} onChange={updateField('city')} required />
              <AuthInput label="State" value={form.state} onChange={updateField('state')} required />
              <AuthInput label="Pincode" value={form.pincode} onChange={updateField('pincode')} required />
              <AuthInput label="GST / Tax ID" value={form.taxId} onChange={updateField('taxId')} />
              <AuthInput label="Store category" value={form.category || ''} onChange={updateField('category')} placeholder="Books & stationery" />
            </div>
          )}
          {step === 3 && (
            <div className="document-list">
              <FileInput label="Business registration document" file={form.documents.registration} onChange={selectFile('registration')} />
              <FileInput label="Owner identity document" file={form.documents.identity} onChange={selectFile('identity')} />
              <FileInput label="Store address proof" file={form.documents.address} onChange={selectFile('address')} />
            </div>
          )}
          {error && <p className="form-message form-message--error" role="alert">{error}</p>}
          <div className="signup-buttons">
            <button className="secondary-submit" type="button" onClick={onLogin}>Login</button>
            {step > 1 && (
              <button className="back-submit" type="button" onClick={() => setStep((current) => current - 1)}>Back</button>
            )}
            <button className="auth-submit" type="submit">{step === 3 ? 'Create Account' : 'Next'}</button>
          </div>
        </form>
      </section>
    </AuthLayout>
  )
}

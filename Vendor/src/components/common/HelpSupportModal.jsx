import { useEffect, useState } from 'react'

export default function HelpSupportModal({
  open,
  onClose,
  accessKey,
  portalLabel = 'Vendor Portal',
  defaultName = '',
  defaultEmail = '',
  defaultPhone = '',
}) {
  const [name, setName] = useState(defaultName)
  const [email, setEmail] = useState(defaultEmail)
  const [phone, setPhone] = useState(defaultPhone)
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState({ type: '', message: '' })

  useEffect(() => {
    if (open) {
      setName(defaultName || '')
      setEmail(defaultEmail || '')
      setPhone(defaultPhone || '')
      setDescription('')
      setStatus({ type: '', message: '' })
    }
  }, [open, defaultName, defaultEmail, defaultPhone])

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !phone.trim() || !description.trim()) {
      setStatus({ type: 'error', message: 'Please fill in all fields.' })
      return
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      setStatus({ type: 'error', message: 'Please enter a valid 10-digit mobile number.' })
      return
    }

    setSubmitting(true)
    setStatus({ type: '', message: '' })
    try {
      const formData = new FormData()
      formData.append('access_key', accessKey)
      formData.append('subject', `BookBazar ${portalLabel} - Help & Support`)
      formData.append('name', name.trim())
      formData.append('email', email.trim())
      formData.append('phone', phone.trim())
      formData.append('message', description.trim())

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData,
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || !data?.success) {
        setStatus({ type: 'error', message: data?.message || 'Unable to send your request. Please try again.' })
        return
      }
      setStatus({ type: 'success', message: 'Your support request has been sent successfully!' })
      setDescription('')
    } catch {
      setStatus({ type: 'error', message: 'Network error. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-support-modal-title"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(18, 30, 16, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        zIndex: 2000,
      }}
    >
      <div
        className="bb-support-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #d4ebd0',
          boxShadow: '0 20px 48px rgba(18, 30, 16, 0.2)',
          padding: '24px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <h2 id="help-support-modal-title" style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#1a2e16' }}>
              Help &amp; Support
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: '#68746b' }}>
              Send us your issue and our team will reach out to you.
            </p>
          </div>
          <button
            type="button"
            className="bb-support-close"
            onClick={onClose}
            aria-label="Close Help and Support form"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid #e2ebe0',
              background: '#f7fbf6',
              color: '#324634',
              fontSize: '18px',
              lineHeight: 1,
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 600, color: '#263128' }}>
            <span>Name <em style={{ color: '#54ae44', fontStyle: 'normal' }}>*</em></span>
            <input
              type="text"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              required
              style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1.5px solid #d4ebd0', fontSize: '14px', outline: 'none' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 600, color: '#263128' }}>
            <span>Email <em style={{ color: '#54ae44', fontStyle: 'normal' }}>*</em></span>
            <input
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1.5px solid #d4ebd0', fontSize: '14px', outline: 'none' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 600, color: '#263128' }}>
            <span>Mobile Number <em style={{ color: '#54ae44', fontStyle: 'normal' }}>*</em></span>
            <input
              type="tel"
              name="phone"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit mobile number"
              required
              style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1.5px solid #d4ebd0', fontSize: '14px', outline: 'none' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 600, color: '#263128' }}>
            <span>Description <em style={{ color: '#54ae44', fontStyle: 'normal' }}>*</em></span>
            <textarea
              name="message"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe how we can help you..."
              required
              style={{ padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #d4ebd0', fontSize: '14px', resize: 'vertical', outline: 'none', fontFamily: 'inherit' }}
            />
          </label>

          {status.message && (
            <p
              role={status.type === 'error' ? 'alert' : 'status'}
              style={{
                margin: 0,
                padding: '9px 12px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                background: status.type === 'error' ? '#fef2f2' : '#eaf7e7',
                color: status.type === 'error' ? '#c0392b' : '#2e6924',
              }}
            >
              {status.message}
            </p>
          )}

          <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
            <button
              type="button"
              className="bb-support-cancel"
              onClick={onClose}
              style={{
                flex: 1,
                height: '42px',
                borderRadius: '10px',
                border: '1.5px solid #d4ebd0',
                background: '#ffffff',
                color: '#324634',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                flex: 1,
                height: '42px',
                borderRadius: '10px',
                border: 'none',
                background: '#54ae44',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? 'Sending...' : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

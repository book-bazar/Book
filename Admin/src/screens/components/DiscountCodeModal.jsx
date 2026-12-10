import { useState } from 'react'
import { createPortal } from 'react-dom'

const toDateInputValue = (value) => {
  if (!value) return ''
  const date = String(value).slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ''
}

const getTodayDate = () => {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default function DiscountCodeModal({ discountCode, onClose, onSave, saving }) {
  const [form, setForm] = useState(() => discountCode ? {
    code: discountCode.code || '',
    type: discountCode.type === 'fixed' ? 'flat' : (discountCode.type || 'percentage'),
    value: discountCode.value !== undefined ? String(discountCode.value) : '',
    minOrder: String(discountCode.minOrder ?? 0),
    startDate: toDateInputValue(discountCode.startDate) || getTodayDate(),
    expiryDate: toDateInputValue(discountCode.expiryDate),
  } : {
    code: '',
    type: 'percentage',
    value: '',
    minOrder: '0',
    startDate: getTodayDate(),
    expiryDate: '',
  })
  const [error, setError] = useState('')

  const updateField = (field) => (event) => {
    const value = field === 'code' ? event.target.value.toUpperCase() : event.target.value
    setForm((current) => ({ ...current, [field]: value }))
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!form.code.trim()) {
      setError('Please enter a discount code.')
      return
    }
    if (form.type !== 'buy1get1' && (!form.value || Number(form.value) <= 0)) {
      setError('Please enter a valid discount value greater than 0.')
      return
    }
    if (form.type === 'percentage' && Number(form.value) > 100) {
      setError('Percentage discount cannot exceed 100%.')
      return
    }
    if (!form.startDate) {
      setError('Please choose a starting date.')
      return
    }
    if (!form.expiryDate) {
      setError('Please choose an ending date.')
      return
    }
    if (form.startDate > form.expiryDate) {
      setError('Ending date must be after starting date.')
      return
    }

    const result = await onSave({
      code: form.code.trim(),
      type: form.type,
      value: form.type === 'buy1get1' ? 0 : Number(form.value),
      minOrder: Number(form.minOrder || 0),
      startDate: form.startDate,
      expiryDate: form.expiryDate,
      status: discountCode?.status || 'active',
    })

    if (result?.ok) {
      onClose()
    } else {
      setError(result?.message || 'Unable to save discount code.')
    }
  }

  return createPortal(
    <div className="discount-modal-overlay" onClick={saving ? undefined : onClose}>
      <form className="discount-modal discount-screen-card" onSubmit={submit} onClick={(event) => event.stopPropagation()}>
        <div className="discount-modal-header discount-screen-card-header">
          <h2>{discountCode ? 'Edit Discount' : 'Add Discount'}</h2>
          <button
            type="button"
            className="discount-modal-close discount-screen-close-icon"
            onClick={onClose}
            aria-label="Close"
            disabled={saving}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="discount-modal-grid discount-screen-grid">
          <label className="discount-field">
            <span>CODE</span>
            <input value={form.code} onChange={updateField('code')} placeholder="e.g. SAVE10" autoFocus />
          </label>
          <label className="discount-field">
            <span>TYPE</span>
            <select value={form.type} onChange={updateField('type')}>
              <option value="percentage">Percentage</option>
              <option value="flat">Flat</option>
              <option value="buy1get1">Buy 1 Get 1</option>
            </select>
          </label>
          <label className="discount-field">
            <span>VALUE</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.type === 'buy1get1' ? '' : form.value}
              onChange={updateField('value')}
              placeholder={form.type === 'buy1get1' ? 'Buy 1 Get 1' : 'e.g. 10 or 50'}
              disabled={form.type === 'buy1get1'}
            />
          </label>
          <label className="discount-field">
            <span>MIN ORDER</span>
            <input type="number" min="0" step="1" value={form.minOrder} onChange={updateField('minOrder')} placeholder="0" />
          </label>
          <label className="discount-field">
            <span>STARTING DATE</span>
            <input type="date" value={form.startDate} onChange={updateField('startDate')} />
          </label>
          <label className="discount-field">
            <span>ENDING DATE</span>
            <input type="date" value={form.expiryDate} onChange={updateField('expiryDate')} />
          </label>
        </div>

        {error && <p className="discount-modal-error" role="alert">{error}</p>}

        <div className="discount-modal-actions discount-screen-actions">
          <button type="button" className="discount-cancel-btn discount-screen-cancel-btn" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="discount-save-btn discount-screen-save-btn" disabled={saving}>{saving ? 'Saving...' : discountCode ? 'Save Code' : 'Add Code'}</button>
        </div>
      </form>
    </div>,
    document.body
  )
}

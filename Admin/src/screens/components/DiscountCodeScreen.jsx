import { useState, useRef, useEffect } from 'react'
import { supabase } from '../../config/supabase'
import { getScheduledDateTime } from '../../utils/scheduleDateTime'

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

const DISCOUNT_TYPES = [
  { value: 'percentage', label: 'Percentage' },
  { value: 'flat', label: 'Flat' },
  { value: 'buy1get1', label: 'Buy 1 Get 1' },
]

function DiscountTypeSelect({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selected = DISCOUNT_TYPES.find((t) => t.value === value) || DISCOUNT_TYPES[0]

  return (
    <div className="discount-fs-notched-field" ref={containerRef}>
      <span className="discount-fs-notch-label">- Discount Type * -</span>
      <div
        className={`discount-fs-select-trigger ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        role="button"
        tabIndex={0}
      >
        <span>{selected.label}</span>
        <svg
          width="12"
          height="8"
          viewBox="0 0 12 8"
          fill="none"
          style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}
        >
          <path d="M1.5 1.75L6 6.25L10.5 1.75" stroke="#54ae44" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {isOpen && (
        <div className="discount-fs-dropdown-menu">
          {DISCOUNT_TYPES.map((t) => {
            const isSelected = t.value === value
            return (
              <div
                key={t.value}
                className={`discount-fs-dropdown-item ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  onChange(t.value)
                  setIsOpen(false)
                }}
              >
                <span>{t.label}</span>
                {isSelected && <span className="item-check">✓</span>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Searchable Books Dropdown with "All Books" and Live Search ──
function SearchableBookSelect({ value, selectedTitle, books, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Build list ensuring "All Books" is always the top option
  const allBooksList = [
    { id: 'all', title: 'All Books', isAll: true, sub: 'Apply discount to all books' },
    ...(books || [])
      .filter((b) => b && b.id !== 'all' && b._id !== 'all')
      .map((b) => ({
        id: String(b.id || b._id),
        title: b.title || b.name || 'Untitled Book',
        author: b.author || '',
        isbn: b.isbn || '',
        sub: b.author ? `by ${b.author}` : (b.isbn ? `ISBN: ${b.isbn}` : ''),
      })),
  ]

  const query = search.trim().toLowerCase()
  const filtered = allBooksList.filter((b) => {
    if (!query) return true
    if (b.isAll) {
      return 'all books'.includes(query) || 'all'.includes(query)
    }
    return (
      (b.title && b.title.toLowerCase().includes(query)) ||
      (b.author && b.author.toLowerCase().includes(query)) ||
      (b.isbn && b.isbn.toLowerCase().includes(query))
    )
  })

  const currentSelection = allBooksList.find((b) => b.id === value) || {
    id: value || 'all',
    title: selectedTitle || (value === 'all' || !value ? 'All Books' : 'Selected Book'),
    isAll: value === 'all' || !value,
  }

  const displayText = currentSelection.isAll ? 'All Books' : currentSelection.title

  return (
    <div className="discount-fs-notched-field discount-fs-searchable-field" ref={containerRef}>
      <span className="discount-fs-notch-label">- Books -</span>
      <div
        className={`discount-fs-select-trigger ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        role="button"
        tabIndex={0}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, overflow: 'hidden' }}>
          <span style={{ fontSize: '15px' }}>{currentSelection.isAll ? '📚' : '📖'}</span>
          <span className="selected-text" title={displayText}>{displayText}</span>
        </div>
        <svg
          width="12"
          height="8"
          viewBox="0 0 12 8"
          fill="none"
          style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease', flexShrink: 0 }}
        >
          <path d="M1.5 1.75L6 6.25L10.5 1.75" stroke="#54ae44" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {isOpen && (
        <div className="discount-fs-dropdown-menu">
          <div className="discount-fs-searchable-search-wrap" onClick={(e) => e.stopPropagation()}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#54ae44" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="discount-fs-searchable-search-input"
              placeholder="Search books by title, author, ISBN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>

          <div className="discount-fs-searchable-list">
            {filtered.length === 0 ? (
              <div className="discount-fs-searchable-empty">
                <span>No matching books found.</span>
                <button
                  type="button"
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: '1px solid #54ae44',
                    background: '#f0fdf4',
                    color: '#54ae44',
                    fontWeight: 600,
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    onChange('all', 'All Books')
                    setIsOpen(false)
                    setSearch('')
                  }}
                >
                  Select All Books
                </button>
              </div>
            ) : (
              filtered.map((b) => {
                const isSelected = (value === 'all' || !value) ? b.isAll : value === b.id
                return (
                  <div
                    key={b.id}
                    className={`discount-fs-searchable-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => {
                      onChange(b.id, b.title)
                      setIsOpen(false)
                      setSearch('')
                    }}
                  >
                    <div className="discount-fs-book-option-left">
                      <span className="discount-fs-book-icon">{b.isAll ? '📚' : '📖'}</span>
                      <div className="item-book-info">
                        <span className="item-book-title">{b.title}</span>
                        {b.sub && <span className="item-book-sub">{b.sub}</span>}
                      </div>
                    </div>
                    {isSelected && <span className="item-check">✓</span>}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ── 12-Hour Schedule Time Picker with AM / PM Toggle ──
const parseTimeParts = (value) => {
  if (!value) return { time: '', ampm: 'AM' }
  const str = String(value).trim()
  const match = str.match(/^(.*?)\s*(AM|PM)?$/i)
  let rawTime = match && match[1] ? match[1].trim() : str
  let period = match && match[2] ? match[2].toUpperCase() : null

  // If 24-hour time like 14:30 or 23:03
  if (!period && rawTime.includes(':')) {
    const [hStr, mStr] = rawTime.split(':')
    let h = parseInt(hStr, 10)
    const m = mStr ? mStr.slice(0, 2) : '00'
    if (!isNaN(h)) {
      if (h >= 12) {
        period = 'PM'
        if (h > 12) h -= 12
      } else {
        period = 'AM'
        if (h === 0) h = 12
      }
      rawTime = `${String(h).padStart(2, '0')}:${m.padStart(2, '0')}`
    }
  }

  return {
    time: rawTime,
    ampm: period || 'AM',
  }
}

export function ScheduleTimePicker({ value, onChange, disabled }) {
  const { time: timeVal, ampm } = parseTimeParts(value)
  const [isFocused, setIsFocused] = useState(false)

  const notifyChange = (newTime, newAmPm) => {
    const t = (newTime !== undefined ? newTime : timeVal).trim()
    const p = newAmPm !== undefined ? newAmPm : ampm
    if (!t) {
      onChange('')
    } else {
      onChange(`${t} ${p}`)
    }
  }

  const handleInputChange = (e) => {
    let raw = e.target.value

    let detectedAmPm = null
    if (/pm/i.test(raw)) {
      detectedAmPm = 'PM'
      raw = raw.replace(/pm/ig, '').trim()
    } else if (/am/i.test(raw)) {
      detectedAmPm = 'AM'
      raw = raw.replace(/am/ig, '').trim()
    }

    raw = raw.replace(/[^\d:]/g, '')

    if (!raw.includes(':') && raw.length >= 3) {
      raw = `${raw.slice(0, 2)}:${raw.slice(2, 4)}`
    }

    if (raw.length > 5) {
      raw = raw.slice(0, 5)
    }

    const nextAmPm = detectedAmPm || ampm
    notifyChange(raw, nextAmPm)
  }

  const handleBlur = () => {
    setIsFocused(false)
    if (!timeVal) return
    const parts = timeVal.split(':')
    let h = parseInt(parts[0], 10)
    let m = parts[1] !== undefined ? parseInt(parts[1], 10) : 0
    if (isNaN(h)) {
      notifyChange('', ampm)
      return
    }
    if (h < 1) h = 1
    if (h > 12) h = 12
    if (isNaN(m) || m < 0) m = 0
    if (m > 59) m = 59
    const formatted = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    notifyChange(formatted, ampm)
  }

  const handleAmPmClick = (period) => {
    if (disabled) return
    notifyChange(timeVal, period)
  }

  return (
    <div className={`discount-fs-time-picker-wrapper ${isFocused ? 'focused' : ''} ${disabled ? 'disabled' : ''}`}>
      <div className="discount-fs-time-input-side">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#54ae44" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="discount-fs-time-clock-icon">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        <input
          type="text"
          className="discount-fs-time-text-input"
          placeholder="12:00"
          value={timeVal}
          onChange={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          disabled={disabled}
          maxLength={5}
          title="Enter 12-hour time (e.g. 11:03)"
        />
      </div>

      <div className="discount-fs-ampm-segmented">
        <button
          type="button"
          className={`discount-fs-ampm-btn ${ampm === 'AM' ? 'active' : ''}`}
          onClick={() => handleAmPmClick('AM')}
          disabled={disabled}
        >
          AM
        </button>
        <button
          type="button"
          className={`discount-fs-ampm-btn ${ampm === 'PM' ? 'active' : ''}`}
          onClick={() => handleAmPmClick('PM')}
          disabled={disabled}
        >
          PM
        </button>
      </div>
    </div>
  )
}

export default function DiscountCodeScreen({ discountCode, onClose, onSave, saving }) {
  const isEditing = Boolean(discountCode)
  const fileInputRef = useRef(null)

  const [booksList, setBooksList] = useState([])

  useEffect(() => {
    let ignore = false
    const fetchBooks = async () => {
      try {
        const { data, error } = await supabase
          .from('books')
          .select('id, book_id, title, author, category, price, image')
          .order('created_at', { ascending: false })
        if (!ignore && !error && Array.isArray(data)) {
          setBooksList(data)
        }
      } catch {
        if (!ignore) setBooksList([])
      }
    }
    fetchBooks()
    return () => { ignore = true }
  }, [])

  const [form, setForm] = useState(() => discountCode ? {
    code: discountCode.code || '',
    name: discountCode.name || discountCode.code || '',
    description: discountCode.description || '',
    targetBook: discountCode.targetBook || 'all',
    targetBookTitle: discountCode.targetBookTitle || (discountCode.targetBook === 'all' || !discountCode.targetBook ? 'All Books' : (discountCode.name || 'Selected Book')),
    type: discountCode.type === 'fixed' ? 'flat' : (discountCode.type || 'percentage'),
    value: discountCode.value !== undefined ? String(discountCode.value) : '',
    minOrder: String(discountCode.minOrder ?? 0),
    userLimit: discountCode.userLimit !== undefined && discountCode.userLimit !== null ? String(discountCode.userLimit) : '',
    bannerImage: discountCode.bannerImage || '',
    startDate: toDateInputValue(discountCode.startDate) || getTodayDate(),
    expiryDate: toDateInputValue(discountCode.expiryDate),
    scheduledDate: discountCode.scheduledDate || '',
    scheduledTime: discountCode.scheduledTime || '',
  } : {
    code: '',
    name: '',
    description: '',
    targetBook: 'all',
    targetBookTitle: 'All Books',
    type: 'percentage',
    value: '',
    minOrder: '',
    userLimit: '',
    bannerImage: '',
    startDate: getTodayDate(),
    expiryDate: '',
    scheduledDate: '',
    scheduledTime: '',
  })

  const [error, setError] = useState('')

  const updateField = (field) => (event) => {
    const val = event.target.value
    setForm((current) => {
      const next = { ...current, [field]: val }
      // Auto-sync code from offer name if code is empty or matches previous name
      if (field === 'name' && (!current.code || current.code === current.name.toUpperCase().replace(/\s+/g, ''))) {
        next.code = val.toUpperCase().replace(/[^A-Z0-9_-]/g, '')
      }
      return next
    })
    setError('')
  }

  const handleBannerSelect = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      setForm((current) => ({ ...current, bannerImage: e.target?.result || '' }))
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveBanner = (e) => {
    e.stopPropagation()
    setForm((current) => ({ ...current, bannerImage: '' }))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const submit = async (event) => {
    if (event) event.preventDefault()

    const cleanCode = (form.code || form.name).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
    if (!cleanCode) {
      setError('Please enter an Offer Name.')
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

    const isScheduled = Boolean(form.scheduledDate)
    const effectiveStartDate = isScheduled ? form.scheduledDate : (form.startDate || getTodayDate())
    const scheduledAt = isScheduled
      ? getScheduledDateTime(form.scheduledDate, form.scheduledTime)
      : null

    if (isScheduled && !scheduledAt) {
      setError('Please choose a valid scheduled date and time.')
      return
    }

    if (isScheduled && !discountCode && scheduledAt <= new Date()) {
      setError('Scheduled date and time must be in the future.')
      return
    }

    if (!form.expiryDate) {
      setError('Please choose an end date.')
      return
    }

    if (effectiveStartDate && form.expiryDate && effectiveStartDate > form.expiryDate) {
      setError('End date must be after scheduled/start date.')
      return
    }

    const payload = {
      code: cleanCode,
      name: form.name.trim() || cleanCode,
      description: form.description.trim(),
      targetBook: form.targetBook || 'all',
      targetBookTitle: form.targetBookTitle || 'All Books',
      type: form.type,
      value: form.type === 'buy1get1' ? 0 : Number(form.value),
      minOrder: Number(form.minOrder || 0),
      userLimit: Number(form.userLimit || 0),
      bannerImage: form.bannerImage || '',
      startDate: effectiveStartDate,
      expiryDate: form.expiryDate,
      scheduledAt: scheduledAt?.toISOString() || null,
      scheduledDate: form.scheduledDate || '',
      scheduledTime: form.scheduledTime || '',
      isScheduled,
      status: isScheduled ? 'scheduled' : (discountCode?.status || 'active'),
    }

    const result = await onSave(payload)
    if (result && !result.ok) {
      setError(result.message || 'Unable to save discount code.')
    }
  }

  return (
    <div className="discount-fs-root">
      {/* ── Top Header Bar ── */}
      <header className="discount-fs-header">
        <div className="discount-fs-header-left">
          <button
            type="button"
            className="discount-fs-back-btn"
            onClick={onClose}
            disabled={saving}
            title="Back to Discounts"
            aria-label="Back to Discounts"
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#54ae44'
              e.currentTarget.style.borderColor = '#54ae44'
              e.currentTarget.style.backgroundColor = '#f0fdf4'
              const svg = e.currentTarget.querySelector('svg')
              if (svg) svg.style.stroke = '#54ae44'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = ''
              e.currentTarget.style.borderColor = ''
              e.currentTarget.style.backgroundColor = ''
              const svg = e.currentTarget.querySelector('svg')
              if (svg) svg.style.stroke = ''
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="discount-fs-title-wrap">
            <h1 className="discount-fs-title">Discount Offers</h1>
            <span className="discount-fs-subtitle">{isEditing ? 'Edit Discount' : 'Add a Discount'}</span>
          </div>
        </div>

        <div className="discount-fs-header-actions">
          <button
            type="button"
            className="discount-fs-cancel-btn"
            onClick={onClose}
            disabled={saving}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#54ae44'
              e.currentTarget.style.borderColor = '#54ae44'
              e.currentTarget.style.backgroundColor = '#f0fdf4'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = ''
              e.currentTarget.style.borderColor = ''
              e.currentTarget.style.backgroundColor = ''
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            className="discount-fs-create-btn"
            onClick={submit}
            disabled={saving}
          >
            {saving
              ? (form.scheduledDate ? 'Scheduling...' : 'Saving...')
              : isEditing
                ? 'Save Changes'
                : (form.scheduledDate ? '📅 Schedule Discount' : 'Create Discount')}
          </button>
        </div>
      </header>

      {/* ── Main Form Content (Two Columns) ── */}
      <div className="discount-fs-body">
        {/* Left Column: General Information */}
        <section className="discount-fs-col-left">
          <h2 className="discount-fs-section-title">General Information</h2>

          <div className="discount-fs-form-grid">
            {/* Row 1: Offer Name , Description , Books (Searchable dropdown with All option) */}
            <div className="discount-fs-row-three">
              <div className="discount-fs-field">
                <input
                  type="text"
                  className="discount-fs-input"
                  placeholder="Offer Name"
                  value={form.name}
                  onChange={updateField('name')}
                  autoFocus
                />
              </div>

              <div className="discount-fs-field">
                <input
                  type="text"
                  className="discount-fs-input"
                  placeholder="Description"
                  value={form.description}
                  onChange={updateField('description')}
                />
              </div>

              <SearchableBookSelect
                value={form.targetBook}
                selectedTitle={form.targetBookTitle}
                books={booksList}
                onChange={(bookId, bookTitle) => {
                  setForm((prev) => ({
                    ...prev,
                    targetBook: bookId,
                    targetBookTitle: bookTitle,
                  }))
                  setError('')
                }}
              />
            </div>

            {/* Row 2: Discount Type , Discount Value , Minimum Amount */}
            <div className="discount-fs-row-three">
              <DiscountTypeSelect
                value={form.type}
                onChange={(val) => {
                  setForm((prev) => ({
                    ...prev,
                    type: val,
                    value: val === 'buy1get1' ? '' : prev.value,
                  }))
                  setError('')
                }}
              />

              <div className="discount-fs-field">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="discount-fs-input"
                  placeholder={
                    form.type === 'buy1get1'
                      ? 'Free item (Buy 1 Get 1)'
                      : form.type === 'percentage'
                        ? 'Discount Value (e.g. 10 or 25%)'
                        : 'Discount Value (e.g. 50 or 100)'
                  }
                  value={form.type === 'buy1get1' ? '' : form.value}
                  onChange={updateField('value')}
                  disabled={form.type === 'buy1get1'}
                />
              </div>

              <div className="discount-fs-field">
                <input
                  type="number"
                  min="0"
                  step="1"
                  className="discount-fs-input"
                  placeholder="Minimum Amount"
                  value={form.minOrder}
                  onChange={updateField('minOrder')}
                />
              </div>
            </div>

            {/* Row 3: Total User Limit , Start Date * , End Date * */}
            <div className="discount-fs-row-three">
              <div className="discount-fs-field">
                <input
                  type="number"
                  min="0"
                  step="1"
                  className="discount-fs-input"
                  placeholder="Total User Limit"
                  value={form.userLimit}
                  onChange={updateField('userLimit')}
                />
              </div>

              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- Start Date * -</span>
                <input
                  type="date"
                  className="discount-fs-input discount-fs-date-input"
                  value={form.startDate}
                  onChange={updateField('startDate')}
                />
              </div>

              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- End Date * -</span>
                <input
                  type="date"
                  className="discount-fs-input discount-fs-date-input"
                  value={form.expiryDate}
                  onChange={updateField('expiryDate')}
                />
              </div>
            </div>
          </div>

          {error && <div className="discount-fs-error-box" role="alert">{error}</div>}
        </section>

        {/* Right Column: Add Banner (Unchanged, 730x415 like old one) */}
        <section className="discount-fs-col-right">
          <h2 className="discount-fs-section-title">Add Banner</h2>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleBannerSelect}
          />

          <div
            className={`discount-fs-banner-dropzone ${form.bannerImage ? 'has-image' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') fileInputRef.current?.click() }}
          >
            {form.bannerImage ? (
              <div className="discount-fs-banner-preview-wrap">
                <img
                  src={form.bannerImage}
                  alt="Discount Banner Preview"
                  className="discount-fs-banner-preview-img"
                />
                <div className="discount-fs-banner-overlay">
                  <span>Change Banner</span>
                  <button
                    type="button"
                    className="discount-fs-banner-remove-btn"
                    onClick={handleRemoveBanner}
                    title="Remove Banner"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ) : (
              <div className="discount-fs-banner-empty">
                <div className="discount-fs-camera-icon-wrap">
                  <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                    <rect x="6" y="14" width="36" height="26" rx="6" fill="#8892a4" />
                    <path d="M16 14L18.5 9.5C19 8.6 19.9 8 21 8H27C28.1 8 29 8.6 29.5 9.5L32 14H16Z" fill="#6f798c" />
                    <circle cx="24" cy="27" r="8" fill="#e9edf2" stroke="#4f596b" strokeWidth="2" />
                    <circle cx="24" cy="27" r="4.5" fill="#2d3545" />
                    <circle cx="26" cy="25" r="1.5" fill="#ffffff" />
                    <path d="M38 5L39.5 8.5L43 10L39.5 11.5L38 15L36.5 11.5L33 10L36.5 8.5L38 5Z" fill="#54ae44" />
                  </svg>
                </div>
                <strong className="discount-fs-upload-prompt">Click to upload</strong>
                <span className="discount-fs-upload-hint">or drag and drop</span>
              </div>
            )}
          </div>
        </section>

        {/* Full-Width Section: Schedule (No changes, preserved intact) */}
        <section className="discount-fs-schedule-section">
          <h2 className="discount-fs-section-title">Schedule</h2>
          <span className="discount-fs-section-desc">
            Set date and time to schedule the discount. While scheduled, the discount offer will be stored and will automatically go live in the app at the scheduled time.
          </span>

          <div className="discount-fs-schedule-grid">
            <div className="discount-fs-notched-field">
              <span className="discount-fs-notch-label">- Time -</span>
              <ScheduleTimePicker
                value={form.scheduledTime}
                onChange={(val) => setForm((prev) => ({ ...prev, scheduledTime: val }))}
              />
            </div>

            <div className="discount-fs-notched-field">
              <span className="discount-fs-notch-label">- Date -</span>
              <input
                type="date"
                className="discount-fs-input discount-fs-date-input"
                value={form.scheduledDate}
                onChange={(e) => setForm((prev) => ({ ...prev, scheduledDate: e.target.value }))}
              />
            </div>

            {form.scheduledDate && (
              <button
                type="button"
                className="discount-fs-clear-schedule-btn"
                onClick={() => setForm((prev) => ({ ...prev, scheduledDate: '', scheduledTime: '' }))}
              >
                Clear Schedule (Activate Now)
              </button>
            )}
          </div>

          <div className={`discount-fs-schedule-banner ${form.scheduledDate ? 'scheduled' : 'immediate'}`}>
            {form.scheduledDate ? (
              <>
                <span className="schedule-badge">📅 Scheduled</span>
                <span>
                  This discount offer will be saved and automatically activated in the customer app on{' '}
                  <strong>{form.scheduledDate}</strong>
                  {form.scheduledTime ? ` at ${form.scheduledTime}` : ''}.
                </span>
              </>
            ) : (
              <>
                <span className="schedule-badge immediate">⚡ Instant Activation</span>
                <span>No schedule set. The discount offer will be active in the customer app immediately upon creation.</span>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

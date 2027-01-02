import { useState, useEffect, useRef, useMemo } from 'react'
import { supabase } from '../config/supabase'
import { API_BASE_URL } from '../constants'
import { BOOK_GENRES } from '../bookGenres'

const formatOptions = ['.pdf', '.epub']
const languageOptions = [
  'Assamese', 'Bengali', 'Bodo', 'Dogri', 'English', 'Gujarati', 'Hindi',
  'Kannada', 'Kashmiri', 'Konkani', 'Maithili', 'Malayalam', 'Manipuri',
  'Marathi', 'Nepali', 'Odia', 'Punjabi', 'Sanskrit', 'Santali', 'Sindhi',
  'Tamil', 'Telugu', 'Urdu'
]
const editionPresetOptions = ['1', '2', '3', '4', '5']
const editionOptions = [...editionPresetOptions, 'Custom']

const createUploadForm = () => ({
  title: '',
  isbn: '',
  vendor: 'BookBazar',
  author: '',
  category: 'Fiction',
  format: '.pdf',
  language: '',
  price: '',
  discount: '',
  appPrice: '',
  bookStock: '',
  edition: '1',
  customEdition: '',
  keywords: '',
  description: '',
  scheduledDate: '',
  scheduledTime: '',
  files: {},
  existingCover: '',
  existingBookFile: '',
  existingPreview: '',
  existingCopyrights: ''
})

const mapBookToUploadForm = (book) => {
  if (!book) return createUploadForm()

  const coverUrl = book.image || book.files?.cover?.url || book.coverImage || ''
  const bookFileName = book.files?.book?.originalName || book.files?.book?.name || (book.files?.book?.url ? 'Manuscript on file' : '')
  const previewName = book.files?.preview?.originalName || book.files?.preview?.name || (book.files?.preview?.url ? 'Preview excerpt on file' : '')
  const copyrightsName = book.files?.copyrights?.originalName || book.files?.copyrights?.name || (book.files?.copyrights?.url ? 'Copyright document on file' : '')

  const numPrice = Number(book.price) || 0
  const numDisc = Number(book.discount) || 0
  const initialAppPrice = book.appPrice !== undefined && book.appPrice !== null && book.appPrice !== ''
    ? String(book.appPrice)
    : (numPrice > 0 ? String((numPrice - (numPrice * numDisc / 100)).toFixed(2)) : '')

  const initialStock = book.bookStock !== undefined && book.bookStock !== null
    ? String(book.bookStock)
    : (book.stock !== undefined && book.stock !== null ? String(book.stock) : (book.copies || ''))

  const rawEdition = book.edition !== undefined && book.edition !== null ? String(book.edition).trim() : ''
  const isPresetEdition = editionPresetOptions.includes(rawEdition)
  const edition = !rawEdition ? '1' : (isPresetEdition ? rawEdition : 'Custom')
  const customEdition = rawEdition && !isPresetEdition ? rawEdition : ''

  return {
    title: book.title || book.name || '',
    isbn: book.isbn || '',
    vendor: book.vendor || '',
    author: book.author || '',
    category: book.category || 'Fiction',
    format: book.format || '.pdf',
    language: book.language || 'English',
    price: book.price !== undefined && book.price !== null ? String(book.price) : '',
    discount: book.discount !== undefined && book.discount !== null ? String(book.discount) : '',
    appPrice: initialAppPrice,
    bookStock: initialStock,
    edition,
    customEdition,
    keywords: Array.isArray(book.keywords) ? book.keywords.join(', ') : (book.keywords || ''),
    description: book.description || '',
    scheduledDate: book.scheduledDate || '',
    scheduledTime: book.scheduledTime || '',
    files: {},
    existingCover: coverUrl,
    existingBookFile: bookFileName,
    existingPreview: previewName,
    existingCopyrights: copyrightsName
  }
}

const getUploadFileName = (file) => file?.name || file?.originalName || file?.filename || ''

const sanitizeUploadFileName = (name = 'file') =>
  String(name)
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'file'

const getUploadApiBases = () => {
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

const uploadBookAsset = async (bucket, file, folder, isPublic = true) => {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token || localStorage.getItem('token') || ''
  if (!token) {
    throw new Error('Your session has expired. Please sign in again.')
  }

  const bases = getUploadApiBases()
  let lastError = ''
  for (let i = 0; i < bases.length; i += 1) {
    const base = String(bases[i]).replace(/\/+$/, '')
    const formData = new FormData()
    formData.append('file', file)
    formData.append('bucket', bucket)
    formData.append('folder', folder)
    formData.append('isPublic', isPublic ? 'true' : 'false')
    try {
      const response = await fetch(`${base}/books/upload-asset`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })
      const payload = await response.json().catch(() => ({}))
      if (response.status === 404 && i < bases.length - 1) {
        lastError = payload?.message || 'Upload route not found'
        continue
      }
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || `Failed to upload ${file.name}`)
      }
      return payload.data
    } catch (err) {
      lastError = err?.message || `Failed to upload ${file.name}`
      if (i === bases.length - 1) {
        throw new Error(lastError)
      }
    }
  }
  throw new Error(lastError || `Failed to upload ${file.name}`)
}

// ── Searchable Combobox Component for Vendor & Author ──
function SearchableSelect({ label, value, onChange, options, placeholder, required, disabled }) {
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

  const filtered = options.filter((opt) => {
    const text = typeof opt === 'string' ? opt : `${opt.storeName || opt.name || ''} ${opt.ownerName || ''}`
    return text.toLowerCase().includes(search.toLowerCase())
  })

  const displayValue = value || ''

  return (
    <div className="upload-fs-notched-field upload-fs-searchable-field" ref={containerRef}>
      <span className="upload-fs-notch-label">{label} {required ? '*' : ''}</span>
      <div
        className={`upload-fs-searchable-trigger ${disabled ? 'disabled' : ''} ${isOpen ? 'open' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => { if (e.key === 'Enter' && !disabled) setIsOpen(!isOpen) }}
      >
        <span className={displayValue ? 'selected-text' : 'placeholder-text'}>
          {displayValue || placeholder || `Select ${label}`}
        </span>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" className={`dropdown-chevron ${isOpen ? 'up' : ''}`}>
          <path d="M1.5 1.75L6 6.25L10.5 1.75" stroke="#54ae44" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {isOpen && !disabled && (
        <div className="upload-fs-searchable-menu">
          <div className="upload-fs-searchable-search-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#54ae44" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="upload-fs-searchable-search-input"
              placeholder={`Search ${label}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          <div className="upload-fs-searchable-list">
            {filtered.length === 0 ? (
              <div className="upload-fs-searchable-empty">
                <span>No matching {label.toLowerCase()} found.</span>
                {search.trim() && (
                  <button
                    type="button"
                    className="upload-fs-add-custom-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      onChange(search.trim())
                      setIsOpen(false)
                      setSearch('')
                    }}
                  >
                    + Use "{search.trim()}"
                  </button>
                )}
              </div>
            ) : (
              filtered.map((opt) => {
                const optVal = typeof opt === 'string' ? opt : (opt.storeName || opt.name)
                const optSub = typeof opt === 'object' && opt.ownerName ? `(${opt.ownerName})` : ''
                const isSelected = displayValue === optVal
                return (
                  <div
                    key={optVal}
                    className={`upload-fs-searchable-item ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      onChange(optVal)
                      setIsOpen(false)
                      setSearch('')
                    }}
                  >
                    <div className="item-text-group">
                      <span className="item-title">{optVal}</span>
                      {optSub && <span className="item-sub">{optSub}</span>}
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

// ── Custom Dropdown with Website Green Theme & Border Radius ──
function CustomSelect({
  label,
  required = false,
  value,
  onChange,
  options = [],
  placeholder = 'Select',
  disabled = false,
}) {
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

  // Find currently selected option
  const selectedOption = options.find((opt) => {
    if (typeof opt === 'string') return opt === value
    return opt?.value === value
  })

  const displayLabel = selectedOption
    ? (typeof selectedOption === 'string' ? selectedOption : selectedOption.label)
    : (value || placeholder)

  return (
    <div className="upload-fs-notched-field upload-fs-custom-select-field" ref={containerRef}>
      <span className="upload-fs-notch-label">{label} {required ? '*' : ''}</span>
      <div
        className={`upload-fs-select-trigger ${disabled ? 'disabled' : ''} ${isOpen ? 'open' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => { if (e.key === 'Enter' && !disabled) setIsOpen(!isOpen) }}
      >
        <span className={value ? 'selected-text' : 'placeholder-text'}>
          {displayLabel}
        </span>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" className={`dropdown-chevron ${isOpen ? 'up' : ''}`}>
          <path d="M1.5 1.75L6 6.25L10.5 1.75" stroke="#54ae44" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {isOpen && !disabled && (
        <div className="upload-fs-dropdown-menu">
          {options.map((opt) => {
            const optVal = typeof opt === 'string' ? opt : opt.value
            const optLabel = typeof opt === 'string' ? opt : opt.label
            const isSelected = value === optVal

            return (
              <div
                key={optVal}
                className={`upload-fs-dropdown-item ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  if (onChange) onChange(optVal)
                  setIsOpen(false)
                }}
              >
                <span className="item-title">{optLabel}</span>
                {isSelected && <span className="item-check">✓</span>}
              </div>
            )
          })}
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
    ampm: period || 'AM'
  }
}

function ScheduleTimePicker({ value, onChange, disabled }) {
  const { time: initialTime, ampm: initialAmPm } = parseTimeParts(value)
  const [timeVal, setTimeVal] = useState(initialTime)
  const [ampm, setAmPm] = useState(initialAmPm)
  const [isFocused, setIsFocused] = useState(false)

  useEffect(() => {
    const parsed = parseTimeParts(value)
    setTimeVal(parsed.time)
    setAmPm(parsed.ampm)
  }, [value])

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
    setTimeVal(raw)
    if (detectedAmPm) setAmPm(detectedAmPm)
    notifyChange(raw, nextAmPm)
  }

  const handleBlur = () => {
    setIsFocused(false)
    if (!timeVal) return
    const parts = timeVal.split(':')
    let h = parseInt(parts[0], 10)
    let m = parts[1] !== undefined ? parseInt(parts[1], 10) : 0
    if (isNaN(h)) {
      setTimeVal('')
      notifyChange('', ampm)
      return
    }
    if (h < 1) h = 1
    if (h > 12) h = 12
    if (isNaN(m) || m < 0) m = 0
    if (m > 59) m = 59
    const formatted = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    setTimeVal(formatted)
    notifyChange(formatted, ampm)
  }

  const handleAmPmClick = (period) => {
    if (disabled) return
    setAmPm(period)
    notifyChange(timeVal, period)
  }

  return (
    <div className={`upload-fs-time-picker-wrapper ${isFocused ? 'focused' : ''} ${disabled ? 'disabled' : ''}`}>
      <div className="upload-fs-time-input-side">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#54ae44" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="upload-fs-time-clock-icon">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        <input
          type="text"
          className="upload-fs-time-text-input"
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

      <div className="upload-fs-ampm-segmented">
        <button
          type="button"
          className={`upload-fs-ampm-btn ${ampm === 'AM' ? 'active' : ''}`}
          onClick={() => handleAmPmClick('AM')}
          disabled={disabled}
        >
          AM
        </button>
        <button
          type="button"
          className={`upload-fs-ampm-btn ${ampm === 'PM' ? 'active' : ''}`}
          onClick={() => handleAmPmClick('PM')}
          disabled={disabled}
        >
          PM
        </button>
      </div>
    </div>
  )
}

const UPLOAD_PAGE_CSS = `
/* ── Clean Full-Screen Upload Page ── */
.upload-fs-root {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  background: #ffffff !important;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  padding: 24px 40px 64px;
  box-sizing: border-box;
  z-index: 20;
}

.upload-fs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 20px;
  border-bottom: 1px solid #f1f5f9;
  flex-shrink: 0;
}

.upload-fs-header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.upload-fs-back-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid transparent;
  background: transparent;
  color: #1e293b;
  cursor: pointer;
  transition: all 0.2s ease;
}

.upload-fs-back-btn:hover {
  color: #54ae44 !important;
  border-color: #54ae44 !important;
  background: #f0fdf4 !important;
}
.upload-fs-back-btn:hover svg {
  color: #54ae44 !important;
  stroke: #54ae44 !important;
  background: transparent !important;
}

.upload-fs-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.upload-fs-title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.2;
}

.upload-fs-subtitle {
  font-size: 13px;
  color: #94a3b8;
  font-weight: 400;
}

.upload-fs-header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.upload-fs-cancel-btn {
  height: 40px;
  padding: 0 22px;
  background: #ffffff;
  border: 1.5px solid #e2e8f0;
  border-radius: 8px;
  color: #475569;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.upload-fs-cancel-btn:hover {
  color: #54ae44;
  border-color: #54ae44;
  background: #f0fdf4;
}

.upload-fs-submit-btn {
  height: 40px;
  padding: 0 24px;
  background: #54ae44;
  border: none;
  border-radius: 8px;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(84, 174, 68, 0.25);
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.upload-fs-submit-btn:hover {
  background: #469938;
  box-shadow: 0 6px 18px rgba(84, 174, 68, 0.35);
}

.upload-fs-submit-btn:disabled,
.upload-fs-cancel-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Sections */
.upload-fs-section {
  margin-top: 32px;
}

.upload-fs-section-title {
  margin: 0 0 20px 0;
  font-size: 17px;
  font-weight: 700;
  color: #1e293b;
}

.upload-fs-section-desc {
  font-size: 13px;
  color: #94a3b8;
  margin-bottom: 20px;
  display: block;
}

.upload-fs-form-grid {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.upload-fs-row-two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.upload-fs-row-three {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.upload-fs-row-four {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.upload-fs-field {
  width: 100%;
}

.upload-fs-input,
.upload-fs-select,
.upload-fs-textarea {
  width: 100%;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 0 16px;
  font-size: 14px;
  color: #1e293b;
  background: #ffffff;
  box-sizing: border-box;
  outline: none;
  transition: all 0.2s ease;
  font-family: inherit;
}

.upload-fs-input {
  height: 48px;
}

.upload-fs-select {
  height: 48px;
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1.5 1.75L6 6.25L10.5 1.75' stroke='%2354ae44' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 14px center;
  padding-right: 36px;
  cursor: pointer;
}

.upload-fs-select:hover {
  border-color: #54ae44;
}

.upload-fs-textarea {
  height: 100px;
  padding: 12px 16px;
  resize: vertical;
}

.upload-fs-input::placeholder,
.upload-fs-textarea::placeholder {
  color: #94a3b8;
  font-size: 13.5px;
}

.upload-fs-input:focus,
.upload-fs-select:focus,
.upload-fs-textarea:focus {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.15);
}

.upload-fs-input:disabled,
.upload-fs-select:disabled,
.upload-fs-textarea:disabled {
  background: #f8fafc;
  color: #64748b;
  cursor: not-allowed;
}

.upload-fs-notched-field {
  position: relative;
  width: 100%;
}

.upload-fs-edition-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.upload-fs-notch-label {
  position: absolute;
  top: -9px;
  left: 14px;
  background: #ffffff;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 600;
  color: #54ae44;
  z-index: 2;
  pointer-events: none;
  line-height: 1;
  letter-spacing: 0.2px;
}

/* ── Custom & Searchable Dropdown Triggers & Menus ── */
.upload-fs-searchable-field,
.upload-fs-custom-select-field {
  position: relative;
}

.upload-fs-select-trigger,
.upload-fs-searchable-trigger {
  width: 100%;
  height: 48px;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 0 16px;
  font-size: 14px;
  color: #1e293b;
  background: #ffffff;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}

.upload-fs-select-trigger:hover,
.upload-fs-searchable-trigger:hover {
  border-color: #54ae44;
}

.upload-fs-select-trigger.open,
.upload-fs-searchable-trigger.open {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.15);
}

.upload-fs-select-trigger.disabled,
.upload-fs-searchable-trigger.disabled {
  background: #f8fafc;
  cursor: not-allowed;
}

.upload-fs-select-trigger .placeholder-text,
.upload-fs-searchable-trigger .placeholder-text {
  color: #94a3b8;
  font-size: 13.5px;
}

.upload-fs-select-trigger .selected-text,
.upload-fs-searchable-trigger .selected-text {
  color: #1e293b;
  font-weight: 500;
}

.dropdown-chevron {
  transition: transform 0.2s ease;
}

.dropdown-chevron.up {
  transform: rotate(180deg);
}

.upload-fs-dropdown-menu,
.upload-fs-searchable-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: 100%;
  background: #ffffff;
  border: 1.5px solid #d5ebd3;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(24, 38, 28, 0.12);
  z-index: 60;
  padding: 8px;
  box-sizing: border-box;
  max-height: 240px;
  overflow-y: auto;
}

.upload-fs-dropdown-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
  color: #1e293b;
  font-size: 13.5px;
}

.upload-fs-dropdown-item:hover {
  background: #f0fdf4;
  color: #54ae44;
}

.upload-fs-dropdown-item.selected {
  background: #54ae44;
  color: #ffffff;
  font-weight: 600;
}

.upload-fs-dropdown-item.selected .item-title,
.upload-fs-dropdown-item.selected .item-check {
  color: #ffffff;
}

.upload-fs-dropdown-item.selected:hover {
  background: #469938;
  color: #ffffff;
}

.upload-fs-dropdown-item .item-check,
.upload-fs-searchable-item .item-check {
  font-size: 14px;
  font-weight: 700;
  color: #54ae44;
}

.upload-fs-searchable-search-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0 12px;
  background: #f8fafc;
  margin-bottom: 8px;
}

.upload-fs-searchable-search-input {
  width: 100%;
  height: 36px;
  border: none;
  background: transparent;
  outline: none;
  font-size: 13px;
  color: #1e293b;
}

.upload-fs-searchable-list {
  max-height: 200px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.upload-fs-searchable-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.upload-fs-searchable-item:hover {
  background: #f0fdf4;
  color: #54ae44;
}

.upload-fs-searchable-item.active {
  background: #54ae44;
  font-weight: 600;
  color: #ffffff;
}

.upload-fs-searchable-item.active .item-title,
.upload-fs-searchable-item.active .item-sub,
.upload-fs-searchable-item.active .item-check {
  color: #ffffff;
}

.upload-fs-searchable-item.active:hover {
  background: #469938;
  color: #ffffff;
}

.item-text-group {
  display: flex;
  align-items: center;
  gap: 6px;
}

.item-title {
  font-size: 13.5px;
  color: #1e293b;
}

.item-sub {
  font-size: 12px;
  color: #94a3b8;
}

.item-check {
  font-weight: bold;
  color: #54ae44;
}

.upload-fs-searchable-empty {
  padding: 14px 10px;
  text-align: center;
  font-size: 12.5px;
  color: #94a3b8;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
}

.upload-fs-add-custom-btn {
  border: 1px dashed #54ae44;
  border-radius: 6px;
  background: #f0fdf4;
  color: #54ae44;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 14px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.upload-fs-add-custom-btn:hover {
  background: #54ae44;
  color: #ffffff;
}

/* ── Uploads Grid (4 Tiles: Cover Image, Copyrights, Preview Pages, Book file) ── */
.upload-fs-uploads-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
  margin-top: 14px;
}

.upload-fs-upload-tile {
  border: 2px dashed #cbd5e1;
  border-radius: 14px;
  background: #fafbfc;
  min-height: 230px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px 16px;
  box-sizing: border-box;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
}

.upload-fs-upload-tile:hover {
  border-color: #54ae44;
  background: #f4fbf2;
}

.upload-fs-upload-tile input[type="file"] {
  display: none;
}

.upload-fs-upload-icon-box {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: #eef7ee;
  color: #54ae44;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
}

.upload-fs-upload-title {
  font-size: 13.5px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 4px;
}

.upload-fs-upload-format {
  font-size: 11.5px;
  color: #94a3b8;
  margin-bottom: 12px;
}

.upload-fs-upload-btn {
  height: 32px;
  padding: 0 16px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  border: 1px solid #d5ebd3;
  background: #ffffff;
  color: #54ae44;
  cursor: pointer;
  transition: all 0.18s ease;
}

.upload-fs-upload-tile:hover .upload-fs-upload-btn {
  background: #54ae44;
  color: #ffffff;
  border-color: #54ae44;
}

.upload-fs-upload-status {
  margin-top: 8px;
  font-size: 11.5px;
  font-weight: 600;
  color: #54ae44;
  word-break: break-all;
  max-width: 90%;
}

.upload-fs-cover-preview-img {
  width: 100%;
  height: 140px;
  object-fit: contain;
  background: #ffffff;
  border-radius: 8px;
  margin-bottom: 10px;
}

/* ── Schedule Section ── */
.upload-fs-schedule-grid {
  display: grid;
  grid-template-columns: 260px 220px auto;
  gap: 20px;
  align-items: center;
  margin-bottom: 16px;
}

/* ── Schedule Time Picker with AM / PM ── */
.upload-fs-time-picker-wrapper {
  width: 100%;
  height: 48px;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 4px 6px 4px 14px;
  box-sizing: border-box;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: all 0.2s ease;
}

.upload-fs-time-picker-wrapper:hover {
  border-color: #54ae44;
}

.upload-fs-time-picker-wrapper.focused {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.15);
}

.upload-fs-time-picker-wrapper.disabled {
  background: #f8fafc;
  cursor: not-allowed;
}

.upload-fs-time-input-side {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.upload-fs-time-clock-icon {
  flex-shrink: 0;
  stroke: #54ae44;
}

.upload-fs-time-text-input {
  border: none;
  outline: none;
  background: transparent;
  font-size: 15px;
  font-weight: 600;
  color: #1e293b;
  width: 100%;
  letter-spacing: 0.5px;
  font-family: inherit;
}

.upload-fs-time-text-input::placeholder {
  color: #94a3b8;
  font-weight: 400;
}

.upload-fs-ampm-segmented {
  display: inline-flex;
  align-items: center;
  background: #f1f5f9;
  border-radius: 8px;
  padding: 3px;
  gap: 3px;
  flex-shrink: 0;
  user-select: none;
}

.upload-fs-ampm-btn {
  height: 32px;
  padding: 0 13px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #64748b;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.18s ease;
  line-height: 1;
}

.upload-fs-ampm-btn:hover:not(.active) {
  color: #1e293b;
  background: rgba(255, 255, 255, 0.6);
}

.upload-fs-ampm-btn.active {
  background: #54ae44;
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(84, 174, 68, 0.35);
}

.upload-fs-ampm-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.upload-fs-date-input {
  color: #334155;
  cursor: pointer;
}

.upload-fs-clear-schedule-btn {
  height: 42px;
  padding: 0 16px;
  border-radius: 8px;
  border: 1px solid #fed7aa;
  background: #fff7ed;
  color: #c2410c;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s ease;
}

.upload-fs-clear-schedule-btn:hover {
  background: #ffedd5;
  border-color: #ea580c;
}

.upload-fs-schedule-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  border-radius: 10px;
  font-size: 13.5px;
  line-height: 1.5;
}

.upload-fs-schedule-banner.scheduled {
  background: #f0fdf4;
  border: 1.5px solid #86efac;
  color: #166534;
}

.upload-fs-schedule-banner.immediate {
  background: #f8fafc;
  border: 1.5px solid #e2e8f0;
  color: #475569;
}

.schedule-badge {
  display: inline-flex;
  align-items: center;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 12px;
  background: #dcfce7;
  color: #15803d;
}

.schedule-badge.immediate {
  background: #e2e8f0;
  color: #334155;
}

.upload-fs-feedback {
  margin-bottom: 20px;
  padding: 12px 18px;
  border-radius: 8px;
  font-size: 13.5px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 10px;
}

.upload-fs-feedback.success {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  color: #15803d;
}

.upload-fs-feedback.error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
}

.upload-fs-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #ffffff;
  border-radius: 50%;
  display: inline-block;
  animation: uploadSpin 0.8s linear infinite;
}

@keyframes uploadSpin {
  to { transform: rotate(360deg); }
}

@media (max-width: 1024px) {
  .upload-fs-uploads-grid,
  .upload-fs-row-four {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .upload-fs-row-two,
  .upload-fs-row-three,
  .upload-fs-row-four,
  .upload-fs-schedule-grid {
    grid-template-columns: 1fr;
  }
  .upload-fs-uploads-grid {
    grid-template-columns: 1fr;
  }
}
`

const buildScheduledAtIso = (scheduledDate, scheduledTime) => {
  if (!scheduledDate) return null
  const dateStr = String(scheduledDate).trim()
  if (!dateStr) return null

  let hours = 0
  let minutes = 0
  const timeStr = String(scheduledTime || '').trim()
  if (timeStr) {
    const match = timeStr.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i)
    if (match) {
      let h = parseInt(match[1], 10)
      const m = parseInt(match[2], 10)
      const period = match[4] ? match[4].toUpperCase() : null
      if (period === 'PM' && h < 12) h += 12
      if (period === 'AM' && h === 12) h = 0
      if (!Number.isNaN(h) && h >= 0 && h <= 23) hours = h
      if (!Number.isNaN(m) && m >= 0 && m <= 59) minutes = m
    }
  }

  const hh = String(hours).padStart(2, '0')
  const mm = String(minutes).padStart(2, '0')
  const dt = new Date(`${dateStr}T${hh}:${mm}:00`)
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString()
}

export default function UploadPage({ context, onClearContext, onNavigateBack }) {
  const [mode, setMode] = useState(context?.mode || 'create')
  const [currentBook, setCurrentBook] = useState(context?.book || null)
  const [form, setForm] = useState(() => mapBookToUploadForm(context?.book))
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const [authorsList, setAuthorsList] = useState([])
  const [authorRecords, setAuthorRecords] = useState([])
  const [vendorsList, setVendorsList] = useState([])

  const coverInputRef = useRef(null)
  const copyrightsInputRef = useRef(null)
  const previewInputRef = useRef(null)
  const bookFileInputRef = useRef(null)

  // Sync state when context prop changes
  useEffect(() => {
    if (context?.book) {
      setCurrentBook(context.book)
      setMode(context.mode || 'view')
      setForm(mapBookToUploadForm(context.book))
      setFeedback(null)
    } else if (!context) {
      setCurrentBook(null)
      setMode('create')
      setForm(createUploadForm())
      setFeedback(null)
    }
  }, [context])

  // Fetch full details of book if editing/viewing
  useEffect(() => {
    const bookId = currentBook?.id || currentBook?._id
    if (!bookId) return

    let isMounted = true
    const fetchFullBook = async () => {
      try {
        const { data, error } = await supabase
          .from('books')
          .select('*')
          .eq('id', bookId)
          .single()
        if (isMounted && !error && data) {
          setForm((current) => ({
            ...mapBookToUploadForm({
              ...data,
              appPrice: data.app_price,
              bookStock: data.book_stock,
              scheduledDate: data.scheduled_date,
              scheduledTime: data.scheduled_time,
            }),
            files: current.files
          }))
        }
      } catch {
        // Fallback to initial book data
      }
    }
    fetchFullBook()
    return () => { isMounted = false }
  }, [currentBook?.id, currentBook?._id])

  // Fetch authors list
  useEffect(() => {
    let isMounted = true
    const fetchAuthors = async () => {
      try {
        const { data: authors, error } = await supabase
          .from('authors')
          .select('id, author_id, name, publisher_type, publisher_vendor_id, publisher_name')
        if (error) {
          throw new Error(error.message || 'Failed to load authors')
        }
        if (isMounted) {
          setAuthorRecords(authors || [])
          setAuthorsList(Array.from(new Set((authors || []).map((author) => author.name).filter(Boolean))))
        }
      } catch (requestError) {
        if (isMounted) setFeedback({ type: 'error', message: requestError.message || 'Failed to load authors' })
      }
    }
    fetchAuthors()
    return () => { isMounted = false }
  }, [])

  // Fetch vendors list
  useEffect(() => {
    let isMounted = true
    const fetchVendors = async () => {
      try {
        const { data, error } = await supabase
          .from('vendors')
          .select('*')
        if (error) {
          throw new Error(error.message || 'Failed to load vendors')
        }
        if (isMounted) {
          const dbVendors = (data || [])
            .map((v) => ({
              ...v,
              storeName: v.store_name,
              ownerName: v.owner_name,
            }))
            .filter((v) => (v.storeName || '').trim().toLowerCase() !== 'bookbazar')
          setVendorsList([{ id: 'bookbazar', storeName: 'BookBazar', ownerName: '' }, ...dbVendors])
        }
      } catch (requestError) {
        if (isMounted) setFeedback({ type: 'error', message: requestError.message || 'Failed to load vendors' })
      }
    }
    fetchVendors()
    return () => { isMounted = false }
  }, [])

  const filteredAuthorsList = useMemo(() => {
    const selectedVendor = String(form.vendor || '').trim()
    const selectedVendorLower = selectedVendor.toLowerCase()
    if (!selectedVendorLower) return authorsList

    if (selectedVendorLower === 'bookbazar') {
      const bbAuthors = authorRecords.filter((a) => {
        const pubType = String(a.publisher_type || '').trim().toLowerCase()
        const pubName = String(a.publisher_name || '').trim().toLowerCase()
        return pubName === 'bookbazar' || (pubType !== 'vendor' && !a.publisher_vendor_id)
      })
      return Array.from(new Set(bbAuthors.map((a) => a.name).filter(Boolean)))
    }

    const matchedVendor = vendorsList.find(
      (v) => String(v.storeName || v.name || '').trim().toLowerCase() === selectedVendorLower
    )
    const vendorAuthors = authorRecords.filter((a) => {
      if (matchedVendor?.id && a.publisher_vendor_id && String(a.publisher_vendor_id) === String(matchedVendor.id)) {
        return true
      }
      if (matchedVendor?.vendor_id && a.publisher_vendor_id && String(a.publisher_vendor_id) === String(matchedVendor.vendor_id)) {
        return true
      }
      return String(a.publisher_name || '').trim().toLowerCase() === selectedVendorLower
    })
    return Array.from(new Set(vendorAuthors.map((a) => a.name).filter(Boolean)))
  }, [form.vendor, authorRecords, vendorsList, authorsList])

  const isView = mode === 'view'
  const isEdit = mode === 'edit'
  const isCreate = mode === 'create'

  const update = (field) => (event) => {
    if (isView) return
    const val = event && event.target ? event.target.value : event
    setForm((current) => ({ ...current, [field]: val }))
    if (feedback) setFeedback(null)
  }

  // Auto calculate App Price when Price or Discount % changes
  const handlePriceChange = (e) => {
    if (isView) return
    const val = e.target.value
    const numPrice = Number(val) || 0
    const numDisc = Number(form.discount) || 0
    const calcAppPrice = numPrice > 0 ? (numPrice - (numPrice * numDisc / 100)).toFixed(2) : ''
    setForm((current) => ({
      ...current,
      price: val,
      appPrice: calcAppPrice
    }))
    if (feedback) setFeedback(null)
  }

  const handleDiscountChange = (e) => {
    if (isView) return
    const val = e.target.value
    const numPrice = Number(form.price) || 0
    const numDisc = Number(val) || 0
    const calcAppPrice = numPrice > 0 ? (numPrice - (numPrice * numDisc / 100)).toFixed(2) : ''
    setForm((current) => ({
      ...current,
      discount: val,
      appPrice: calcAppPrice
    }))
    if (feedback) setFeedback(null)
  }

  const handleAppPriceChange = (e) => {
    if (isView) return
    const val = e.target.value
    const numAppPrice = Number(val) || 0
    const numPrice = Number(form.price) || 0
    let calcDisc = form.discount
    if (numPrice > 0 && numAppPrice >= 0 && numAppPrice <= numPrice) {
      calcDisc = (((numPrice - numAppPrice) / numPrice) * 100).toFixed(1)
    }
    setForm((current) => ({
      ...current,
      appPrice: val,
      discount: calcDisc
    }))
    if (feedback) setFeedback(null)
  }

  const selectFile = (field) => (event) => {
    if (isView) return
    const file = event.target.files?.[0]
    if (file) {
      setForm((current) => ({
        ...current,
        files: { ...current.files, [field]: file }
      }))
      if (feedback) setFeedback(null)
    }
  }

  const handleSwitchToNewUpload = () => {
    if (onClearContext) onClearContext()
    setCurrentBook(null)
    setMode('create')
    setForm(createUploadForm())
    setFeedback(null)
  }

  const handleSubmit = async (event) => {
    if (event) event.preventDefault()
    if (isView) {
      setMode('edit')
      return
    }

    setFeedback(null)

    if (!String(form.title || '').trim()) {
      setFeedback({ type: 'error', message: 'Please enter the Book Title.' })
      return
    }
    if (!String(form.vendor || '').trim()) {
      setFeedback({ type: 'error', message: 'Please select a Vendor.' })
      return
    }
    if (!String(form.author || '').trim()) {
      setFeedback({ type: 'error', message: 'Please select an Author.' })
      return
    }
    if (!String(form.category || '').trim()) {
      setFeedback({ type: 'error', message: 'Please select a Genre.' })
      return
    }
    if (!String(form.price || '').trim()) {
      setFeedback({ type: 'error', message: 'Please enter the Book Price.' })
      return
    }
    if (!form.files?.cover && !form.existingCover) {
      setFeedback({ type: 'error', message: 'Please upload the Cover Image (.jpg, .png).' })
      return
    }
    if (!form.files?.book && !form.existingBookFile) {
      setFeedback({ type: 'error', message: 'Please upload the Book file (.pdf, .epub).' })
      return
    }

    setIsSubmitting(true)
    const bookId = currentBook?.id || currentBook?._id

    try {
      const existingFiles = (currentBook?.files && typeof currentBook.files === 'object') ? { ...currentBook.files } : {}
      let imageUrl = form.existingCover || currentBook?.image || ''

      if (form.files?.cover) {
        const uploaded = await uploadBookAsset('book-covers', form.files.cover, 'covers', true)
        existingFiles.cover = uploaded
        imageUrl = uploaded.url
      }
      if (form.files?.backCover) {
        existingFiles.backCover = await uploadBookAsset('book-backcovers', form.files.backCover, 'backcovers', true)
      }
      if (form.files?.book) {
        existingFiles.book = await uploadBookAsset('book-pdfs', form.files.book, 'books', false)
      }
      if (form.files?.preview) {
        existingFiles.preview = await uploadBookAsset('book-pdfs', form.files.preview, 'previews', false)
      }
      if (form.files?.copyrights) {
        existingFiles.copyrights = await uploadBookAsset('book-pdfs', form.files.copyrights, 'copyrights', false)
      }

      const isScheduled = Boolean(form.scheduledDate)
      const scheduledAt = isScheduled
        ? buildScheduledAtIso(form.scheduledDate, form.scheduledTime)
        : null

      const normalizedAuthorName = String(form.author || '').trim().toLowerCase()
      const matchedAuthor = authorRecords.find(
        (a) => String(a.name || '').trim().toLowerCase() === normalizedAuthorName
      )
      const sellingPriceNum = Number(form.appPrice) || Number(form.price) || 0
      const resolvedEdition = form.edition === 'Custom'
        ? String(form.customEdition || '').trim()
        : String(form.edition || '1').trim()

      const dbPayload = {
        title: form.title.trim(),
        isbn: form.isbn || '',
        vendor: form.vendor || '',
        author: form.author || '',
        author_id: matchedAuthor?.id || currentBook?.author_id || null,
        category: form.category || 'Fiction',
        format: form.format || '.pdf',
        language: form.language || 'English',
        price: Number(form.price) || 0,
        discount: String(form.discount || ''),
        app_price: sellingPriceNum,
        rupees_price: `₹${sellingPriceNum}`,
        book_stock: String(form.bookStock || '0'),
        stock: Number(form.bookStock) || 0,
        edition: resolvedEdition,
        keywords: form.keywords || '',
        description: form.description || '',
        scheduled_date: form.scheduledDate || '',
        scheduled_time: form.scheduledTime || '',
        scheduled_at: scheduledAt,
        is_scheduled: isScheduled,
        image: imageUrl,
        files: existingFiles,
        status: isScheduled ? 'scheduled' : 'active',
        live: !isScheduled,
        approved: !isScheduled,
      }

      if (isEdit && bookId) {
        const { data, error } = await supabase
          .from('books')
          .update(dbPayload)
          .eq('id', bookId)
          .select()
          .single()

        if (!error && data) {
          setFeedback({
            type: 'success',
            message: form.scheduledDate
              ? `Book "${form.title}" updated and scheduled for ${form.scheduledDate} ${form.scheduledTime || ''}!`
              : `Book "${form.title}" updated successfully and is now active in the app!`
          })
          setMode('view')
          setCurrentBook(data)
          setForm(mapBookToUploadForm({
            ...data,
            appPrice: data.app_price,
            bookStock: data.book_stock,
            scheduledDate: data.scheduled_date,
            scheduledTime: data.scheduled_time,
          }))
        } else {
          setFeedback({ type: 'error', message: 'Failed to update book: ' + (error?.message || 'Unknown error') })
        }
      } else {
        const { data: generatedId } = await supabase.rpc('next_formatted_id', {
          p_counter_name: 'book',
          p_prefix: 'BB-B',
          p_pad_length: 2,
        })
        const { error } = await supabase
          .from('books')
          .insert({
            ...dbPayload,
            book_id: generatedId || `BB-B${Date.now()}`,
          })
          .select()
          .single()
        if (!error) {
          setFeedback({
            type: 'success',
            message: form.scheduledDate
              ? `Book "${form.title}" uploaded and scheduled for ${form.scheduledDate} ${form.scheduledTime || ''}!`
              : `Book "${form.title}" uploaded successfully and is now active in the app!`
          })
          setForm(createUploadForm())
        } else {
          setFeedback({ type: 'error', message: 'Failed to upload book: ' + (error?.message || 'Unknown error') })
        }
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Cannot reach Supabase. Please check your connection and try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const coverUrl = form.files?.cover ? URL.createObjectURL(form.files.cover) : form.existingCover
  const isScheduledMode = Boolean(form.scheduledDate)

  return (
    <div className="upload-fs-root">
      <style dangerouslySetInnerHTML={{ __html: UPLOAD_PAGE_CSS }} />

      {/* ── Top Header Bar ── */}
      <header className="upload-fs-header">
        <div className="upload-fs-header-left">
          {onNavigateBack && (
            <button
              type="button"
              className="upload-fs-back-btn"
              onClick={onNavigateBack}
              title="Back to Books"
              aria-label="Back to Books"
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
          )}
          <div className="upload-fs-title-wrap">
            <h1 className="upload-fs-title">
              {isView ? `View Book: ${form.title || 'Book Details'}` : isEdit ? `Edit Book: ${form.title || 'Edit Details'}` : 'Upload Book'}
            </h1>
            <span className="upload-fs-subtitle">
              {isView ? 'Review book metadata, uploads, and schedule' : isEdit ? 'Update book metadata, files, and publishing schedule' : 'Add a new book to the catalog and schedule app release'}
            </span>
          </div>
        </div>

        <div className="upload-fs-header-actions">
          {isView ? (
            <>
              {onNavigateBack && (
                <button type="button" className="upload-fs-cancel-btn" onClick={onNavigateBack}>
                  Back to Books
                </button>
              )}
              <button
                type="button"
                className="upload-fs-submit-btn"
                onClick={() => setMode('edit')}
              >
                ✏️ Edit Book
              </button>
              <button
                type="button"
                className="upload-fs-cancel-btn"
                onClick={handleSwitchToNewUpload}
              >
                ＋ New Upload
              </button>
            </>
          ) : isEdit ? (
            <>
              <button
                type="button"
                className="upload-fs-cancel-btn"
                onClick={() => setMode('view')}
              >
                👁️ View Mode
              </button>
              <button
                type="button"
                className="upload-fs-cancel-btn"
                onClick={onNavigateBack}
              >
                Cancel
              </button>
              <button
                type="button"
                className="upload-fs-submit-btn"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="upload-fs-spinner" /> Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </>
          ) : (
            <>
              {onNavigateBack && (
                <button
                  type="button"
                  className="upload-fs-cancel-btn"
                  onClick={onNavigateBack}
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                className="upload-fs-submit-btn"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="upload-fs-spinner" /> Uploading...
                  </>
                ) : isScheduledMode ? (
                  '📅 Schedule Book'
                ) : (
                  'Upload Book'
                )}
              </button>
            </>
          )}
        </div>
      </header>

      {feedback && feedback.type !== 'success' && (
        <div className={`upload-fs-feedback ${feedback.type}`} role="alert">
          ⚠ {feedback.message}
        </div>
      )}

      {/* ── Main Form Form ── */}
      <form onSubmit={handleSubmit}>
        {/* Section 1: General Information */}
        <section className="upload-fs-section">
          <h2 className="upload-fs-section-title">General Information</h2>

          <div className="upload-fs-form-grid">
            {/* Row 1: 1. Book Title , 2. ISBN Number , 3. Vendor , 4. Author */}
            <div className="upload-fs-row-four">
              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Book Title *</span>
                <input
                  type="text"
                  className="upload-fs-input"
                  placeholder="Enter Book Title"
                  value={form.title}
                  onChange={update('title')}
                  disabled={isView}
                  autoFocus
                />
              </div>

              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">ISBN Number</span>
                <input
                  type="text"
                  className="upload-fs-input"
                  placeholder="e.g. 978-3-16-148410-0"
                  value={form.isbn}
                  onChange={update('isbn')}
                  disabled={isView}
                />
              </div>

              <SearchableSelect
                label="Vendor"
                required
                value={form.vendor}
                onChange={(val) => {
                  setForm(prev => ({ ...prev, vendor: val, author: '' }))
                  if (feedback) setFeedback(null)
                }}
                options={vendorsList}
                placeholder="Select or Search Vendor"
                disabled={isView}
              />

              <SearchableSelect
                label="Author"
                required
                value={form.author}
                onChange={(val) => {
                  setForm(prev => ({ ...prev, author: val }))
                  if (feedback) setFeedback(null)
                }}
                options={filteredAuthorsList}
                placeholder="Select or Search Author"
                disabled={isView}
              />
            </div>

            {/* Row 2: 5. Genre , 6. Book Format , 7. Languages , 8. Edition */}
            <div className="upload-fs-row-four">
              <CustomSelect
                label="Genre"
                required
                value={form.category}
                onChange={update('category')}
                options={BOOK_GENRES}
                placeholder="Select Genre"
                disabled={isView}
              />

              <CustomSelect
                label="Book Format"
                required
                value={form.format}
                onChange={update('format')}
                options={formatOptions}
                placeholder="Select Format"
                disabled={isView}
              />

              <SearchableSelect
                label="Languages"
                required
                value={form.language || ''}
                onChange={update('language')}
                options={languageOptions}
                placeholder="Choose your language"
                disabled={isView}
              />

              <div className="upload-fs-edition-group">
                <CustomSelect
                  label="Edition"
                  value={form.edition || '1'}
                  onChange={(val) => {
                    if (isView) return
                    setForm((current) => ({
                      ...current,
                      edition: val,
                      customEdition: val === 'Custom' ? current.customEdition : ''
                    }))
                    if (feedback) setFeedback(null)
                  }}
                  options={editionOptions}
                  placeholder="Select Edition"
                  disabled={isView}
                />
                {form.edition === 'Custom' && (
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className="upload-fs-input"
                    placeholder="Enter edition number"
                    value={form.customEdition}
                    onChange={update('customEdition')}
                    disabled={isView}
                  />
                )}
              </div>
            </div>

            {/* Row 3: 9. Price , 10. Discount Percentage , 11. App Price , 12. Book Stock */}
            <div className="upload-fs-row-four">
              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Price (₹) *</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="upload-fs-input"
                  placeholder="0.00"
                  value={form.price}
                  onChange={handlePriceChange}
                  disabled={isView}
                />
              </div>

              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Discount Percentage (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  className="upload-fs-input"
                  placeholder="0"
                  value={form.discount}
                  onChange={handleDiscountChange}
                  disabled={isView}
                />
              </div>

              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">App Price (₹)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="upload-fs-input"
                  placeholder="0.00"
                  value={form.appPrice}
                  onChange={handleAppPriceChange}
                  disabled={isView}
                />
              </div>

              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Book Stock</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  className="upload-fs-input"
                  placeholder="e.g. 100"
                  value={form.bookStock}
                  onChange={update('bookStock')}
                  disabled={isView}
                />
              </div>
            </div>

            {/* 13. Description */}
            <div className="upload-fs-notched-field">
              <span className="upload-fs-notch-label">Description</span>
              <textarea
                className="upload-fs-textarea"
                placeholder="Write a compelling overview and synopsis of the book..."
                value={form.description}
                onChange={update('description')}
                disabled={isView}
              />
            </div>
          </div>
        </section>

        {/* Section 2: Uploads (Cover Image, Copyrights, Preview Pages, Book file) */}
        <section className="upload-fs-section">
          <h2 className="upload-fs-section-title">Uploads</h2>

          <div className="upload-fs-uploads-grid">
            {/* 1. Cover Image (.jpg, .png) */}
            <div
              className="upload-fs-upload-tile"
              onClick={() => !isView && coverInputRef.current?.click()}
            >
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={selectFile('cover')}
                disabled={isView}
              />
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt="Cover Preview"
                  className="upload-fs-cover-preview-img"
                />
              ) : (
                <div className="upload-fs-upload-icon-box">
                  <svg width="24" height="24" viewBox="0 0 48 48" fill="none">
                    <rect x="6" y="14" width="36" height="26" rx="6" fill="#8892a4" />
                    <path d="M16 14L18.5 9.5C19 8.6 19.9 8 21 8H27C28.1 8 29 8.6 29.5 9.5L32 14H16Z" fill="#6f798c" />
                    <circle cx="24" cy="27" r="8" fill="#e9edf2" stroke="#4f596b" strokeWidth="2" />
                    <circle cx="24" cy="27" r="4.5" fill="#2d3545" />
                    <circle cx="26" cy="25" r="1.5" fill="#ffffff" />
                    <path d="M38 5L39.5 8.5L43 10L39.5 11.5L38 15L36.5 11.5L33 10L36.5 8.5L38 5Z" fill="#54ae44" />
                  </svg>
                </div>
              )}
              <strong className="upload-fs-upload-title">Cover Image (.jpg, .png) *</strong>
              <span className="upload-fs-upload-format">Formats: JPG, PNG</span>
              <button type="button" className="upload-fs-upload-btn" disabled={isView}>
                {coverUrl ? 'Change Cover' : 'Choose Cover'}
              </button>
              {(getUploadFileName(form.files?.cover) || form.existingCover) && (
                <span className="upload-fs-upload-status">
                  ✓ {getUploadFileName(form.files?.cover) || 'Cover attached'}
                </span>
              )}
            </div>

            {/* 2. Copyrights (.jpg, .png) */}
            <div
              className="upload-fs-upload-tile"
              onClick={() => !isView && copyrightsInputRef.current?.click()}
            >
              <input
                ref={copyrightsInputRef}
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                onChange={selectFile('copyrights')}
                disabled={isView}
              />
              <div className="upload-fs-upload-icon-box">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M14.83 14.83a4 4 0 1 1 0-5.66" />
                </svg>
              </div>
              <strong className="upload-fs-upload-title">Copyrights (.jpg, .png)</strong>
              <span className="upload-fs-upload-format">Formats: JPG, PNG, PDF</span>
              <button type="button" className="upload-fs-upload-btn" disabled={isView}>
                {getUploadFileName(form.files?.copyrights) || form.existingCopyrights ? 'Change File' : 'Choose File'}
              </button>
              {(getUploadFileName(form.files?.copyrights) || form.existingCopyrights) && (
                <span className="upload-fs-upload-status">
                  ✓ {getUploadFileName(form.files?.copyrights) || form.existingCopyrights}
                </span>
              )}
            </div>

            {/* 3. Preview Pages (.jpg, .png) */}
            <div
              className="upload-fs-upload-tile"
              onClick={() => !isView && previewInputRef.current?.click()}
            >
              <input
                ref={previewInputRef}
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                onChange={selectFile('preview')}
                disabled={isView}
              />
              <div className="upload-fs-upload-icon-box">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
              </div>
              <strong className="upload-fs-upload-title">Preview Pages (.jpg, .png)</strong>
              <span className="upload-fs-upload-format">Sample chapters (JPG, PNG, PDF)</span>
              <button type="button" className="upload-fs-upload-btn" disabled={isView}>
                {getUploadFileName(form.files?.preview) || form.existingPreview ? 'Change File' : 'Choose File'}
              </button>
              {(getUploadFileName(form.files?.preview) || form.existingPreview) && (
                <span className="upload-fs-upload-status">
                  ✓ {getUploadFileName(form.files?.preview) || form.existingPreview}
                </span>
              )}
            </div>

            {/* 4. Book file (.pdf, .epub) */}
            <div
              className="upload-fs-upload-tile"
              onClick={() => !isView && bookFileInputRef.current?.click()}
            >
              <input
                ref={bookFileInputRef}
                type="file"
                accept=".pdf,.epub,application/pdf,application/epub+zip"
                onChange={selectFile('book')}
                disabled={isView}
              />
              <div className="upload-fs-upload-icon-box">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </div>
              <strong className="upload-fs-upload-title">Book file (.pdf, .epub) *</strong>
              <span className="upload-fs-upload-format">Formats: PDF, EPUB</span>
              <button type="button" className="upload-fs-upload-btn" disabled={isView}>
                {getUploadFileName(form.files?.book) || form.existingBookFile ? 'Change File' : 'Choose File'}
              </button>
              {(getUploadFileName(form.files?.book) || form.existingBookFile) && (
                <span className="upload-fs-upload-status">
                  ✓ {getUploadFileName(form.files?.book) || form.existingBookFile}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Schedule */}
        <section className="upload-fs-section">
          <h2 className="upload-fs-section-title">Schedule</h2>

          <div className="upload-fs-schedule-grid">
            <div className="upload-fs-notched-field">
              <span className="upload-fs-notch-label">Time</span>
              <ScheduleTimePicker
                value={form.scheduledTime}
                onChange={(val) => setForm((prev) => ({ ...prev, scheduledTime: val }))}
                disabled={isView}
              />
            </div>

            <div className="upload-fs-notched-field">
              <span className="upload-fs-notch-label">Date</span>
              <input
                type="date"
                className="upload-fs-input upload-fs-date-input"
                value={form.scheduledDate}
                onChange={(e) => setForm((prev) => ({ ...prev, scheduledDate: e.target.value }))}
                disabled={isView}
              />
            </div>

            {form.scheduledDate && !isView && (
              <button
                type="button"
                className="upload-fs-clear-schedule-btn"
                onClick={() => setForm((prev) => ({ ...prev, scheduledDate: '', scheduledTime: '' }))}
              >
                Clear Schedule (Publish Now)
              </button>
            )}
          </div>

          <div className={`upload-fs-schedule-banner ${form.scheduledDate ? 'scheduled' : 'immediate'}`}>
            {form.scheduledDate ? (
              <>
                <span className="schedule-badge">📅 Scheduled</span>
                <span>
                  This book will be saved and automatically published to the customer app on{' '}
                  <strong>{form.scheduledDate}</strong>
                  {form.scheduledTime ? ` at ${form.scheduledTime}` : ''}.
                </span>
              </>
            ) : (
              <>
                <span className="schedule-badge immediate">⚡ Instant Publishing</span>
                <span>No schedule set. The book will be live in the customer app immediately upon upload.</span>
              </>
            )}
          </div>
        </section>
      </form>
      {feedback && feedback.type === 'success' && (
        <div className="upload-success-backdrop" role="dialog" aria-modal="true" aria-labelledby="upload-success-title">
          <div className="upload-success-card">
            <div className="upload-success-icon" aria-hidden="true">✓</div>
            <h3 id="upload-success-title" className="upload-success-title">Success</h3>
            <p className="upload-success-message">{feedback.message}</p>
            <button
              type="button"
              className="upload-success-ok-btn"
              onClick={() => {
                setFeedback(null)
                if (onNavigateBack) onNavigateBack()
              }}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

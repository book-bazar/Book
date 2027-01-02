import { useState, useEffect, useRef } from 'react'
import LegalPoliciesModal from '../../components/common/LegalPoliciesModal'
import { supabase } from '../../config/supabase'
import { API_BASE_URL } from '../../config/api'
import { mapAuthorRow } from '../../services/vendorService'

const genreOptions = [
  'Fiction',
  'Non-Fiction',
  'Academic',
  'Mystery',
  'Romance',
  'Self Help',
  'Self-Help',
  'Sci-Fi',
  'Biography',
  'History',
  'Children',
  'Technology',
  'Business',
  'Programming',
  'Psychology',
  'Entrepreneurship'
]

const formatOptions = ['.pdf', '.epub']
const languageOptions = [
  'Assamese',
  'Bengali',
  'Bodo',
  'Dogri',
  'English',
  'Gujarati',
  'Hindi',
  'Kannada',
  'Kashmiri',
  'Konkani',
  'Maithili',
  'Malayalam',
  'Manipuri',
  'Marathi',
  'Nepali',
  'Odia',
  'Punjabi',
  'Sanskrit',
  'Santali',
  'Sindhi',
  'Tamil',
  'Telugu',
  'Urdu'
]
const editionPresetOptions = ['1', '2', '3', '4', '5']
const editionOptions = [...editionPresetOptions, 'Custom']

const resolveEditionFields = (rawEdition) => {
  const normalized = rawEdition !== undefined && rawEdition !== null ? String(rawEdition).trim() : ''
  if (!normalized) {
    return { edition: '1', customEdition: '' }
  }
  if (editionPresetOptions.includes(normalized)) {
    return { edition: normalized, customEdition: '' }
  }
  return { edition: 'Custom', customEdition: normalized }
}

const createUploadForm = (vendorName = '') => ({
  title: '',
  isbn: '',
  vendor: vendorName,
  author: '',
  category: '',
  format: '',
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

const mapBookToUploadForm = (book, vendorName = '') => {
  if (!book) return createUploadForm(vendorName)
  const coverUrl = book.image || book.files?.cover?.url || ''
  const bookFileName = book.files?.book?.originalName || book.files?.book?.path || ''
  const previewName = book.files?.preview?.originalName || book.files?.preview?.path || ''
  const copyrightsName = book.files?.copyrights?.originalName || book.files?.copyrights?.path || ''
  const { edition, customEdition } = resolveEditionFields(book.edition)

  return {
    title: book.title || '',
    isbn: book.isbn || '',
    vendor: book.vendor || book.publisher_name || vendorName || '',
    author: book.author || '',
    category: book.category || '',
    format: book.format || '',
    language: book.language || '',
    price: book.price !== undefined && book.price !== null ? String(book.price) : '',
    discount: book.discount !== undefined && book.discount !== null ? String(book.discount) : '',
    appPrice: book.app_price !== undefined && book.app_price !== null ? String(book.app_price) : '',
    bookStock: book.book_stock !== undefined && book.book_stock !== null && book.book_stock !== ''
      ? String(book.book_stock)
      : (book.stock !== undefined && book.stock !== null ? String(book.stock) : ''),
    edition,
    customEdition,
    keywords: book.keywords || '',
    description: book.description || book.detailed_description || book.short_description || '',
    scheduledDate: book.scheduled_date || '',
    scheduledTime: book.scheduled_time || '',
    files: {},
    existingCover: coverUrl,
    existingBookFile: bookFileName,
    existingPreview: previewName,
    existingCopyrights: copyrightsName,
  }
}

const getUploadFileName = (file) => file?.name || file?.originalName || file?.filename || ''

const sanitizeFileName = (name = 'file') =>
  String(name).replace(/[^a-zA-Z0-9._-]/g, '_')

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

const uploadFileToBucket = async (bucket, folder, file, isPublic = false) => {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token || localStorage.getItem('vendorToken') || ''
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
        throw new Error(payload?.message || `Failed to upload ${file.name}.`)
      }
      return {
        bucket: payload.data?.bucket || bucket,
        path: payload.data?.path || '',
        url: isPublic ? (payload.data?.url || '') : '',
        name: payload.data?.name || file.name,
        size: payload.data?.size || file.size,
        type: payload.data?.type || file.type || '',
      }
    } catch (err) {
      lastError = err?.message || `Failed to upload ${file.name}.`
      if (i === bases.length - 1) {
        throw new Error(lastError)
      }
    }
  }
  throw new Error(lastError || `Failed to upload ${file.name}.`)
}

// ── Searchable Combobox Component ──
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
    const text = typeof opt === 'string' ? opt : `${opt.name || ''} ${opt.penName || ''}`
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
                const optVal = typeof opt === 'string' ? opt : (opt.penName || opt.name)
                const optSub = typeof opt === 'object' && opt.penName && opt.name && opt.penName !== opt.name ? `(${opt.name})` : ''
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

// ── Custom Dropdown Component ──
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

// ── 12-Hour Schedule Time Picker ──
const parseTimeParts = (value) => {
  if (!value) return { time: '', ampm: 'AM' }
  const str = String(value).trim()
  const match = str.match(/^(.*?)\s*(AM|PM)?$/i)
  let rawTime = match && match[1] ? match[1].trim() : str
  let period = match && match[2] ? match[2].toUpperCase() : null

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

  return { time: rawTime, ampm: period || 'AM' }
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
.upload-fs-root {
  background: #ffffff;
  min-height: calc(100vh - 64px);
  padding: 24px 32px 48px;
  color: #1a1a1a;
  font-family: inherit;
  box-sizing: border-box;
}

.upload-fs-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1.5px solid #eef2ed;
  padding-bottom: 18px;
  margin-bottom: 24px;
  gap: 16px;
  flex-wrap: wrap;
}

.upload-fs-header-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.upload-fs-back-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 1.5px solid #d4ebd0;
  background: #f7faf7;
  color: #2b7a1e;
  cursor: pointer;
  transition: all 0.2s ease;
}
.upload-fs-back-btn:hover {
  background: #eaf5e7;
  border-color: #54ae44;
  transform: translateX(-2px);
}

.upload-fs-title-wrap {
  display: flex;
  flex-direction: column;
}

.upload-fs-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #172b14;
  margin: 0;
}

.upload-fs-subtitle {
  font-size: 0.85rem;
  color: #64748b;
  margin-top: 3px;
}

.upload-fs-header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.upload-fs-cancel-btn {
  padding: 9px 20px;
  border-radius: 9px;
  border: 1.5px solid #e2e8f0;
  background: #ffffff;
  color: #64748b;
  font-weight: 600;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s ease;
}
.upload-fs-cancel-btn:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
  color: #334155;
}

.upload-fs-submit-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 24px;
  border-radius: 9px;
  border: none;
  background: #54ae44;
  color: #ffffff;
  font-weight: 600;
  font-size: 0.92rem;
  cursor: pointer;
  box-shadow: 0 3px 10px rgba(84, 174, 68, 0.28);
  transition: all 0.2s ease;
}
.upload-fs-submit-btn:hover:not(:disabled) {
  background: #469837;
  transform: translateY(-1px);
  box-shadow: 0 5px 14px rgba(84, 174, 68, 0.35);
}
.upload-fs-submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.upload-fs-feedback {
  padding: 12px 18px;
  border-radius: 9px;
  font-size: 0.9rem;
  font-weight: 500;
  margin-bottom: 22px;
}
.upload-fs-feedback.success {
  background: #ecfdf5;
  color: #065f46;
  border: 1.5px solid #a7f3d0;
}
.upload-fs-feedback.error {
  background: #fef2f2;
  color: #991b1b;
  border: 1.5px solid #fecaca;
}

.upload-fs-section {
  background: #ffffff;
  border: 1.5px solid #eaf0e9;
  border-radius: 12px;
  padding: 22px 26px;
  margin-bottom: 22px;
}

.upload-fs-section-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: #172b14;
  margin: 0 0 18px;
}

.upload-fs-section-desc {
  display: block;
  font-size: 0.82rem;
  color: #718096;
  margin-bottom: 18px;
}

.upload-fs-form-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.upload-fs-row-four {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.upload-fs-row-three {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

@media (max-width: 1024px) {
  .upload-fs-row-four,
  .upload-fs-row-three {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .upload-fs-row-four,
  .upload-fs-row-three {
    grid-template-columns: 1fr;
  }
}

/* Notched Field UI */
.upload-fs-notched-field {
  position: relative;
  display: flex;
  flex-direction: column;
}

.upload-fs-notch-label {
  position: absolute;
  top: -8px;
  left: 14px;
  background: #ffffff;
  padding: 0 6px;
  font-size: 0.72rem;
  font-weight: 600;
  color: #54ae44;
  letter-spacing: 0.3px;
  z-index: 2;
  pointer-events: none;
}

.upload-fs-input,
.upload-fs-textarea {
  width: 100%;
  border: 1.5px solid #cfded0;
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 0.88rem;
  font-family: inherit;
  color: #1f2937;
  background: #ffffff;
  outline: none;
  box-sizing: border-box;
  transition: all 0.2s ease;
}

.upload-fs-input:focus,
.upload-fs-textarea:focus {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.12);
}
.upload-fs-input[readonly] {
  background: #f8fafc;
  color: #475569;
  cursor: not-allowed;
}
.upload-fs-input[readonly]:focus {
  border-color: #cbd5e1;
  box-shadow: none;
}

.upload-fs-textarea {
  resize: vertical;
  min-height: 80px;
}

/* Searchable Combobox */
.upload-fs-searchable-field {
  position: relative;
}

.upload-fs-searchable-trigger {
  width: 100%;
  border: 1.5px solid #cfded0;
  border-radius: 8px;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #ffffff;
  cursor: pointer;
  box-sizing: border-box;
  min-height: 42px;
  transition: all 0.2s ease;
}
.upload-fs-searchable-trigger.open,
.upload-fs-searchable-trigger:focus {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.12);
}
.upload-fs-searchable-trigger.disabled {
  background: #f8fafc;
  cursor: not-allowed;
  opacity: 0.7;
}

.upload-fs-searchable-trigger .selected-text {
  font-size: 0.88rem;
  color: #1f2937;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.upload-fs-searchable-trigger .placeholder-text {
  font-size: 0.88rem;
  color: #94a3b8;
}

.dropdown-chevron {
  transition: transform 0.2s ease;
  flex-shrink: 0;
  margin-left: 8px;
}
.dropdown-chevron.up {
  transform: rotate(180deg);
}

.upload-fs-searchable-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  background: #ffffff;
  border: 1.5px solid #cfded0;
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  z-index: 100;
  overflow: hidden;
  animation: fadeInDown 0.18s ease;
}

@keyframes fadeInDown {
  from { opacity: 0; transform: translateY(-6px); }
  to { opacity: 1; transform: translateY(0); }
}

.upload-fs-searchable-search-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid #eef2ed;
  background: #fbfdfb;
}

.upload-fs-searchable-search-input {
  width: 100%;
  border: none;
  background: transparent;
  outline: none;
  font-size: 0.85rem;
  color: #1f2937;
}

.upload-fs-searchable-list {
  max-height: 200px;
  overflow-y: auto;
}

.upload-fs-searchable-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 14px;
  cursor: pointer;
  transition: background 0.15s ease;
  font-size: 0.86rem;
}
.upload-fs-searchable-item:hover,
.upload-fs-searchable-item.active {
  background: #f0f8ef;
}

.upload-fs-searchable-item .item-text-group {
  display: flex;
  align-items: center;
  gap: 6px;
}
.upload-fs-searchable-item .item-title {
  font-weight: 500;
  color: #172b14;
}
.upload-fs-searchable-item .item-sub {
  font-size: 0.78rem;
  color: #64748b;
}
.upload-fs-searchable-item .item-check {
  color: #54ae44;
  font-weight: bold;
}

.upload-fs-searchable-empty {
  padding: 12px 14px;
  text-align: center;
  font-size: 0.84rem;
  color: #94a3b8;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
}

.upload-fs-add-custom-btn {
  background: #f0fdf4;
  border: 1px dashed #54ae44;
  color: #2b7a1e;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}
.upload-fs-add-custom-btn:hover {
  background: #54ae44;
  color: #ffffff;
}

/* Custom Dropdown Menu */
.upload-fs-custom-select-field {
  position: relative;
}

.upload-fs-select-trigger {
  width: 100%;
  border: 1.5px solid #cfded0;
  border-radius: 8px;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #ffffff;
  cursor: pointer;
  box-sizing: border-box;
  min-height: 42px;
  transition: all 0.2s ease;
}
.upload-fs-select-trigger.open {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.12);
}

.upload-fs-select-trigger .selected-text {
  font-size: 0.88rem;
  color: #1f2937;
  font-weight: 500;
}
.upload-fs-select-trigger .placeholder-text {
  font-size: 0.88rem;
  color: #94a3b8;
}

.upload-fs-dropdown-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  background: #ffffff;
  border: 1.5px solid #cfded0;
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  z-index: 100;
  max-height: 220px;
  overflow-y: auto;
  animation: fadeInDown 0.18s ease;
}

.upload-fs-dropdown-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 14px;
  cursor: pointer;
  font-size: 0.86rem;
  transition: background 0.15s ease;
}
.upload-fs-dropdown-item:hover,
.upload-fs-dropdown-item.selected {
  background: #f0f8ef;
  color: #1e6415;
  font-weight: 600;
}

/* Time Picker Component */
.upload-fs-time-picker-wrapper {
  display: flex;
  align-items: center;
  border: 1.5px solid #cfded0;
  border-radius: 8px;
  background: #ffffff;
  overflow: hidden;
  height: 42px;
  box-sizing: border-box;
  transition: all 0.2s ease;
}
.upload-fs-time-picker-wrapper.focused {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.12);
}
.upload-fs-time-picker-wrapper.disabled {
  background: #f8fafc;
  opacity: 0.65;
}

.upload-fs-time-input-side {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-left: 12px;
  flex: 1;
}

.upload-fs-time-clock-icon {
  flex-shrink: 0;
}

.upload-fs-time-text-input {
  border: none;
  background: transparent;
  outline: none;
  font-size: 0.88rem;
  font-weight: 500;
  color: #1f2937;
  width: 100%;
}

.upload-fs-ampm-segmented {
  display: flex;
  height: 100%;
  border-left: 1.5px solid #e2ebe0;
}

.upload-fs-ampm-btn {
  background: #f6faf5;
  border: none;
  padding: 0 12px;
  font-size: 0.78rem;
  font-weight: 700;
  color: #64748b;
  cursor: pointer;
  transition: all 0.15s ease;
}
.upload-fs-ampm-btn.active {
  background: #54ae44;
  color: #ffffff;
}
.upload-fs-ampm-btn:first-child {
  border-right: 1px solid #e2ebe0;
}

/* File Upload Dropzones Grid */
.upload-fs-files-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
@media (max-width: 1024px) {
  .upload-fs-files-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 640px) {
  .upload-fs-files-grid {
    grid-template-columns: 1fr;
  }
}

.upload-fs-file-dropzone {
  border: 1.5px dashed #cfded0;
  border-radius: 10px;
  padding: 20px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: #fbfdfa;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  min-height: 160px;
  justify-content: center;
}
.upload-fs-file-dropzone:hover {
  border-color: #54ae44;
  background: #f3faf2;
}

.upload-fs-dropzone-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: #eaf5e7;
  color: #54ae44;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
}

.upload-fs-dropzone-title {
  font-size: 0.88rem;
  font-weight: 600;
  color: #172b14;
  margin-bottom: 2px;
}

.upload-fs-dropzone-formats {
  font-size: 0.75rem;
  color: #8a9988;
}

.upload-fs-dropzone-file-selected {
  margin-top: 10px;
  font-size: 0.78rem;
  font-weight: 600;
  color: #2b7a1e;
  word-break: break-all;
  max-width: 100%;
  background: #ffffff;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid #cce5c8;
}

.upload-fs-cover-preview-img {
  max-width: 90px;
  max-height: 110px;
  object-fit: cover;
  border-radius: 6px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.12);
  margin-bottom: 8px;
}

/* Schedule Banner Notice */
.upload-fs-schedule-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fdf8e6;
  border: 1.5px solid #f8e4a5;
  border-radius: 10px;
  padding: 12px 18px;
  margin-top: 14px;
  font-size: 0.86rem;
  color: #855b00;
  font-weight: 500;
}

.upload-fs-schedule-banner-icon {
  font-size: 1.25rem;
  flex-shrink: 0;
}

/* Bottom Actions */
.upload-fs-bottom-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  padding-top: 10px;
}
`

export default function UploadPage({ vendor, context, onNavigateBack, onNavigateToBooks }) {
  const vendorDisplayName = vendor?.storeName || vendor?.ownerName || vendor?.name || ''
  const [mode, setMode] = useState(context?.mode || 'create')
  const [currentBook, setCurrentBook] = useState(context?.book || null)
  const [form, setForm] = useState(() => mapBookToUploadForm(context?.book, vendorDisplayName))
  const [authorsList, setAuthorsList] = useState([])
  const [authorsError, setAuthorsError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [legalPolicy, setLegalPolicy] = useState(null)

  const coverInputRef = useRef(null)
  const copyrightsInputRef = useRef(null)
  const previewInputRef = useRef(null)
  const bookFileInputRef = useRef(null)

  useEffect(() => {
    if (context?.book) {
      setCurrentBook(context.book)
      setMode(context.mode || 'view')
      setForm(mapBookToUploadForm(context.book, vendorDisplayName))
      setFeedback(null)
    } else {
      setCurrentBook(null)
      setMode('create')
      setForm(createUploadForm(vendorDisplayName))
    }
  }, [context?.book?.id, context?.mode, vendorDisplayName])

  const isView = mode === 'view'
  const isEdit = mode === 'edit'

  // Fetch authors from Supabase
  useEffect(() => {
    let isMounted = true
    const fetchAuthors = async () => {
      try {
        const { data, error } = await supabase
          .from('authors')
          .select('*')
          .eq('publisher_type', 'vendor')
          .order('name', { ascending: true })
        if (error) {
          throw new Error(error.message || 'Unable to load authors.')
        }
        const storeName = String(vendor?.storeName || '').toLocaleLowerCase()
        const vendorId = String(vendor?._id || vendor?.id || '')
        const vendorAuthors = (data || []).map(mapAuthorRow).filter(author => (
          (vendorId && String(author.publisherVendorId || '') === vendorId) ||
          (storeName && String(author.publisherName || '').toLocaleLowerCase() === storeName)
        ))
        if (isMounted) {
          setAuthorsList(vendorAuthors)
        }
      } catch (error) {
        if (isMounted) setAuthorsError(error.message || 'Unable to load authors.')
      }
    }
    fetchAuthors()
    return () => { isMounted = false }
  }, [vendor?._id, vendor?.id, vendor?.storeName])

  const update = (field) => (event) => {
    const val = event && event.target ? event.target.value : event
    setForm((current) => ({ ...current, [field]: val }))
    if (feedback) setFeedback(null)
  }

  const handleEditionChange = (val) => {
    setForm((current) => ({
      ...current,
      edition: val,
      customEdition: val === 'Custom' ? current.customEdition : '',
    }))
    if (feedback) setFeedback(null)
  }

  const handlePriceChange = (e) => {
    const val = e.target.value
    const numPrice = Number(val) || 0
    const numDisc = Number(form.discount) || 0
    const calcAppPrice = numPrice > 0 ? (numPrice - (numPrice * numDisc / 100)).toFixed(2) : ''
    setForm((current) => ({ ...current, price: val, appPrice: calcAppPrice }))
    if (feedback) setFeedback(null)
  }

  const handleDiscountChange = (e) => {
    const val = e.target.value
    const numPrice = Number(form.price) || 0
    const numDisc = Number(val) || 0
    const calcAppPrice = numPrice > 0 ? (numPrice - (numPrice * numDisc / 100)).toFixed(2) : ''
    setForm((current) => ({ ...current, discount: val, appPrice: calcAppPrice }))
    if (feedback) setFeedback(null)
  }

  const handleAppPriceChange = (e) => {
    const val = e.target.value
    const numAppPrice = Number(val) || 0
    const numPrice = Number(form.price) || 0
    let calcDisc = form.discount
    if (numPrice > 0 && numAppPrice >= 0 && numAppPrice <= numPrice) {
      calcDisc = (((numPrice - numAppPrice) / numPrice) * 100).toFixed(1)
    }
    setForm((current) => ({ ...current, appPrice: val, discount: calcDisc }))
    if (feedback) setFeedback(null)
  }

  const selectFile = (field) => (event) => {
    const file = event.target.files?.[0]
    if (file) {
      setForm((current) => ({
        ...current,
        files: { ...current.files, [field]: file }
      }))
      if (feedback) setFeedback(null)
    }
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    if (isView) {
      setMode('edit')
      return
    }
    setFeedback(null)

    if (!String(form.title || '').trim()) {
      setFeedback({ type: 'error', message: 'Please enter the Book Title.' })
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

    try {
      const existingFiles = (currentBook?.files && typeof currentBook.files === 'object') ? { ...currentBook.files } : {}
      let coverUrl = form.existingCover || currentBook?.image || ''

      if (form.files?.cover) {
        const coverMeta = await uploadFileToBucket('book-covers', 'covers', form.files.cover, true)
        existingFiles.cover = coverMeta
        coverUrl = coverMeta.url
      }
      if (form.files?.book) {
        existingFiles.book = await uploadFileToBucket('book-pdfs', 'books', form.files.book, false)
      }
      if (form.files?.preview) {
        existingFiles.preview = await uploadFileToBucket('book-pdfs', 'previews', form.files.preview, false)
      }
      if (form.files?.copyrights) {
        existingFiles.copyrights = await uploadFileToBucket('book-pdfs', 'copyrights', form.files.copyrights, false)
      }

      const matchedAuthor = authorsList.find(
        (a) =>
          String(a.name || '').toLowerCase() === String(form.author || '').trim().toLowerCase() ||
          String(a.penName || '').toLowerCase() === String(form.author || '').trim().toLowerCase()
      )

      const scheduledAt = form.scheduledDate
        ? new Date(`${form.scheduledDate}T${form.scheduledTime || '00:00'}:00`).toISOString()
        : null

      const priceNum = Number(form.price || 0)
      const appPriceNum = form.appPrice !== '' ? Number(form.appPrice) : priceNum
      const stockNum = Number(form.bookStock || 0)
      const editionValue = form.edition === 'Custom'
        ? String(form.customEdition || '').trim()
        : String(form.edition || '1').trim()

      const dbPayload = {
        title: String(form.title || '').trim(),
        author: String(form.author || '').trim(),
        author_id: matchedAuthor?.authorId || currentBook?.author_id || '',
        category: String(form.category || '').trim(),
        isbn: String(form.isbn || '').trim(),
        language: String(form.language || '').trim(),
        keywords: String(form.keywords || '').trim(),
        format: String(form.format || '').trim(),
        description: String(form.description || '').trim(),
        short_description: String(form.description || '').trim().slice(0, 200),
        detailed_description: String(form.description || '').trim(),
        edition: editionValue,
        publisher_name: vendor?.storeName || String(form.vendor || '').trim(),
        vendor: String(form.vendor || '').trim() || vendor?.storeName || '',
        price: priceNum,
        app_price: appPriceNum,
        discount: String(form.discount || ''),
        stock: stockNum,
        book_stock: String(form.bookStock || ''),
        scheduled_date: form.scheduledDate || '',
        scheduled_time: form.scheduledTime || '',
        scheduled_at: scheduledAt,
        is_scheduled: Boolean(form.scheduledDate),
        image: coverUrl,
        files: existingFiles,
      }

      if (isEdit && currentBook?.id) {
        const { data: updatedBook, error: updateError } = await supabase
          .from('books')
          .update(dbPayload)
          .eq('id', currentBook.id)
          .select()
          .single()

        if (updateError) {
          throw new Error(updateError.message || 'Failed to update book. Please try again.')
        }

        setFeedback({
          type: 'success',
          message: `Book "${form.title}" updated successfully!`
        })
        if (updatedBook) {
          setCurrentBook(updatedBook)
          setForm(mapBookToUploadForm(updatedBook, vendorDisplayName))
        }
        setMode('view')
      } else {
        let bookId = `BK${String(Date.now()).slice(-6)}`
        try {
          const { data: generatedId, error: rpcError } = await supabase.rpc('next_formatted_id', {
            p_counter_name: 'book',
            p_prefix: 'BK',
            p_pad_length: 2,
          })
          if (!rpcError && generatedId) bookId = generatedId
        } catch {
          // Use fallback ID
        }

        const { error: insertError } = await supabase.from('books').insert({
          ...dbPayload,
          book_id: bookId,
          status: 'pending',
          live: false,
          approved: false,
        })

        if (insertError) {
          throw new Error(insertError.message || 'Failed to upload book. Please try again.')
        }

        setFeedback({
          type: 'success',
          message: form.scheduledDate
            ? `Book "${form.title}" uploaded and scheduled for release on ${form.scheduledDate}!`
            : `Book "${form.title}" submitted successfully to the BookBazar catalog!`
        })
        setForm(createUploadForm(vendorDisplayName))
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to upload book. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const coverUrl = form.files?.cover ? URL.createObjectURL(form.files.cover) : form.existingCover
  const isScheduledMode = Boolean(form.scheduledDate)

  return (
    <div className="upload-fs-root">
      <style dangerouslySetInnerHTML={{ __html: UPLOAD_PAGE_CSS }} />

      {/* Header */}
      <header className="upload-fs-header">
        <div className="upload-fs-header-left">
          {onNavigateBack && (
            <button
              type="button"
              className="upload-fs-back-btn"
              onClick={onNavigateBack}
              title="Back"
              aria-label="Back"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          <div className="upload-fs-title-wrap">
            <h1 className="upload-fs-title">{isView ? 'View Book' : isEdit ? 'Edit Book' : 'Upload New Book'}</h1>
            <span className="upload-fs-subtitle">
              {isView
                ? 'Inspect full book metadata and uploaded assets'
                : isEdit
                  ? 'Update book pricing, metadata, or publication schedule'
                  : 'Publish a new inventory title or digital book to the BookBazar marketplace'}
            </span>
          </div>
        </div>

        <div className="upload-fs-header-actions">
          {onNavigateBack && (
            <button type="button" className="upload-fs-cancel-btn" onClick={onNavigateBack}>
              {isView ? 'Back' : 'Cancel'}
            </button>
          )}
          <button
            type="button"
            className="upload-fs-submit-btn"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isView ? 'Edit Book' : isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : isScheduledMode ? '📅 Schedule Book' : 'Publish Book Now'}
          </button>
        </div>
      </header>

      {feedback && feedback.type !== 'success' && (
        <div className={`upload-fs-feedback ${feedback.type}`} role="alert">
          ⚠ {feedback.message}
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit}>
        {/* Section 1: General Info */}
        <section className="upload-fs-section">
          <h2 className="upload-fs-section-title">General Information</h2>

          <div className="upload-fs-form-grid">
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
                  autoFocus={!isView}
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

              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Vendor *</span>
                <input
                  type="text"
                  className="upload-fs-input"
                  value={form.vendor}
                  readOnly
                  disabled
                  tabIndex={-1}
                  placeholder="Vendor Name"
                />
              </div>

              <SearchableSelect
                label="Author"
                required
                value={form.author}
                onChange={(val) => setForm(prev => ({ ...prev, author: val }))}
                options={authorsList}
                placeholder="Select or enter Author"
                disabled={isView}
              />
              {authorsError && <p className="upload-fs-error" role="alert">{authorsError}</p>}
            </div>

            <div className="upload-fs-row-four">
              <CustomSelect
                label="Genre"
                required
                value={form.category}
                onChange={update('category')}
                options={genreOptions}
                disabled={isView}
              />

              <CustomSelect
                label="Format"
                required
                value={form.format}
                onChange={update('format')}
                options={formatOptions}
                disabled={isView}
              />

              <SearchableSelect
                label="Language"
                required
                value={form.language}
                onChange={update('language')}
                options={languageOptions}
                placeholder="Choose your language"
                disabled={isView}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <CustomSelect
                  label="Edition"
                  value={form.edition}
                  onChange={handleEditionChange}
                  options={editionOptions}
                  disabled={isView}
                />
                {form.edition === 'Custom' && (
                  <div className="upload-fs-notched-field">
                    <span className="upload-fs-notch-label">Custom Edition</span>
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
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Pricing & Inventory */}
        <section className="upload-fs-section">
          <h2 className="upload-fs-section-title">Pricing & Inventory</h2>

          <div className="upload-fs-form-grid">
            <div className="upload-fs-row-four">
              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Price (₹) *</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="upload-fs-input"
                  placeholder="e.g. 499"
                  value={form.price}
                  onChange={handlePriceChange}
                  disabled={isView}
                />
              </div>

              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Discount (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  className="upload-fs-input"
                  placeholder="e.g. 10"
                  value={form.discount}
                  onChange={handleDiscountChange}
                  disabled={isView}
                />
              </div>

              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Final App Price (₹)</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="upload-fs-input"
                  placeholder="Auto calculated"
                  value={form.appPrice}
                  onChange={handleAppPriceChange}
                  disabled={isView}
                />
              </div>

              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Available Stock</span>
                <input
                  type="number"
                  min="0"
                  className="upload-fs-input"
                  placeholder="100"
                  value={form.bookStock}
                  onChange={update('bookStock')}
                  disabled={isView}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Manuscript & Uploads */}
        <section className="upload-fs-section">
          <h2 className="upload-fs-section-title">Book Assets & Documents</h2>

          <div className="upload-fs-files-grid">
            {/* 1. Cover Image */}
            <div
              className="upload-fs-file-dropzone"
              style={isView ? { cursor: 'default', opacity: 0.9 } : undefined}
              onClick={() => !isView && coverInputRef.current?.click()}
            >
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={selectFile('cover')}
              />
              {coverUrl ? (
                <>
                  <img src={coverUrl} alt="Cover Preview" className="upload-fs-cover-preview-img" />
                  <span className="upload-fs-dropzone-title">Cover Image Selected</span>
                  <span className="upload-fs-dropzone-formats">Click to replace</span>
                </>
              ) : (
                <>
                  <div className="upload-fs-dropzone-icon">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                      <circle cx="9" cy="9" r="2" />
                      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                    </svg>
                  </div>
                  <span className="upload-fs-dropzone-title">Upload Cover Image *</span>
                  <span className="upload-fs-dropzone-formats">JPG, PNG, WebP (Max 5MB)</span>
                </>
              )}
              {form.files?.cover && (
                <span className="upload-fs-dropzone-file-selected">
                  {getUploadFileName(form.files.cover)}
                </span>
              )}
            </div>

            {/* 2. Full Book File */}
            <div
              className="upload-fs-file-dropzone"
              style={isView ? { cursor: 'default', opacity: 0.9 } : undefined}
              onClick={() => !isView && bookFileInputRef.current?.click()}
            >
              <input
                ref={bookFileInputRef}
                type="file"
                accept=".pdf,.epub"
                style={{ display: 'none' }}
                onChange={selectFile('book')}
              />
              <div className="upload-fs-dropzone-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
                  <path d="M6 6h10" />
                  <path d="M6 10h10" />
                </svg>
              </div>
              <span className="upload-fs-dropzone-title">Full Book File *</span>
              <span className="upload-fs-dropzone-formats">PDF, EPUB (Full text)</span>
              {(form.files?.book || form.existingBookFile) && (
                <span className="upload-fs-dropzone-file-selected">
                  {getUploadFileName(form.files?.book) || form.existingBookFile}
                </span>
              )}
            </div>

            {/* 3. Preview File */}
            <div
              className="upload-fs-file-dropzone"
              style={isView ? { cursor: 'default', opacity: 0.9 } : undefined}
              onClick={() => !isView && previewInputRef.current?.click()}
            >
              <input
                ref={previewInputRef}
                type="file"
                accept=".pdf,.epub"
                style={{ display: 'none' }}
                onChange={selectFile('preview')}
              />
              <div className="upload-fs-dropzone-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </div>
              <span className="upload-fs-dropzone-title">Free Preview Sample</span>
              <span className="upload-fs-dropzone-formats">PDF sample chapters (Optional)</span>
              {(form.files?.preview || form.existingPreview) && (
                <span className="upload-fs-dropzone-file-selected">
                  {getUploadFileName(form.files?.preview) || form.existingPreview}
                </span>
              )}
            </div>

            {/* 4. Copyrights */}
            <div
              className="upload-fs-file-dropzone"
              style={isView ? { cursor: 'default', opacity: 0.9 } : undefined}
              onClick={() => !isView && copyrightsInputRef.current?.click()}
            >
              <input
                ref={copyrightsInputRef}
                type="file"
                accept=".pdf,.jpg,.png,.doc,.docx"
                style={{ display: 'none' }}
                onChange={selectFile('copyrights')}
              />
              <div className="upload-fs-dropzone-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M15 9.354a4 4 0 1 0 0 5.292" />
                </svg>
              </div>
              <span className="upload-fs-dropzone-title">Copyrights & License</span>
              <span className="upload-fs-dropzone-formats">Publishing license or NOC</span>
              {(form.files?.copyrights || form.existingCopyrights) && (
                <span className="upload-fs-dropzone-file-selected">
                  {getUploadFileName(form.files?.copyrights) || form.existingCopyrights}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Section 4: Description & Keywords */}
        <section className="upload-fs-section">
          <h2 className="upload-fs-section-title">Description & Discovery</h2>

          <div className="upload-fs-form-grid">
            <div className="upload-fs-notched-field">
              <span className="upload-fs-notch-label">Search Keywords</span>
              <input
                type="text"
                className="upload-fs-input"
                placeholder="e.g. poetry, bestseller, thriller, literature (comma separated)"
                value={form.keywords}
                onChange={update('keywords')}
                disabled={isView}
              />
            </div>

            <div className="upload-fs-notched-field">
              <span className="upload-fs-notch-label">Book Synopsis & Description</span>
              <textarea
                className="upload-fs-textarea"
                rows={4}
                placeholder="Provide a compelling synopsis of the book to help readers discover your catalog..."
                value={form.description}
                onChange={update('description')}
                disabled={isView}
              />
            </div>
          </div>
        </section>

        {/* Section 5: Release Scheduling */}
        <section className="upload-fs-section">
          <h2 className="upload-fs-section-title">Schedule Publication (Optional)</h2>

          <div className="upload-fs-form-grid">
            <div className="upload-fs-row-three">
              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Launch Date</span>
                <input
                  type="date"
                  className="upload-fs-input"
                  value={form.scheduledDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={update('scheduledDate')}
                  disabled={isView}
                />
              </div>

              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Launch Time (12-Hour)</span>
                <ScheduleTimePicker
                  value={form.scheduledTime}
                  onChange={(val) => setForm(prev => ({ ...prev, scheduledTime: val }))}
                  disabled={isView || !form.scheduledDate}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', paddingTop: '10px' }}>
                {form.scheduledDate && !isView && (
                  <button
                    type="button"
                    className="upload-fs-cancel-btn"
                    style={{ fontSize: '0.82rem', padding: '8px 14px' }}
                    onClick={() => setForm(prev => ({ ...prev, scheduledDate: '', scheduledTime: '' }))}
                  >
                    Clear Schedule (Publish Now)
                  </button>
                )}
              </div>
            </div>

            {isScheduledMode && (
              <div className="upload-fs-schedule-banner">
                <span className="upload-fs-schedule-banner-icon">📅</span>
                <span>
                  This title is set to go live on <strong>{form.scheduledDate}</strong>
                  {form.scheduledTime ? ` at ${form.scheduledTime}` : ''}.
                  It will be placed under Scheduled Releases until that date.
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Bottom Actions */}
        <div className="upload-fs-bottom-actions">
          {onNavigateBack && (
            <button type="button" className="upload-fs-cancel-btn" onClick={onNavigateBack}>
              {isView ? 'Back' : 'Cancel'}
            </button>
          )}
          <button
            type="submit"
            className="upload-fs-submit-btn"
            disabled={isSubmitting}
          >
            {isView ? 'Edit Book' : isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : isScheduledMode ? '📅 Schedule Book' : 'Publish Book Now'}
          </button>
        </div>
        <div className="bb-legal-footer-links" style={{ justifyContent: 'flex-start', marginTop: '14px' }}>
          <span>By publishing, you confirm rights compliance under BookBazar’s</span>
          <button type="button" className="bb-legal-inline-btn" onClick={() => setLegalPolicy('terms')}>Terms &amp; Conditions</button>
          <span>and</span>
          <button type="button" className="bb-legal-inline-btn" onClick={() => setLegalPolicy('security')}>Data Security Policy</button>
          <span>.</span>
        </div>
      </form>
      <LegalPoliciesModal open={Boolean(legalPolicy)} initialPolicy={legalPolicy || 'terms'} onClose={() => setLegalPolicy(null)} />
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
                if (onNavigateToBooks) onNavigateToBooks()
                else if (onNavigateBack) onNavigateBack()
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

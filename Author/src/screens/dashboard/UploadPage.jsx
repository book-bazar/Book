import { useState, useEffect, useRef } from 'react'
import LegalPoliciesModal from '../../components/common/LegalPoliciesModal'
import { supabase } from '../../config/supabase'
import { API_BASE_URL } from '../../config/api'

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
  'Urdu',
]
const presetEditionOptions = ['1', '2', '3', '4', '5']
const editionOptions = [...presetEditionOptions, 'Custom']

const DEFAULT_VENDOR_NAME = 'BookBazar'

const resolveAuthorVendorName = (author) => {
  const rawName = String(author?.publisherName || author?.publisher_name || '').trim()
  return rawName || DEFAULT_VENDOR_NAME
}

const createUploadForm = (authorName = '', vendorName = DEFAULT_VENDOR_NAME) => ({
  title: '',
  isbn: '',
  vendor: vendorName || DEFAULT_VENDOR_NAME,
  author: authorName,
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

const mapBookToUploadForm = (book, authorName = '', vendorName = DEFAULT_VENDOR_NAME) => {
  if (!book) return createUploadForm(authorName, vendorName)
  const coverUrl = book.image || book.files?.cover?.url || book.files?.cover || ''
  const bookFileName = book.files?.book?.originalName || book.files?.book?.path || (typeof book.files?.book === 'string' ? book.files.book : '')
  const previewName = book.files?.preview?.originalName || book.files?.preview?.path || (typeof book.files?.preview === 'string' ? book.files.preview : '')
  const copyrightsName = book.files?.copyrights?.originalName || book.files?.copyrights?.path || (typeof book.files?.copyrights === 'string' ? book.files.copyrights : '')

  const rawEdition = book.edition !== undefined && book.edition !== null ? String(book.edition).trim() : ''
  const isPresetEdition = presetEditionOptions.includes(rawEdition)
  const edition = !rawEdition ? '1' : isPresetEdition ? rawEdition : 'Custom'
  const customEdition = edition === 'Custom' ? rawEdition : ''

  const bookVendorName = String(book.vendor || book.publisher_name || book.publisherName || '').trim()
  const resolvedVendor = (bookVendorName && bookVendorName.toLowerCase() !== 'bookbazar')
    ? bookVendorName
    : (vendorName || bookVendorName || DEFAULT_VENDOR_NAME)

  return {
    title: book.title || '',
    isbn: book.isbn || '',
    vendor: resolvedVendor,
    author: book.author || authorName || '',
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
    existingCover: typeof coverUrl === 'string' ? coverUrl : '',
    existingBookFile: bookFileName,
    existingPreview: previewName,
    existingCopyrights: copyrightsName,
  }
}

const getUploadFileName = (file) => file?.name || file?.originalName || file?.filename || ''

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

const uploadStorageAsset = async (bucket, pathPrefix, file, isPublic = true) => {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token || localStorage.getItem('authorToken') || ''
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
    formData.append('folder', pathPrefix)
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
      return isPublic ? (payload.data?.url || payload.data?.path) : payload.data?.path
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
function CustomSelect({
  label,
  required = false,
  value,
  onChange,
  options = [],
  placeholder = 'Select',
  disabled = false,
  searchable = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectedOption = options.find((opt) => {
    if (typeof opt === 'string') return opt === value
    return opt?.value === value
  })

  const filteredOptions = searchable && search.trim()
    ? options.filter((opt) => {
        const optLabel = typeof opt === 'string' ? opt : (opt?.label || '')
        return optLabel.toLowerCase().includes(search.trim().toLowerCase())
      })
    : options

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
          {searchable && (
            <div style={{ padding: '6px 8px', position: 'sticky', top: 0, background: 'inherit', zIndex: 1, borderBottom: '1px solid rgba(84, 174, 68, 0.2)' }}>
              <input
                type="text"
                placeholder={`Search ${label}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(84, 174, 68, 0.45)',
                  background: 'transparent',
                  color: 'inherit',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
            </div>
          )}
          {filteredOptions.length === 0 ? (
            <div className="upload-fs-dropdown-item" style={{ opacity: 0.7, cursor: 'default' }}>
              No matching {label.toLowerCase()} found.
            </div>
          ) : (
            filteredOptions.map((opt) => {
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
                    setSearch('')
                  }}
                >
                  <span className="item-title">{optLabel}</span>
                  {isSelected && <span className="item-check">✓</span>}
                </div>
              )
            })
          )}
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
  display: flex;
  flex-direction: column;
  padding: 24px 36px 64px;
  box-sizing: border-box;
}

.upload-fs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 20px;
  border-bottom: 1px solid #f1f5f9;
  flex-shrink: 0;
  gap: 16px;
  flex-wrap: wrap;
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
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1.5px solid #d4ebd0;
  background: #f4faf3;
  color: #2e6924;
  cursor: pointer;
  transition: all 0.2s ease;
}
.upload-fs-back-btn:hover {
  background: #54ae44;
  color: #ffffff;
  border-color: #54ae44;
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
}

.upload-fs-header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.upload-fs-cancel-btn {
  height: 40px;
  padding: 0 20px;
  background: #ffffff;
  border: 1.5px solid #e2e8f0;
  border-radius: 8px;
  color: #475569;
  font-size: 13.5px;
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

.upload-fs-feedback {
  padding: 12px 18px;
  border-radius: 8px;
  margin-top: 18px;
  font-size: 13.5px;
  font-weight: 600;
}
.upload-fs-feedback.success {
  background: #dcfce7;
  color: #15803d;
  border: 1px solid #bbf7d0;
}
.upload-fs-feedback.error {
  background: #fee2e2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.upload-fs-section {
  margin-top: 28px;
}
.upload-fs-section-title {
  margin: 0 0 18px 0;
  font-size: 17px;
  font-weight: 700;
  color: #1e293b;
}
.upload-fs-section-desc {
  font-size: 12.5px;
  color: #94a3b8;
  margin-bottom: 18px;
  display: block;
}

.upload-fs-form-grid {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.upload-fs-row-four {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
}

.upload-fs-notched-field {
  position: relative;
  width: 100%;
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
}

.upload-fs-input,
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
.upload-fs-input { height: 48px; }
.upload-fs-textarea {
  height: 100px;
  padding: 12px 16px;
  resize: vertical;
}
.upload-fs-input:focus,
.upload-fs-textarea:focus {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.15);
}
.upload-fs-input[readonly] {
  background: #f8fafc;
  color: #475569;
  cursor: not-allowed;
}
.upload-fs-input[readonly]:focus {
  border-color: #e2e8f0;
  box-shadow: none;
}

/* Dropdown triggers */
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
}
.upload-fs-select-trigger:hover,
.upload-fs-searchable-trigger:hover {
  border-color: #54ae44;
}
.upload-fs-dropdown-menu,
.upload-fs-searchable-menu {
  position: absolute;
  top: 54px;
  left: 0;
  right: 0;
  background: #ffffff;
  border: 1.5px solid #d4ebd0;
  border-radius: 10px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  z-index: 50;
  max-height: 220px;
  overflow-y: auto;
  padding: 6px;
}
.upload-fs-dropdown-item,
.upload-fs-searchable-item {
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: background 0.14s ease;
}
.upload-fs-dropdown-item:hover,
.upload-fs-searchable-item:hover,
.upload-fs-dropdown-item.selected,
.upload-fs-searchable-item.active {
  background: #f0fdf4;
  color: #15803d;
  font-weight: 600;
}
.upload-fs-searchable-search-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-bottom: 1px solid #e2e8f0;
  margin-bottom: 4px;
}
.upload-fs-searchable-search-input {
  border: none;
  outline: none;
  width: 100%;
  font-size: 13px;
}

/* Time Picker */
.upload-fs-time-picker-wrapper {
  display: flex;
  align-items: center;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  height: 48px;
  padding: 0 10px;
  box-sizing: border-box;
  background: #ffffff;
}
.upload-fs-time-picker-wrapper.focused {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.15);
}
.upload-fs-time-input-side {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}
.upload-fs-time-text-input {
  border: none;
  outline: none;
  font-size: 14px;
  font-weight: 600;
  width: 60px;
}
.upload-fs-ampm-segmented {
  display: flex;
  border-radius: 6px;
  background: #f1f5f9;
  padding: 2px;
  gap: 2px;
}
.upload-fs-ampm-btn {
  border: none;
  background: transparent;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 5px;
  cursor: pointer;
  color: #64748b;
}
.upload-fs-ampm-btn.active {
  background: #54ae44;
  color: #ffffff;
}

/* Uploads Tiles Grid */
.upload-fs-uploads-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
}
.upload-fs-upload-tile {
  border: 1.5px dashed #cbd5e1;
  border-radius: 12px;
  padding: 20px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: #fafcfb;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  min-height: 180px;
  justify-content: center;
}
.upload-fs-upload-tile:hover {
  border-color: #54ae44;
  background: #f0fdf4;
}
.upload-fs-upload-tile input[type="file"] {
  display: none;
}
.upload-fs-upload-icon-box {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: #eaf7e7;
  color: #2e6924;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
}
.upload-fs-cover-preview-img {
  width: 70px;
  height: 95px;
  object-fit: cover;
  border-radius: 6px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
  margin-bottom: 10px;
}
.upload-fs-upload-title {
  font-size: 13px;
  color: #1e293b;
  margin-bottom: 3px;
}
.upload-fs-upload-format {
  font-size: 11px;
  color: #94a3b8;
  margin-bottom: 10px;
}
.upload-fs-upload-btn {
  padding: 5px 14px;
  border-radius: 6px;
  border: 1px solid #d4ebd0;
  background: #ffffff;
  color: #2e6924;
  font-size: 11.5px;
  font-weight: 600;
  pointer-events: none;
}
.upload-fs-upload-status {
  font-size: 11px;
  color: #166534;
  margin-top: 6px;
  font-weight: 600;
}

/* Schedule Section */
.upload-fs-schedule-grid {
  display: grid;
  grid-template-columns: 220px 220px auto;
  gap: 18px;
  align-items: center;
}
.upload-fs-clear-schedule-btn {
  height: 40px;
  padding: 0 16px;
  border-radius: 8px;
  border: 1px solid #fca5a5;
  background: #fff;
  color: #b91c1c;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  align-self: center;
}
.upload-fs-schedule-banner {
  margin-top: 16px;
  padding: 12px 18px;
  border-radius: 8px;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.upload-fs-schedule-banner.scheduled {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  color: #166534;
}
.upload-fs-schedule-banner.immediate {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #475569;
}
.schedule-badge {
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
  background: #dcfce7;
  color: #15803d;
  font-size: 11px;
}
.schedule-badge.immediate {
  background: #e2e8f0;
  color: #334155;
}

@media (max-width: 1024px) {
  .upload-fs-row-four { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .upload-fs-uploads-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .upload-fs-schedule-grid { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .upload-fs-root { padding: 18px 16px 48px; }
  .upload-fs-row-four { grid-template-columns: 1fr; }
  .upload-fs-uploads-grid { grid-template-columns: 1fr; }
}
`

const generateAuthorBookId = async (authorCode) => {
  const cleanCode = String(authorCode || '').trim()
  if (!cleanCode) {
    const { data: generatedBookId } = await supabase.rpc('next_formatted_id', {
      p_counter_name: 'book',
      p_prefix: 'BB',
      p_pad_length: 2,
    })
    return generatedBookId || `BB${Date.now().toString().slice(-4)}`
  }

  const prefix = `${cleanCode}-`
  const { data: existingBooks, error } = await supabase
    .from('books')
    .select('book_id')
    .ilike('book_id', `${prefix}%`)

  if (error) throw error

  let maxSeq = 0
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`^${escapedPrefix}(\\d+)$`, 'i')
  for (const row of existingBooks || []) {
    const match = String(row.book_id || '').trim().match(pattern)
    if (match) {
      const seq = Number.parseInt(match[1], 10)
      if (Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq
      }
    }
  }

  return `${cleanCode}-${maxSeq + 1}`
}

export default function UploadPage({ author, context, onNavigateBack, onNavigateToBooks }) {
  const authorDisplayName = String(author?.name || author?.penName || '').trim()
  const authorVendorName = resolveAuthorVendorName(author)
  const [resolvedVendorName, setResolvedVendorName] = useState(authorVendorName)
  const rawAuthorCode = String(author?.authorId || author?.author_id || '').trim()
  const legacyAuthorMatch = rawAuthorCode.match(/^BB-A0*(\d+)$/i)
  const authorCode = legacyAuthorMatch ? `BBA${legacyAuthorMatch[1]}` : rawAuthorCode
  const [mode, setMode] = useState(context?.mode || 'create')
  const [currentBook, setCurrentBook] = useState(context?.book || null)
  const [form, setForm] = useState(() => mapBookToUploadForm(context?.book, authorDisplayName, authorVendorName))
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [legalPolicy, setLegalPolicy] = useState(null)

  useEffect(() => {
    let active = true
    const syncVendorName = async () => {
      let nextVendor = String(author?.publisherName || author?.publisher_name || '').trim()
      let vendorId = String(author?.publisherVendorId || author?.publisher_vendor_id || '').trim()

      const shouldRefreshAuthor = Boolean(author?.id || author?._id || author?.auth_user_id || author?.email) && (
        !vendorId || !nextVendor || nextVendor.toLowerCase() === 'bookbazar'
      )

      if (shouldRefreshAuthor) {
        let authorRow = null
        if (author?.id || author?._id) {
          const { data } = await supabase
            .from('authors')
            .select('publisher_name, publisher_vendor_id, publisher_type')
            .eq('id', author.id || author._id)
            .maybeSingle()
          authorRow = data
        } else if (author?.auth_user_id || author?.authUserId) {
          const { data } = await supabase
            .from('authors')
            .select('publisher_name, publisher_vendor_id, publisher_type')
            .eq('auth_user_id', author.auth_user_id || author.authUserId)
            .maybeSingle()
          authorRow = data
        } else if (author?.email) {
          const { data } = await supabase
            .from('authors')
            .select('publisher_name, publisher_vendor_id, publisher_type')
            .ilike('email', String(author.email).trim())
            .maybeSingle()
          authorRow = data
        }
        if (authorRow) {
          nextVendor = String(authorRow.publisher_name || nextVendor || '').trim()
          vendorId = String(authorRow.publisher_vendor_id || vendorId || '').trim()
        }
      }

      if (vendorId) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(vendorId)
        const { data: vendorRow } = isUuid
          ? await supabase.from('vendors').select('store_name, owner_name').eq('id', vendorId).maybeSingle()
          : await supabase.from('vendors').select('store_name, owner_name').eq('vendor_id', vendorId).maybeSingle()
        const storeName = String(vendorRow?.store_name || vendorRow?.owner_name || '').trim()
        if (storeName) nextVendor = storeName
      }

      const finalVendor = nextVendor || DEFAULT_VENDOR_NAME
      if (!active) return
      setResolvedVendorName(finalVendor)
      setForm((current) => {
        const currentVendor = String(current.vendor || '').trim()
        if (!currentVendor || currentVendor.toLowerCase() === 'bookbazar' || currentVendor !== finalVendor) {
          return context?.book && currentVendor && currentVendor.toLowerCase() !== 'bookbazar'
            ? current
            : { ...current, vendor: finalVendor }
        }
        return current
      })
    }

    syncVendorName()
    return () => { active = false }
  }, [author?.id, author?._id, author?.auth_user_id, author?.authUserId, author?.email, author?.publisherName, author?.publisher_name, author?.publisherVendorId, author?.publisher_vendor_id, context?.book])

  useEffect(() => {
    if (context?.book) {
      setCurrentBook(context.book)
      setMode(context.mode || 'view')
      setForm(mapBookToUploadForm(context.book, authorDisplayName, resolvedVendorName))
      setFeedback(null)
    } else {
      setCurrentBook(null)
      setMode('create')
      setForm(createUploadForm(authorDisplayName, resolvedVendorName))
    }
  }, [context?.book?.id, context?.mode, authorDisplayName, resolvedVendorName])

  const isView = mode === 'view'
  const isEdit = mode === 'edit'

  const coverInputRef = useRef(null)
  const copyrightsInputRef = useRef(null)
  const previewInputRef = useRef(null)
  const bookFileInputRef = useRef(null)

  const update = (field) => (event) => {
    const val = event && event.target ? event.target.value : event
    setForm((current) => ({ ...current, [field]: val }))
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
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        setFeedback({ type: 'error', message: 'Your session has expired. Please sign in again.' })
        return
      }

      const bookId = isEdit && currentBook?.book_id
        ? currentBook.book_id
        : await generateAuthorBookId(authorCode)
      const pathPrefix = `${session.user.id}/${bookId}`

      const coverUrl = form.files?.cover
        ? await uploadStorageAsset('book-covers', pathPrefix, form.files.cover, true)
        : (form.existingCover || '')

      const backCoverUrl = form.files?.backCover
        ? await uploadStorageAsset('book-backcovers', pathPrefix, form.files.backCover, true)
        : ''

      const bookFilePath = form.files?.book
        ? await uploadStorageAsset('book-pdfs', pathPrefix, form.files.book, false)
        : (form.existingBookFile || '')

      const previewPath = form.files?.preview
        ? await uploadStorageAsset('book-pdfs', pathPrefix, form.files.preview, false)
        : (form.existingPreview || '')

      const copyrightsPath = form.files?.copyrights
        ? await uploadStorageAsset('book-pdfs', pathPrefix, form.files.copyrights, false)
        : (form.existingCopyrights || '')

      let scheduledAt = null
      if (form.scheduledDate) {
        const timePart = form.scheduledTime ? form.scheduledTime : '00:00'
        const parsed = new Date(`${form.scheduledDate}T${timePart}`)
        if (!Number.isNaN(parsed.getTime())) {
          scheduledAt = parsed.toISOString()
        }
      }

      const finalEdition = form.edition === 'Custom'
        ? String(form.customEdition || '').trim()
        : String(form.edition || '1').trim()
      const baseFiles = (currentBook?.files && typeof currentBook.files === 'object') ? { ...currentBook.files } : {}
      const submitVendorName = String(form.vendor || resolvedVendorName || DEFAULT_VENDOR_NAME).trim()
      const bookPayload = {
        title: form.title.trim(),
        author: (authorDisplayName || form.author || '').trim(),
        author_id: String(authorCode || author?.id || author?._id || ''),
        category: form.category || 'General',
        isbn: form.isbn.trim(),
        language: form.language,
        keywords: form.keywords.trim(),
        format: form.format,
        description: form.description.trim(),
        edition: finalEdition,
        publisher_name: submitVendorName,
        price: Number(form.price || 0),
        app_price: Number(form.appPrice || form.price || 0),
        discount: String(form.discount || ''),
        vendor: submitVendorName,
        scheduled_at: scheduledAt,
        scheduled_date: String(form.scheduledDate || ''),
        scheduled_time: String(form.scheduledTime || ''),
        is_scheduled: Boolean(form.scheduledDate),
        stock: Number(form.bookStock || 0),
        book_stock: String(form.bookStock || ''),
        image: coverUrl,
        files: {
          ...baseFiles,
          cover: coverUrl,
          ...(backCoverUrl ? { backCover: backCoverUrl } : {}),
          book: bookFilePath,
          ...(previewPath ? { preview: previewPath } : {}),
          ...(copyrightsPath ? { copyrights: copyrightsPath } : {}),
        },
      }

      if (isEdit && currentBook?.id) {
        const { data: updatedBook, error: updateError } = await supabase
          .from('books')
          .update(bookPayload)
          .eq('id', currentBook.id)
          .select()
          .single()
        if (updateError) {
          setFeedback({ type: 'error', message: updateError.message || 'Failed to update book. Please try again.' })
          return
        }
        setFeedback({ type: 'success', message: `Book "${form.title}" updated successfully!` })
        if (updatedBook) {
          setCurrentBook(updatedBook)
          setForm(mapBookToUploadForm(updatedBook, authorDisplayName, submitVendorName))
        }
        setMode('view')
      } else {
        const { error: insertError } = await supabase.from('books').insert({
          ...bookPayload,
          book_id: bookId,
          status: 'pending',
          live: false,
          approved: false,
        })
        if (insertError) {
          setFeedback({ type: 'error', message: insertError.message || 'Failed to upload book. Please try again.' })
          return
        }

        setFeedback({
          type: 'success',
          message: form.scheduledDate
            ? `Book "${form.title}" uploaded and scheduled for release on ${form.scheduledDate}!`
            : `Book "${form.title}" published successfully to the BookBazar catalog!`
        })
        setForm(createUploadForm(authorDisplayName, resolvedVendorName))
      }
    } catch (uploadErr) {
      setFeedback({ type: 'error', message: uploadErr?.message || 'Failed to upload book. Please try again.' })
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
                ? 'Inspect full manuscript details and uploaded assets'
                : isEdit
                  ? 'Update book pricing, metadata, or publication schedule'
                  : 'Publish a new manuscript or title directly to the BookBazar portal'}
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
                <span className="upload-fs-notch-label">Vendor</span>
                <input type="text" className="upload-fs-input" value={form.vendor} readOnly disabled tabIndex={-1} />
              </div>

              <div className="upload-fs-notched-field">
                <span className="upload-fs-notch-label">Author (You) *</span>
                <input
                  type="text"
                  className="upload-fs-input"
                  value={form.author}
                  readOnly
                  disabled
                  tabIndex={-1}
                  placeholder="Author name"
                />
              </div>
            </div>

            <div className="upload-fs-row-four">
              <CustomSelect
                label="Genre"
                required
                value={form.category}
                onChange={update('category')}
                options={genreOptions}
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

              <CustomSelect
                label="Languages"
                required
                searchable
                value={form.language || ''}
                onChange={update('language')}
                options={languageOptions}
                placeholder="Choose your language"
                disabled={isView}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <CustomSelect
                  label="Edition"
                  value={form.edition || '1'}
                  onChange={(value) => {
                    setForm((current) => ({
                      ...current,
                      edition: value,
                      customEdition: value === 'Custom' ? current.customEdition : '',
                    }))
                    if (feedback) setFeedback(null)
                  }}
                  options={editionOptions}
                  placeholder="Select Edition"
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
                <span className="upload-fs-notch-label">Initial Stock / Copies</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  className="upload-fs-input"
                  placeholder="100"
                  value={form.bookStock}
                  onChange={update('bookStock')}
                  disabled={isView}
                />
              </div>
            </div>

            <div className="upload-fs-notched-field">
              <span className="upload-fs-notch-label">Book Synopsis & Description</span>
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

        {/* Section 2: Uploads */}
        <section className="upload-fs-section">
          <h2 className="upload-fs-section-title">Uploads & Manuscripts</h2>

          <div className="upload-fs-uploads-grid">
            <div className="upload-fs-upload-tile" style={isView ? { cursor: 'default', opacity: 0.9 } : undefined} onClick={() => !isView && coverInputRef.current?.click()}>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={selectFile('cover')}
              />
              {coverUrl ? (
                <img src={coverUrl} alt="Cover Preview" className="upload-fs-cover-preview-img" />
              ) : (
                <div className="upload-fs-upload-icon-box">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                </div>
              )}
              <strong className="upload-fs-upload-title">Cover Image (.jpg, .png) *</strong>
              <span className="upload-fs-upload-format">Formats: JPG, PNG</span>
              <button type="button" className="upload-fs-upload-btn">
                {coverUrl ? 'Change Cover' : 'Choose Cover'}
              </button>
              {(getUploadFileName(form.files?.cover) || form.existingCover) && (
                <span className="upload-fs-upload-status">✓ Cover attached</span>
              )}
            </div>

            <div className="upload-fs-upload-tile" style={isView ? { cursor: 'default', opacity: 0.9 } : undefined} onClick={() => !isView && copyrightsInputRef.current?.click()}>
              <input
                ref={copyrightsInputRef}
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                onChange={selectFile('copyrights')}
              />
              <div className="upload-fs-upload-icon-box">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M14.83 14.83a4 4 0 1 1 0-5.66" />
                </svg>
              </div>
              <strong className="upload-fs-upload-title">Copyrights Document</strong>
              <span className="upload-fs-upload-format">Formats: JPG, PNG, PDF</span>
              <button type="button" className="upload-fs-upload-btn">
                {getUploadFileName(form.files?.copyrights) ? 'Change File' : 'Choose File'}
              </button>
              {getUploadFileName(form.files?.copyrights) && (
                <span className="upload-fs-upload-status">✓ {getUploadFileName(form.files?.copyrights)}</span>
              )}
            </div>

            <div className="upload-fs-upload-tile" style={isView ? { cursor: 'default', opacity: 0.9 } : undefined} onClick={() => !isView && previewInputRef.current?.click()}>
              <input
                ref={previewInputRef}
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                onChange={selectFile('preview')}
              />
              <div className="upload-fs-upload-icon-box">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <strong className="upload-fs-upload-title">Preview Sample Pages</strong>
              <span className="upload-fs-upload-format">Sample chapters (PDF)</span>
              <button type="button" className="upload-fs-upload-btn">
                {getUploadFileName(form.files?.preview) ? 'Change File' : 'Choose File'}
              </button>
              {getUploadFileName(form.files?.preview) && (
                <span className="upload-fs-upload-status">✓ {getUploadFileName(form.files?.preview)}</span>
              )}
            </div>

            <div className="upload-fs-upload-tile" style={isView ? { cursor: 'default', opacity: 0.9 } : undefined} onClick={() => !isView && bookFileInputRef.current?.click()}>
              <input
                ref={bookFileInputRef}
                type="file"
                accept=".pdf,.epub,application/pdf,application/epub+zip"
                onChange={selectFile('book')}
              />
              <div className="upload-fs-upload-icon-box">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </div>
              <strong className="upload-fs-upload-title">Manuscript Book file (.pdf, .epub) *</strong>
              <span className="upload-fs-upload-format">Formats: PDF, EPUB</span>
              <button type="button" className="upload-fs-upload-btn">
                {getUploadFileName(form.files?.book) ? 'Change File' : 'Choose File'}
              </button>
              {getUploadFileName(form.files?.book) && (
                <span className="upload-fs-upload-status">✓ {getUploadFileName(form.files?.book)}</span>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Schedule */}
        <section className="upload-fs-section">
          <h2 className="upload-fs-section-title">Schedule & Publishing Time</h2>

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
                className="upload-fs-input"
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
                  This book will be saved and automatically published to readers on{' '}
                  <strong>{form.scheduledDate}</strong>
                  {form.scheduledTime ? ` at ${form.scheduledTime}` : ''}.
                </span>
              </>
            ) : (
              <>
                <span className="schedule-badge immediate">⚡ Instant Publishing</span>
                <span>No schedule set. The book will be live in the reader catalog immediately upon upload.</span>
              </>
            )}
          </div>
        </section>

        <div className="bb-legal-footer-links" style={{ justifyContent: 'flex-start', marginTop: '20px' }}>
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

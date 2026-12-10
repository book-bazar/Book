import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../config/supabase'
import Icon from './components/Icon'
import { BOOKS_PAGE_CSS } from './BooksPage'
import { DISCOUNT_PAGE_CSS } from './DiscountCodesPage'
import { ScheduleTimePicker } from './components/DiscountCodeScreen'
import { getScheduledDateTime } from '../utils/scheduleDateTime'

const NOTIF_CUSTOM_CSS = `
/* ── Notification Page Additions ── */
.notif-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  display: flex;
  flex-direction: column;
  background: #fff;
  overflow: visible;
}

.notif-page > * {
  flex-shrink: 0;
}

.notif-page .books-table-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 0 32px;
}

.notif-books-table {
  width: 100%;
  min-width: 900px;
  border-collapse: collapse;
  table-layout: fixed;
}

.notif-books-table th,
.notif-books-table td {
  box-sizing: border-box;
  padding: 0 14px;
}

.notif-books-table .nc-title { width: 38%; }
.notif-books-table .nc-type { width: 15%; text-align: center; }
.notif-books-table .nc-recipient { width: 18%; }
.notif-books-table .nc-date { width: 18%; }
.notif-books-table .nc-actions { width: 80px; text-align: center; }

.notif-title {
  display: block;
  max-width: 100%;
  overflow: hidden;
  color: #1e2a24;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notif-sub {
  display: block;
  max-width: 100%;
  overflow: hidden;
  color: #8c9b93;
  font-size: 11px;
  margin-top: 2px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notif-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.3px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notif-date {
  display: block;
  color: #1e2a24;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.notif-time {
  display: block;
  color: #8c9b93;
  font-size: 11px;
  margin-top: 2px;
  white-space: nowrap;
}

.notif-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.notif-resend-btn {
  height: 30px;
  margin: 0;
  padding: 0 12px;
  border: 1px solid #d4dfd8;
  border-radius: 6px;
  color: #36443c;
  background: #fff;
  font: 600 11px var(--dashboard-font);
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.notif-resend-btn:hover {
  border-color: #54ae44;
  color: #54ae44;
  background: #f0fdf4;
}

.notif-del-btn {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  margin: 0;
  padding: 0;
  border: 1px solid #fed7d7;
  border-radius: 6px;
  color: #dc2626;
  background: #fff;
  cursor: pointer;
  transition: all 0.15s ease;
}

.notif-del-btn:hover {
  background: #fef2f2;
  border-color: #ef4444;
  color: #b91c1c;
}

.notif-recipient-select {
  height: 36px;
  padding: 0 12px;
  border: 1px solid #dfe8ee;
  border-radius: 8px;
  outline: none;
  font: 500 12px var(--dashboard-font);
  color: #475569;
  background: #fff;
  cursor: pointer;
  transition: border-color 0.16s ease;
}

.notif-recipient-select:focus,
.notif-recipient-select:hover {
  border-color: #54ae44;
}

/* Custom Recipient Select styling */
.discount-fs-dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: 100%;
  background: #ffffff;
  border: 1.5px solid #d5ebd3;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(24, 38, 28, 0.12);
  z-index: 100;
  padding: 8px;
  box-sizing: border-box;
}

.discount-fs-dropdown-item {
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

.discount-fs-dropdown-item:hover {
  background: #f0fdf4 !important;
  color: #54ae44 !important;
}

.discount-fs-dropdown-item.selected {
  background: #54ae44 !important;
  color: #ffffff !important;
  font-weight: 600;
}

.discount-fs-dropdown-item.selected:hover {
  background: #469938 !important;
  color: #ffffff !important;
}

.discount-fs-dropdown-item .item-check {
  font-size: 14px;
  font-weight: 700;
  color: #ffffff;
}

.discount-fs-dropdown-group {
  margin: 2px 0;
}

.discount-fs-dropdown-subitems {
  margin: 3px 0 6px 18px;
  padding-left: 10px;
  border-left: 2px solid #86efac;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.discount-fs-dropdown-subitem {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
  transition: all 0.15s ease;
}

.discount-fs-dropdown-subitem:hover {
  background: #f0fdf4 !important;
  color: #54ae44 !important;
}

.discount-fs-dropdown-subitem.selected {
  background: #f0fdf4 !important;
  color: #15803d !important;
  font-weight: 600;
}

.subitem-bullet {
  color: #54ae44;
  font-size: 13px;
  line-height: 1;
}

/* ── Form View Specifics ── */
.notif-fs-textarea {
  min-height: 140px;
  padding: 14px 16px;
  font-family: inherit;
  resize: vertical;
  line-height: 1.5;
}

.notif-preview-box {
  background: #f8fafc;
  border: 1.5px solid #e2e8f0;
  border-radius: 14px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.notif-preview-device {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
}

.notif-preview-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.notif-preview-app {
  display: flex;
  align-items: center;
  gap: 8px;
}

.notif-preview-icon {
  width: 22px;
  height: 22px;
  background: #54ae44;
  color: #fff;
  border-radius: 6px;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 700;
}

.notif-preview-app-name {
  font-size: 12px;
  font-weight: 700;
  color: #1e293b;
}

.notif-preview-time {
  font-size: 11px;
  color: #94a3b8;
}

.notif-preview-content strong {
  display: block;
  font-size: 14px;
  color: #0f172a;
  font-weight: 600;
  margin-bottom: 4px;
}

.notif-preview-content p {
  margin: 0;
  font-size: 13px;
  color: #475569;
  line-height: 1.45;
}

.notif-preview-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid #f1f5f9;
  font-size: 11px;
  color: #64748b;
}

.notif-image-dropzone {
  min-height: 180px !important;
  max-height: 220px;
}

.notif-preview-image-wrap {
  margin: 10px 0;
  border-radius: 8px;
  overflow: hidden;
  max-height: 140px;
  border: 1px solid #e2e8f0;
}

.notif-preview-image {
  width: 100%;
  height: 130px;
  object-fit: cover;
  display: block;
}

.notif-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.notif-table-thumb {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}
`

function NotificationViewModal({ notification, onClose }) {
  if (!notification) return null
  const rows = [
    ['Title', notification.title || '—'],
    ['Recipient', notification.recipient || '—'],
    ...(notification.type ? [['Type', notification.type]] : []),
    ['Date & Time', `${notification.date || ''} ${notification.time || ''}`.trim() || '—'],
    ...(notification.scheduledDate ? [['Scheduled For', `${notification.scheduledDate} ${notification.scheduledTime || ''}`.trim()]] : []),
    ['Message', notification.message || notification.subtitle || '—'],
  ]

  return createPortal(
    <div className="bmodal-overlay" onClick={onClose}>
      <div className="bmodal" onClick={(e) => e.stopPropagation()}>
        <div className="bmodal-header">
          <h2>Notification Details</h2>
          <button type="button" className="bmodal-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="bmodal-body">
          {notification.image && (
            <div style={{ marginBottom: '16px', borderRadius: '10px', overflow: 'hidden', maxHeight: '180px', border: '1px solid #e2e8f0' }}>
              <img src={notification.image} alt={notification.title} style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', display: 'block' }} />
            </div>
          )}
          <div className="bmodal-grid">
            {rows.map(([label, val]) => (
              <div key={label} className="bmodal-row" style={label === 'Message' ? { gridColumn: '1 / -1' } : {}}>
                <span className="bmodal-label">{label}</span>
                <span className="bmodal-value" style={label === 'Message' ? { whiteSpace: 'pre-wrap', lineHeight: 1.5 } : {}}>
                  {val}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="bmodal-footer">
          <button type="button" className="bmodal-btn-close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

function NotificationActionMenu({ notification, onResend, onDelete, onView }) {
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  const open = () => {
    const rect = btnRef.current.getBoundingClientRect()
    const menuWidth = 124
    const left = Math.min(
      window.innerWidth - menuWidth - 12,
      Math.max(12, rect.left + (rect.width / 2) - (menuWidth / 2))
    )
    setPos({ top: rect.bottom + 6, left })
    setIsOpen((o) => !o)
  }

  useEffect(() => {
    if (!isOpen) return
    const close = (e) => {
      if (!btnRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [isOpen])

  return (
    <div className="books-action-cell">
      <button
        ref={btnRef}
        type="button"
        className={`books-more-btn ${isOpen ? 'active' : ''}`}
        onClick={open}
        aria-label="Notification actions"
      >
        ⋮
      </button>
      {isOpen && createPortal(
        <div
          ref={menuRef}
          className="books-action-menu"
          style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999, width: 124 }}
        >
          {onView && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false)
                onView(notification)
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              View
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              onResend(notification)
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
            Resend
          </button>
          <button
            type="button"
            className="books-action-delete"
            onClick={() => {
              setIsOpen(false)
              onDelete(notification.id)
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
            Delete
          </button>
        </div>,
        document.body
      )}
    </div>
  )
}

const getRecipientLabel = (val) => {
  if (val === 'Subscribers' || val === 'Customer (Subscribers)') return 'Customer (Subscribers)'
  if (val === 'Customer' || val === 'All Customers') return 'Customer'
  if (val === 'Author') return 'Author'
  if (val === 'Vendor') return 'Vendor'
  if (val === 'All') return 'All'
  return val || 'All'
}

function RecipientSelect({ value, onChange }) {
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

  const isCustomerSelected = value === 'Customer' || value === 'All Customers'
  const isSubscribersSelected = value === 'Subscribers' || value === 'Customer (Subscribers)'

  return (
    <div className="discount-fs-notched-field" ref={containerRef}>
      <span className="discount-fs-notch-label">- Recipient(s) * -</span>
      <div
        className={`discount-fs-select-trigger ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setIsOpen((prev) => !prev)
          } else if (e.key === 'Escape') {
            setIsOpen(false)
          }
        }}
      >
        <span className="selected-text" style={{ fontWeight: 500, color: '#1e293b' }}>
          {getRecipientLabel(value)}
        </span>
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
        <div className="discount-fs-dropdown-menu" style={{ zIndex: 100 }}>
          {/* 1. All */}
          <div
            className={`discount-fs-dropdown-item ${value === 'All' ? 'selected' : ''}`}
            onClick={() => {
              onChange('All')
              setIsOpen(false)
            }}
          >
            <span>All</span>
            {value === 'All' && <span className="item-check">✓</span>}
          </div>

          {/* 2. Customer (Subscribers nested inside) */}
          <div className="discount-fs-dropdown-group">
            <div
              className={`discount-fs-dropdown-item ${isCustomerSelected ? 'selected' : ''}`}
              onClick={() => {
                onChange('Customer')
                setIsOpen(false)
              }}
              style={{ fontWeight: 600 }}
              title="Target Customers"
            >
              <span>Customer</span>
              {isCustomerSelected && <span className="item-check">✓</span>}
            </div>

            <div className="discount-fs-dropdown-subitems">
              <div
                className={`discount-fs-dropdown-subitem ${isCustomerSelected ? 'selected' : ''}`}
                onClick={() => {
                  onChange('Customer')
                  setIsOpen(false)
                }}
              >
                <span className="subitem-bullet">↳</span>
                <span>All Customers</span>
                {isCustomerSelected && <span className="item-check" style={{ color: '#54ae44', fontWeight: 700, marginLeft: 'auto' }}>✓</span>}
              </div>

              <div
                className={`discount-fs-dropdown-subitem ${isSubscribersSelected ? 'selected' : ''}`}
                onClick={() => {
                  onChange('Subscribers')
                  setIsOpen(false)
                }}
              >
                <span className="subitem-bullet">↳</span>
                <span>Subscribers</span>
                {isSubscribersSelected && <span className="item-check" style={{ color: '#54ae44', fontWeight: 700, marginLeft: 'auto' }}>✓</span>}
              </div>
            </div>
          </div>

          {/* 3. Author */}
          <div
            className={`discount-fs-dropdown-item ${value === 'Author' ? 'selected' : ''}`}
            onClick={() => {
              onChange('Author')
              setIsOpen(false)
            }}
          >
            <span>Author</span>
            {value === 'Author' && <span className="item-check">✓</span>}
          </div>

          {/* 4. Vendor */}
          <div
            className={`discount-fs-dropdown-item ${value === 'Vendor' ? 'selected' : ''}`}
            onClick={() => {
              onChange('Vendor')
              setIsOpen(false)
            }}
          >
            <span>Vendor</span>
            {value === 'Vendor' && <span className="item-check">✓</span>}
          </div>
        </div>
      )}
    </div>
  )
}

export default function NotificationPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('All')
  const [recipientFilter, setRecipientFilter] = useState('All')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [viewNotification, setViewNotification] = useState(null)

  const [creating, setCreating] = useState(false)
  const [sending, setSending] = useState(false)
  const [draft, setDraft] = useState({
    title: '',
    message: '',
    recipient: 'All',
    type: 'Store Alert',
    image: '',
    scheduledDate: '',
    scheduledTime: '',
  })
  const [draftError, setDraftError] = useState('')
  const fileInputRef = useRef(null)

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      setDraft((current) => ({ ...current, image: e.target?.result || '' }))
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveImage = (e) => {
    if (e) e.stopPropagation()
    setDraft((current) => ({ ...current, image: '' }))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) {
        throw new Error(error.message || 'Failed to load notifications')
      }
      setNotifications((data || []).map(n => {
        const scheduledAt = n.scheduled_at
        const sentAt = n.sent_at
        return {
          ...n,
          id: n.id,
          subtitle: n.message || '',
          image: n.image || n.image_url || '',
          scheduledAt,
          sentAt,
          isScheduled: n.is_scheduled,
          date: n.status === 'scheduled' && scheduledAt
            ? `Scheduled: ${new Date(scheduledAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}`
            : sentAt ? new Date(sentAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : '—',
          time: n.status === 'scheduled' && scheduledAt
            ? new Date(scheduledAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
            : sentAt ? new Date(sentAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—',
        }
      }))
    } catch (requestError) {
      setNotifications([])
      setFetchError(requestError.message || 'Failed to load notifications')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchNotifications, 0)
    return () => window.clearTimeout(timer)
  }, [fetchNotifications])

  const typeColors = {
    'Store Alert':  { bg: '#ede9fe', color: '#7c3aed' },
    'Promo':        { bg: '#fef3c7', color: '#d97706' },
    'Order Update': { bg: '#dbeafe', color: '#2563eb' },
    'Out of Stock': { bg: '#dcfce7', color: '#15803d' },
  }

  const counts = {
    total:       notifications.length,
    storeAlert:  notifications.filter(n => n.type === 'Store Alert').length,
    promo:       notifications.filter(n => n.type === 'Promo').length,
    orderUpdate: notifications.filter(n => n.type === 'Order Update').length,
    outOfStock:  notifications.filter(n => n.type === 'Out of Stock').length,
  }

  const filtered = notifications.filter(n => {
    const matchTab = tab === 'All' || n.type === tab
    const matchRecipient =
      recipientFilter === 'All'
        ? true
        : recipientFilter === 'Customer'
          ? (n.recipient === 'Customer' || n.recipient === 'All Customers' || n.recipient === 'Active Customers' || n.recipient === 'Inactive Customers')
          : recipientFilter === 'Subscribers'
            ? (n.recipient === 'Subscribers' || n.recipient === 'Customer (Subscribers)')
            : n.recipient === recipientFilter
    const matchQuery = [n.title, n.subtitle || n.message, n.recipient]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(query.toLowerCase())
    return matchTab && matchRecipient && matchQuery
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)

  const remove = async (id) => {
    setFetchError('')
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', id)
      if (error) {
        throw new Error(error.message || 'Failed to delete notification')
      }
      setNotifications(prev => prev.filter(n => n.id !== id))
    } catch (requestError) {
      setFetchError(requestError.message || 'Failed to delete notification')
    }
  }

  const updateDraft = (field) => (event) => {
    setDraft(current => ({ ...current, [field]: event.target.value }))
    setDraftError('')
  }

  const closeCreate = () => {
    setCreating(false)
    setDraft({
      title: '',
      message: '',
      recipient: 'All',
      type: 'Store Alert',
      image: '',
      scheduledDate: '',
      scheduledTime: '',
    })
    if (fileInputRef.current) fileInputRef.current.value = ''
    setDraftError('')
  }

  const handleResend = (n) => {
    setDraft({
      title: n.title,
      message: n.subtitle || n.message,
      recipient: n.recipient || 'All',
      type: n.type || 'Store Alert',
      image: n.image || n.imageUrl || '',
      scheduledDate: n.scheduledDate || '',
      scheduledTime: n.scheduledTime || '',
    })
    setCreating(true)
  }

  const sendNotification = async (event) => {
    if (event) event.preventDefault()
    if (!draft.title.trim() || !draft.message.trim()) {
      setDraftError('Please enter both title and message.')
      return
    }

    const isScheduled = Boolean(draft.scheduledDate)
    const scheduledAt = isScheduled ? getScheduledDateTime(draft.scheduledDate, draft.scheduledTime) : null
    if (isScheduled && !scheduledAt) {
      setDraftError('Please choose a valid scheduled date and time.')
      return
    }
    if (scheduledAt && scheduledAt <= new Date()) {
      setDraftError('Scheduled date and time must be in the future.')
      return
    }

    const payload = {
      ...draft,
      scheduledAt: scheduledAt?.toISOString() || null,
      isScheduled,
      status: isScheduled ? 'scheduled' : 'sent',
    }

    try {
      setSending(true)
      setDraftError('')
      let sentBy = 'Admin'
      try {
        const stored = JSON.parse(localStorage.getItem('adminUser') || '{}')
        if (stored?.name) sentBy = stored.name
      } catch {}
      const { error } = await supabase
        .from('notifications')
        .insert({
          title: draft.title.trim(),
          message: draft.message.trim(),
          type: draft.type || 'Store Alert',
          recipient: draft.recipient || 'All Customers',
          image: draft.image || '',
          image_url: draft.image || '',
          sent_by: sentBy,
          delivery_status: isScheduled ? 'scheduled' : 'sent',
          status: isScheduled ? 'scheduled' : 'sent',
          is_scheduled: isScheduled,
          scheduled_at: scheduledAt?.toISOString() || null,
          sent_at: isScheduled ? null : new Date().toISOString(),
          scheduled_date: draft.scheduledDate || '',
          scheduled_time: draft.scheduledTime || '',
        })
      if (!error) {
        closeCreate()
        fetchNotifications()
      } else {
        setDraftError(error.message || 'Unable to save the notification. Please try again.')
      }
    } catch (requestError) {
      setDraftError(`Unable to connect to Supabase. ${requestError.message || 'Please try again.'}`)
    } finally {
      setSending(false)
    }
  }

  // ── Form Screen (matches DiscountCodeScreen design) ──
  if (creating) {
    return (
      <div className="discount-fs-root">
        <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS + '\n' + NOTIF_CUSTOM_CSS }} />

        {/* Top Header Bar */}
        <header className="discount-fs-header">
          <div className="discount-fs-header-left">
            <button
              type="button"
              className="discount-fs-back-btn"
              onClick={closeCreate}
              title="Back to Notifications"
              aria-label="Back to Notifications"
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
              <h1 className="discount-fs-title">Notification</h1>
              <span className="discount-fs-subtitle">Create and send a new notification.</span>
            </div>
          </div>

          <div className="discount-fs-header-actions">
            <button
              type="button"
              className="discount-fs-cancel-btn"
              onClick={closeCreate}
              disabled={sending}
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
              onClick={sendNotification}
              disabled={sending}
            >
              {sending
                ? (draft.scheduledDate ? 'Scheduling…' : 'Sending…')
                : (draft.scheduledDate ? '📅 Schedule Notification' : 'Send Notification')}
            </button>
          </div>
        </header>

        {/* Form Body: Two Columns like Discount screen */}
        <div className="discount-fs-body">
          {/* Left Column: Form Fields */}
          <section className="discount-fs-col-left">
            <h2 className="discount-fs-section-title">General Information</h2>

            <div className="discount-fs-form-grid">
              {/* Row 1: Title */}
              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- Title * -</span>
                <input
                  type="text"
                  className="discount-fs-input"
                  placeholder="e.g. Order Shipped"
                  value={draft.title}
                  onChange={updateDraft('title')}
                  autoFocus
                />
              </div>

              {/* Row 2: Recipient(s) */}
              <RecipientSelect
                value={draft.recipient}
                onChange={(val) => {
                  setDraft((prev) => ({ ...prev, recipient: val }))
                  setDraftError('')
                }}
              />

              {/* Row 3: Message */}
              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- Message * -</span>
                <textarea
                  className="discount-fs-input notif-fs-textarea"
                  placeholder="Write your message here..."
                  value={draft.message}
                  onChange={updateDraft('message')}
                />
              </div>
            </div>

            {draftError && (
              <div className="discount-fs-error-box" role="alert" style={{ marginTop: '20px' }}>
                {draftError}
              </div>
            )}
          </section>

          {/* Right Column: Add Image & Live Notification Preview */}
          <section className="discount-fs-col-right">
            <h2 className="discount-fs-section-title">Add Image</h2>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleImageSelect}
            />

            <div
              className={`discount-fs-banner-dropzone notif-image-dropzone ${draft.image ? 'has-image' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') fileInputRef.current?.click() }}
            >
              {draft.image ? (
                <div className="discount-fs-banner-preview-wrap">
                  <img
                    src={draft.image}
                    alt="Notification Image Preview"
                    className="discount-fs-banner-preview-img"
                  />
                  <div className="discount-fs-banner-overlay">
                    <span>Change Image</span>
                    <button
                      type="button"
                      className="discount-fs-banner-remove-btn"
                      onClick={handleRemoveImage}
                      title="Remove Image"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ) : (
                <div className="discount-fs-banner-empty">
                  <div className="discount-fs-camera-icon-wrap">
                    <svg width="42" height="42" viewBox="0 0 48 48" fill="none">
                      <rect x="6" y="14" width="36" height="26" rx="6" fill="#8892a4" />
                      <path d="M16 14L18.5 9.5C19 8.6 19.9 8 21 8H27C28.1 8 29 8.6 29.5 9.5L32 14H16Z" fill="#6f798c" />
                      <circle cx="24" cy="27" r="8" fill="#e9edf2" stroke="#4f596b" strokeWidth="2" />
                      <circle cx="24" cy="27" r="4.5" fill="#2d3545" />
                      <circle cx="26" cy="25" r="1.5" fill="#ffffff" />
                      <path d="M38 5L39.5 8.5L43 10L39.5 11.5L38 15L36.5 11.5L33 10L36.5 8.5L38 5Z" fill="#54ae44" />
                    </svg>
                  </div>
                  <strong className="discount-fs-upload-prompt">Click to upload</strong>
                  <span className="discount-fs-upload-hint">or drag and drop image</span>
                </div>
              )}
            </div>

            <h2 className="discount-fs-section-title" style={{ marginTop: '24px' }}>Notification Preview</h2>

            <div className="notif-preview-box">
              <div className="notif-preview-device">
                <div className="notif-preview-top">
                  <div className="notif-preview-app">
                    <div className="notif-preview-icon">BB</div>
                    <span className="notif-preview-app-name">BookBazar</span>
                  </div>
                  <span className="notif-preview-time">
                    {draft.scheduledDate ? 'scheduled' : 'now'}
                  </span>
                </div>

                <div className="notif-preview-content">
                  <strong>{draft.title || 'Notification Title'}</strong>
                  <p>{draft.message || 'Write your message to see a live preview of how it appears on customer devices...'}</p>
                </div>

                {draft.image && (
                  <div className="notif-preview-image-wrap">
                    <img src={draft.image} alt="Preview Attachment" className="notif-preview-image" />
                  </div>
                )}

                <div className="notif-preview-meta">
                  <span className="notif-chip" style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', fontWeight: 600 }}>
                    Target: {getRecipientLabel(draft.recipient)}
                  </span>
                </div>

                {draft.scheduledDate && (
                  <div style={{
                    marginTop: '10px',
                    padding: '8px 12px',
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '8px',
                    fontSize: '11.5px',
                    color: '#15803d',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: 600
                  }}>
                    <span>📅</span>
                    <span>Delivers on {draft.scheduledDate}{draft.scheduledTime ? ` at ${draft.scheduledTime}` : ''}</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Full-Width Section: Schedule (matches DiscountCodeScreen design) */}
          <section className="discount-fs-schedule-section">
            <h2 className="discount-fs-section-title">Schedule</h2>
            <span className="discount-fs-section-desc">
              Set date and time to schedule the notification. While scheduled, the notification will be saved and will automatically be delivered to customers at the scheduled time.
            </span>

            <div className="discount-fs-schedule-grid">
              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- Time -</span>
                <ScheduleTimePicker
                  value={draft.scheduledTime}
                  onChange={(val) => setDraft((prev) => ({ ...prev, scheduledTime: val }))}
                />
              </div>

              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- Date -</span>
                <input
                  type="date"
                  className="discount-fs-input discount-fs-date-input"
                  value={draft.scheduledDate}
                  onChange={(e) => setDraft((prev) => ({ ...prev, scheduledDate: e.target.value }))}
                />
              </div>

              {draft.scheduledDate && (
                <button
                  type="button"
                  className="discount-fs-clear-schedule-btn"
                  onClick={() => setDraft((prev) => ({ ...prev, scheduledDate: '', scheduledTime: '' }))}
                >
                  Clear Schedule (Send Now)
                </button>
              )}
            </div>

            <div className={`discount-fs-schedule-banner ${draft.scheduledDate ? 'scheduled' : 'immediate'}`}>
              {draft.scheduledDate ? (
                <>
                  <span className="schedule-badge">📅 Scheduled</span>
                  <span>
                    This notification will be saved and automatically delivered to target customers on{' '}
                    <strong>{draft.scheduledDate}</strong>
                    {draft.scheduledTime ? ` at ${draft.scheduledTime}` : ''}.
                  </span>
                </>
              ) : (
                <>
                  <span className="schedule-badge immediate">⚡ Instant Delivery</span>
                  <span>No schedule set. The notification will be sent immediately upon clicking Send Notification.</span>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    )
  }

  // ── Main List View (matches Discount screen) ──
  return (
    <section className="books-page discount-page notif-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS + '\n' + NOTIF_CUSTOM_CSS }} />
      {viewNotification && <NotificationViewModal notification={viewNotification} onClose={() => setViewNotification(null)} />}

      {/* Header */}
      <div className="books-header">
        <div className="books-title">
          <h1>Notification</h1>
          <p>Send, track and manage notifications to customers.</p>
        </div>

        <div className="books-stat-cards">
          <div
            className="books-stat-card total"
            onClick={() => { setTab('All'); setCurrentPage(1) }}
            title="Total Notifications"
          >
            <div className="books-stat-icon total">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Total Notifications</span>
              <strong className="books-stat-val">{counts.total}</strong>
            </div>
          </div>

          <div
            className="books-stat-card active"
            onClick={() => { setTab('Store Alert'); setCurrentPage(1) }}
            title="Store Alerts"
          >
            <div className="books-stat-icon active">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Store Alert</span>
              <strong className="books-stat-val">{counts.storeAlert}</strong>
            </div>
          </div>

          <div
            className="books-stat-card pending"
            onClick={() => { setTab('Promo'); setCurrentPage(1) }}
            title="Promo Notifications"
          >
            <div className="books-stat-icon pending">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                <line x1="7" y1="7" x2="7.01" y2="7" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Promo</span>
              <strong className="books-stat-val">{counts.promo}</strong>
            </div>
          </div>

          <div
            className="books-stat-card total"
            onClick={() => { setTab('Order Update'); setCurrentPage(1) }}
            title="Order Updates"
          >
            <div className="books-stat-icon total">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="3" width="15" height="13" />
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                <circle cx="5.5" cy="18.5" r="2.5" />
                <circle cx="18.5" cy="18.5" r="2.5" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Order Update</span>
              <strong className="books-stat-val">{counts.orderUpdate}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs & Search Action Row */}
      {fetchError && <div className="books-load-error" role="alert">{fetchError}</div>}

      <div className="books-tabs-row">
        <div className="books-tabs">
          <button type="button" className={tab === 'All' ? 'active' : ''} onClick={() => { setTab('All'); setCurrentPage(1) }}>
            All <span className={`books-tab-count ${tab === 'All' ? 'active-count' : ''}`}>{counts.total}</span>
          </button>
          <button type="button" className={tab === 'Store Alert' ? 'active' : ''} onClick={() => { setTab('Store Alert'); setCurrentPage(1) }}>
            Store Alert <span className={`books-tab-count ${tab === 'Store Alert' ? 'active-count' : ''}`}>{counts.storeAlert}</span>
          </button>
          <button type="button" className={tab === 'Promo' ? 'active' : ''} onClick={() => { setTab('Promo'); setCurrentPage(1) }}>
            Promo <span className={`books-tab-count ${tab === 'Promo' ? 'active-count' : ''}`}>{counts.promo}</span>
          </button>
          <button type="button" className={tab === 'Order Update' ? 'active' : ''} onClick={() => { setTab('Order Update'); setCurrentPage(1) }}>
            Order Update <span className={`books-tab-count ${tab === 'Order Update' ? 'active-count' : ''}`}>{counts.orderUpdate}</span>
          </button>
          <button type="button" className={tab === 'Out of Stock' ? 'active' : ''} onClick={() => { setTab('Out of Stock'); setCurrentPage(1) }}>
            Out of Stock <span className={`books-tab-count ${tab === 'Out of Stock' ? 'active-count' : ''}`}>{counts.outOfStock}</span>
          </button>
        </div>

        <div className="discount-tabs-actions">
          <select
            value={recipientFilter}
            onChange={(e) => { setRecipientFilter(e.target.value); setCurrentPage(1) }}
            className="notif-recipient-select"
            title="Filter by recipient"
          >
            <option value="All">All Recipients</option>
            <option value="Customer">Customer</option>
            <option value="Subscribers">Customer (Subscribers)</option>
            <option value="Author">Author</option>
            <option value="Vendor">Vendor</option>
          </select>

          <label className="books-search">
            <Icon name="search" />
            <input value={query} onChange={e => { setQuery(e.target.value); setCurrentPage(1) }} placeholder="Search notifications..." />
          </label>

          <button type="button" className="discount-add-btn notif-new-btn" onClick={() => setCreating(true)}>
            + New Notification
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="books-table-wrap">
        <div className="books-table-scroll">
          <table className="books-table notif-books-table">
            <colgroup>
              <col className="nc-title" />
              <col className="nc-type" />
              <col className="nc-recipient" />
              <col className="nc-date" />
              <col className="nc-actions" />
            </colgroup>
            <thead>
              <tr>
                <th className="nc-title">TITLE</th>
                <th className="nc-type">TYPE</th>
                <th className="nc-recipient">RECIPIENT</th>
                <th className="nc-date">DATE &amp; TIME</th>
                <th className="nc-actions">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="books-empty">Loading notifications…</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={5} className="books-empty">No notifications found.</td></tr>
              ) : paginated.map(n => {
                const chip = typeColors[n.type] || { bg: '#f0f4f2', color: '#4a5850' }
                return (
                  <tr key={n.id}>
                    <td className="nc-title">
                      <div className="notif-title-row">
                        {n.image && (
                          <img src={n.image} alt={n.title} className="notif-table-thumb" />
                        )}
                        <div>
                          <strong className="notif-title">{n.title}</strong>
                          <span className="notif-sub">{n.subtitle || n.message}</span>
                        </div>
                      </div>
                    </td>
                    <td className="nc-type">
                      <span className="notif-chip" style={{ background: chip.bg, color: chip.color }}>
                        {n.type}
                      </span>
                    </td>
                    <td className="nc-recipient">{n.recipient}</td>
                    <td className="nc-date">
                      <span className="notif-date">{n.date}</span>
                      <small className="notif-time">{n.time}</small>
                    </td>
                    <td className="nc-actions">
                      <NotificationActionMenu
                        notification={n}
                        onView={setViewNotification}
                        onResend={handleResend}
                        onDelete={remove}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer / Pagination */}
      <div className="books-footer">
        <span className="books-showing">
          Showing {filtered.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to {Math.min(safeCurrentPage * pageSize, filtered.length)} of {filtered.length} entries
        </span>
        <div className="books-pagination">
          <span className="books-page-size-label">Show</span>
          <select className="books-page-size" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setCurrentPage(1) }}>
            {[5, 10, 20].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
          <span className="books-page-size-label">entries</span>
          <button className="books-pg-btn" type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>‹</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <button key={p} type="button" className={`books-pg-btn ${p === safeCurrentPage ? 'current' : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
          ))}
          <button className="books-pg-btn books-pg-next" type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>Next ›</button>
        </div>
      </div>
    </section>
  )
}

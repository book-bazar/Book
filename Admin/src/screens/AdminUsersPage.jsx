import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { API_BASE_URL, adminModuleOptions, isPrimaryAdmin } from '../constants'
import { supabase } from '../config/supabase'
import Icon from './components/Icon'
import { avatarColor, getInitials } from './CustomersPage'
import { BOOKS_PAGE_CSS } from './BooksPage'
import { DISCOUNT_PAGE_CSS } from './DiscountCodesPage'

const ADMIN_USERS_PAGE_CSS = `
/* ── Admin Users Page & Table ── */
.admin-users-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  display: flex;
  flex-direction: column;
  background: #fff;
  overflow: visible;
}

.admin-users-page > * {
  flex-shrink: 0;
}

.admin-users-page .books-table-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 0 32px;
}

.admin-tabs-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.admin-add-btn {
  height: 36px;
  margin: 0;
  padding: 0 18px;
  border-radius: 8px;
  background: #54ae44;
  color: #fff;
  font: 700 13px var(--dashboard-font);
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  justify-content: center;
  cursor: pointer;
  border: none;
  box-shadow: 0 2px 8px rgba(84, 174, 68, 0.25);
  transition: all 0.18s ease;
}

.admin-add-btn:hover {
  background: #469938;
  box-shadow: 0 4px 14px rgba(84, 174, 68, 0.35);
}

.admin-books-table {
  width: 100%;
  min-width: 1060px;
  border-collapse: collapse;
  table-layout: fixed;
}

.admin-books-table th {
  box-sizing: border-box;
  padding: 12px 14px;
  color: #64748b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  border-bottom: 1.5px solid #eef2f0;
  background: #ffffff;
  text-align: left;
}

.admin-books-table td {
  box-sizing: border-box;
  padding: 14px 14px;
  vertical-align: middle;
  border-bottom: 1px solid #f1f5f3;
}

.admin-books-table tbody tr {
  transition: background 0.14s ease;
}

.admin-books-table tbody tr:hover {
  background: #fbfdfc;
}

.admin-books-table .au-col-admin { width: 250px; }
.admin-books-table .au-col-contact { width: 220px; }
.admin-books-table .au-col-role { width: 110px; text-align: center; }
.admin-books-table .au-col-modules { width: 290px; }
.admin-books-table .au-col-status { width: 110px; text-align: center; }
.admin-books-table .au-col-actions { width: 75px; text-align: center; }

.admin-books-table th.au-col-role,
.admin-books-table td.au-col-role,
.admin-books-table th.au-col-status,
.admin-books-table td.au-col-status,
.admin-books-table th.au-col-actions,
.admin-books-table td.au-col-actions {
  text-align: center;
}

/* ── Identity Column ── */
.au-identity {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.au-avatar {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.5px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.au-avatar-img {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  border: 1.5px solid #d5e6d8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.au-name-wrap {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.au-name-wrap strong {
  color: #1e293b;
  font-size: 13.5px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.3;
}

.au-name-wrap small {
  color: #94a3b8;
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ── Contact Column ── */
.au-contact-wrap {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.au-email {
  color: #24332a;
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.au-phone {
  color: #7b8e83;
  font-size: 11.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ── Role Badge ── */
.au-role-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.2px;
  text-transform: capitalize;
  white-space: nowrap;
}

.au-role-badge.super {
  background: #f3e8ff;
  color: #7e22ce;
  border: 1px solid #e9d5ff;
}

.au-role-badge.admin {
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}

/* ── Modules Column ── */
.au-modules-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.au-all-modules-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 14px;
  background: #edf8eb;
  color: #2e7d32;
  font-size: 11.5px;
  font-weight: 700;
  border: 1px solid #cce8c8;
  white-space: nowrap;
}

.au-modules-count-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 10px;
  background: #f1f5f9;
  color: #475569;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
  white-space: nowrap;
}

.au-modules-chips {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
}

.au-mod-chip {
  padding: 2.5px 8px;
  border-radius: 6px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #334155;
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
}

.au-mod-chip.more {
  background: #edf8ee;
  color: #38842c;
  font-weight: 700;
  border-color: #d5ebd3;
  cursor: help;
}

/* ── Status Pill ── */
.au-status-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 74px;
  height: 25px;
  padding: 0 10px;
  border-radius: 13px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.au-status-pill.active {
  color: #1e7025;
  background: #edf8eb;
  border: 1px solid #cbe9c5;
}

.au-status-pill.blocked {
  color: #c0392b;
  background: #fcebea;
  border: 1px solid #fad2cf;
}

.au-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.au-status-pill.active .au-status-dot {
  background: #38842c;
}

.au-status-pill.blocked .au-status-dot {
  background: #c0392b;
}

/* ── Admin User Form Screen (Discount Style) ── */
.admin-user-fs-root {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  background: #ffffff !important;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  padding: 24px 40px 48px;
  box-sizing: border-box;
  z-index: 20;
}

.admin-user-fs-body {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 40px;
  padding-top: 28px;
  align-items: start;
}

.admin-fs-col-left {
  display: flex;
  flex-direction: column;
}

.admin-fs-col-right {
  display: flex;
  flex-direction: column;
}

/* Profile Picture Upload Card */
.admin-fs-avatar-section {
  display: flex;
  align-items: center;
  padding: 16px 20px;
  background: #f8fafc;
  border: 1.5px dashed #cbd5e1;
  border-radius: 12px;
  margin-bottom: 24px;
  transition: all 0.16s ease;
}

.admin-fs-avatar-section:hover {
  border-color: #54ae44;
  background: #f0fdf4;
}

.admin-fs-avatar-preview-wrap {
  display: flex;
  align-items: center;
  gap: 18px;
  width: 100%;
}

.admin-fs-avatar-img-container {
  position: relative;
  width: 72px;
  height: 72px;
  flex-shrink: 0;
}

.admin-fs-avatar-img {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  object-fit: cover;
  border: 2.5px solid #54ae44;
  box-shadow: 0 2px 8px rgba(84, 174, 68, 0.2);
}

.admin-fs-avatar-remove-btn {
  position: absolute;
  top: -4px;
  right: -4px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #ef4444;
  color: #fff;
  border: 2px solid #fff;
  font-size: 14px;
  font-weight: 700;
  display: grid;
  place-items: center;
  cursor: pointer;
  line-height: 1;
  padding: 0;
  transition: transform 0.15s ease;
}

.admin-fs-avatar-remove-btn:hover {
  transform: scale(1.1);
  background: #dc2626;
}

.admin-fs-avatar-placeholder {
  position: relative;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
  border: 2px solid #e2e8f0;
  transition: border-color 0.15s ease;
}

.admin-fs-avatar-placeholder:hover {
  border-color: #54ae44;
}

.admin-fs-avatar-initials {
  font-size: 22px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.5px;
}

.admin-fs-avatar-camera-badge {
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #54ae44;
  color: #ffffff;
  border: 2px solid #ffffff;
  display: grid;
  place-items: center;
  box-shadow: 0 1px 4px rgba(0,0,0,0.15);
}

.admin-fs-avatar-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.admin-fs-avatar-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.admin-fs-upload-btn {
  height: 34px;
  padding: 0 14px;
  border-radius: 6px;
  border: 1.5px solid #d0dcd4;
  background: #ffffff;
  color: #27362e;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.admin-fs-upload-btn:hover {
  border-color: #54ae44;
  color: #54ae44;
  background: #f0fdf4;
}

.admin-fs-avatar-delete-link {
  background: transparent;
  border: none;
  color: #dc2626;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  padding: 0 4px;
  text-decoration: underline;
}

.admin-fs-avatar-delete-link:hover {
  color: #b91c1c;
}

.admin-fs-avatar-hint {
  font-size: 11.5px;
  color: #64748b;
}

/* Modules Section */
.admin-fs-modules-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
}

.admin-fs-modules-desc {
  margin: 0 0 16px 0;
  font-size: 13px;
  color: #94a3b8;
  font-weight: 400;
}

.admin-fs-select-all-pill {
  height: 32px;
  padding: 0 14px;
  border-radius: 16px;
  border: 1.5px solid #d5ebd3;
  background: #edf8ee;
  color: #38842c;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.16s ease;
  white-space: nowrap;
}

.admin-fs-select-all-pill:hover {
  background: #54ae44;
  color: #ffffff;
  border-color: #54ae44;
}

.admin-fs-summary-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 12.5px;
  font-weight: 600;
  color: #475569;
  margin-bottom: 16px;
  transition: all 0.16s ease;
}

.admin-fs-summary-banner.full {
  background: #f0fdf4;
  border-color: #bbf7d0;
  color: #166534;
}

.admin-fs-summary-banner.empty {
  background: #f8fafc;
  border-color: #e2e8f0;
  color: #64748b;
}

.admin-fs-tiles-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.admin-mod-tile {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 13px;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  background: #ffffff;
  cursor: pointer;
  user-select: none;
  transition: all 0.16s ease;
  box-sizing: border-box;
}

.admin-mod-tile:hover {
  border-color: #54ae44;
  background: #f0fdf4;
}

.admin-mod-tile.selected {
  border-color: #54ae44;
  background: #edf8eb;
}

.admin-mod-check {
  width: 19px;
  height: 19px;
  border-radius: 5px;
  border: 1.5px solid #cbd5e1;
  display: grid;
  place-items: center;
  background: #ffffff;
  color: #ffffff;
  flex-shrink: 0;
  transition: all 0.16s ease;
}

.admin-mod-tile.selected .admin-mod-check {
  border-color: #54ae44;
  background: #54ae44;
  color: #ffffff;
}

.admin-mod-tile-icon {
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  color: #64748b;
  flex-shrink: 0;
  transition: color 0.16s ease;
}

.admin-mod-tile.selected .admin-mod-tile-icon {
  color: #2e7d32;
}

.admin-mod-tile-name {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.admin-mod-tile.selected .admin-mod-tile-name {
  color: #166534;
  font-weight: 700;
}

@media (max-width: 960px) {
  .admin-user-fs-body {
    grid-template-columns: 1fr;
    gap: 32px;
  }
  .admin-fs-tiles-grid {
    grid-template-columns: 1fr;
  }
  .admin-books-table .au-col-modules {
    width: 200px;
  }
}
`

function AdminActionMenu({ user, onEdit, onToggleBlock, onDelete }) {
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  const isBlocked = (user.status || '').toLowerCase() === 'blocked'
  const isSuper = isPrimaryAdmin(user)

  const open = () => {
    const rect = btnRef.current.getBoundingClientRect()
    const menuWidth = 140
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
        aria-label="Admin actions"
      >
        ⋮
      </button>
      {isOpen && createPortal(
        <div
          ref={menuRef}
          className="books-action-menu"
          style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999, width: 140 }}
        >
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              onEdit(user)
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            Edit
          </button>
          {!isSuper && (
            <>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  onToggleBlock(user)
                }}
              >
                {isBlocked ? (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    Unblock
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                    </svg>
                    Block
                  </>
                )}
              </button>
              <button
                type="button"
                className="books-action-delete"
                onClick={() => {
                  setIsOpen(false)
                  onDelete(user._id || user.id)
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
            </>
          )}
        </div>,
        document.body
      )}
    </div>
  )
}

function AdminUserFormScreen({ user, onBack, onSave, saving }) {
  const isEditing = Boolean(user)
  const fileInputRef = useRef(null)

  const [form, setForm] = useState(() => ({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    image: user?.image || user?.avatar || '',
    password: '',
    confirmPassword: '',
    status: user?.status || 'Active',
    // New users start with all modules deselected; existing users keep their saved modules
    modules: Array.isArray(user?.modules) ? user.modules : [],
  }))
  const [error, setError] = useState('')

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
    setError('')
  }

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      setForm((prev) => ({ ...prev, image: e.target?.result || '' }))
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveImage = (e) => {
    if (e) e.stopPropagation()
    setForm((prev) => ({ ...prev, image: '' }))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const toggleModule = (mod) => {
    setForm((prev) => {
      const exists = prev.modules.includes(mod)
      return {
        ...prev,
        modules: exists ? prev.modules.filter((m) => m !== mod) : [...prev.modules, mod],
      }
    })
  }

  const selectAllModules = () => {
    setForm((prev) => ({
      ...prev,
      modules: prev.modules.length === adminModuleOptions.length ? [] : [...adminModuleOptions],
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) {
      setError('Please provide full name and email address.')
      return
    }
    if (!isEditing && !form.password) {
      setError('Password is required for a new administrator account.')
      return
    }
    if (form.password && form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (form.password && form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      await onSave({
        ...(user || {}),
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        image: form.image,
        status: form.status,
        modules: form.modules,
        ...(form.password ? { password: form.password } : {}),
      })
    } catch (requestError) {
      setError(requestError.message || 'Failed to save admin user')
    }
  }

  const moduleIconMap = {
    Dashboard: 'dashboard',
    Uploads: 'upload',
    Books: 'books',
    Community: 'community',
    Vendors: 'vendor',
    Authors: 'author',
    Discounts: 'discount',
    Notifications: 'bell',
    Customers: 'customers',
    'Live Streaming': 'streaming',
    'Help & Support': 'help',
    'Ratings & Reviews': 'reviews',
    'Admin Users': 'users',
    Settings: 'settings',
  }

  const isAllModulesSelected = form.modules.length === adminModuleOptions.length

  return (
    <div className="discount-fs-root admin-user-fs-root">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS + '\n' + ADMIN_USERS_PAGE_CSS }} />

      {/* Top Header Bar */}
      <header className="discount-fs-header">
        <div className="discount-fs-header-left">
          <button
            type="button"
            className="discount-fs-back-btn"
            onClick={onBack}
            title="Back to Admin Users"
            aria-label="Back to Admin Users"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="discount-fs-title-wrap">
            <h1 className="discount-fs-title">{isEditing ? 'Edit Admin User' : 'New Admin User'}</h1>
            <span className="discount-fs-subtitle">
              {isEditing
                ? `Update profile details and module permissions for ${form.name || form.email}`
                : 'Create a new administrator account and assign module permissions.'}
            </span>
          </div>
        </div>

        <div className="discount-fs-header-actions">
          <button
            type="button"
            className="discount-fs-cancel-btn"
            onClick={onBack}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="admin-user-fs-form"
            className="discount-fs-create-btn"
            disabled={saving}
          >
            {saving ? 'Saving…' : isEditing ? 'Save Changes' : '+ Create Admin User'}
          </button>
        </div>
      </header>

      {/* Form Body: Two Columns (General Info & Module Permissions) */}
      <form id="admin-user-fs-form" className="discount-fs-body admin-user-fs-body" onSubmit={handleSubmit}>
        {/* Left Column: Account Details, Profile Picture & Credentials */}
        <section className="admin-fs-col-left">
          <h2 className="discount-fs-section-title">General Information & Credentials</h2>

          {/* Profile Picture Upload Card */}
          <div className="admin-fs-avatar-section">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleImageSelect}
            />

            <div className="admin-fs-avatar-preview-wrap">
              {form.image ? (
                <div className="admin-fs-avatar-img-container">
                  <img src={form.image} alt="Profile" className="admin-fs-avatar-img" />
                  <button
                    type="button"
                    className="admin-fs-avatar-remove-btn"
                    onClick={handleRemoveImage}
                    title="Remove photo"
                    aria-label="Remove photo"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <div
                  className="admin-fs-avatar-placeholder"
                  onClick={() => fileInputRef.current?.click()}
                  style={{ background: form.name ? avatarColor(form.name) : '#e2e8f0' }}
                  title="Click to upload profile picture"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter') fileInputRef.current?.click() }}
                >
                  {form.name ? (
                    <span className="admin-fs-avatar-initials">{getInitials(form.name)}</span>
                  ) : (
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  )}
                  <div className="admin-fs-avatar-camera-badge">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                  </div>
                </div>
              )}

              <div className="admin-fs-avatar-info">
                <div className="admin-fs-avatar-actions">
                  <button
                    type="button"
                    className="admin-fs-upload-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    {form.image ? 'Change Photo' : 'Upload Profile Picture'}
                  </button>
                  {form.image && (
                    <button
                      type="button"
                      className="admin-fs-avatar-delete-link"
                      onClick={handleRemoveImage}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <span className="admin-fs-avatar-hint">JPG, PNG, or WebP photo (Max 5MB)</span>
              </div>
            </div>
          </div>

          <div className="discount-fs-form-grid">
            {/* Full Name */}
            <div className="discount-fs-notched-field">
              <span className="discount-fs-notch-label">- Full Name * -</span>
              <input
                type="text"
                className="discount-fs-input"
                placeholder="e.g. John Doe"
                value={form.name}
                onChange={updateField('name')}
                required
                autoFocus
              />
            </div>

            {/* Email & Phone */}
            <div className="discount-fs-row-two">
              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- Email Address * -</span>
                <input
                  type="email"
                  className="discount-fs-input"
                  placeholder="e.g. admin@bookbazar.com"
                  value={form.email}
                  onChange={updateField('email')}
                  required
                />
              </div>

              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- Mobile Number -</span>
                <input
                  type="tel"
                  className="discount-fs-input"
                  placeholder="+91 9876543210"
                  value={form.phone}
                  onChange={updateField('phone')}
                />
              </div>
            </div>

            {/* Passwords */}
            <div className="discount-fs-row-two">
              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">
                  {isEditing ? '- New Password (Optional) -' : '- Password * -'}
                </span>
                <input
                  type="password"
                  className="discount-fs-input"
                  placeholder={isEditing ? 'Leave blank to retain current' : 'Min 6 characters'}
                  value={form.password}
                  onChange={updateField('password')}
                  required={!isEditing}
                />
              </div>

              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- Confirm Password -</span>
                <input
                  type="password"
                  className="discount-fs-input"
                  placeholder="Confirm password"
                  value={form.confirmPassword}
                  onChange={updateField('confirmPassword')}
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="discount-fs-error-box" role="alert" style={{ marginTop: '20px' }}>
              ⚠️ {error}
            </div>
          )}
        </section>

        {/* Right Column: Module Permissions */}
        <section className="admin-fs-col-right">
          <div className="admin-fs-modules-header">
            <h2 className="discount-fs-section-title" style={{ margin: 0 }}>Module Permissions</h2>
            <button
              type="button"
              className="admin-fs-select-all-pill"
              onClick={selectAllModules}
            >
              {isAllModulesSelected ? 'Deselect All' : `Select All (${adminModuleOptions.length})`}
            </button>
          </div>
          <p className="admin-fs-modules-desc">
            Choose which modules this administrator can view and manage in the BookBazar portal.
          </p>

          <div className={`admin-fs-summary-banner ${isAllModulesSelected ? 'full' : form.modules.length === 0 ? 'empty' : ''}`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>
              {isAllModulesSelected
                ? 'All 14 Modules Selected (Full Access)'
                : form.modules.length === 0
                ? '0 of 14 modules selected (No access assigned)'
                : `${form.modules.length} of ${adminModuleOptions.length} modules selected`}
            </span>
          </div>

          <div className="admin-fs-tiles-grid">
            {adminModuleOptions.map((mod) => {
              const isSelected = form.modules.includes(mod)
              const iconName = moduleIconMap[mod] || 'dashboard'
              return (
                <div
                  key={mod}
                  className={`admin-mod-tile ${isSelected ? 'selected' : ''}`}
                  onClick={() => toggleModule(mod)}
                  role="checkbox"
                  aria-checked={isSelected}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault()
                      toggleModule(mod)
                    }
                  }}
                >
                  <span className="admin-mod-check">
                    {isSelected && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </span>
                  <div className="admin-mod-tile-icon">
                    <Icon name={iconName} />
                  </div>
                  <span className="admin-mod-tile-name">{mod}</span>
                </div>
              )
            })}
          </div>
        </section>
      </form>
    </div>
  )
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [fetchError, setFetchError] = useState('')
  const [tab, setTab] = useState('All')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState('list') // 'list' | 'create' | 'edit'
  const [editingUser, setEditingUser] = useState(null)
  const [saving, setSaving] = useState(false)
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const { data, error } = await supabase
        .from('admins')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) {
        throw new Error(error.message || 'Failed to load admin users')
      }
      const formatted = (data || []).map((u) => ({
        ...u,
        _id: u.id,
        status: u.status || 'Active',
      }))
      setUsers(formatted)
    } catch (requestError) {
      setUsers([])
      setFetchError(requestError.message || 'Failed to load admin users')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchUsers, 0)
    return () => window.clearTimeout(timer)
  }, [fetchUsers])

  const counts = {
    total: users.length,
    active: users.filter((u) => (u.status || '').toLowerCase() === 'active').length,
    blocked: users.filter((u) => (u.status || '').toLowerCase() === 'blocked').length,
  }

  const changeTab = (nextTab) => {
    setTab(nextTab)
    setCurrentPage(1)
  }

  const changeQuery = (e) => {
    setQuery(e.target.value)
    setCurrentPage(1)
  }

  const handleDelete = async (id) => {
    setFetchError('')
    try {
      const { error } = await supabase
        .from('admins')
        .delete()
        .eq('id', id)
      if (error) {
        throw new Error(error.message || 'Failed to delete admin user')
      }
      setUsers((prev) => prev.filter((u) => (u.id || u._id) !== id))
    } catch (requestError) {
      setFetchError(requestError.message || 'Failed to delete admin user')
    }
  }

  const handleToggleBlock = async (user) => {
    setFetchError('')
    const nextStatus = (user.status || '').toLowerCase() === 'blocked' ? 'Active' : 'Blocked'
    const targetId = user.id || user._id
    try {
      const { error } = await supabase
        .from('admins')
        .update({ status: nextStatus })
        .eq('id', targetId)
      if (error) {
        throw new Error(error.message || 'Failed to update admin account status')
      }
      setUsers((prev) => prev.map((u) => ((u.id || u._id) === targetId ? { ...u, status: nextStatus } : u)))
    } catch (requestError) {
      setFetchError(requestError.message || 'Failed to update admin account status')
    }
  }

  const handleSaveUser = async (formData) => {
    setSaving(true)
    try {
      const isEditing = Boolean(editingUser)
      if (!isEditing) {
          const response = await fetch(`${API_BASE_URL}/admin/users`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${localStorage.getItem('token')}`,
            },
            body: JSON.stringify(formData),
          })
          const data = await response.json()
          if (response.ok && data.success && data.data) {
            setUsers((prev) => [data.data, ...prev])
            setViewMode('list')
            setEditingUser(null)
            setSaving(false)
            return
          }
          throw new Error(data.message || 'Failed to create admin user')
      }

      if (isEditing) {
        const targetId = editingUser.id || editingUser._id
        const updatePayload = {
          name: formData.name,
          email: formData.email,
          phone: formData.phone || null,
          image: formData.image || null,
          status: formData.status || 'Active',
          modules: Array.isArray(formData.modules) ? formData.modules : [],
        }
        const { data: updated, error } = await supabase
          .from('admins')
          .update(updatePayload)
          .eq('id', targetId)
          .select('*')
          .single()
        if (error) {
          throw new Error(error.message || 'Failed to update admin user')
        }
        const formatted = {
          ...updated,
          _id: updated.id,
          status: updated.status || 'Active',
        }
        setUsers((prev) => prev.map((u) => ((u.id || u._id) === targetId ? formatted : u)))
      }
      setViewMode('list')
      setEditingUser(null)
    } finally {
      setSaving(false)
    }
  }

  const filtered = users.filter((user) => {
    const status = (user.status || '').toLowerCase()
    const matchesTab =
      tab === 'All'
        ? true
        : tab === 'Active'
        ? status === 'active'
        : tab === 'Blocked'
        ? status === 'blocked'
        : true

    if (!matchesTab) return false
    if (!query.trim()) return true

    const q = query.trim().toLowerCase()
    return (
      (user.name || '').toLowerCase().includes(q) ||
      (user.email || '').toLowerCase().includes(q) ||
      (user.phone || '').toLowerCase().includes(q) ||
      String(user._id || user.id || '').toLowerCase().includes(q) ||
      (Array.isArray(user.modules) ? user.modules.join(' ') : '').toLowerCase().includes(q)
    )
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)

  if (viewMode === 'create' || viewMode === 'edit') {
    return (
      <AdminUserFormScreen
        user={editingUser}
        onBack={() => {
          setViewMode('list')
          setEditingUser(null)
        }}
        onSave={handleSaveUser}
        saving={saving}
      />
    )
  }

  return (
    <section className="books-page admin-users-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS + '\n' + ADMIN_USERS_PAGE_CSS }} />

      <div className="books-header">
        <div className="books-title">
          <h1>Admin Users</h1>
          <p>View and manage administrator accounts and module permissions.</p>
        </div>

        <div className="books-stat-cards">
          <div
            className={`books-stat-card total ${tab === 'All' ? 'active' : ''}`}
            onClick={() => changeTab('All')}
            title="All Admins"
          >
            <div className="books-stat-icon total">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">All Admins</span>
              <strong className="books-stat-val">{counts.total}</strong>
            </div>
          </div>

          <div
            className={`books-stat-card active ${tab === 'Active' ? 'active' : ''}`}
            onClick={() => changeTab('Active')}
            title="Active Admins"
          >
            <div className="books-stat-icon active">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Active</span>
              <strong className="books-stat-val">{counts.active}</strong>
            </div>
          </div>

          <div
            className={`books-stat-card blocked ${tab === 'Blocked' ? 'active' : ''}`}
            onClick={() => changeTab('Blocked')}
            title="Blocked Admins"
          >
            <div className="books-stat-icon blocked">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Blocked</span>
              <strong className="books-stat-val">{counts.blocked}</strong>
            </div>
          </div>
        </div>
      </div>

      {fetchError && <div className="books-load-error" role="alert">{fetchError}</div>}

      <div className="books-tabs-row">
        <div className="books-tabs">
          <button type="button" className={tab === 'All' ? 'active' : ''} onClick={() => changeTab('All')}>
            All <span className={`books-tab-count ${tab === 'All' ? 'active-count' : ''}`}>{counts.total}</span>
          </button>
          <button type="button" className={tab === 'Active' ? 'active' : ''} onClick={() => changeTab('Active')}>
            Active <span className={`books-tab-count ${tab === 'Active' ? 'active-count' : ''}`}>{counts.active}</span>
          </button>
          <button type="button" className={tab === 'Blocked' ? 'active' : ''} onClick={() => changeTab('Blocked')}>
            Blocked <span className={`books-tab-count ${tab === 'Blocked' ? 'active-count' : ''}`}>{counts.blocked}</span>
          </button>
        </div>

        <div className="admin-tabs-actions">
          <label className="books-search">
            <Icon name="search" />
            <input value={query} onChange={changeQuery} placeholder="Search admin users…" />
          </label>
          <button
            type="button"
            className="admin-add-btn"
            onClick={() => {
              setEditingUser(null)
              setViewMode('create')
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Admin
          </button>
        </div>
      </div>

      <div className="books-table-wrap">
        <div className="books-table-scroll">
          <table className="books-table admin-books-table">
            <colgroup>
              <col className="au-col-admin" />
              <col className="au-col-contact" />
              <col className="au-col-role" />
              <col className="au-col-modules" />
              <col className="au-col-status" />
              <col className="au-col-actions" />
            </colgroup>
            <thead>
              <tr>
                <th className="au-col-admin">ADMIN USER</th>
                <th className="au-col-contact">CONTACT INFO</th>
                <th className="au-col-role">ROLE</th>
                <th className="au-col-modules">MODULES</th>
                <th className="au-col-status">STATUS</th>
                <th className="au-col-actions">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={6} className="books-empty">Loading admin users…</td></tr>
              )}
              {!loading && paginated.length === 0 && (
                <tr><td colSpan={6} className="books-empty">No admin users found.</td></tr>
              )}
              {!loading && paginated.map((user) => {
                const adminKey = user._id || user.id || user.email
                const adminName = user.name || 'Admin User'
                const adminModules = Array.isArray(user.modules) ? user.modules : []
                const isAllModules = adminModules.length === adminModuleOptions.length
                const modulesText = isAllModules ? 'All Modules' : adminModules.join(', ')
                const isSuper = isPrimaryAdmin(user)
                const isBlocked = (user.status || '').toLowerCase() === 'blocked'

                return (
                  <tr key={adminKey}>
                    <td className="au-col-admin">
                      <div className="au-identity">
                        {user.image ? (
                          <img
                            src={user.image}
                            alt={adminName}
                            className="au-avatar-img"
                          />
                        ) : (
                          <span className="au-avatar" style={{ background: avatarColor(adminName) }}>
                            {getInitials(adminName)}
                          </span>
                        )}
                        <span className="au-name-wrap">
                          <strong>{adminName}</strong>
                          <small>{adminKey}</small>
                        </span>
                      </div>
                    </td>
                    <td className="au-col-contact">
                      <div className="au-contact-wrap">
                        <span className="au-email">{user.email}</span>
                        <span className="au-phone">{user.phone || '—'}</span>
                      </div>
                    </td>
                    <td className="au-col-role">
                      <span className={`au-role-badge ${isSuper ? 'super' : 'admin'}`}>
                        {isSuper ? 'Super Admin' : 'Admin'}
                      </span>
                    </td>
                    <td className="au-col-modules">
                      <div className="au-modules-wrap">
                        {isAllModules ? (
                          <span className="au-all-modules-badge">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            Full Access (All Modules)
                          </span>
                        ) : (
                          <>
                            <span className="au-modules-count-pill">{adminModules.length} Modules</span>
                            <div className="au-modules-chips" title={modulesText}>
                              {adminModules.slice(0, 3).map((m) => (
                                <span key={m} className="au-mod-chip">{m}</span>
                              ))}
                              {adminModules.length > 3 && (
                                <span className="au-mod-chip more" title={modulesText}>
                                  +{adminModules.length - 3}
                                </span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="au-col-status">
                      <span className={`au-status-pill ${isBlocked ? 'blocked' : 'active'}`}>
                        <span className="au-status-dot" />
                        {isBlocked ? 'Blocked' : 'Active'}
                      </span>
                    </td>
                    <td className="au-col-actions">
                      <AdminActionMenu
                        user={user}
                        onEdit={(u) => {
                          setEditingUser(u)
                          setViewMode('edit')
                        }}
                        onToggleBlock={handleToggleBlock}
                        onDelete={handleDelete}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && (
        <div className="books-footer">
          <span className="books-showing">
            Showing {filtered.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to {Math.min(safeCurrentPage * pageSize, filtered.length)} of {filtered.length} entries
          </span>
          <div className="books-pagination">
            <span className="books-page-size-label">Show</span>
            <select className="books-page-size" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}>
              {[5, 10, 20].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <span className="books-page-size-label">entries</span>
            <button className="books-pg-btn" type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage((p) => p - 1)}>‹</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button key={p} type="button" className={`books-pg-btn ${p === safeCurrentPage ? 'current' : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
            ))}
            <button className="books-pg-btn books-pg-next" type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage((p) => p + 1)}>Next ›</button>
          </div>
        </div>
      )}
    </section>
  )
}

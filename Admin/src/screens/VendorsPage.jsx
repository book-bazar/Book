import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../config/supabase'
import { approveAccountViaApi } from '../utils/approvalApi'
import Icon from './components/Icon'
import { avatarColor, getInitials } from './CustomersPage'
import { BOOKS_PAGE_CSS } from './BooksPage'
import { DISCOUNT_PAGE_CSS } from './DiscountCodesPage'

const VENDORS_PAGE_CSS = `
/* ── Vendors Page ── */
.vend-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  overflow-y: auto;
  padding: 32px clamp(18px, 3vw, 48px) 48px;
  background: #fff;
  font-family: var(--dashboard-font);
}

.vend-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}
.vend-header h1 {
  margin: 0 0 4px;
  color: #54ae44;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.2px;
}
.vend-header p {
  margin: 0;
  color: #94a09b;
  font-size: 12px;
}
.vend-header-right { display: flex; align-items: center; gap: 10px; }

.vend-search {
  width: 240px;
  height: 36px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  border: 1px solid #e4ece5;
  border-radius: 8px;
  background: #fafcfb;
  cursor: text;
}
.vend-search .ui-icon { width: 15px; height: 15px; color: #a9b4ac; flex-shrink: 0; }
.vend-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #36433a;
  font: 12px var(--dashboard-font);
}
.vend-search input::placeholder { color: #aab5ad; }

.vend-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 20px;
  border-bottom: 1px solid #edf0f1;
}
.vend-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  width: auto;
  height: 38px;
  margin: 0;
  padding: 0 14px;
  border: 0;
  border-radius: 0;
  color: #81868a;
  background: transparent;
  font: 600 12px var(--dashboard-font);
  position: relative;
  transition: color 160ms;
}
.vend-tab:hover { color: #54ae44; background: transparent; box-shadow: none; }
.vend-tab.active { color: #54ae44; }
.vend-tab.active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: #54ae44;
}

.vend-tab-count {
  display: inline-grid;
  min-width: 18px;
  height: 18px;
  place-items: center;
  padding: 0 4px;
  border-radius: 99px;
  color: #fff;
  background: #b0bab4;
  font-size: 9px;
  font-weight: 700;
}
.vend-tab.active .vend-tab-count {
  background: #54ae44;
}

.vend-table-wrap {
  overflow-x: auto;
  border: 1px solid #edf2ee;
  border-radius: 12px;
}
.vend-empty {
  padding: 60px;
  text-align: center;
  color: #a2a9a5;
  font-size: 13px;
}

.vend-table {
  width: 100%;
  min-width: 700px;
  border-collapse: collapse;
  table-layout: auto;
}
.vend-table th {
  height: 40px;
  padding: 0 14px;
  border-bottom: 2px solid #e8ecee;
  background: #f8fbf8;
  color: #4a5850;
  font-size: 11px;
  font-weight: 700;
  text-align: left;
  white-space: nowrap;
}
.vend-table th:first-child { border-radius: 12px 0 0 0; }
.vend-table th:last-child  { border-radius: 0 12px 0 0; }
.vend-table td {
  height: 62px;
  padding: 0 14px;
  border-bottom: 1px solid #f0f4f2;
  color: #546058;
  font-size: 12px;
  vertical-align: middle;
}
.vend-table tbody tr:last-child td { border-bottom: 0; }
.vend-table tbody tr:hover td { background: #fafcf9; }

.vend-identity { display: flex; align-items: center; gap: 10px; }
.vend-avatar {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
}
.vend-name-wrap { display: flex; flex-direction: column; gap: 1px; }
.vend-name-wrap strong { color: #2c3730; font-size: 13px; font-weight: 600; }
.vend-name-wrap small  { color: #98a39d; font-size: 10px; }

.vend-contact { display: flex; flex-direction: column; gap: 2px; }
.vend-contact span { font-size: 11px; color: #6a7570; }
.vend-contact span:first-child { color: #3a4640; font-weight: 500; }

.vend-status {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 99px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.3px;
}
.vend-status--pending  { color: #b45309; background: #fef3c7; }
.vend-status--approved { color: #166534; background: #dcfce7; }
.vend-status--rejected { color: #991b1b; background: #fee2e2; }

.vend-actions { display: flex; gap: 6px; }
.vend-btn {
  width: auto;
  height: 30px;
  margin: 0;
  padding: 0 12px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  transition: background 140ms, box-shadow 140ms;
}
.vend-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.vend-btn--approve {
  border: 0;
  color: #fff;
  background: #54ae44;
}
.vend-btn--approve:hover:not(:disabled) { background: #47973a; box-shadow: 0 3px 10px rgba(84,174,68,0.28); }
.vend-btn--reject {
  border: 1px solid #f1c1bd;
  color: #c0392b;
  background: #fff;
}
.vend-btn--reject:hover:not(:disabled) { background: #fff1f0; box-shadow: none; }

.vend-footer {
  margin-top: 14px;
  color: #9aa39d;
  font-size: 11px;
}

/* ── Fullscreen Details & Edit Screens ── */
.detail-fs-root {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  display: flex;
  flex-direction: column;
  background: #f8faf9;
  z-index: 100;
  overflow: hidden;
}

.detail-fs-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 24px 32px 48px;
}

.detail-fs-grid {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

.detail-fs-card {
  background: #ffffff;
  border: 1px solid #e2ebe0;
  border-radius: 12px;
  padding: 22px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-fs-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f4f1;
}

.detail-fs-card-head h2 {
  margin: 0;
  color: #1e293b;
  font-size: 15px;
  font-weight: 700;
}

.detail-fs-identity {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f4f1;
}

.detail-fs-avatar {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  color: #fff;
  font-size: 18px;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
}

.detail-fs-identity-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.detail-fs-identity-info strong {
  color: #1e293b;
  font-size: 17px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.detail-fs-identity-info span {
  color: #64748b;
  font-size: 12px;
}

.detail-fs-meta-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.detail-fs-meta-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.detail-fs-meta-label {
  color: #94a3b8;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.detail-fs-meta-value {
  color: #1e293b;
  font-size: 13.5px;
  font-weight: 600;
  word-break: break-word;
}

.detail-fs-meta-value a {
  color: #54ae44;
  text-decoration: none;
}
.detail-fs-meta-value a:hover {
  text-decoration: underline;
}

.detail-fs-btn-edit {
  height: 38px;
  padding: 0 18px;
  border-radius: 8px;
  border: 1px solid #d4ebd0;
  background: #f0fdf4;
  color: #166534;
  font: 700 13px var(--dashboard-font);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.16s ease;
}
.detail-fs-btn-edit:hover {
  background: #dcfce7;
  border-color: #86efac;
}

.detail-edit-form-wrap {
  max-width: 860px;
  margin: 0 auto;
}

@media (max-width: 900px) {
  .detail-fs-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 700px) {
  .vend-page { inset: 58px 0 0 55px; padding: 20px 14px 40px; }
  .vend-header { flex-direction: column; gap: 12px; }
  .vend-search { width: 100%; }
  .vend-tabs { gap: 0; overflow-x: auto; }
}
`

/* ── Vendor Details View Screen ── */
function VendorViewScreen({ vendor, onBack, onEdit, onApprove, onReject, actionLoading }) {
  if (!vendor) return null
  const isApproved = vendor.status === 'approved' || vendor.status === 'active'
  const isRejected = vendor.status === 'rejected'

  const fmtDate = (iso) => {
    if (!iso) return '—'
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  return (
    <div className="discount-fs-root detail-fs-root">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS + '\n' + VENDORS_PAGE_CSS }} />

      {/* Top Header Bar */}
      <header className="discount-fs-header">
        <div className="discount-fs-header-left">
          <button
            type="button"
            className="discount-fs-back-btn"
            onClick={onBack}
            title="Back to Vendors"
            aria-label="Back to Vendors"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="discount-fs-title-wrap">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h1 className="discount-fs-title">{vendor.storeName || 'Vendor Details'}</h1>
              <span className={`vend-status vend-status--${vendor.status}`}>
                {vendor.status === 'approved' ? 'Active' : vendor.status ? vendor.status.charAt(0).toUpperCase() + vendor.status.slice(1) : '—'}
              </span>
            </div>
            <span className="discount-fs-subtitle">
              Vendor account application & business profile information
            </span>
          </div>
        </div>


      </header>

      {/* Screen Body */}
      <div className="detail-fs-body">
        <div className="detail-fs-grid">
          {/* Left Column: Store Profile Overview */}
          <aside className="detail-fs-card">
            <div className="detail-fs-identity">
              <span className="detail-fs-avatar" style={{ background: avatarColor(vendor.ownerName || 'Vendor') }}>
                {getInitials(vendor.ownerName || 'Vendor')}
              </span>
              <div className="detail-fs-identity-info">
                <strong>{vendor.storeName}</strong>
                <span>Owned by {vendor.ownerName || '—'}</span>
              </div>
            </div>

            <div className="detail-fs-meta-list">
              <div className="detail-fs-meta-row">
                <span className="detail-fs-meta-label">Application Status</span>
                <span className="detail-fs-meta-value">
                  <span className={`vend-status vend-status--${vendor.status}`}>
                    {vendor.status === 'approved' ? 'Active' : vendor.status ? vendor.status.charAt(0).toUpperCase() + vendor.status.slice(1) : '—'}
                  </span>
                </span>
              </div>

              <div className="detail-fs-meta-row">
                <span className="detail-fs-meta-label">Vendor ID</span>
                <span className="detail-fs-meta-value" style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                  {vendor.vendorId || '—'}
                </span>
              </div>

              <div className="detail-fs-meta-row">
                <span className="detail-fs-meta-label">Store Category</span>
                <span className="detail-fs-meta-value">{vendor.category || 'General Bookstore'}</span>
              </div>

              <div className="detail-fs-meta-row">
                <span className="detail-fs-meta-label">GSTIN / Tax ID</span>
                <span className="detail-fs-meta-value" style={{ fontFamily: 'monospace' }}>
                  {vendor.taxId || 'Not provided'}
                </span>
              </div>

              <div className="detail-fs-meta-row">
                <span className="detail-fs-meta-label">Applied Date</span>
                <span className="detail-fs-meta-value">{fmtDate(vendor.createdAt)}</span>
              </div>
            </div>
          </aside>

          {/* Right Column: Contact & Location Details */}
          <main style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <section className="detail-fs-card">
              <div className="detail-fs-card-head">
                <h2>Contact & Owner Information</h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                <div className="detail-fs-meta-row">
                  <span className="detail-fs-meta-label">Owner Full Name</span>
                  <span className="detail-fs-meta-value">{vendor.ownerName || '—'}</span>
                </div>
                <div className="detail-fs-meta-row">
                  <span className="detail-fs-meta-label">Email Address</span>
                  <span className="detail-fs-meta-value">
                    <a href={`mailto:${vendor.email}`}>{vendor.email || '—'}</a>
                  </span>
                </div>
                <div className="detail-fs-meta-row">
                  <span className="detail-fs-meta-label">Phone Number</span>
                  <span className="detail-fs-meta-value">
                    <a href={`tel:${vendor.phone}`}>{vendor.phone || '—'}</a>
                  </span>
                </div>
              </div>
            </section>

            <section className="detail-fs-card">
              <div className="detail-fs-card-head">
                <h2>Store Address & Location</h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                <div className="detail-fs-meta-row" style={{ gridColumn: '1 / -1' }}>
                  <span className="detail-fs-meta-label">Street Address</span>
                  <span className="detail-fs-meta-value">{vendor.address || '—'}</span>
                </div>
                <div className="detail-fs-meta-row">
                  <span className="detail-fs-meta-label">City</span>
                  <span className="detail-fs-meta-value">{vendor.city || '—'}</span>
                </div>
                <div className="detail-fs-meta-row">
                  <span className="detail-fs-meta-label">State</span>
                  <span className="detail-fs-meta-value">{vendor.state || '—'}</span>
                </div>
                <div className="detail-fs-meta-row">
                  <span className="detail-fs-meta-label">PIN Code</span>
                  <span className="detail-fs-meta-value">{vendor.pincode || '—'}</span>
                </div>
              </div>
            </section>

            {vendor.rejectionReason && (
              <section className="detail-fs-card" style={{ borderColor: '#fee2e2', background: '#fffafb' }}>
                <div className="detail-fs-card-head" style={{ borderBottomColor: '#fecaca' }}>
                  <h2 style={{ color: '#991b1b' }}>Rejection Reason</h2>
                </div>
                <p style={{ margin: 0, color: '#b91c1c', fontSize: '13px', lineHeight: 1.5 }}>
                  {vendor.rejectionReason}
                </p>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}

/* ── Vendor Edit Screen ── */
function VendorEditScreen({ vendor, onBack, onSave, saving }) {
  const [form, setForm] = useState({
    storeName: vendor?.storeName || '',
    ownerName: vendor?.ownerName || '',
    email: vendor?.email || '',
    phone: vendor?.phone || '',
    category: vendor?.category || 'General Bookstore',
    taxId: vendor?.taxId || '',
    address: vendor?.address || '',
    city: vendor?.city || '',
    state: vendor?.state || '',
    pincode: vendor?.pincode || '',
    status: vendor?.status === 'approved' ? 'Active' : vendor?.status === 'rejected' ? 'Rejected' : 'Pending',
  })
  const [error, setError] = useState('')

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.storeName.trim() || !form.ownerName.trim() || !form.email.trim()) {
      setError('Store name, owner name, and email are required.')
      return
    }
    const backendStatus = form.status === 'Active' ? 'approved' : form.status === 'Rejected' ? 'rejected' : 'pending'
    onSave({
      ...form,
      status: backendStatus,
    })
  }

  return (
    <div className="discount-fs-root detail-fs-root">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS + '\n' + VENDORS_PAGE_CSS }} />

      <header className="discount-fs-header">
        <div className="discount-fs-header-left">
          <button
            type="button"
            className="discount-fs-back-btn"
            onClick={onBack}
            title="Cancel"
            aria-label="Cancel"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="discount-fs-title-wrap">
            <h1 className="discount-fs-title">Edit Vendor: {vendor?.storeName || 'Vendor'}</h1>
            <span className="discount-fs-subtitle">
              Modify store details, owner contacts, address, and account status.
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
            form="vendor-edit-form"
            className="discount-fs-create-btn"
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </header>

      <div className="detail-fs-body">
        <div className="detail-edit-form-wrap">
          <form id="vendor-edit-form" onSubmit={handleSubmit} className="detail-fs-card" style={{ gap: '22px' }}>
            <div className="detail-fs-card-head">
              <h2>Vendor Account & Store Details</h2>
            </div>

            {error && (
              <div className="settings-alert-box warn">
                ⚠️ {error}
              </div>
            )}

            <div className="discount-fs-form-grid">
              <div className="discount-fs-row-two">
                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">- Store Name * -</span>
                  <input
                    type="text"
                    className="discount-fs-input"
                    value={form.storeName}
                    onChange={updateField('storeName')}
                    required
                  />
                </div>

                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">- Owner Full Name * -</span>
                  <input
                    type="text"
                    className="discount-fs-input"
                    value={form.ownerName}
                    onChange={updateField('ownerName')}
                    required
                  />
                </div>
              </div>

              <div className="discount-fs-row-two">
                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">- Email Address * -</span>
                  <input
                    type="email"
                    className="discount-fs-input"
                    value={form.email}
                    onChange={updateField('email')}
                    required
                  />
                </div>

                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">- Mobile Phone Number * -</span>
                  <input
                    type="tel"
                    className="discount-fs-input"
                    value={form.phone}
                    onChange={updateField('phone')}
                    required
                  />
                </div>
              </div>

              <div className="discount-fs-row-two">
                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">- Store Category -</span>
                  <select
                    className="discount-fs-select"
                    value={form.category}
                    onChange={updateField('category')}
                  >
                    <option value="General Bookstore">General Bookstore</option>
                    <option value="Academic & Educational">Academic & Educational</option>
                    <option value="Rare & Vintage Books">Rare & Vintage Books</option>
                    <option value="Comics & Graphic Novels">Comics & Graphic Novels</option>
                    <option value="Stationery & Publishing">Stationery & Publishing</option>
                  </select>
                </div>

                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">- GSTIN / Tax ID -</span>
                  <input
                    type="text"
                    className="discount-fs-input"
                    value={form.taxId}
                    onChange={updateField('taxId')}
                    placeholder="e.g. 33AAAAA0000A1Z5"
                  />
                </div>
              </div>

              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- Street Address -</span>
                <input
                  type="text"
                  className="discount-fs-input"
                  value={form.address}
                  onChange={updateField('address')}
                  placeholder="Street / Building / Shop No"
                />
              </div>

              <div className="discount-fs-row-three">
                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">- City * -</span>
                  <input
                    type="text"
                    className="discount-fs-input"
                    value={form.city}
                    onChange={updateField('city')}
                    required
                  />
                </div>

                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">- State * -</span>
                  <input
                    type="text"
                    className="discount-fs-input"
                    value={form.state}
                    onChange={updateField('state')}
                    required
                  />
                </div>

                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">- PIN Code -</span>
                  <input
                    type="text"
                    className="discount-fs-input"
                    value={form.pincode}
                    onChange={updateField('pincode')}
                    placeholder="e.g. 600002"
                  />
                </div>
              </div>

              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">- Account Status * -</span>
                <select
                  className="discount-fs-select"
                  value={form.status}
                  onChange={updateField('status')}
                >
                  <option value="Active">Active (Approved)</option>
                  <option value="Pending">Pending Review</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

/* ── 3-Dot Dropdown Action Menu ── */
function VendorActionMenu({ vendor, onView, onEdit, onApprove, onReject }) {
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })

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
      if (!btnRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) setIsOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [isOpen])

  const isApproved = vendor.status === 'approved' || vendor.status === 'active'
  const isRejected = vendor.status === 'rejected'

  return (
    <div className="books-action-cell">
      <button
        ref={btnRef}
        type="button"
        className={`books-more-btn ${isOpen ? 'active' : ''}`}
        onClick={open}
        aria-label="Vendor actions"
      >
        ⋮
      </button>
      {isOpen && createPortal(
        <div ref={menuRef} className="books-action-menu" style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999, width: 140 }}>
          <button type="button" onClick={() => { setIsOpen(false); onView(vendor) }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            View
          </button>
          <button type="button" onClick={() => { setIsOpen(false); onEdit(vendor) }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            Edit
          </button>
          {!isApproved && (
            <button type="button" onClick={() => { setIsOpen(false); onApprove(vendor) }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {isRejected ? 'Approve Again' : 'Approve'}
            </button>
          )}
          {!isRejected && (
            <button type="button" className="books-action-delete" onClick={() => { setIsOpen(false); onReject(vendor) }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
              Reject
            </button>
          )}
        </div>,
        document.body
      )}
    </div>
  )
}

export default function VendorsPage() {
  const [tab, setTab] = useState('All')
  const [query, setQuery] = useState('')
  const [vendors, setVendors] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [actionLoading, setActionLoading] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [isBatchProcessing, setIsBatchProcessing] = useState(false)

  // Screen View Modes: 'list' | 'view' | 'edit'
  const [viewMode, setViewMode] = useState('list')
  const [selectedVendor, setSelectedVendor] = useState(null)
  const [saving, setSaving] = useState(false)

  const fetchVendors = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const { data, error } = await supabase
        .from('vendors')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) {
        throw new Error(error.message || 'Failed to load vendors')
      }
      setVendors((data || []).map((v) => ({
        ...v,
        _id: v.id,
        vendorId: v.vendor_id,
        ownerName: v.owner_name,
        storeName: v.store_name,
        taxId: v.tax_id,
        profilePhoto: v.profile_photo,
        rejectionReason: v.rejection_reason,
        createdAt: v.created_at,
      })))
    } catch (requestError) {
      setVendors([])
      setFetchError(requestError.message || 'Failed to load vendors')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchVendors, 0)
    return () => window.clearTimeout(timer)
  }, [fetchVendors])

  const handleAction = async (vendorId, action) => {
    setActionLoading(vendorId)
    const newStatus = action === 'approve' ? 'approved' : 'rejected'
    try {
      if (action === 'approve') {
        try {
          await approveAccountViaApi('vendor', vendorId)
        } catch (apiError) {
          console.warn('Approval API fallback to Supabase:', apiError?.message)
          const { error } = await supabase
            .from('vendors')
            .update({ status: newStatus })
            .eq('id', vendorId)
          if (error) {
            throw new Error(error.message || `Failed to ${action} vendor`)
          }
        }
      } else {
        const { error } = await supabase
          .from('vendors')
          .update({ status: newStatus })
          .eq('id', vendorId)
        if (error) {
          throw new Error(error.message || `Failed to ${action} vendor`)
        }
      }
      setVendors((prev) =>
        prev.map((vendor) => (vendor._id === vendorId ? { ...vendor, status: newStatus } : vendor))
      )
      setSelectedVendor((prev) => (prev && prev._id === vendorId ? { ...prev, status: newStatus } : prev))
    } catch (requestError) {
      setFetchError(requestError.message || `Failed to ${action} vendor`)
      window.alert(requestError.message || `Failed to ${action} vendor`)
    } finally {
      setActionLoading(null)
    }
  }

  const handleSaveVendor = async (formData) => {
    setSaving(true)
    const targetId = selectedVendor?._id || selectedVendor?.id
    const nextStatus = formData.status || selectedVendor?.status || 'pending'
    try {
      const { error } = await supabase
        .from('vendors')
        .update({
          owner_name: formData.ownerName ?? formData.owner_name ?? '',
          store_name: formData.storeName ?? formData.store_name ?? '',
          email: formData.email,
          phone: formData.phone ?? '',
          address: formData.address ?? '',
          city: formData.city ?? '',
          state: formData.state ?? '',
          pincode: formData.pincode ?? '',
          tax_id: formData.taxId ?? formData.tax_id ?? '',
          category: formData.category ?? '',
          status: nextStatus,
        })
        .eq('id', targetId)
      if (error) {
        throw new Error(error.message || 'Failed to update vendor')
      }

      if (nextStatus === 'approved' && selectedVendor?.status !== 'approved') {
        try {
          await approveAccountViaApi('vendor', targetId)
        } catch (apiError) {
          console.warn('Welcome email could not be sent:', apiError?.message)
        }
      }

      const updatedFields = { ...formData, status: nextStatus }
      setVendors((prev) =>
        prev.map((v) => ((v._id || v.id) === targetId ? { ...v, ...updatedFields } : v))
      )
      setSelectedVendor((prev) => ({ ...prev, ...updatedFields }))
      setViewMode('view')
    } catch (requestError) {
      setFetchError(requestError.message || 'Failed to update vendor')
      window.alert(requestError.message || 'Failed to update vendor')
    } finally {
      setSaving(false)
    }
  }

  const handleBatchApprove = async () => {
    if (!selectedIds.length || isBatchProcessing) return
    setIsBatchProcessing(true)
    const idsToUpdate = [...selectedIds]

    try {
      const results = await Promise.allSettled(
        idsToUpdate.map((id) => approveAccountViaApi('vendor', id))
      )
      const failedIds = idsToUpdate.filter((_, index) => results[index]?.status === 'rejected')
      if (failedIds.length > 0) {
        const { error } = await supabase
          .from('vendors')
          .update({ status: 'approved' })
          .in('id', failedIds)
        if (error) {
          throw new Error('One or more vendors could not be approved.')
        }
      }
      setVendors((prev) =>
        prev.map((vendor) => (idsToUpdate.includes(vendor._id) ? { ...vendor, status: 'approved' } : vendor))
      )
      setSelectedIds([])
    } catch (requestError) {
      setFetchError(requestError.message || 'Batch approve failed')
    } finally {
      setIsBatchProcessing(false)
    }
  }

  const handleBatchReject = async () => {
    if (!selectedIds.length || isBatchProcessing) return
    setIsBatchProcessing(true)
    const idsToUpdate = [...selectedIds]

    try {
      const { error } = await supabase
        .from('vendors')
        .update({ status: 'rejected' })
        .in('id', idsToUpdate)
      if (error) {
        throw new Error('One or more vendors could not be rejected.')
      }
      setVendors((prev) =>
        prev.map((vendor) => (idsToUpdate.includes(vendor._id) ? { ...vendor, status: 'rejected' } : vendor))
      )
      setSelectedIds([])
    } catch (requestError) {
      setFetchError(requestError.message || 'Batch reject failed')
    } finally {
      setIsBatchProcessing(false)
    }
  }

  const counts = {
    total: vendors.length,
    active: vendors.filter((v) => v.status === 'approved' || v.status === 'active').length,
    pending: vendors.filter((v) => v.status === 'pending').length,
    rejected: vendors.filter((v) => v.status === 'rejected').length,
  }

  const filtered = vendors
    .filter((v) => {
      if (tab === 'Active') return v.status === 'approved' || v.status === 'active'
      if (tab === 'Pending') return v.status === 'pending'
      if (tab === 'Rejected') return v.status === 'rejected'
      return true
    })
    .filter((v) =>
      [v.storeName, v.ownerName, v.email, v.phone, v.city, v.state]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase())
    )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)

  const isAllSelected = tab !== 'Active' && paginated.length > 0 && paginated.every((item) => selectedIds.includes(item._id))

  const toggleSelectAll = () => {
    if (tab === 'Active') return
    if (isAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !paginated.some((item) => item._id === id)))
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...paginated.map((item) => item._id)])))
    }
  }

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const changeTab = (t) => {
    setTab(t)
    setCurrentPage(1)
    setSelectedIds([])
  }

  const changeQuery = (e) => {
    setQuery(e.target.value)
    setCurrentPage(1)
  }

  const fmt = (iso) => {
    if (!iso) return '—'
    const d = new Date(iso)
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  // Handle Full-Screen Views
  if (viewMode === 'view' && selectedVendor) {
    return (
      <VendorViewScreen
        vendor={selectedVendor}
        onBack={() => {
          setViewMode('list')
          setSelectedVendor(null)
        }}
        onEdit={(v) => {
          setSelectedVendor(v)
          setViewMode('edit')
        }}
        onApprove={() => handleAction(selectedVendor._id, 'approve')}
        onReject={() => handleAction(selectedVendor._id, 'reject')}
        actionLoading={actionLoading}
      />
    )
  }

  if (viewMode === 'edit' && selectedVendor) {
    return (
      <VendorEditScreen
        vendor={selectedVendor}
        onBack={() => setViewMode('view')}
        onSave={handleSaveVendor}
        saving={saving}
      />
    )
  }

  return (
    <section className="books-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + VENDORS_PAGE_CSS }} />

      <div className="books-header">
        <div className="books-title">
          <h1>Vendors</h1>
          <p>Review and manage vendor account applications.</p>
        </div>

        <div className="books-stat-cards">
          <div className="books-stat-card total" onClick={() => changeTab('All')} title="Total Vendors">
            <div className="books-stat-icon total">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Total Vendors</span>
              <strong className="books-stat-val">{counts.total}</strong>
            </div>
          </div>

          <div className="books-stat-card active" onClick={() => changeTab('Active')} title="Active Vendors">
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

          <div className="books-stat-card pending" onClick={() => changeTab('Pending')} title="Pending Vendors">
            <div className="books-stat-icon pending">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Pending</span>
              <strong className="books-stat-val">{counts.pending}</strong>
            </div>
          </div>

          <div className="books-stat-card rejected" onClick={() => changeTab('Rejected')} title="Rejected Vendors">
            <div className="books-stat-icon rejected">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Rejected</span>
              <strong className="books-stat-val">{counts.rejected}</strong>
            </div>
          </div>
        </div>
      </div>

      {fetchError && <div className="books-load-error" role="alert">{fetchError}</div>}

      <div className="books-tabs-row">
        <div className="books-tabs">
          <button className={tab === 'All' ? 'active' : ''} onClick={() => changeTab('All')}>
            All <span className={`books-tab-count ${tab === 'All' ? 'active-count' : ''}`}>{counts.total}</span>
          </button>
          <button className={tab === 'Active' ? 'active' : ''} onClick={() => changeTab('Active')}>
            Active <span className={`books-tab-count ${tab === 'Active' ? 'active-count' : ''}`}>{counts.active}</span>
          </button>
          <button className={tab === 'Pending' ? 'active' : ''} onClick={() => changeTab('Pending')}>
            Pending <span className={`books-tab-count ${tab === 'Pending' ? 'active-count' : ''}`}>{counts.pending}</span>
          </button>
          <button className={tab === 'Rejected' ? 'active' : ''} onClick={() => changeTab('Rejected')}>
            Rejected <span className={`books-tab-count ${tab === 'Rejected' ? 'active-count' : ''}`}>{counts.rejected}</span>
          </button>
        </div>

        <div className="books-tabs-actions">
          {tab !== 'Active' && selectedIds.length > 0 && (
            <div className="books-batch-actions">
              {tab === 'Rejected' ? (
                <button
                  type="button"
                  className="books-batch-btn books-batch-approve-btn"
                  onClick={handleBatchApprove}
                  disabled={isBatchProcessing}
                  title={`Approve again ${selectedIds.length} selected vendor${selectedIds.length > 1 ? 's' : ''}`}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Approve Again
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="books-batch-btn books-batch-approve-btn"
                    onClick={handleBatchApprove}
                    disabled={isBatchProcessing}
                    title={`Approve ${selectedIds.length} selected vendor${selectedIds.length > 1 ? 's' : ''}`}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Approve
                  </button>

                  <button
                    type="button"
                    className="books-batch-btn books-batch-reject-btn"
                    onClick={handleBatchReject}
                    disabled={isBatchProcessing}
                    title={`Reject ${selectedIds.length} selected vendor${selectedIds.length > 1 ? 's' : ''}`}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    Reject
                  </button>
                </>
              )}
            </div>
          )}

          <label className="books-search">
            <Icon name="search" />
            <input value={query} onChange={changeQuery} placeholder="Search vendors…" />
          </label>
        </div>
      </div>

      <div className="books-table-wrap">
        <div className="books-table-scroll">
          <table className="books-table vendors-books-table">
            <colgroup>
              {tab !== 'Active' && <col className="col-check" />}
              <col className="col-sno" />
              <col className="col-vendor" />
              <col className="col-id" />
              <col className="col-contact" />
              <col className="col-location" />
              <col className="col-date" />
              <col className="col-status" />
              <col className="col-action" />
            </colgroup>
            <thead>
              <tr>
                {tab !== 'Active' && (
                  <th className="col-check">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all vendors"
                    />
                  </th>
                )}
                <th className="col-sno">S No</th>
                <th className="col-vendor">Vendor</th>
                <th className="col-id">Vendor ID</th>
                <th className="col-contact">Contact</th>
                <th className="col-location">Location</th>
                <th className="col-date">Applied On</th>
                <th className="col-status">Status</th>
                <th className="col-action">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={tab !== 'Active' ? 9 : 8} className="books-empty">Loading vendors…</td></tr>
              )}
              {!loading && paginated.length === 0 && (
                <tr><td colSpan={tab !== 'Active' ? 9 : 8} className="books-empty">No {tab.toLowerCase()} vendors found.</td></tr>
              )}
              {!loading && paginated.map((v, i) => {
                const sno = (safeCurrentPage - 1) * pageSize + i + 1
                const isSelected = selectedIds.includes(v._id)
                return (
                  <tr key={v._id}>
                    {tab !== 'Active' && (
                      <td className="col-check">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(v._id)}
                          aria-label={`Select ${v.storeName}`}
                        />
                      </td>
                    )}
                    <td className="col-sno">{sno}</td>
                    <td className="col-vendor">
                      <div className="vend-identity">
                        <span className="vend-avatar" style={{ background: avatarColor(v.ownerName || 'V') }}>
                          {getInitials(v.ownerName || 'V')}
                        </span>
                        <span className="vend-name-wrap">
                          <strong>{v.storeName}</strong>
                          <small>{v.ownerName}</small>
                        </span>
                      </div>
                    </td>
                    <td className="col-id">{v.vendorId || '—'}</td>
                    <td className="col-contact">
                      <div className="vend-contact">
                        <span>{v.email}</span>
                        <span>{v.phone}</span>
                      </div>
                    </td>
                    <td className="col-location">{v.city}{v.state ? `, ${v.state}` : ''}</td>
                    <td className="col-date">{fmt(v.createdAt)}</td>
                    <td className="col-status">
                      <span className={`vend-status vend-status--${v.status}`}>
                        {v.status === 'approved' ? 'Active' : v.status ? v.status.charAt(0).toUpperCase() + v.status.slice(1) : '—'}
                      </span>
                    </td>
                    <td className="col-action">
                      <div className="author-actions-cell">
                        <VendorActionMenu
                          vendor={v}
                          onView={(vendorToView) => {
                            setSelectedVendor(vendorToView)
                            setViewMode('view')
                          }}
                          onEdit={(vendorToEdit) => {
                            setSelectedVendor(vendorToEdit)
                            setViewMode('edit')
                          }}
                          onApprove={() => handleAction(v._id, 'approve')}
                          onReject={() => handleAction(v._id, 'reject')}
                        />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="books-footer">
        <span className="books-showing">
          Showing {filtered.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to {Math.min(safeCurrentPage * pageSize, filtered.length)} of {filtered.length} entries
        </span>
        <div className="books-pagination">
          <span className="books-page-size-label">Show</span>
          <select className="books-page-size" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1) }}>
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
    </section>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../config/supabase'
import { approveAccountViaApi } from '../utils/approvalApi'
import Icon from './components/Icon'
import { avatarColor, getInitials } from './CustomersPage'
import { BOOKS_PAGE_CSS } from './BooksPage'
import { DISCOUNT_PAGE_CSS } from './DiscountCodesPage'

const AUTHORS_PAGE_CSS = `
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
.author-publisher-tag {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 0 9px;
  border-radius: 999px;
  color: #1e40af;
  background: #dbeafe;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}
.author-publisher-tag--bookbazar {
  color: #166534;
  background: #dcfce7;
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
`

/* ── Author Details View Screen ── */
function AuthorViewScreen({ author, onBack, onEdit, onApprove, onReject, actionLoading }) {
  if (!author) return null
  const isApproved = author.status === 'approved' || author.status === 'active'
  const isRejected = author.status === 'rejected'

  const fmtDate = (iso) => {
    if (!iso) return '—'
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  return (
    <div className="discount-fs-root detail-fs-root">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS + '\n' + AUTHORS_PAGE_CSS }} />

      {/* Top Header Bar */}
      <header className="discount-fs-header">
        <div className="discount-fs-header-left">
          <button
            type="button"
            className="discount-fs-back-btn"
            onClick={onBack}
            title="Back to Authors"
            aria-label="Back to Authors"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="discount-fs-title-wrap">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h1 className="discount-fs-title">{author.name || 'Author Details'}</h1>
              <span className={`vend-status vend-status--${author.status}`}>
                {author.status === 'approved' ? 'Active' : author.status ? author.status.charAt(0).toUpperCase() + author.status.slice(1) : '—'}
              </span>
            </div>
            <span className="discount-fs-subtitle">
              Author account application & literary profile information
            </span>
          </div>
        </div>


      </header>

      {/* Screen Body */}
      <div className="detail-fs-body">
        <div className="detail-fs-grid">
          {/* Left Column: Author Identity Card */}
          <aside className="detail-fs-card">
            <div className="detail-fs-identity">
              <span className="detail-fs-avatar" style={{ background: avatarColor(author.name || 'Author') }}>
                {getInitials(author.name || 'Author')}
              </span>
              <div className="detail-fs-identity-info">
                <strong>{author.name}</strong>
                <span>{author.penName ? `Pen name: ${author.penName}` : 'Author'}</span>
              </div>
            </div>

            <div className="detail-fs-meta-list">
              <div className="detail-fs-meta-row">
                <span className="detail-fs-meta-label">Account Status</span>
                <span className="detail-fs-meta-value">
                  <span className={`vend-status vend-status--${author.status}`}>
                    {author.status === 'approved' ? 'Active' : author.status ? author.status.charAt(0).toUpperCase() + author.status.slice(1) : '—'}
                  </span>
                </span>
              </div>

              <div className="detail-fs-meta-row">
                <span className="detail-fs-meta-label">Author ID</span>
                <span className="detail-fs-meta-value" style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                  {author.authorId || '—'}
                </span>
              </div>

              <div className="detail-fs-meta-row">
                <span className="detail-fs-meta-label">Primary Genre</span>
                <span className="detail-fs-meta-value">{author.genre || 'General Literature'}</span>
              </div>

              <div className="detail-fs-meta-row">
                <span className="detail-fs-meta-label">Published Works</span>
                <span className="detail-fs-meta-value">{author.booksCount ?? 0} books</span>
              </div>

              <div className="detail-fs-meta-row">
                <span className="detail-fs-meta-label">Applied Date</span>
                <span className="detail-fs-meta-value">{fmtDate(author.createdAt)}</span>
              </div>
            </div>
          </aside>

          {/* Right Column: Contact Details, Biography & Portfolio */}
          <main style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <section className="detail-fs-card">
              <div className="detail-fs-card-head">
                <h2>Contact Information & Links</h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                <div className="detail-fs-meta-row">
                  <span className="detail-fs-meta-label">Full Author Name</span>
                  <span className="detail-fs-meta-value">{author.name || '—'}</span>
                </div>
                <div className="detail-fs-meta-row">
                  <span className="detail-fs-meta-label">Pen Name</span>
                  <span className="detail-fs-meta-value">{author.penName || '—'}</span>
                </div>
                <div className="detail-fs-meta-row">
                  <span className="detail-fs-meta-label">Email Address</span>
                  <span className="detail-fs-meta-value">
                    <a href={`mailto:${author.email}`}>{author.email || '—'}</a>
                  </span>
                </div>
                <div className="detail-fs-meta-row">
                  <span className="detail-fs-meta-label">Phone Number</span>
                  <span className="detail-fs-meta-value">
                    <a href={`tel:${author.phone}`}>{author.phone || '—'}</a>
                  </span>
                </div>
                <div className="detail-fs-meta-row" style={{ gridColumn: '1 / -1' }}>
                  <span className="detail-fs-meta-label">Website / Portfolio</span>
                  <span className="detail-fs-meta-value">
                    {author.website ? (
                      <a href={author.website.startsWith('http') ? author.website : `https://${author.website}`} target="_blank" rel="noopener noreferrer">
                        {author.website}
                      </a>
                    ) : '—'}
                  </span>
                </div>
              </div>
            </section>

            <section className="detail-fs-card">
              <div className="detail-fs-card-head">
                <h2>Biography & Profile Narrative</h2>
              </div>
              <p style={{ margin: 0, color: '#334155', fontSize: '13.5px', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {author.bio || 'No biography or background narrative submitted.'}
              </p>
            </section>

            {author.rejectionReason && (
              <section className="detail-fs-card" style={{ borderColor: '#fee2e2', background: '#fffafb' }}>
                <div className="detail-fs-card-head" style={{ borderBottomColor: '#fecaca' }}>
                  <h2 style={{ color: '#991b1b' }}>Rejection Reason</h2>
                </div>
                <p style={{ margin: 0, color: '#b91c1c', fontSize: '13px', lineHeight: 1.5 }}>
                  {author.rejectionReason}
                </p>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}

/* ── Author Edit Screen ── */
function AuthorEditScreen({ author, onBack, onSave, saving }) {
  const [form, setForm] = useState({
    name: author?.name || '',
    penName: author?.penName || '',
    email: author?.email || '',
    phone: author?.phone || '',
    genre: author?.genre || 'Fiction',
    booksCount: author?.booksCount ?? 0,
    website: author?.website || '',
    bio: author?.bio || '',
    status: author?.status === 'approved' ? 'Active' : author?.status === 'rejected' ? 'Rejected' : 'Pending',
  })
  const [error, setError] = useState('')

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) {
      setError('Author name and email address are required.')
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
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS + '\n' + AUTHORS_PAGE_CSS }} />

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
            <h1 className="discount-fs-title">Edit Author: {author?.name || 'Author'}</h1>
            <span className="discount-fs-subtitle">
              Modify author identity, genre, publishing history, and account status.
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
            form="author-edit-form"
            className="discount-fs-create-btn"
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </header>

      <div className="detail-fs-body">
        <div className="detail-edit-form-wrap">
          <form id="author-edit-form" onSubmit={handleSubmit} className="detail-fs-card" style={{ gap: '22px' }}>
            <div className="detail-fs-card-head">
              <h2>Author Account & Literary Profile</h2>
            </div>

            {error && (
              <div className="settings-alert-box warn">
                ⚠️ {error}
              </div>
            )}

            <div className="discount-fs-form-grid">
              <div className="discount-fs-row-two">
                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">Author Full Name *</span>
                  <input
                    type="text"
                    className="discount-fs-input"
                    value={form.name}
                    onChange={updateField('name')}
                    required
                  />
                </div>

                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">Pen Name / Pseudonym</span>
                  <input
                    type="text"
                    className="discount-fs-input"
                    value={form.penName}
                    onChange={updateField('penName')}
                    placeholder="e.g. Mark Twain"
                  />
                </div>
              </div>

              <div className="discount-fs-row-two">
                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">Email Address *</span>
                  <input
                    type="email"
                    className="discount-fs-input"
                    value={form.email}
                    onChange={updateField('email')}
                    required
                  />
                </div>

                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">Mobile Phone Number</span>
                  <input
                    type="tel"
                    className="discount-fs-input"
                    value={form.phone}
                    onChange={updateField('phone')}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div className="discount-fs-row-two">
                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">Primary Genre *</span>
                  <select
                    className="discount-fs-select"
                    value={form.genre}
                    onChange={updateField('genre')}
                  >
                    <option value="Fiction">Fiction</option>
                    <option value="Mystery">Mystery & Thriller</option>
                    <option value="Romance">Romance</option>
                    <option value="History">History & Historical Fiction</option>
                    <option value="Self-Help">Self-Help & Motivation</option>
                    <option value="Science Fiction">Science Fiction & Fantasy</option>
                    <option value="Biography">Biography & Memoir</option>
                    <option value="Poetry">Poetry</option>
                    <option value="Non-Fiction">Non-Fiction & Essays</option>
                  </select>
                </div>

                <div className="discount-fs-notched-field">
                  <span className="discount-fs-notch-label">Published Books Count</span>
                  <input
                    type="number"
                    min="0"
                    className="discount-fs-input"
                    value={form.booksCount}
                    onChange={(e) => setForm((prev) => ({ ...prev, booksCount: Number(e.target.value) }))}
                  />
                </div>
              </div>

              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">Author Website / Social Link</span>
                <input
                  type="url"
                  className="discount-fs-input"
                  value={form.website}
                  onChange={updateField('website')}
                  placeholder="https://authorwebsite.com"
                />
              </div>

              <div className="discount-fs-notched-field" style={{ minHeight: '90px' }}>
                <span className="discount-fs-notch-label">Author Biography</span>
                <textarea
                  className="discount-fs-input"
                  rows={3}
                  value={form.bio}
                  onChange={updateField('bio')}
                  placeholder="Short author background and writing achievements..."
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div className="discount-fs-notched-field">
                <span className="discount-fs-notch-label">Account Status *</span>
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
function AuthorActionMenu({ author, onView, onEdit, onApprove, onReject }) {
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

  const isApproved = author.status === 'approved' || author.status === 'active'
  const isRejected = author.status === 'rejected'

  return (
    <div className="books-action-cell">
      <button
        ref={btnRef}
        type="button"
        className={`books-more-btn ${isOpen ? 'active' : ''}`}
        onClick={open}
        aria-label="Author actions"
      >
        ⋮
      </button>
      {isOpen && createPortal(
        <div ref={menuRef} className="books-action-menu" style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999, width: 140 }}>
          <button type="button" onClick={() => { setIsOpen(false); onView(author) }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            View
          </button>
          <button type="button" onClick={() => { setIsOpen(false); onEdit(author) }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            Edit
          </button>
          {!isApproved && (
            <button type="button" onClick={() => { setIsOpen(false); onApprove(author) }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {isRejected ? 'Approve Again' : 'Approve'}
            </button>
          )}
          {!isRejected && (
            <button type="button" className="books-action-delete" onClick={() => { setIsOpen(false); onReject(author) }}>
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

const formatAuthorId = (value) => {
  const raw = String(value || '').trim()
  if (!raw) return ''
  const legacyMatch = raw.match(/^BB-A0*(\d+)$/i)
  return legacyMatch ? `BBA${legacyMatch[1]}` : raw
}

export default function AuthorsPage() {
  const [tab, setTab] = useState('All')
  const [query, setQuery] = useState('')
  const [authors, setAuthors] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionLoading, setActionLoading] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [isBatchProcessing, setIsBatchProcessing] = useState(false)

  // Screen View Modes: 'list' | 'view' | 'edit'
  const [viewMode, setViewMode] = useState('list')
  const [selectedAuthor, setSelectedAuthor] = useState(null)
  const [saving, setSaving] = useState(false)

  const fetchAuthors = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [{ data, error }, { data: vendorRows }] = await Promise.all([
        supabase
          .from('authors')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('vendors')
          .select('id, vendor_id, store_name, owner_name'),
      ])
      if (error) {
        throw new Error(error.message || 'Unable to load authors from the database.')
      }
      const vendorMap = new Map()
      for (const vendor of vendorRows || []) {
        const displayName = String(vendor.store_name || vendor.owner_name || '').trim()
        if (!displayName) continue
        if (vendor.id) vendorMap.set(String(vendor.id), displayName)
        if (vendor.vendor_id) vendorMap.set(String(vendor.vendor_id), displayName)
      }
      setAuthors((data || []).map((author) => {
        const vendorKey = String(author.publisher_vendor_id || '').trim()
        const livePublisherName = vendorKey ? (vendorMap.get(vendorKey) || '') : ''
        return {
          ...author,
          _id: author.id,
          authorId: formatAuthorId(author.author_id),
          penName: author.pen_name,
          profilePhoto: author.profile_photo,
          publishedBooks: author.published_books,
          publisherType: author.publisher_type,
          publisherVendorId: author.publisher_vendor_id,
          publisherName: livePublisherName || author.publisher_name,
          rejectionReason: author.rejection_reason,
          createdAt: author.created_at,
          booksCount: Number(author.published_books ?? 0),
        }
      }))
    } catch (error) {
      setAuthors([])
      setLoadError(error.message || 'Unable to connect to Supabase.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAuthors()
  }, [fetchAuthors])

  const handleAction = async (authorId, action) => {
    setActionLoading(authorId)
    const newStatus = action === 'approve' ? 'approved' : 'rejected'
    setAuthors((prev) =>
      prev.map((a) => (a._id === authorId ? { ...a, status: newStatus } : a))
    )
    setSelectedAuthor((prev) => (prev && prev._id === authorId ? { ...prev, status: newStatus } : prev))

    try {
      if (action === 'approve') {
        try {
          await approveAccountViaApi('author', authorId)
        } catch (apiError) {
          console.warn('Approval API fallback to Supabase:', apiError?.message)
          const targetAuthor = authors.find((a) => a._id === authorId)
          let nextAuthorId = formatAuthorId(targetAuthor?.authorId || targetAuthor?.author_id)
          if (!nextAuthorId) {
            const maxNum = authors.reduce((max, item) => {
              const match = formatAuthorId(item.authorId || item.author_id).match(/^BBA(\d+)$/i)
              const num = match ? Number.parseInt(match[1], 10) : 0
              return Number.isFinite(num) && num > max ? num : max
            }, 0)
            nextAuthorId = `BBA${maxNum + 1}`
          }
          await supabase
            .from('authors')
            .update({ status: newStatus, author_id: nextAuthorId })
            .eq('id', authorId)
          setAuthors((prev) =>
            prev.map((a) => (a._id === authorId ? { ...a, authorId: nextAuthorId } : a))
          )
          setSelectedAuthor((prev) => (prev && prev._id === authorId ? { ...prev, authorId: nextAuthorId } : prev))
        }
      } else {
        await supabase
          .from('authors')
          .update({ status: newStatus })
          .eq('id', authorId)
      }
    } catch {
      // optimistic state preserved
    } finally {
      setActionLoading(null)
    }
  }

  const handleSaveAuthor = async (formData) => {
    setSaving(true)
    const targetId = selectedAuthor?._id || selectedAuthor?.id
    const publishedBooks = Number(formData.booksCount ?? formData.publishedBooks ?? formData.published_books ?? 0)
    const nextStatus = formData.status || selectedAuthor?.status || 'pending'
    try {
      const { error } = await supabase
        .from('authors')
        .update({
          name: formData.name,
          pen_name: formData.penName ?? formData.pen_name ?? '',
          email: formData.email,
          phone: formData.phone ?? '',
          bio: formData.bio ?? '',
          genre: formData.genre ?? '',
          experience: formData.experience ?? '',
          website: formData.website ?? '',
          status: nextStatus,
          published_books: publishedBooks,
        })
        .eq('id', targetId)

      if (error) {
        throw new Error(error.message || 'Failed to update author')
      }

      if (nextStatus === 'approved' && selectedAuthor?.status !== 'approved') {
        try {
          await approveAccountViaApi('author', targetId)
        } catch (apiError) {
          console.warn('Welcome email could not be sent:', apiError?.message)
        }
      }

      const updatedFields = {
        ...formData,
        status: nextStatus,
        booksCount: publishedBooks,
        publishedBooks,
      }
      setAuthors((prev) =>
        prev.map((a) => ((a._id || a.id) === targetId ? { ...a, ...updatedFields } : a))
      )
      setSelectedAuthor((prev) => ({ ...prev, ...updatedFields }))
      setViewMode('view')
    } catch (requestError) {
      setLoadError(requestError.message || 'Failed to update author')
      window.alert(requestError.message || 'Failed to update author')
    } finally {
      setSaving(false)
    }
  }

  const handleBatchApprove = async () => {
    if (!selectedIds.length || isBatchProcessing) return
    setIsBatchProcessing(true)
    const idsToUpdate = [...selectedIds]

    setAuthors((prev) =>
      prev.map((a) => (idsToUpdate.includes(a._id) ? { ...a, status: 'approved' } : a))
    )

    try {
      const results = await Promise.allSettled(
        idsToUpdate.map((id) => approveAccountViaApi('author', id))
      )
      const failedIds = idsToUpdate.filter((_, index) => results[index]?.status === 'rejected')
      if (failedIds.length > 0) {
        await supabase
          .from('authors')
          .update({ status: 'approved' })
          .in('id', failedIds)
      }
      setSelectedIds([])
    } catch (error) {
      console.error('Batch approve error:', error)
    } finally {
      setIsBatchProcessing(false)
    }
  }

  const handleBatchReject = async () => {
    if (!selectedIds.length || isBatchProcessing) return
    setIsBatchProcessing(true)
    const idsToUpdate = [...selectedIds]

    setAuthors((prev) =>
      prev.map((a) => (idsToUpdate.includes(a._id) ? { ...a, status: 'rejected' } : a))
    )

    try {
      await supabase
        .from('authors')
        .update({ status: 'rejected' })
        .in('id', idsToUpdate)
      setSelectedIds([])
    } catch (error) {
      console.error('Batch reject error:', error)
    } finally {
      setIsBatchProcessing(false)
    }
  }

  const counts = {
    total: authors.length,
    active: authors.filter((a) => a.status === 'approved' || a.status === 'active').length,
    pending: authors.filter((a) => a.status === 'pending').length,
    rejected: authors.filter((a) => a.status === 'rejected').length,
  }

  const filtered = authors
    .filter((a) => {
      if (tab === 'Active') return a.status === 'approved' || a.status === 'active'
      if (tab === 'Pending') return a.status === 'pending'
      if (tab === 'Rejected') return a.status === 'rejected'
      return true
    })
    .filter((a) =>
      [a.name, a.penName, a.email, a.phone, a.genre, a.publisherName]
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
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  // Handle Full-Screen Views
  if (viewMode === 'view' && selectedAuthor) {
    return (
      <AuthorViewScreen
        author={selectedAuthor}
        onBack={() => {
          setViewMode('list')
          setSelectedAuthor(null)
        }}
        onEdit={(a) => {
          setSelectedAuthor(a)
          setViewMode('edit')
        }}
        onApprove={() => handleAction(selectedAuthor._id, 'approve')}
        onReject={() => handleAction(selectedAuthor._id, 'reject')}
        actionLoading={actionLoading}
      />
    )
  }

  if (viewMode === 'edit' && selectedAuthor) {
    return (
      <AuthorEditScreen
        author={selectedAuthor}
        onBack={() => setViewMode('view')}
        onSave={handleSaveAuthor}
        saving={saving}
      />
    )
  }

  return (
    <section className="books-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + AUTHORS_PAGE_CSS }} />

      <div className="books-header">
        <div className="books-title">
          <h1>Authors</h1>
          <p>Review and manage author account applications.</p>
        </div>

        <div className="books-stat-cards">
          <div className="books-stat-card total" onClick={() => changeTab('All')} title="Total Authors">
            <div className="books-stat-icon total">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Total Authors</span>
              <strong className="books-stat-val">{counts.total}</strong>
            </div>
          </div>

          <div className="books-stat-card active" onClick={() => changeTab('Active')} title="Active Authors">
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

          <div className="books-stat-card pending" onClick={() => changeTab('Pending')} title="Pending Authors">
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

          <div className="books-stat-card rejected" onClick={() => changeTab('Rejected')} title="Rejected Authors">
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
                  title={`Approve again ${selectedIds.length} selected author${selectedIds.length > 1 ? 's' : ''}`}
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
                    title={`Approve ${selectedIds.length} selected author${selectedIds.length > 1 ? 's' : ''}`}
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
                    title={`Reject ${selectedIds.length} selected author${selectedIds.length > 1 ? 's' : ''}`}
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
            <input value={query} onChange={changeQuery} placeholder="Search authors…" />
          </label>
        </div>
      </div>

      {loadError && <p className="form-message form-message--error" role="alert">{loadError}</p>}

      <div className="books-table-wrap">
        <div className="books-table-scroll">
          <table className="books-table authors-books-table">
            <colgroup>
              {tab !== 'Active' && <col className="col-check" />}
              <col className="col-sno" />
              <col className="col-author" />
              <col className="col-publisher" />
              <col className="col-id" />
              <col className="col-contact" />
              <col className="col-genre" />
              <col className="col-books-cnt" />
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
                      aria-label="Select all authors"
                    />
                  </th>
                )}
                <th className="col-sno">S No</th>
                <th className="col-author">Author</th>
                <th className="col-publisher">Publisher</th>
                <th className="col-id">Author ID</th>
                <th className="col-contact">Contact</th>
                <th className="col-genre">Genre</th>
                <th className="col-books-cnt">Books</th>
                <th className="col-date">Applied On</th>
                <th className="col-status">Status</th>
                <th className="col-action">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={tab !== 'Active' ? 11 : 10} className="books-empty">Loading authors…</td></tr>
              )}
              {!loading && loadError && (
                <tr><td colSpan={tab !== 'Active' ? 11 : 10} className="books-empty">Authors could not be loaded.</td></tr>
              )}
              {!loading && !loadError && paginated.length === 0 && (
                <tr><td colSpan={tab !== 'Active' ? 11 : 10} className="books-empty">No {tab.toLowerCase()} authors found.</td></tr>
              )}
              {!loading && !loadError && paginated.map((a, i) => {
                const sno = (safeCurrentPage - 1) * pageSize + i + 1
                const isSelected = selectedIds.includes(a._id)
                return (
                  <tr key={a._id}>
                    {tab !== 'Active' && (
                      <td className="col-check">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(a._id)}
                          aria-label={`Select ${a.name}`}
                        />
                      </td>
                    )}
                    <td className="col-sno">{sno}</td>
                    <td className="col-author">
                      <div className="vend-identity">
                        <span className="vend-avatar" style={{ background: avatarColor(a.name || 'A') }}>
                          {getInitials(a.name || 'A')}
                        </span>
                        <span className="vend-name-wrap">
                          <strong>{a.name}</strong>
                          <small>{a.penName || a.email}</small>
                        </span>
                      </div>
                    </td>
                    <td className="col-publisher">
                      <span
                        className={`author-publisher-tag ${a.publisherType === 'vendor' ? '' : 'author-publisher-tag--bookbazar'}`}
                        title={a.publisherType === 'vendor' ? (a.publisherName || 'Vendor') : 'BookBazar'}
                      >
                        {a.publisherType === 'vendor' ? (a.publisherName || 'Vendor') : 'BookBazar'}
                      </span>
                    </td>
                    <td className="col-id">{a.authorId || '—'}</td>
                    <td className="col-contact">
                      <div className="vend-contact">
                        <span>{a.email}</span>
                        <span>{a.phone}</span>
                      </div>
                    </td>
                    <td className="col-genre">{a.genre || '—'}</td>
                    <td className="col-books-cnt">{a.booksCount ?? 0}</td>
                    <td className="col-date">{fmt(a.createdAt)}</td>
                    <td className="col-status">
                      <span className={`vend-status vend-status--${a.status}`}>
                        {a.status === 'approved' ? 'Active' : a.status ? a.status.charAt(0).toUpperCase() + a.status.slice(1) : '—'}
                      </span>
                    </td>
                    <td className="col-action">
                      <div className="author-actions-cell">
                        <AuthorActionMenu
                          author={a}
                          onView={(authorToView) => {
                            setSelectedAuthor(authorToView)
                            setViewMode('view')
                          }}
                          onEdit={(authorToEdit) => {
                            setSelectedAuthor(authorToEdit)
                            setViewMode('edit')
                          }}
                          onApprove={() => handleAction(a._id, 'approve')}
                          onReject={() => handleAction(a._id, 'reject')}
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

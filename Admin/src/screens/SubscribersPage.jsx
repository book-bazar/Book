import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../config/supabase'
import Icon from './components/Icon'
import { avatarColor, getInitials } from './CustomersPage'
import { BOOKS_PAGE_CSS } from './BooksPage'

export const SUBSCRIBERS_PAGE_CSS = `
.subscribers-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  display: flex;
  flex-direction: column;
  background: #fff;
  overflow: visible;
}

.subscribers-page > * {
  flex-shrink: 0;
}

.subscribers-page .books-table-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 0 32px;
}

.subscribers-books-table {
  width: 100%;
  min-width: 1020px;
  border-collapse: collapse;
  table-layout: fixed;
}

.subscribers-books-table th,
.subscribers-books-table td {
  box-sizing: border-box;
  padding: 0 12px;
}

.subscribers-books-table .sc-col-sub { width: 230px; }
.subscribers-books-table .sc-col-contact { width: 210px; }
.subscribers-books-table .sc-col-plan { width: 100px; }
.subscribers-books-table .sc-col-start { width: 120px; }
.subscribers-books-table .sc-col-renewal { width: 120px; }
.subscribers-books-table .sc-col-status { width: 110px; }
.subscribers-books-table .sc-col-amount { width: 100px; }
.subscribers-books-table .sc-col-actions { width: 75px; text-align: center; }

.subscribers-books-table th.sc-col-status,
.subscribers-books-table td.sc-col-status,
.subscribers-books-table th.sc-col-actions,
.subscribers-books-table td.sc-col-actions {
  text-align: center;
}

.subscribers-books-table .sc-col-plan,
.subscribers-books-table .sc-col-start,
.subscribers-books-table .sc-col-renewal,
.subscribers-books-table .sc-col-amount {
  color: #4a5850;
  font-size: 13px;
}

.subscriber-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 66px;
  height: 24px;
  padding: 0 10px;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 700;
}
.subscriber-status.active { color: #38842c; background: #edf8eb; }
.subscriber-status.expired { color: #c0392b; background: #fcebea; }
.subscriber-status.trial { color: #b7791f; background: #fff4d6; }
.subscriber-status.expiring-soon,
.subscriber-status.expiring_soon,
.subscriber-status.expiring { color: #c05621; background: #feebc8; }

.subscriber-filter-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.subscriber-filter-icon {
  position: absolute;
  left: 11px;
  color: #54ae44;
  pointer-events: none;
  display: grid;
  place-items: center;
}

.subscriber-filter-select {
  height: 36px;
  padding: 0 30px 0 30px;
  border: 1.5px solid #d0dcd4;
  border-radius: 8px;
  outline: none;
  font: 600 12.5px var(--dashboard-font);
  color: #27362e;
  background-color: #fff;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2354ae44' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  transition: all 0.16s ease;
}

.subscriber-filter-select:hover,
.subscriber-filter-select:focus {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.12);
}
`


const PLAN_CATALOG = {
  monthly_reader: { label: 'Monthly Reader', amount: 199 },
  annual_scholar: { label: 'Annual Scholar', amount: 1499 },
  monthly: { label: 'Monthly', amount: 299 },
  annual: { label: 'Annual', amount: 1499 },
  premium: { label: 'Premium', amount: 499 },
  standard: { label: 'Standard', amount: 199 },
}

export function formatPlanName(planId) {
  const raw = String(planId || '').trim()
  if (!raw) return 'Standard'
  const key = raw.toLowerCase()
  if (PLAN_CATALOG[key]) return PLAN_CATALOG[key].label
  return raw
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

export function derivePlanAmount(planId, storedAmount) {
  const numeric = Number(storedAmount)
  if (Number.isFinite(numeric) && numeric > 0) return numeric
  const key = String(planId || '').trim().toLowerCase()
  return PLAN_CATALOG[key]?.amount ?? 0
}

export function toPlanId(planName, fallbackPlanId = '') {
  const raw = String(planName || '').trim()
  if (!raw) return fallbackPlanId || 'standard'
  const lower = raw.toLowerCase()
  for (const [id, info] of Object.entries(PLAN_CATALOG)) {
    if (info.label.toLowerCase() === lower || id === lower) return id
  }
  return lower.replace(/\s+/g, '_')
}

export function mapSubscriptionRow(s, userMap) {
  const u = userMap.get(String(s.user_id)) || {}
  const expDate = s.expires_at ? new Date(s.expires_at) : null
  const isExpired = expDate && expDate.getTime() < Date.now()
  const subscribedSource = s.starts_at || s.created_at
  const subscribed = subscribedSource ? new Date(subscribedSource).toLocaleDateString() : '—'
  const rawStatus = String(s.status || 'active').toLowerCase()
  const status = isExpired
    ? 'Expired'
    : rawStatus === 'active'
    ? 'Active'
    : rawStatus === 'expired'
    ? 'Expired'
    : s.status || 'Active'

  return {
    id: s.id,
    userId: s.user_id,
    planId: s.plan_id || '',
    name: u.name || 'Subscriber',
    email: u.email || '—',
    phone: u.phone || '—',
    plan: formatPlanName(s.plan_id),
    subscribed,
    startDate: subscribed,
    renewal: s.expires_at ? new Date(s.expires_at).toISOString().slice(0, 10) : '',
    status,
    amount: derivePlanAmount(s.plan_id, s.amount),
  }
}

export function SubscriberActionMenu({ subscriber, onEdit, onDelete }) {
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
        aria-label="Subscriber actions"
      >
        ⋮
      </button>
      {isOpen && createPortal(
        <div
          ref={menuRef}
          className="books-action-menu"
          style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999, width: 124 }}
        >
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              onEdit(subscriber)
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            Edit
          </button>
          <button
            type="button"
            className="books-action-delete"
            onClick={() => {
              setIsOpen(false)
              onDelete(subscriber.id)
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

export function SubscriberEditModal({ subscriber, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    name: subscriber?.name || '',
    email: subscriber?.email || '',
    phone: subscriber?.phone || '',
    plan: subscriber?.plan || 'Monthly',
    renewal: subscriber?.renewal || '',
    status: subscriber?.status || 'Active',
    amount: subscriber?.amount ?? 299,
  }))

  if (!subscriber) return null

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave({
      ...subscriber,
      ...form,
      amount: Number(form.amount) || 0,
    })
  }

  return createPortal(
    <div className="discount-modal-overlay" onClick={onClose}>
      <form className="discount-modal" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
        <div className="discount-modal-header">
          <h2>Edit Subscriber</h2>
          <button type="button" className="discount-modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="discount-modal-grid">
          <label className="discount-field">
            <span>Subscriber Name</span>
            <input value={form.name} onChange={updateField('name')} required autoFocus />
          </label>
          <label className="discount-field">
            <span>Subscriber ID</span>
            <input value={subscriber.id} disabled style={{ background: '#f5f7f9', cursor: 'not-allowed' }} />
          </label>
          <label className="discount-field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={updateField('email')} required />
          </label>
          <label className="discount-field">
            <span>Phone</span>
            <input type="text" value={form.phone} onChange={updateField('phone')} required />
          </label>
          <label className="discount-field">
            <span>Plan</span>
            <select value={form.plan} onChange={updateField('plan')}>
              <option value="Monthly Reader">Monthly Reader</option>
              <option value="Annual Scholar">Annual Scholar</option>
              <option value="Premium">Premium</option>
              <option value="Monthly">Monthly</option>
              <option value="Annual">Annual</option>
              {!['Monthly Reader', 'Annual Scholar', 'Premium', 'Monthly', 'Annual'].includes(form.plan) && form.plan && (
                <option value={form.plan}>{form.plan}</option>
              )}
            </select>
          </label>
          <label className="discount-field">
            <span>Status</span>
            <select value={form.status} onChange={updateField('status')}>
              <option value="Active">Active</option>
              <option value="Expiring soon">Expiring soon</option>
              <option value="Expired">Expired</option>
            </select>
          </label>
          <label className="discount-field">
            <span>Renewal Date</span>
            <input type="text" value={form.renewal} onChange={updateField('renewal')} placeholder="e.g. Oct 12, 2026" />
          </label>
          <label className="discount-field">
            <span>Amount (₹)</span>
            <input type="number" min="0" value={form.amount} onChange={updateField('amount')} />
          </label>
        </div>

        <div className="discount-modal-actions">
          <button type="button" className="discount-cancel-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="discount-save-btn">Save Changes</button>
        </div>
      </form>
    </div>,
    document.body
  )
}

export default function SubscribersPage() {
  const [subscribers, setSubscribers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('All')
  const [query, setQuery] = useState('')
  const [editingSubscriber, setEditingSubscriber] = useState(null)
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  const fetchSubscribers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [{ data: subsData, error: subsErr }, { data: usersData }] = await Promise.all([
        supabase.from('subscriptions').select('*').order('created_at', { ascending: false }),
        supabase.from('users').select('id, customer_id, name, email, phone'),
      ])
      if (subsErr) {
        throw new Error(subsErr.message || 'Failed to load subscribers')
      }
      const userMap = new Map()
      for (const u of usersData || []) {
        userMap.set(String(u.id), u)
        if (u.customer_id) userMap.set(String(u.customer_id), u)
      }
      setSubscribers((subsData || []).map((s) => mapSubscriptionRow(s, userMap)))
    } catch (requestError) {
      setSubscribers([])
      setError(requestError.message || 'Failed to load subscribers')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchSubscribers, 0)
    return () => window.clearTimeout(timer)
  }, [fetchSubscribers])

  const counts = {
    total: subscribers.length,
    active: subscribers.filter((s) => (s.status || '').toLowerCase() === 'active').length,
    expired: subscribers.filter((s) => (s.status || '').toLowerCase() === 'expired').length,
  }

  const changeTab = (nextTab) => {
    setTab(nextTab)
    setCurrentPage(1)
  }

  const changeQuery = (e) => {
    setQuery(e.target.value)
    setCurrentPage(1)
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this subscription? This cannot be undone.')) return
    setError('')
    try {
      const { error: delErr } = await supabase
        .from('subscriptions')
        .delete()
        .eq('id', id)
      if (delErr) {
        throw new Error(delErr.message || 'Failed to delete subscription')
      }
      setSubscribers((prev) => prev.filter((s) => s.id !== id))
    } catch (requestError) {
      setError(requestError.message || 'Failed to delete subscription')
    }
  }

  const handleSaveSubscriber = async (updated) => {
    setError('')
    try {
      const nextPlanId = toPlanId(updated.plan, updated.planId)
      const dbStatus = (updated.status || 'Active').toLowerCase()
      const expiresAt = updated.renewal && !Number.isNaN(new Date(updated.renewal).getTime())
        ? new Date(updated.renewal).toISOString()
        : null

      const { error: updateErr } = await supabase
        .from('subscriptions')
        .update({
          plan_id: nextPlanId,
          status: dbStatus,
          expires_at: expiresAt,
        })
        .eq('id', updated.id)

      if (updateErr) {
        throw new Error(updateErr.message || 'Failed to update subscription')
      }

      const resolvedPlan = formatPlanName(nextPlanId)
      const resolvedAmount = derivePlanAmount(nextPlanId, updated.amount)
      setSubscribers((prev) =>
        prev.map((s) =>
          s.id === updated.id
            ? {
                ...s,
                ...updated,
                planId: nextPlanId,
                plan: resolvedPlan,
                amount: resolvedAmount,
              }
            : s
        )
      )
      setEditingSubscriber(null)
    } catch (requestError) {
      setError(requestError.message || 'Failed to update subscription')
    }
  }

  const filtered = subscribers.filter((subscriber) => {
    const status = (subscriber.status || '').toLowerCase()
    const matchesTab =
      tab === 'All'
        ? true
        : tab === 'Active'
        ? status === 'active'
        : tab === 'Expired'
        ? status === 'expired'
        : true

    if (!matchesTab) return false
    if (!query.trim()) return true

    const q = query.trim().toLowerCase()
    return (
      (subscriber.name || '').toLowerCase().includes(q) ||
      (subscriber.email || '').toLowerCase().includes(q) ||
      (subscriber.phone || '').toLowerCase().includes(q) ||
      (subscriber.id || '').toLowerCase().includes(q) ||
      (subscriber.plan || '').toLowerCase().includes(q) ||
      (subscriber.status || '').toLowerCase().includes(q)
    )
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)

  return (
    <section className="books-page subscribers-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + SUBSCRIBERS_PAGE_CSS }} />
      {editingSubscriber && (
        <SubscriberEditModal
          subscriber={editingSubscriber}
          onClose={() => setEditingSubscriber(null)}
          onSave={handleSaveSubscriber}
        />
      )}

      <div className="books-header">
        <div className="books-title">
          <h1>Subscribers</h1>
          <p>View and manage subscription members and plan details.</p>
        </div>

        <div className="books-stat-cards">
          <div
            className="books-stat-card total"
            onClick={() => changeTab('All')}
            title="All Subscribers"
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
              <span className="books-stat-label">All Subscribers</span>
              <strong className="books-stat-val">{counts.total}</strong>
            </div>
          </div>

          {error && <div className="books-load-error" role="alert">{error}</div>}

          <div
            className="books-stat-card active"
            onClick={() => changeTab('Active')}
            title="Active Subscribers"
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
            className="books-stat-card expired"
            onClick={() => changeTab('Expired')}
            title="Expired Subscribers"
          >
            <div className="books-stat-icon expired">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Expired</span>
              <strong className="books-stat-val">{counts.expired}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="books-tabs-row">
        <div className="books-tabs">
          <button type="button" className={tab === 'All' ? 'active' : ''} onClick={() => changeTab('All')}>
            All <span className={`books-tab-count ${tab === 'All' ? 'active-count' : ''}`}>{counts.total}</span>
          </button>
          <button type="button" className={tab === 'Active' ? 'active' : ''} onClick={() => changeTab('Active')}>
            Active <span className={`books-tab-count ${tab === 'Active' ? 'active-count' : ''}`}>{counts.active}</span>
          </button>
          <button type="button" className={tab === 'Expired' ? 'active' : ''} onClick={() => changeTab('Expired')}>
            Expired <span className={`books-tab-count ${tab === 'Expired' ? 'active-count' : ''}`}>{counts.expired}</span>
          </button>
        </div>

        <label className="books-search">
          <Icon name="search" />
          <input value={query} onChange={changeQuery} placeholder="Search subscribers…" />
        </label>
      </div>

      <div className="books-table-wrap">
        <div className="books-table-scroll">
          <table className="books-table subscribers-books-table">
            <colgroup>
              <col className="sc-col-sub" />
              <col className="sc-col-contact" />
              <col className="sc-col-plan" />
              <col className="sc-col-start" />
              <col className="sc-col-renewal" />
              <col className="sc-col-status" />
              <col className="sc-col-amount" />
              <col className="sc-col-actions" />
            </colgroup>
            <thead>
              <tr>
                <th className="sc-col-sub">SUBSCRIBER</th>
                <th className="sc-col-contact">CONTACT INFO</th>
                <th className="sc-col-plan">PLAN</th>
                <th className="sc-col-start">SUBSCRIBED ON</th>
                <th className="sc-col-renewal">RENEWAL DATE</th>
                <th className="sc-col-status">STATUS</th>
                <th className="sc-col-amount">AMOUNT</th>
                <th className="sc-col-actions">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={8} className="books-empty">Loading subscribers…</td></tr>
              )}
              {!loading && paginated.length === 0 && (
                <tr><td colSpan={8} className="books-empty">No subscribers found.</td></tr>
              )}
              {!loading && paginated.map((subscriber) => (
                <tr key={subscriber.id}>
                  <td className="sc-col-sub">
                    <div className="cust-identity">
                      <span className="cust-avatar" style={{ background: avatarColor(subscriber.name) }}>
                        {getInitials(subscriber.name)}
                      </span>
                      <span className="cust-name-wrap">
                        <strong>{subscriber.name}</strong>
                        <small>{subscriber.id}</small>
                      </span>
                    </div>
                  </td>
                  <td className="sc-col-contact">
                    <span className="cust-contact-wrap">
                      <span>{subscriber.email}</span>
                      <span>{subscriber.phone}</span>
                    </span>
                  </td>
                  <td className="sc-col-plan">{subscriber.plan}</td>
                  <td className="sc-col-start">{subscriber.subscribed}</td>
                  <td className="sc-col-renewal">{subscriber.renewal}</td>
                  <td className="sc-col-status">
                    <span className={`subscriber-status ${(subscriber.status || '').toLowerCase()}`}>
                      {subscriber.status}
                    </span>
                  </td>
                  <td className="sc-col-amount">₹{Number(subscriber.amount || 0).toLocaleString('en-IN')}</td>
                  <td className="sc-col-actions">
                    <SubscriberActionMenu
                      subscriber={subscriber}
                      onEdit={(sub) => setEditingSubscriber(sub)}
                      onDelete={remove}
                    />
                  </td>
                </tr>
              ))}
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
    </section>
  )
}

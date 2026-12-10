import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../config/supabase'
import Icon from './components/Icon'
import { BOOKS_PAGE_CSS } from './BooksPage'
import { DISCOUNT_PAGE_CSS } from './DiscountCodesPage'
import {
  SUBSCRIBERS_PAGE_CSS,
  SubscriberActionMenu,
  SubscriberEditModal,
  derivePlanAmount,
  formatPlanName,
  mapSubscriptionRow,
  toPlanId,
} from './SubscribersPage'

const CUSTOMERS_PAGE_CSS = `
/* ── Customers Page ── */
.customers-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  display: flex;
  flex-direction: column;
  background: #fff;
  overflow: visible;
}

.customers-page > * {
  flex-shrink: 0;
}

.customers-page .books-table-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 0 32px;
}

.customers-books-table {
  width: 100%;
  min-width: 1020px;
  border-collapse: collapse;
  table-layout: fixed;
}

.customers-books-table th,
.customers-books-table td {
  box-sizing: border-box;
  padding: 0 12px;
}

.customers-books-table .cc-col-customer { width: 210px; }
.customers-books-table .cc-col-id { width: 110px; white-space: nowrap; }
.customers-books-table .cc-col-contact { width: 210px; }
.customers-books-table .cc-col-location { width: 110px; }
.customers-books-table .cc-col-since { width: 110px; }
.customers-books-table .cc-col-orders { width: 100px; }
.customers-books-table .cc-col-spent { width: 90px; }
.customers-books-table .cc-col-status { width: 110px; }
.customers-books-table .cc-col-actions { width: 80px; text-align: center; }

.customers-books-table th.cc-col-status,
.customers-books-table td.cc-col-status,
.customers-books-table th.cc-col-actions,
.customers-books-table td.cc-col-actions {
  text-align: center;
}

.customers-books-table .cc-col-location,
.customers-books-table .cc-col-since,
.customers-books-table .cc-col-orders,
.customers-books-table .cc-col-spent {
  color: #4a5850;
  font-size: 13px;
}

.customer-status {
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
.customer-status.active { color: #38842c; background: #edf8eb; }
.customer-status.blocked { color: #c0392b; background: #fcebea; }

/* Customer cell */
.cust-identity { display: flex; align-items: center; gap: 12px; }
.cust-avatar { flex-shrink: 0; width: 38px; height: 38px; display: grid; place-items: center; border-radius: 50%; color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; }
.cust-name-wrap { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cust-name-wrap strong { color: #1e2a24; font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cust-name-wrap small { color: #9aa39d; font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* Contact cell */
.cust-contact-wrap { display: flex; flex-direction: column; gap: 2px; }
.cust-contact-wrap span { color: #4a5850; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* Other cells */
.cc-location, .cc-since, .cc-orders, .cc-spent { color: #4a5850; font-size: 13px; }

/* Action buttons */
.cust-actions { display: flex; align-items: center; justify-content: flex-end; gap: 6px; }
.cust-edit-btn { width: auto; height: 30px; margin: 0; padding: 0 14px; border: 1.5px solid #d0dcd4; border-radius: 6px; color: #3a4a42; background: #fff; font: 600 12px var(--dashboard-font); }
.cust-edit-btn:hover { border-color: #54ae44; color: #54ae44; background: #f4fbf2; box-shadow: none; }
.cust-del-btn { width: 30px; height: 30px; display: grid; place-items: center; margin: 0; padding: 0; border: 1.5px solid #f5c6c3; border-radius: 6px; color: #c0392b; background: #fff; font-size: 14px; }
.cust-del-btn:hover { background: #fdf0ef; box-shadow: none; }

/* Filter dropdown styling */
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

.subscriber-status.expiring-soon,
.subscriber-status.expiring_soon,
.subscriber-status.expiring {
  color: #c05621;
  background: #feebc8;
}

/* Empty */
.customers-empty { text-align: center; color: #9aa39d; font-size: 13px; padding: 48px 0 !important; }

/* Footer */
.customers-footer { flex-shrink: 0; padding: 14px 32px; border-top: 1px solid #edf2ee; color: #7a8a82; font-size: 12px; background: #fff; }

@media (max-width: 700px) {
  .customers-page { inset: 58px 0 0 55px; }
  .customers-header { padding: 18px 14px 14px; flex-direction: column; gap: 12px; }
  .customers-header-right { width: 100%; }
  .customers-search { flex: 1; }
  .customers-table-wrap { padding: 0 14px; }
  .customers-footer { padding: 12px 14px; }
}
`

function getInitials(name = '') {
  return name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() || '').slice(0, 3).join('')
}

const avatarColors = ['#2ecc71', '#3498db', '#9b59b6', '#e67e22', '#e74c3c', '#1abc9c', '#f39c12']
function avatarColor(name = '') {
  let h = 0
  for (let c of name) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff
  return avatarColors[Math.abs(h) % avatarColors.length]
}

function CustomerActionMenu({ customer, onEdit, onToggleBlock, onDelete }) {
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  const isBlocked = (customer.status || '').toLowerCase() === 'blocked'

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
        aria-label="Customer actions"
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
              onEdit(customer)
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
            onClick={() => {
              setIsOpen(false)
              onToggleBlock(customer)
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
              onDelete(customer.id)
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

function CustomerEditModal({ customer, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    name: customer?.name || '',
    email: customer?.email || '',
    phone: customer?.phone || '',
    location: customer?.location || '',
    status: customer?.status || 'Active',
    orders: customer?.orders ?? 0,
    spent: customer?.spent ?? 0,
  }))

  if (!customer) return null

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave({
      ...customer,
      ...form,
      orders: Number(form.orders) || 0,
      spent: Number(form.spent) || 0,
    })
  }

  return createPortal(
    <div className="discount-modal-overlay" onClick={onClose}>
      <form className="discount-modal" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
        <div className="discount-modal-header">
          <h2>Edit Customer</h2>
          <button type="button" className="discount-modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="discount-modal-grid">
          <label className="discount-field">
            <span>Customer Name</span>
            <input value={form.name} onChange={updateField('name')} required autoFocus />
          </label>
          <label className="discount-field">
            <span>Customer ID</span>
            <input value={customer.customerId || '—'} disabled style={{ background: '#f5f7f9', cursor: 'not-allowed' }} />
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
            <span>Location</span>
            <input type="text" value={form.location} onChange={updateField('location')} placeholder="e.g. Mumbai, Delhi" />
          </label>
          <label className="discount-field">
            <span>Status</span>
            <select value={form.status} onChange={updateField('status')}>
              <option value="Active">Active</option>
              <option value="Blocked">Blocked</option>
            </select>
          </label>
          <label className="discount-field">
            <span>Orders</span>
            <input type="number" min="0" value={form.orders} onChange={updateField('orders')} />
          </label>
          <label className="discount-field">
            <span>Total Spent (₹)</span>
            <input type="number" min="0" value={form.spent} onChange={updateField('spent')} />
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

export default function CustomersPage({ initialTab = 'All' }) {
  const [customers, setCustomers] = useState([])
  const [subscribers, setSubscribers] = useState([])
  const [tab, setTab] = useState(initialTab)
  const [subscriberFilter, setSubscriberFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [subscriberError, setSubscriberError] = useState('')
  const [subscriberLoading, setSubscriberLoading] = useState(true)
  const [referenceTime] = useState(() => Date.now())
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [editingSubscriber, setEditingSubscriber] = useState(null)
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab)
      setCurrentPage(1)
    }
  }, [initialTab])

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const [{ data: usersData, error: usersErr }, { data: ordersData }] = await Promise.all([
        supabase.from('users').select('*').order('created_at', { ascending: false }),
        supabase.from('orders').select('user_id, total'),
      ])
      if (usersErr) {
        throw new Error(usersErr.message || 'Failed to load customers')
      }
      const orderStats = new Map()
      for (const o of ordersData || []) {
        const uid = String(o.user_id || '')
        const prev = orderStats.get(uid) || { count: 0, spent: 0 }
        orderStats.set(uid, { count: prev.count + 1, spent: prev.spent + Number(o.total || 0) })
      }
      const customerUsers = (usersData || []).filter(
        (u) => !u.role || String(u.role).toLowerCase() === 'customer'
      )
      setCustomers(customerUsers.map((u) => {
        const stats = orderStats.get(String(u.id)) || orderStats.get(String(u.customer_id || '')) || { count: 0, spent: 0 }
        return {
          ...u,
          id: u.customer_id || u.id,
          _id: u.id,
          customerId: u.customer_id || '',
          createdAt: u.created_at,
          location: u.location || '—',
          since: u.created_at ? new Date(u.created_at).toLocaleDateString() : '—',
          orders: stats.count,
          spent: stats.spent,
          status: u.status || (u.is_blocked ? 'Blocked' : 'Active'),
        }
      }))
    } catch (requestError) {
      setFetchError(requestError.message || 'Failed to load customers')
      setCustomers([])
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchSubscribers = useCallback(async () => {
    setSubscriberLoading(true)
    setSubscriberError('')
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
      setSubscriberError(requestError.message || 'Failed to load subscribers')
    } finally {
      setSubscriberLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchCustomers, 0)
    return () => window.clearTimeout(timer)
  }, [fetchCustomers])

  useEffect(() => {
    const timer = window.setTimeout(fetchSubscribers, 0)
    return () => window.clearTimeout(timer)
  }, [fetchSubscribers])

  const isExpiringSoon = (subscriber) => {
    const status = (subscriber.status || '').toLowerCase()
    if (status.includes('expiring')) return true
    if (status === 'expired') return false
    if (subscriber.renewal) {
      const renewalTime = new Date(subscriber.renewal).getTime()
      if (!isNaN(renewalTime)) {
        const diffDays = (renewalTime - referenceTime) / (1000 * 60 * 60 * 24)
        if (diffDays >= 0 && diffDays <= 30) return true
      }
    }
    return false
  }

  const counts = {
    total: customers.length,
    active: customers.filter((c) => (c.status || '').toLowerCase() === 'active').length,
    blocked: customers.filter((c) => (c.status || '').toLowerCase() === 'blocked').length,
    subscribers: subscribers.length,
  }

  const subCounts = {
    all: subscribers.length,
    active: subscribers.filter((s) => (s.status || '').toLowerCase() === 'active').length,
    expired: subscribers.filter((s) => (s.status || '').toLowerCase() === 'expired').length,
    expiring: subscribers.filter(isExpiringSoon).length,
  }

  const changeTab = (nextTab) => {
    setTab(nextTab)
    setCurrentPage(1)
    if (nextTab !== 'Subscribers') {
      setSubscriberFilter('All')
    }
  }

  const changeQuery = (e) => {
    setQuery(e.target.value)
    setCurrentPage(1)
  }

  const removeCustomer = async (id) => {
    if (!window.confirm('Delete this customer? This cannot be undone.')) return
    setFetchError('')
    try {
      const target = customers.find((c) => c.id === id || c._id === id)
      const dbId = target?._id || id
      const { error: delErr } = await supabase
        .from('users')
        .delete()
        .eq('id', dbId)
      if (delErr) {
        throw new Error(delErr.message || 'Failed to delete customer')
      }
      setCustomers((prev) => prev.filter((c) => c.id !== id && c._id !== dbId))
    } catch (requestError) {
      setFetchError(requestError.message || 'Failed to delete customer')
    }
  }

  const removeSubscriber = async (id) => {
    if (!window.confirm('Delete this subscription? This cannot be undone.')) return
    setSubscriberError('')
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
      setSubscriberError(requestError.message || 'Failed to delete subscription')
    }
  }

  const handleToggleBlock = async (customer) => {
    setFetchError('')
    const nextBlocked = (customer.status || '').toLowerCase() !== 'blocked'
    const nextStatus = nextBlocked ? 'Blocked' : 'Active'
    const dbId = customer._id || customer.id
    const payload = 'is_blocked' in customer
      ? { status: nextStatus, is_blocked: nextBlocked }
      : { status: nextStatus }
    try {
      const { error: updateErr } = await supabase
        .from('users')
        .update(payload)
        .eq('id', dbId)
      if (updateErr) {
        throw new Error(updateErr.message || 'Failed to update customer status')
      }
      setCustomers((prev) =>
        prev.map((c) =>
          (c._id || c.id) === dbId
            ? { ...c, status: nextStatus, ...('is_blocked' in c ? { is_blocked: nextBlocked } : {}) }
            : c
        )
      )
    } catch (requestError) {
      setFetchError(requestError.message || 'Failed to update customer status')
    }
  }

  const handleSaveCustomer = async (updated) => {
    setFetchError('')
    try {
      const dbId = updated._id || updated.id
      const payload = {
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        location: updated.location,
        status: updated.status,
      }
      if ('is_blocked' in updated) {
        payload.is_blocked = (updated.status || '').toLowerCase() === 'blocked'
      }
      const { error: updateErr } = await supabase
        .from('users')
        .update(payload)
        .eq('id', dbId)
      if (updateErr) {
        throw new Error(updateErr.message || 'Failed to update customer')
      }
      setCustomers((prev) =>
        prev.map((c) => ((c._id || c.id) === dbId ? { ...c, ...updated } : c))
      )
      setEditingCustomer(null)
    } catch (requestError) {
      setFetchError(requestError.message || 'Failed to update customer')
    }
  }

  const handleSaveSubscriber = async (updated) => {
    setSubscriberError('')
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
      setSubscriberError(requestError.message || 'Failed to update subscription')
    }
  }

  const isSubscribersTab = tab === 'Subscribers'

  const filteredSubscribers = subscribers.filter((s) => {
    const status = (s.status || '').toLowerCase()
    const matchesFilter =
      subscriberFilter === 'All'
        ? true
        : subscriberFilter === 'Active'
        ? status === 'active'
        : subscriberFilter === 'Expired'
        ? status === 'expired'
        : subscriberFilter === 'Expiring soon'
        ? isExpiringSoon(s)
        : true

    if (!matchesFilter) return false
    if (!query.trim()) return true

    const q = query.trim().toLowerCase()
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.phone || '').toLowerCase().includes(q) ||
      String(s.id || '').toLowerCase().includes(q) ||
      (s.plan || '').toLowerCase().includes(q) ||
      (s.status || '').toLowerCase().includes(q)
    )
  })

  const filteredCustomers = customers.filter((c) => {
    const status = (c.status || '').toLowerCase()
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
      (c.name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      String(c.id || '').toLowerCase().includes(q) ||
      (c.location || '').toLowerCase().includes(q) ||
      status.includes(q)
    )
  })

  const currentList = isSubscribersTab ? filteredSubscribers : filteredCustomers
  const totalPages = Math.max(1, Math.ceil(currentList.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = currentList.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)

  return (
    <section className="books-page customers-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + CUSTOMERS_PAGE_CSS + '\n' + SUBSCRIBERS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS }} />
      {editingCustomer && (
        <CustomerEditModal
          customer={editingCustomer}
          onClose={() => setEditingCustomer(null)}
          onSave={handleSaveCustomer}
        />
      )}
      {editingSubscriber && (
        <SubscriberEditModal
          subscriber={editingSubscriber}
          onClose={() => setEditingSubscriber(null)}
          onSave={handleSaveSubscriber}
        />
      )}

      <div className="books-header">
        <div className="books-title">
          <h1>Customers</h1>
          <p>View and manage registered customers and account status.</p>
        </div>

        <div className="books-stat-cards">
          <div
            className={`books-stat-card total ${tab === 'All' ? 'active' : ''}`}
            onClick={() => changeTab('All')}
            title="All Customers"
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
              <span className="books-stat-label">All Customers</span>
              <strong className="books-stat-val">{counts.total}</strong>
            </div>
          </div>

          <div
            className={`books-stat-card active ${tab === 'Active' ? 'active' : ''}`}
            onClick={() => changeTab('Active')}
            title="Active Customers"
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
            title="Blocked Customers"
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

          <div
            className={`books-stat-card total ${tab === 'Subscribers' ? 'active' : ''}`}
            onClick={() => changeTab('Subscribers')}
            title="Subscribers"
          >
            <div className="books-stat-icon" style={{ background: '#eaf5eb', color: '#2e7d32' }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Subscribers</span>
              <strong className="books-stat-val">{counts.subscribers}</strong>
            </div>
          </div>
        </div>
      </div>

      {(isSubscribersTab ? subscriberError : fetchError) && (
        <div className="books-load-error" role="status">
          ⚠️ {isSubscribersTab ? subscriberError : fetchError}
        </div>
      )}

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
          <button type="button" className={tab === 'Subscribers' ? 'active' : ''} onClick={() => changeTab('Subscribers')}>
            Subscribers <span className={`books-tab-count ${tab === 'Subscribers' ? 'active-count' : ''}`}>{counts.subscribers}</span>
          </button>
        </div>

        <div className="books-tabs-actions">
          {isSubscribersTab && (
            <div className="subscriber-filter-wrap">
              <svg className="subscriber-filter-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
              <select
                className="subscriber-filter-select"
                value={subscriberFilter}
                onChange={(e) => {
                  setSubscriberFilter(e.target.value)
                  setCurrentPage(1)
                }}
                aria-label="Filter subscribers by status"
                title="Filter subscribers"
              >
                <option value="All">All Statuses ({subCounts.all})</option>
                <option value="Active">Active ({subCounts.active})</option>
                <option value="Expired">Expired ({subCounts.expired})</option>
                <option value="Expiring soon">Expiring soon ({subCounts.expiring})</option>
              </select>
            </div>
          )}

          <label className="books-search">
            <Icon name="search" />
            <input
              value={query}
              onChange={changeQuery}
              placeholder={isSubscribersTab ? 'Search subscribers…' : 'Search customers…'}
            />
          </label>
        </div>
      </div>

      <div className="books-table-wrap">
        <div className="books-table-scroll">
          {isSubscribersTab ? (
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
                {subscriberLoading && (
                  <tr><td colSpan={8} className="books-empty">Loading subscribers…</td></tr>
                )}
                {!subscriberLoading && paginated.length === 0 && (
                  <tr><td colSpan={8} className="books-empty">No subscribers found.</td></tr>
                )}
                {!subscriberLoading && paginated.map((subscriber) => (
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
                      <span className={`subscriber-status ${(subscriber.status || '').toLowerCase().replace(/\s+/g, '-')}`}>
                        {subscriber.status}
                      </span>
                    </td>
                    <td className="sc-col-amount">₹{Number(subscriber.amount || 0).toLocaleString('en-IN')}</td>
                    <td className="sc-col-actions">
                      <SubscriberActionMenu
                        subscriber={subscriber}
                        onEdit={(sub) => setEditingSubscriber(sub)}
                        onDelete={removeSubscriber}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="books-table customers-books-table">
              <colgroup>
                <col className="cc-col-customer" />
                <col className="cc-col-id" />
                <col className="cc-col-contact" />
                <col className="cc-col-location" />
                <col className="cc-col-since" />
                <col className="cc-col-orders" />
                <col className="cc-col-spent" />
                <col className="cc-col-status" />
                <col className="cc-col-actions" />
              </colgroup>
              <thead>
                <tr>
                  <th className="cc-col-customer">CUSTOMER</th>
                  <th className="cc-col-id">CUSTOMER ID</th>
                  <th className="cc-col-contact">CONTACT INFO</th>
                  <th className="cc-col-location">LOCATION</th>
                  <th className="cc-col-since">CLIENT SINCE</th>
                  <th className="cc-col-orders">ORDERS</th>
                  <th className="cc-col-spent">SPENT</th>
                  <th className="cc-col-status">STATUS</th>
                  <th className="cc-col-actions">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr><td colSpan={9} className="books-empty">Loading customers…</td></tr>
                )}
                {!loading && paginated.length === 0 && (
                  <tr><td colSpan={9} className="books-empty">No customers found.</td></tr>
                )}
                {!loading && paginated.map((c) => (
                  <tr key={c.id}>
                    <td className="cc-col-customer">
                      <div className="cust-identity">
                        <span className="cust-avatar" style={{ background: avatarColor(c.name) }}>
                          {getInitials(c.name)}
                        </span>
                        <span className="cust-name-wrap">
                          <strong>{c.name}</strong>
                        </span>
                      </div>
                    </td>
                    <td className="cc-col-id">{c.customerId || '—'}</td>
                    <td className="cc-col-contact">
                      <span className="cust-contact-wrap">
                        <span>{c.email}</span>
                        <span>{c.phone}</span>
                      </span>
                    </td>
                    <td className="cc-col-location">{c.location || '—'}</td>
                    <td className="cc-col-since">{c.since || '—'}</td>
                    <td className="cc-col-orders">{c.orders ?? 0} orders</td>
                    <td className="cc-col-spent">₹{Number(c.spent || 0).toLocaleString('en-IN')}</td>
                    <td className="cc-col-status">
                      <span className={`customer-status ${(c.status || '').toLowerCase() === 'blocked' ? 'blocked' : 'active'}`}>
                        {(c.status || '').toLowerCase() === 'blocked' ? 'Blocked' : 'Active'}
                      </span>
                    </td>
                    <td className="cc-col-actions">
                      <CustomerActionMenu
                        customer={c}
                        onEdit={(cust) => setEditingCustomer(cust)}
                        onToggleBlock={handleToggleBlock}
                        onDelete={removeCustomer}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {(!isSubscribersTab ? !loading : true) && (
        <div className="books-footer">
          <span className="books-showing">
            Showing {currentList.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to {Math.min(safeCurrentPage * pageSize, currentList.length)} of {currentList.length} entries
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

export { getInitials, avatarColor }

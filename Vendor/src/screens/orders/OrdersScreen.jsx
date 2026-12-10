import { useEffect, useState } from 'react'
import { supabase } from '../../config/supabase'

function OrdersScreen({ vendor }) {
  const [filter, setFilter] = useState('All')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const statuses = ['All', 'Pending', 'Shipped', 'Delivered', 'Cancelled']

  useEffect(() => {
    let active = true
    const loadOrders = async () => {
      setLoading(true)
      setError('')
      try {
        const [{ data: booksRows, error: booksErr }, { data: orderRows, error: ordersErr }, { data: userRows }] = await Promise.all([
          supabase.from('books').select('id, book_id, title, vendor, publisher_name'),
          supabase.from('orders').select('*').order('created_at', { ascending: false }),
          supabase.from('users').select('id, customer_id, name, phone, email'),
        ])

        if (booksErr) throw new Error(booksErr.message || 'Unable to load store books.')
        if (ordersErr) throw new Error(ordersErr.message || 'Unable to load orders.')

        const storeName = String(vendor?.storeName || '').toLocaleLowerCase()
        const vendorCode = String(vendor?.vendorId || '').toLocaleLowerCase()
        const vendorId = String(vendor?._id || vendor?.id || '')

        const vendorBooks = (booksRows || []).filter(b => (
          (vendorId && String(b.vendor || '') === vendorId) ||
          (vendorCode && String(b.vendor || '').toLocaleLowerCase() === vendorCode) ||
          (storeName && [b.vendor, b.publisher_name].some(v => String(v || '').toLocaleLowerCase() === storeName))
        ))

        const vendorBookIds = new Set(
          vendorBooks.flatMap(b => [String(b.id || ''), String(b.book_id || '')]).filter(Boolean)
        )
        const vendorBookTitles = new Set(
          vendorBooks.map(b => String(b.title || '').toLowerCase()).filter(Boolean)
        )

        const usersMap = new Map()
        ;(userRows || []).forEach(u => {
          if (u.id) usersMap.set(String(u.id), u)
          if (u.customer_id) usersMap.set(String(u.customer_id), u)
        })

        const matchedOrders = (orderRows || []).filter(order => {
          const items = Array.isArray(order.items) ? order.items : []
          if (vendorBookIds.size === 0 && vendorBookTitles.size === 0) return false
          return items.some(item => {
            const itemBookId = String(item?.bookId || item?.book_id || item?.id || '')
            const itemTitle = String(item?.title || '').toLowerCase()
            const itemVendor = String(item?.vendor || item?.publisherName || '').toLowerCase()
            return (
              (itemBookId && vendorBookIds.has(itemBookId)) ||
              (itemTitle && vendorBookTitles.has(itemTitle)) ||
              (storeName && itemVendor === storeName)
            )
          })
        }).map(order => {
          const items = Array.isArray(order.items) ? order.items : []
          const customer = usersMap.get(String(order.user_id || ''))
          const bookNames = items.map(i => i?.title || 'Book').join(', ')
          return {
            id: order.id,
            orderId: order.order_id || order.id,
            book: bookNames || '—',
            customer: customer?.name || order.user_id || 'Customer',
            phone: customer?.phone || '—',
            amount: Number(order.total || 0),
            date: order.created_at
              ? new Date(order.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
              : (order.date || '—'),
            status: order.status || 'Pending',
          }
        })

        if (active) setOrders(matchedOrders)
      } catch (err) {
        if (active) setError(err.message || 'Unable to load orders.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadOrders()
    return () => { active = false }
  }, [vendor?._id, vendor?.id, vendor?.storeName, vendor?.vendorId])

  const matchesStatus = (orderStatus, tabStatus) => {
    if (tabStatus === 'All') return true
    const normalized = String(orderStatus || '').toLowerCase()
    if (tabStatus === 'Pending') return ['pending', 'confirmed', 'processing'].includes(normalized)
    return normalized === tabStatus.toLowerCase()
  }

  const filtered = orders.filter(o => matchesStatus(o.status, filter))

  return (
    <div className="vd-page">
      <div className="vd-page-header">
        <div><h1>Orders</h1><p>Track and manage customer orders</p></div>
      </div>
      <div className="vd-tabs">
        {statuses.map(status => (
          <button key={status} className={`vd-tab ${filter === status ? 'active' : ''}`} onClick={() => setFilter(status)} type="button">
            {status}<span className="vd-tab-count">{orders.filter(o => matchesStatus(o.status, status)).length}</span>
          </button>
        ))}
      </div>
      {error && <p className="form-message form-message--error" role="alert">{error}</p>}
      <div className="vd-table-wrap">
        <table className="vd-table">
          <thead><tr><th>Order ID</th><th>Book</th><th>Customer</th><th>Phone</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: '#94a09b' }}>Loading orders…</td></tr>
            ) : filtered.length > 0 ? filtered.map(order => (
              <tr key={order.id}>
                <td>{order.orderId}</td>
                <td>{order.book}</td>
                <td>{order.customer}</td>
                <td>{order.phone}</td>
                <td>₹{order.amount.toFixed(2)}</td>
                <td>{order.date}</td>
                <td><span className="vd-badge">{order.status}</span></td>
              </tr>
            )) : (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: '#94a09b' }}>No orders available.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="vd-footer-note">Showing {filtered.length} of {orders.length} orders.</p>
    </div>
  )
}

export default OrdersScreen

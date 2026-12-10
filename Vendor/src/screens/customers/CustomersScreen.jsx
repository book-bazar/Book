import { useEffect, useState } from 'react'
import { supabase } from '../../config/supabase'

function CustomersScreen({ vendor }) {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const loadCustomers = async () => {
      setLoading(true)
      setError('')
      try {
        const [{ data: booksRows, error: booksErr }, { data: orderRows, error: ordersErr }, { data: userRows }] = await Promise.all([
          supabase.from('books').select('id, book_id, title, vendor, publisher_name'),
          supabase.from('orders').select('id, user_id, items, total, created_at'),
          supabase.from('users').select('id, customer_id, name, phone, email, created_at'),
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

        const customerStats = new Map()
        ;(orderRows || []).forEach(order => {
          const items = Array.isArray(order.items) ? order.items : []
          const isVendorOrder = items.some(item => {
            const itemBookId = String(item?.bookId || item?.book_id || item?.id || '')
            const itemTitle = String(item?.title || '').toLowerCase()
            const itemVendor = String(item?.vendor || item?.publisherName || '').toLowerCase()
            return (
              (itemBookId && vendorBookIds.has(itemBookId)) ||
              (itemTitle && vendorBookTitles.has(itemTitle)) ||
              (storeName && itemVendor === storeName)
            )
          })
          if (!isVendorOrder) return

          const key = String(order.user_id || '')
          if (!key) return
          const user = usersMap.get(key)
          const existing = customerStats.get(key) || {
            id: key,
            name: user?.name || key,
            contact: user?.phone || user?.email || '—',
            orders: 0,
            totalSpent: 0,
            memberSince: user?.created_at || order.created_at || '',
          }
          existing.orders += 1
          existing.totalSpent += Number(order.total || 0)
          customerStats.set(key, existing)
        })

        if (active) setCustomers(Array.from(customerStats.values()))
      } catch (err) {
        if (active) setError(err.message || 'Unable to load customers.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadCustomers()
    return () => { active = false }
  }, [vendor?._id, vendor?.id, vendor?.storeName, vendor?.vendorId])

  return (
    <div className="vd-page">
      <div className="vd-page-header">
        <div><h1>Customers</h1><p>People who bought from your store</p></div>
      </div>
      {error && <p className="form-message form-message--error" role="alert">{error}</p>}
      <div className="vd-table-wrap">
        <table className="vd-table">
          <thead><tr><th>Customer</th><th>Contact</th><th>Orders</th><th>Total Spent</th><th>Member Since</th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: '#94a09b' }}>Loading customers…</td></tr>
            ) : customers.length > 0 ? customers.map(c => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.contact}</td>
                <td>{c.orders}</td>
                <td>₹{c.totalSpent.toFixed(2)}</td>
                <td>{c.memberSince ? new Date(c.memberSince).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</td>
              </tr>
            )) : (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: '#94a09b' }}>No customer orders found yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default CustomersScreen

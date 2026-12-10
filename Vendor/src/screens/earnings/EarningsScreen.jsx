import { useEffect, useState } from 'react'
import { supabase } from '../../config/supabase'

function EarningsScreen({ vendor }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [transactions, setTransactions] = useState([])
  const [summary, setSummary] = useState({ totalRevenue: 0, orderCount: 0, avgOrder: 0 })

  useEffect(() => {
    let active = true
    const loadEarnings = async () => {
      setLoading(true)
      setError('')
      try {
        const [{ data: booksRows, error: booksErr }, { data: orderRows, error: ordersErr }] = await Promise.all([
          supabase.from('books').select('id, book_id, title, vendor, publisher_name'),
          supabase.from('orders').select('id, order_id, items, total, payment, status, created_at').order('created_at', { ascending: false }),
        ])

        if (booksErr) throw new Error(booksErr.message || 'Unable to load store books.')
        if (ordersErr) throw new Error(ordersErr.message || 'Unable to load earnings.')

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

        const matched = (orderRows || []).filter(order => {
          const items = Array.isArray(order.items) ? order.items : []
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
        })

        const totalRevenue = matched.reduce((sum, o) => sum + Number(o.total || 0), 0)
        const orderCount = matched.length
        const avgOrder = orderCount > 0 ? totalRevenue / orderCount : 0

        if (active) {
          setSummary({ totalRevenue, orderCount, avgOrder })
          setTransactions(matched.map(o => ({
            id: o.id,
            orderId: o.order_id || o.id,
            payment: o.payment || 'UPI',
            amount: Number(o.total || 0),
            status: o.status || 'Confirmed',
            date: o.created_at
              ? new Date(o.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
              : '—',
          })))
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load earnings.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadEarnings()
    return () => { active = false }
  }, [vendor?._id, vendor?.id, vendor?.storeName, vendor?.vendorId])

  return (
    <div className="vd-page">
      <div className="vd-page-header">
        <div><h1>Earnings</h1><p>Track revenue and payouts for your store</p></div>
      </div>

      <div className="vd-books-stats" style={{ marginBottom: 20 }}>
        <div className="vd-books-stat total">
          <span className="vd-books-stat-label">Total Revenue</span>
          <strong className="vd-books-stat-value">₹{summary.totalRevenue.toFixed(2)}</strong>
        </div>
        <div className="vd-books-stat active">
          <span className="vd-books-stat-label">Total Orders</span>
          <strong className="vd-books-stat-value">{summary.orderCount}</strong>
        </div>
        <div className="vd-books-stat pending">
          <span className="vd-books-stat-label">Avg. Order Value</span>
          <strong className="vd-books-stat-value">₹{summary.avgOrder.toFixed(2)}</strong>
        </div>
      </div>

      {error && <p className="form-message form-message--error" role="alert">{error}</p>}

      <div className="vd-table-wrap">
        <table className="vd-table">
          <thead><tr><th>Order ID</th><th>Payment Method</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: '#94a09b' }}>Loading earnings…</td></tr>
            ) : transactions.length > 0 ? transactions.map(tx => (
              <tr key={tx.id}>
                <td>{tx.orderId}</td>
                <td>{tx.payment}</td>
                <td>₹{tx.amount.toFixed(2)}</td>
                <td>{tx.date}</td>
                <td><span className="vd-badge">{tx.status}</span></td>
              </tr>
            )) : (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: '#94a09b' }}>No transactions recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default EarningsScreen

import { useEffect, useState } from 'react'
import Icon from '../../components/common/Icon'
import { supabase } from '../../config/supabase'

function BooksScreen({ vendor, onOpenBook }) {
  const [tab, setTab] = useState('Active')
  const [query, setQuery] = useState('')
  const [openActionBookId, setOpenActionBookId] = useState(null)
  const [selectedBookIds, setSelectedBookIds] = useState([])
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const tabs = ['Active', 'Requested']
  const stats = [
    { label: 'Total Books', value: books.length, tone: 'total' },
    { label: 'Active', value: books.filter(book => book.status === 'Active').length, tone: 'active' },
    { label: 'Requested', value: books.filter(book => book.status === 'Requested').length, tone: 'pending' },
  ]
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    if (!openActionBookId) return undefined
    const handleOutside = (event) => {
      if (!event.target.closest('.vd-books-action-cell')) {
        setOpenActionBookId(null)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [openActionBookId])

  useEffect(() => {
    let active = true
    const fetchBooks = async () => {
      setLoading(true)
      setError('')
      try {
        const { data: rows, error: fetchError } = await supabase
          .from('books')
          .select('*')
          .order('created_at', { ascending: false })

        if (fetchError) {
          throw new Error(fetchError.message || 'Unable to load books.')
        }

        const storeName = String(vendor?.storeName || '').toLocaleLowerCase()
        const vendorCode = String(vendor?.vendorId || '').toLocaleLowerCase()
        const vendorId = String(vendor?._id || vendor?.id || '')
        const vendorBooks = (rows || []).filter(book => (
          (vendorId && String(book.vendor || '') === vendorId) ||
          (vendorCode && String(book.vendor || '').toLocaleLowerCase() === vendorCode) ||
          (storeName && [book.vendor, book.publisher_name].some(value => String(value || '').toLocaleLowerCase() === storeName))
        )).map(book => {
          const rawStatus = String(book.status || '').toLowerCase()
          const stockNum = Number(book.stock ?? (book.book_stock ? Number(book.book_stock) : 0))
          return {
            id: String(book.book_id || book.id),
            title: book.title || 'Untitled',
            genre: book.category || '—',
            mrp: Number(book.price || 0),
            price: Number(book.app_price || book.price || 0),
            stock: stockNum,
            available: Boolean(book.live && stockNum > 0),
            status: ['requested', 'pending'].includes(rawStatus) ? 'Requested' : 'Active',
            image: book.image || '',
            raw: book,
          }
        })
        if (active) setBooks(vendorBooks)
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load books.')
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchBooks()
    return () => { active = false }
  }, [vendor?._id, vendor?.id, vendor?.storeName])

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = books.filter(book => {
    const matchesTab = book.status === tab
    const matchesQuery = !normalizedQuery
      || [book.id, book.title, book.genre, book.status].some(value => value.toLowerCase().includes(normalizedQuery))
    return matchesTab && matchesQuery
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)
  const allVisibleBooksSelected = paginated.length > 0
    && paginated.every(book => selectedBookIds.includes(book.id))

  const changeTab = status => {
    setTab(status)
    setCurrentPage(1)
    setSelectedBookIds([])
    setOpenActionBookId(null)
  }

  const changeQuery = event => {
    setQuery(event.target.value)
    setCurrentPage(1)
    setSelectedBookIds([])
    setOpenActionBookId(null)
  }

  const toggleBookSelection = id => {
    setSelectedBookIds(currentIds => (
      currentIds.includes(id) ? currentIds.filter(bookId => bookId !== id) : [...currentIds, id]
    ))
  }

  const toggleVisibleBooksSelection = () => {
    setSelectedBookIds(currentIds => (
      allVisibleBooksSelected
        ? currentIds.filter(id => !paginated.some(book => book.id === id))
        : [...new Set([...currentIds, ...paginated.map(book => book.id)])]
    ))
  }

  return (
    <div className="vd-page vd-books-page">
      <div className="vd-books-header">
        <div className="vd-page-header-title"><h1>My Books</h1><p>Manage your book inventory</p></div>
        <div className="vd-books-stats" aria-label="Book summary">
          {stats.map(stat => (
            <div key={stat.label} className={`vd-books-stat ${stat.tone}`}>
              <span className={`vd-books-stat-icon ${stat.tone}`}><Icon name="books" /></span>
              <span className="vd-books-stat-label">{stat.label}</span>
              <strong className="vd-books-stat-value">{stat.value}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="vd-books-controls">
        <div className="vd-books-tabs vd-tabs" role="tablist" aria-label="Filter books by status">
          {tabs.map(status => (
            <button
              key={status}
              className={`vd-tab ${tab === status ? 'active' : ''}`}
              onClick={() => changeTab(status)}
              type="button"
              role="tab"
              aria-selected={tab === status}
            >
              {status}
              <span className="vd-tab-count">{books.filter(book => book.status === status).length}</span>
            </button>
          ))}
        </div>
        <label className="vd-books-search">
          <Icon name="search" />
          <input
            type="search"
            value={query}
            onChange={changeQuery}
            placeholder="Search books"
            aria-label="Search books"
          />
        </label>
      </div>

      {error && <p className="form-message form-message--error" role="alert">{error}</p>}
      <div className="vd-table-wrap vd-books-table-wrap">
        <table className="vd-table">
          <colgroup>
            <col className="vd-books-col-select" /><col className="vd-books-col-sno" />
            <col className="vd-books-col-image" /><col className="vd-books-col-name" />
            <col className="vd-books-col-id" /><col className="vd-books-col-category" />
            <col className="vd-books-col-stock" /><col className="vd-books-col-mrp" />
            <col className="vd-books-col-price" />
            <col className="vd-books-col-available" /><col className="vd-books-col-action" />
          </colgroup>
          <thead>
            <tr>
              <th className="vd-books-cell-center">
                <input type="checkbox" checked={allVisibleBooksSelected} onChange={toggleVisibleBooksSelection} aria-label="Select all visible books" />
              </th>
              <th className="vd-books-cell-center">S No</th>
              <th className="vd-books-cell-center">Image</th>
              <th>Book Name</th>
              <th>Book ID</th>
              <th>Category</th>
              <th className="vd-books-cell-center">Stock</th>
              <th className="vd-books-cell-right">MRP Price (₹)</th>
              <th className="vd-books-cell-right">Selling Price (₹)</th>
              <th className="vd-books-cell-center">Available</th>
              <th className="vd-books-cell-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="vd-books-empty" colSpan="11">Loading books…</td></tr>
            ) : paginated.length ? paginated.map((book, index) => (
              <tr key={book.id}>
                <td className="vd-books-cell-center">
                  <input type="checkbox" checked={selectedBookIds.includes(book.id)} onChange={() => toggleBookSelection(book.id)} aria-label={`Select ${book.title}`} />
                </td>
                <td className="vd-books-cell-center">{(safeCurrentPage - 1) * pageSize + index + 1}</td>
                <td className="vd-books-cell-center"><span className="vd-book-thumb">{book.title.slice(0, 1)}</span></td>
                <td title={book.title}>{book.title}</td>
                <td>{book.id}</td>
                <td>{book.genre}</td>
                <td className="vd-books-cell-center">{book.stock}</td>
                <td className="vd-books-cell-right">{book.mrp.toFixed(2)}</td>
                <td className="vd-books-cell-right"><strong className="vd-books-price">{book.price.toFixed(2)}</strong></td>
                <td className="vd-books-cell-center">
                  {book.status === 'Requested' ? (
                    <span className="vd-badge vd-badge--pending">Requested</span>
                  ) : (
                    <button
                      className={`vd-books-availability ${book.available ? 'is-available' : ''}`}
                      type="button"
                      role="switch"
                      aria-checked={book.available}
                      aria-label={`${book.title} availability`}
                      disabled
                    >
                      <span />
                    </button>
                  )}
                </td>
                <td className="vd-books-cell-center vd-books-action-cell">
                  <button
                    className={`vd-books-more-btn ${openActionBookId === book.id ? 'is-open' : ''}`}
                    type="button"
                    aria-label={`More actions for ${book.title}`}
                    aria-expanded={openActionBookId === book.id}
                    aria-controls={`book-actions-${book.id}`}
                    onClick={() => setOpenActionBookId(currentId => currentId === book.id ? null : book.id)}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <circle cx="12" cy="5" r="1.7" />
                      <circle cx="12" cy="12" r="1.7" />
                      <circle cx="12" cy="19" r="1.7" />
                    </svg>
                  </button>
                  {openActionBookId === book.id && (
                    <div className="vd-books-action-menu" id={`book-actions-${book.id}`} role="menu" aria-label={`Actions for ${book.title}`}>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenActionBookId(null)
                          onOpenBook?.(book.raw, 'view')
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenActionBookId(null)
                          onOpenBook?.(book.raw, 'edit')
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                        <span>Edit</span>
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            )) : (
              <tr><td className="vd-books-empty" colSpan="11">{error ? 'Books could not be loaded.' : 'No books match your filters.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="vd-books-footer">
        <span className="vd-books-showing">
          Showing {filtered.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to {Math.min(safeCurrentPage * pageSize, filtered.length)} of {filtered.length} entries
        </span>
        <div className="vd-books-pagination">
          <span className="vd-books-page-size-label">Show</span>
          <select className="vd-books-page-size" value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setCurrentPage(1) }} aria-label="Entries per page">
            {[5, 10, 20].map(size => <option key={size} value={size}>{size}</option>)}
          </select>
          <span className="vd-books-page-size-label">entries</span>
          <button className="vd-books-page-button" type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage(page => page - 1)} aria-label="Previous page">‹</button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(page => (
            <button key={page} className={`vd-books-page-button ${page === safeCurrentPage ? 'current' : ''}`} type="button" onClick={() => setCurrentPage(page)} aria-label={`Page ${page}`}>{page}</button>
          ))}
          <button className="vd-books-page-button next" type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage(page => page + 1)}>Next ›</button>
        </div>
      </div>
    </div>
  )
}

export default BooksScreen

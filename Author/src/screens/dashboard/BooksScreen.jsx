import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../../components/common/Icon'
import { supabase } from '../../config/supabase'

const ACTION_MENU_WIDTH = 140
const ACTION_MENU_HEIGHT = 96
const ACTION_MENU_GAP = 4
const ACTION_MENU_MARGIN = 8

function getActionMenuPosition(rect) {
  const maxLeft = Math.max(ACTION_MENU_MARGIN, window.innerWidth - ACTION_MENU_WIDTH - ACTION_MENU_MARGIN)
  const left = Math.min(maxLeft, Math.max(ACTION_MENU_MARGIN, rect.right - ACTION_MENU_WIDTH))
  const spaceBelow = window.innerHeight - rect.bottom - ACTION_MENU_GAP - ACTION_MENU_MARGIN
  const spaceAbove = rect.top - ACTION_MENU_GAP - ACTION_MENU_MARGIN
  const openUpward = spaceBelow < ACTION_MENU_HEIGHT && spaceAbove >= ACTION_MENU_HEIGHT
  const rawTop = openUpward ? rect.top - ACTION_MENU_GAP - ACTION_MENU_HEIGHT : rect.bottom + ACTION_MENU_GAP
  const maxTop = Math.max(ACTION_MENU_MARGIN, window.innerHeight - ACTION_MENU_HEIGHT - ACTION_MENU_MARGIN)
  const top = Math.min(maxTop, Math.max(ACTION_MENU_MARGIN, rawTop))
  return { top, left }
}

const tabs = ['All', 'Published', 'Requested', 'Under Review']
const statusColor = status => ({ Published: 'green', Requested: 'orange', 'Under Review': 'orange' }[status] || 'grey')

function normalizeBook(book) {
  const rawStatus = String(book.status || '').toLowerCase()
  const status = rawStatus === 'approved' || rawStatus === 'active'
    ? 'Published'
    : rawStatus === 'pending' || rawStatus === 'requested'
      ? 'Requested'
      : rawStatus === 'rejected' || rawStatus === 'under review'
        ? 'Under Review'
        : rawStatus ? rawStatus[0].toUpperCase() + rawStatus.slice(1) : '—'
  return {
    id: String(book.book_id || book.bookId || book.id || book._id),
    title: book.title || 'Untitled',
    genre: book.category || '—',
    price: Number(book.price || 0),
    sales: book.sales,
    rating: Number(book.rating || 0),
    status,
    raw: book,
  }
}

export default function BooksScreen({ author, onOpenBook }) {
  const [tab, setTab] = useState('All')
  const [query, setQuery] = useState('')
  const [openActionBookId, setOpenActionBookId] = useState(null)
  const [actionMenuPos, setActionMenuPos] = useState({ top: 0, left: 0 })
  const actionMenuRef = useRef(null)
  const activeActionBtnRef = useRef(null)
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    if (!openActionBookId) return undefined
    const handleOutside = (event) => {
      if (
        !actionMenuRef.current?.contains(event.target) &&
        !activeActionBtnRef.current?.contains(event.target)
      ) {
        setOpenActionBookId(null)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenActionBookId(null)
      }
    }
    const handleViewportChange = () => {
      setOpenActionBookId(null)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('scroll', handleViewportChange, true)
    }
  }, [openActionBookId])

  useEffect(() => {
    let active = true
    const fetchBooks = async () => {
      setLoading(true)
      setError('')
      try {
        const { data, error: fetchError } = await supabase
          .from('books')
          .select('*')
          .order('created_at', { ascending: false })
        if (fetchError) {
          throw new Error(fetchError.message || 'Unable to load books.')
        }
        const authorIds = [author?.authorId, author?.author_id, author?._id, author?.id]
          .filter(Boolean)
          .map(String)
        const name = String(author?.name || '').toLocaleLowerCase()
        const penName = String(author?.penName || author?.pen_name || '').toLocaleLowerCase()
        const ownBooks = (data || []).filter(book => (
          (book.author_id && authorIds.includes(String(book.author_id))) ||
          (name && String(book.author || '').toLocaleLowerCase() === name) ||
          (penName && String(book.author || '').toLocaleLowerCase() === penName)
        ))
        if (active) setBooks(ownBooks.map(normalizeBook))
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load books.')
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchBooks()
    return () => { active = false }
  }, [author?._id, author?.id, author?.authorId, author?.author_id, author?.name, author?.penName, author?.pen_name])

  const stats = useMemo(() => [
    { label: 'Total Books', value: books.length, tone: 'total', tab: 'All' },
    { label: 'Published', value: books.filter(book => book.status === 'Published').length, tone: 'active', tab: 'Published' },
    { label: 'Under Review', value: books.filter(book => book.status === 'Under Review').length, tone: 'pending', tab: 'Under Review' },
    { label: 'Requested', value: books.filter(book => book.status === 'Requested').length, tone: 'pending', tab: 'Requested' },
  ], [books])
  const normalizedQuery = query.trim().toLowerCase()
  const filtered = books.filter(book => (
    (tab === 'All' || book.status === tab) &&
    (!normalizedQuery || [book.id, book.title, book.genre, book.status].some(value => String(value).toLowerCase().includes(normalizedQuery)))
  ))
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)

  const changeTab = status => { setTab(status); setCurrentPage(1); setOpenActionBookId(null) }
  const changeQuery = event => { setQuery(event.target.value); setCurrentPage(1); setOpenActionBookId(null) }
  const openActionBook = openActionBookId ? paginated.find(book => book.id === openActionBookId) : null

  return (
    <div className="ad-page ad-books-page">
      <div className="ad-books-header">
        <div className="ad-books-title"><h1>My Books</h1><p>Manage your published and requested titles</p></div>
        <div className="ad-books-stats" aria-label="Book summary">
          {stats.map(stat => (
            <button key={stat.label} className={`ad-books-stat ${stat.tone}`} type="button" onClick={() => changeTab(stat.tab)} aria-label={`${stat.label}: ${stat.value}`}>
              <span className={`ad-books-stat-icon ${stat.tone}`}><Icon name="books" /></span>
              <span className="ad-books-stat-label">{stat.label}</span>
              <strong className="ad-books-stat-value">{stat.value}</strong>
            </button>
          ))}
        </div>
      </div>
      <div className="ad-books-controls">
        <div className="ad-books-tabs ad-tabs" role="tablist" aria-label="Filter books by status">
          {tabs.map(status => (
            <button key={status} className={`ad-tab ${tab === status ? 'active' : ''}`} onClick={() => changeTab(status)} type="button" role="tab" aria-selected={tab === status}>
              {status}<span className="ad-tab-count">{status === 'All' ? books.length : books.filter(book => book.status === status).length}</span>
            </button>
          ))}
        </div>
        <label className="ad-books-search">
          <Icon name="search" />
          <input type="search" value={query} onChange={changeQuery} placeholder="Search books" aria-label="Search books" />
        </label>
      </div>
      {error && <p className="form-message form-message--error" role="alert">{error}</p>}
      <div className="ad-table-wrap ad-books-table-wrap">
        <table className="ad-table">
          <colgroup>
            <col className="ad-books-col-sno" /><col className="ad-books-col-image" />
            <col className="ad-books-col-name" /><col className="ad-books-col-id" />
            <col className="ad-books-col-category" /><col className="ad-books-col-price" />
            <col className="ad-books-col-sales" /><col className="ad-books-col-rating" />
            <col className="ad-books-col-status" /><col className="ad-books-col-action" />
          </colgroup>
          <thead><tr><th>S No</th><th>Image</th><th>Book Name</th><th>Book ID</th><th>Category</th><th>Price</th><th>Sales</th><th>Rating</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td className="ad-books-empty" colSpan="10">Loading books…</td></tr>
            ) : paginated.length ? paginated.map((book, index) => (
              <tr key={book.id}>
                <td className="ad-books-cell-center">{(safeCurrentPage - 1) * pageSize + index + 1}</td>
                <td className="ad-books-cell-center"><span className="ad-book-thumb">{book.title.slice(0, 1)}</span></td>
                <td title={book.title}>{book.title}</td>
                <td>{book.id}</td>
                <td><span className="ad-genre-pill">{book.genre}</span></td>
                <td className="ad-books-cell-right"><strong className="ad-books-price">₹ {book.price.toFixed(2)}</strong></td>
                <td className="ad-books-cell-center">{book.sales ?? 0}</td>
                <td className="ad-books-cell-center"><span className="ad-books-rating">{Number(book.rating || 0)}/5</span></td>
                <td className="ad-books-cell-center"><span className={`ad-badge ad-badge--${statusColor(book.status)}`}>{book.status}</span></td>
                <td className="ad-books-cell-center ad-books-action-cell">
                  <button
                    className={`ad-books-more-btn ${openActionBookId === book.id ? 'is-open' : ''}`}
                    type="button"
                    aria-label={`More actions for ${book.title}`}
                    aria-expanded={openActionBookId === book.id}
                    aria-controls={openActionBookId === book.id ? `ad-book-actions-${book.id}` : undefined}
                    onClick={(event) => {
                      event.stopPropagation()
                      if (openActionBookId === book.id) {
                        setOpenActionBookId(null)
                        return
                      }
                      activeActionBtnRef.current = event.currentTarget
                      setActionMenuPos(getActionMenuPosition(event.currentTarget.getBoundingClientRect()))
                      setOpenActionBookId(book.id)
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <circle cx="12" cy="5" r="1.7" />
                      <circle cx="12" cy="12" r="1.7" />
                      <circle cx="12" cy="19" r="1.7" />
                    </svg>
                  </button>
                </td>
              </tr>
            )) : (
              <tr><td className="ad-books-empty" colSpan="10">{error ? 'Books could not be loaded.' : 'No books match your filters.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="ad-books-footer">
        <span className="ad-books-showing">Showing {filtered.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to {Math.min(safeCurrentPage * pageSize, filtered.length)} of {filtered.length} entries</span>
        <div className="ad-books-pagination">
          <span className="ad-books-page-size-label">Show</span>
          <select className="ad-books-page-size" value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setCurrentPage(1) }} aria-label="Entries per page">
            {[5, 10, 20].map(size => <option key={size} value={size}>{size}</option>)}
          </select>
          <span className="ad-books-page-size-label">entries</span>
          <button className="ad-books-page-button" type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage(page => page - 1)} aria-label="Previous page">‹</button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(page => (
            <button key={page} className={`ad-books-page-button ${page === safeCurrentPage ? 'current' : ''}`} type="button" onClick={() => setCurrentPage(page)} aria-label={`Page ${page}`}>{page}</button>
          ))}
          <button className="ad-books-page-button next" type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage(page => page + 1)}>Next ›</button>
        </div>
      </div>
      {openActionBook && createPortal(
        <div
          ref={actionMenuRef}
          className="ad-books-action-menu"
          id={`ad-book-actions-${openActionBook.id}`}
          role="menu"
          aria-label={`Actions for ${openActionBook.title}`}
          style={{ position: 'fixed', top: actionMenuPos.top, left: actionMenuPos.left, zIndex: 9999 }}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpenActionBookId(null)
              onOpenBook?.(openActionBook.raw, 'view')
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
              onOpenBook?.(openActionBook.raw, 'edit')
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            <span>Edit</span>
          </button>
        </div>,
        document.body
      )}
    </div>
  )
}

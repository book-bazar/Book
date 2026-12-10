import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export function LiveToggle({ on, onChange }) {
  return (
    <button
      type="button"
      className={`live-toggle ${on ? 'on' : ''}`}
      onClick={onChange}
      aria-checked={on}
      role="switch"
      aria-label="Toggle availability"
    >
      <span className="live-toggle-thumb" />
    </button>
  )
}

export function BookActionMenu({ book, onView, onEdit, onApprove, onReject, onDelete }) {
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
    setIsOpen(o => !o)
  }

  useEffect(() => {
    if (!isOpen) return
    const close = (e) => {
      if (!btnRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) setIsOpen(false)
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
        aria-label="Book actions"
      >
        ⋮
      </button>
      {isOpen && createPortal(
        <div ref={menuRef} className="books-action-menu" style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999 }}>
          <button type="button" onClick={() => { setIsOpen(false); onView(book) }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            View
          </button>
          <button type="button" onClick={() => { setIsOpen(false); onEdit(book) }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            Edit
          </button>
          {book.status !== 'active' && (
            <button type="button" onClick={() => { setIsOpen(false); onApprove(book) }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
              {book.status === 'rejected' ? 'Approve Again' : 'Approve'}
            </button>
          )}
          {book.status !== 'rejected' && (
            <button type="button" className="books-action-delete" onClick={() => { setIsOpen(false); (onReject || onDelete)?.(book) }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              Reject
            </button>
          )}
        </div>,
        document.body
      )}
    </div>
  )
}

export function BookViewModal({ book, onClose }) {
  if (!book) return null
  const rows = [
    ['Book ID', book.bookId || '—'],
    ['Category', book.category],
    ['MRP Price', `₹ ${book.mrp}`],
    ['Selling Price', `₹ ${book.price}`],
    ['Status', book.status.charAt(0).toUpperCase() + book.status.slice(1)],
    ['Stock', `${book.stock !== undefined ? book.stock : (book.bookStock || 0)} units`],
    ['Available', book.live ? 'Yes' : 'No'],
  ]
  return createPortal(
    <div className="bmodal-overlay" onClick={onClose}>
      <div className="bmodal" onClick={e => e.stopPropagation()}>
        <div className="bmodal-header">
          <h2>Book Details</h2>
          <button type="button" className="bmodal-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div className="bmodal-body">
          <div className="bmodal-book-cover">
            {book.image ? <img src={book.image} alt="" className="book-thumb large book-thumb-img" /> : <span className="book-thumb large" />}
          </div>
          <h3 className="bmodal-book-title">{book.name}</h3>
          <div className="bmodal-rows">
            {rows.map(([label, val]) => (
              <div className="bmodal-row" key={label}>
                <span className="bmodal-label">{label}</span>
                <span className={`bmodal-value ${label === 'Status' ? `status-${book.status}` : ''}`}>{val}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bmodal-footer">
          <button type="button" className="bmodal-btn-close" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>,
    document.body
  )
}

export function BookEditModal({ book, onClose, onSave }) {
  const [form, setForm] = useState({ ...book })
  if (!book) return null
  const update = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }))
  const handleSave = (e) => { e.preventDefault(); onSave(form) }
  return createPortal(
    <div className="bmodal-overlay" onClick={onClose}>
      <div className="bmodal" onClick={e => e.stopPropagation()}>
        <div className="bmodal-header">
          <h2>Edit Book</h2>
          <button type="button" className="bmodal-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <form className="bmodal-body bmodal-edit-body" onSubmit={handleSave}>
          <div className="bmodal-edit-grid">
            <label className="bmodal-edit-field">
              <span>Book Name</span>
              <input value={form.name} onChange={update('name')} placeholder="Book title" required />
            </label>
            <label className="bmodal-edit-field">
              <span>Book ID</span>
              <input value={form.bookId || '—'} disabled />
            </label>
            <label className="bmodal-edit-field">
              <span>Category</span>
              <input value={form.category} onChange={update('category')} placeholder="Category" />
            </label>
            <label className="bmodal-edit-field">
              <span>MRP Price (₹)</span>
              <input value={form.mrp} onChange={update('mrp')} placeholder="0.00" />
            </label>
            <label className="bmodal-edit-field">
              <span>Selling Price (₹)</span>
              <input value={form.price} onChange={update('price')} placeholder="0.00" />
            </label>
            <label className="bmodal-edit-field">
              <span>Stock Quantity</span>
              <input
                type="number"
                min="0"
                step="1"
                value={form.stock !== undefined ? form.stock : (form.bookStock || 0)}
                onChange={update('stock')}
                placeholder="0"
              />
            </label>
            <label className="bmodal-edit-field">
              <span>Status</span>
              <select value={form.status} onChange={update('status')}>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>
          </div>
          <div className="bmodal-footer">
            <button type="button" className="bmodal-btn-close" onClick={onClose}>Cancel</button>
            <button type="submit" className="bmodal-btn-save">Save Changes</button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

export function BookDeleteModal({ book, onClose, onConfirm }) {
  if (!book) return null
  return createPortal(
    <div className="bmodal-overlay" onClick={onClose}>
      <div className="bmodal bmodal-sm" onClick={e => e.stopPropagation()}>
        <div className="bmodal-header">
          <h2>Delete Book</h2>
          <button type="button" className="bmodal-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div className="bmodal-body bmodal-delete-body">
          <div className="bmodal-delete-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </div>
          <p>Are you sure you want to delete <strong>"{book.name}"</strong>? This action cannot be undone.</p>
        </div>
        <div className="bmodal-footer">
          <button type="button" className="bmodal-btn-close" onClick={onClose}>Cancel</button>
          <button type="button" className="bmodal-btn-delete" onClick={() => onConfirm(book.id)}>Delete</button>
        </div>
      </div>
    </div>,
    document.body
  )
}

export function BookStockModal({ books = [], allActiveBooks = [], initialSelectedIds = [], onClose, onSave }) {
  const availableBooks = allActiveBooks && allActiveBooks.length > 0 ? allActiveBooks : books
  const [selectedIds, setSelectedIds] = useState(() => {
    if (initialSelectedIds && initialSelectedIds.length > 0) return initialSelectedIds
    return books.map(b => b.id)
  })

  // Individual stock values per book: map of bookId -> string value
  const [stockMap, setStockMap] = useState(() => {
    const init = {}
    availableBooks.forEach(b => {
      init[b.id] = String(b.stock !== undefined ? b.stock : (b.bookStock || 0))
    })
    return init
  })

  const [bulkValue, setBulkValue] = useState('')
  const [filterMode, setFilterMode] = useState('all')
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const displayedBooks = availableBooks.filter(b => {
    if (filterMode === 'selected' && !selectedIds.includes(b.id)) return false
    if (!search.trim()) return true
    const q = search.trim().toLowerCase()
    return (
      (b.name && b.name.toLowerCase().includes(q)) ||
      (b.title && b.title.toLowerCase().includes(q)) ||
      (b.id && String(b.id).toLowerCase().includes(q)) ||
      (b.category && b.category.toLowerCase().includes(q))
    )
  })

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
    setError('')
  }

  const handleSelectAll = () => {
    if (selectedIds.length === displayedBooks.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(displayedBooks.map(b => b.id))
    }
  }

  const handleApplyBulk = () => {
    if (bulkValue === '' || isNaN(Number(bulkValue)) || Number(bulkValue) < 0) return
    setStockMap(prev => {
      const next = { ...prev }
      selectedIds.forEach(id => { next[id] = bulkValue })
      return next
    })
    setError('')
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    if (!selectedIds.length) {
      setError('Please select at least one book to update.')
      return
    }

    const finalUpdates = {}
    for (const id of selectedIds) {
      const raw = stockMap[id]
      const num = Number(raw)
      if (raw === '' || isNaN(num) || num < 0) {
        setError('Please enter a valid stock quantity (0 or greater) for all selected books.')
        return
      }
      finalUpdates[id] = num
    }

    setSaving(true)
    setError('')
    try {
      await onSave(finalUpdates)
    } catch (err) {
      setError(err.message || 'Failed to update stock')
      setSaving(false)
    }
  }

  return createPortal(
    <div className="bmodal-overlay" onClick={onClose}>
      <div className="bmodal bmodal-stock" onClick={e => e.stopPropagation()}>
        <div className="bmodal-header">
          <div>
            <h2>Update Stock</h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#7a8a82' }}>
              Manually type separate stock quantity for each book
            </p>
          </div>
          <button type="button" className="bmodal-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <form className="bmodal-stock-body" onSubmit={handleSubmit}>
          {/* Header row with count, filter, and select-all */}
          <div className="bmodal-stock-header-meta">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="bmodal-stock-count-badge">
                {selectedIds.length} of {availableBooks.length} Selected
              </span>
              {availableBooks.length > books.length && (
                <div style={{ display: 'inline-flex', gap: '4px' }}>
                  <button
                    type="button"
                    className={`bmodal-stock-preset-chip ${filterMode === 'all' ? 'active' : ''}`}
                    onClick={() => setFilterMode('all')}
                    style={filterMode === 'all' ? { background: '#54ae44', color: '#fff', borderColor: '#54ae44' } : {}}
                  >
                    All Active ({availableBooks.length})
                  </button>
                  <button
                    type="button"
                    className={`bmodal-stock-preset-chip ${filterMode === 'selected' ? 'active' : ''}`}
                    onClick={() => setFilterMode('selected')}
                    style={filterMode === 'selected' ? { background: '#54ae44', color: '#fff', borderColor: '#54ae44' } : {}}
                  >
                    Selected Only ({selectedIds.length})
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="bmodal-stock-select-all-btn"
              onClick={handleSelectAll}
            >
              {selectedIds.length === displayedBooks.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>

          {/* Search bar inside popup */}
          {availableBooks.length > 3 && (
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Search books in popup..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{
                  width: '100%',
                  height: '34px',
                  borderRadius: '6px',
                  border: '1px solid #dce5df',
                  padding: '0 10px',
                  fontSize: '12.5px',
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              />
            </div>
          )}

          {/* List of books with checkboxes and separate individual stock fields */}
          <div className="bmodal-stock-books-list">
            {displayedBooks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px 0', color: '#9aa39d', fontSize: '13px' }}>
                No books match your search.
              </div>
            ) : (
              displayedBooks.map((b) => {
                const isSelected = selectedIds.includes(b.id)
                const currentVal = stockMap[b.id] !== undefined
                  ? stockMap[b.id]
                  : String(b.stock !== undefined ? b.stock : (b.bookStock || 0))

                return (
                  <div
                    key={b.id}
                    className={`bmodal-stock-book-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => toggleSelect(b.id)}
                  >
                    <div className="bmodal-stock-card-left">
                      <div className="bmodal-stock-card-checkbox">
                        {isSelected && (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </div>
                      {b.image ? (
                        <img src={b.image} alt="" className="bmodal-stock-card-thumb" />
                      ) : (
                        <div className="bmodal-stock-card-thumb" style={{ display: 'grid', placeItems: 'center', color: '#54ae44', fontSize: '16px' }}>📖</div>
                      )}
                      <div className="bmodal-stock-card-info">
                        <span className="bmodal-stock-card-title">{b.name || b.title}</span>
                        <span className="bmodal-stock-card-sub">
                          {b.category ? `${b.category} • ` : ''}ID: {String(b.id).slice(0, 10)}
                        </span>
                      </div>
                    </div>

                    {/* Separate Stock Input Field for this book */}
                    <div className="bmodal-stock-field-inline" onClick={e => e.stopPropagation()}>
                      <span className="bmodal-stock-inline-label">Stock:</span>
                      <div className={`bmodal-stock-stepper-wrap ${!isSelected ? 'disabled' : ''}`}>
                        <button
                          type="button"
                          className="bmodal-stock-step-btn minus"
                          disabled={!isSelected}
                          onClick={() => {
                            const curr = Number(stockMap[b.id] !== undefined ? stockMap[b.id] : (b.stock || 0))
                            const next = Math.max(0, curr - 1)
                            setStockMap(prev => ({ ...prev, [b.id]: String(next) }))
                            setError('')
                          }}
                          title="Decrease stock"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          className="bmodal-stock-inline-input"
                          placeholder="0"
                          value={currentVal}
                          onChange={e => {
                            const val = e.target.value
                            setStockMap(prev => ({ ...prev, [b.id]: val }))
                            setError('')
                          }}
                          disabled={!isSelected}
                          title={`Type stock for ${b.name || b.title}`}
                        />
                        <button
                          type="button"
                          className="bmodal-stock-step-btn plus"
                          disabled={!isSelected}
                          onClick={() => {
                            const curr = Number(stockMap[b.id] !== undefined ? stockMap[b.id] : (b.stock || 0))
                            const next = curr + 1
                            setStockMap(prev => ({ ...prev, [b.id]: String(next) }))
                            setError('')
                          }}
                          title="Increase stock"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Quick fill all selected helper bar */}
          <div className="bmodal-stock-bulk-bar">
            <div className="bmodal-stock-bulk-left">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#54ae44" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              <span>Quick fill all selected ({selectedIds.length}):</span>
            </div>
            <div className="bmodal-stock-bulk-right">
              <input
                type="number"
                min="0"
                step="1"
                placeholder="Qty"
                className="bmodal-stock-bulk-input"
                value={bulkValue}
                onChange={e => setBulkValue(e.target.value)}
              />
              <button
                type="button"
                className="bmodal-stock-bulk-apply-btn"
                onClick={handleApplyBulk}
                disabled={bulkValue === ''}
              >
                Apply to All
              </button>
            </div>
          </div>

          {error && <div className="bmodal-stock-error">{error}</div>}

          <div className="bmodal-footer" style={{ margin: '8px -24px -20px -24px' }}>
            <button
              type="button"
              className="bmodal-btn-close"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bmodal-btn-save"
              disabled={saving || selectedIds.length === 0}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 22px',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              {saving ? 'Updating Stock...' : `Update Stock (${selectedIds.length})`}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

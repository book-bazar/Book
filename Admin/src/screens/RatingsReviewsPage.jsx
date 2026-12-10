import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../config/supabase'
import { BOOK_GENRES } from '../bookGenres'
import { avatarColor, getInitials } from './CustomersPage'
import { BOOKS_PAGE_CSS } from './BooksPage'
import Icon from './components/Icon'

const RATINGS_REVIEWS_CSS = `
.ratings-reviews-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  display: flex;
  flex-direction: column;
  background: #fff;
  overflow: hidden;
}
.ratings-reviews-page .books-header {
  flex-shrink: 0;
  padding-bottom: 18px;
}
.rr-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 0 32px 16px;
  flex-shrink: 0;
}
.rr-summary {
  color: #64748b;
  font-size: 13px;
}
.rr-error {
  margin: 0 32px 12px;
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #b91c1c;
  border-radius: 9px;
  padding: 10px 12px;
  font-size: 13px;
}
.rr-layout {
  display: grid;
  grid-template-columns: minmax(290px, 360px) minmax(0, 1fr);
  gap: 18px;
  min-height: 0;
  flex: 1;
  padding: 0 32px 24px;
}
.rr-panel {
  min-width: 0;
  min-height: 0;
  border: 1px solid #e5e9e7;
  border-radius: 14px;
  background: #fff;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.rr-panel-heading {
  padding: 17px 18px 13px;
  border-bottom: 1px solid #edf0ee;
  flex-shrink: 0;
}
.rr-panel-heading h2 {
  margin: 0;
  color: #1e2a24;
  font-size: 15px;
  font-weight: 700;
}
.rr-panel-heading p {
  margin: 5px 0 0;
  color: #8a968f;
  font-size: 12px;
}
.rr-book-controls {
  padding: 13px 14px;
  display: grid;
  gap: 9px;
  border-bottom: 1px solid #edf0ee;
  flex-shrink: 0;
}
.rr-genre-select,
.rr-search {
  height: 39px;
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #e2e8e5;
  border-radius: 9px;
  background: #fff;
  color: #334155;
  font: inherit;
  font-size: 12.5px;
}
.rr-genre-select {
  padding: 0 11px;
}
.rr-search {
  padding: 0 11px 0 34px;
  outline: none;
}
.rr-search:focus,
.rr-genre-select:focus {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, .1);
}
.rr-search-wrap {
  position: relative;
}
.rr-search-wrap svg {
  position: absolute;
  top: 12px;
  left: 11px;
  color: #94a3b8;
  width: 15px;
  height: 15px;
}
.rr-book-list,
.rr-review-list {
  overflow: auto;
  min-height: 0;
  flex: 1;
  scrollbar-width: thin;
  scrollbar-color: #cbd5d1 transparent;
}
.rr-book-list {
  padding: 10px;
}
.rr-book-card {
  width: 100%;
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  text-align: left;
  padding: 10px;
  margin-bottom: 8px;
  border: 1px solid #e8ecea;
  border-radius: 11px;
  background: #fff;
  cursor: pointer;
  transition: border-color .15s, background .15s, box-shadow .15s;
}
.rr-book-card:hover {
  border-color: #a7d69e;
  background: #fbfefb;
}
.rr-book-card.selected {
  border-color: #54ae44;
  background: #f4fbf2;
  box-shadow: inset 3px 0 #54ae44;
}
.rr-book-cover {
  width: 52px;
  height: 68px;
  object-fit: cover;
  border-radius: 6px;
  background: #f1f5f2;
  border: 1px solid #edf0ee;
}
.rr-book-cover-placeholder {
  display: grid;
  place-items: center;
  color: #94a3b8;
  font-size: 22px;
}
.rr-book-copy {
  min-width: 0;
  display: grid;
  gap: 4px;
}
.rr-book-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #1e2a24;
  font-size: 13px;
  font-weight: 700;
}
.rr-book-author {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #839087;
  font-size: 11.5px;
}
.rr-book-rating {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #64748b;
  font-size: 11px;
}
.rr-star {
  color: #f59e0b;
  font-size: 15px;
  line-height: 1;
}
.rr-book-rating strong {
  color: #374151;
  font-size: 11.5px;
}
.rr-empty-list {
  padding: 28px 14px;
  text-align: center;
  color: #94a3b8;
  font-size: 12.5px;
}
.rr-detail-header {
  padding: 18px 20px;
  border-bottom: 1px solid #edf0ee;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}
.rr-detail-title {
  min-width: 0;
}
.rr-detail-title h2 {
  margin: 0 0 6px;
  color: #1e2a24;
  font-size: 18px;
  line-height: 1.3;
}
.rr-detail-title p {
  margin: 0;
  color: #839087;
  font-size: 12px;
}
.rr-average {
  display: flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
  color: #64748b;
  font-size: 12px;
}
.rr-average strong {
  color: #1e2a24;
  font-size: 18px;
}
.rr-date-tools {
  padding: 12px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid #edf0ee;
  flex-shrink: 0;
}
.rr-date-tabs {
  display: flex;
  gap: 7px;
}
.rr-date-tab,
.rr-filter-button {
  border: 1px solid #e2e8e5;
  border-radius: 8px;
  padding: 8px 11px;
  background: #fff;
  color: #64748b;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.rr-date-tab.active {
  color: #347b2c;
  background: #f0f9ee;
  border-color: #b7dfb0;
}
.rr-range-summary {
  color: #64748b;
  font-size: 11.5px;
  text-align: right;
}
.rr-custom-range {
  display: flex;
  align-items: end;
  gap: 8px;
  padding: 12px 18px;
  background: #fbfcfb;
  border-bottom: 1px solid #edf0ee;
  flex-shrink: 0;
}
.rr-date-field {
  display: grid;
  gap: 4px;
  color: #64748b;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
}
.rr-date-field input {
  height: 34px;
  border: 1px solid #dfe6e2;
  border-radius: 7px;
  padding: 0 8px;
  color: #334155;
  font: inherit;
  font-size: 12px;
  text-transform: none;
}
.rr-filter-button.apply {
  border-color: #54ae44;
  background: #54ae44;
  color: #fff;
}
.rr-filter-button:disabled,
.rr-status-select:disabled,
.rr-delete-button:disabled {
  opacity: .55;
  cursor: wait;
}
.rr-review-list {
  padding: 14px 16px;
}
.rr-review-card {
  border: 1px solid #e8ecea;
  border-radius: 11px;
  padding: 15px;
  margin-bottom: 11px;
  background: #fff;
}
.rr-review-top {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
}
.rr-customer {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}
.rr-avatar {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #334155;
  font-size: 12px;
  font-weight: 700;
}
.rr-customer-name {
  color: #1e2a24;
  font-size: 13px;
  font-weight: 700;
}
.rr-review-meta {
  margin-top: 3px;
  color: #87928c;
  font-size: 11px;
  line-height: 1.5;
}
.rr-review-rating {
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 4px;
}
.rr-review-rating .rr-star {
  font-size: 16px;
}
.rr-review-rating strong {
  margin-left: 3px;
  color: #374151;
  font-size: 12px;
}
.rr-review-text {
  margin: 13px 0 0;
  color: #46534b;
  font-size: 13px;
  line-height: 1.65;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.rr-review-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding-top: 11px;
  border-top: 1px solid #f0f2f1;
}
.ratings-reviews-page .sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.rr-status-select {
  height: 30px;
  padding: 0 8px;
  border: 1px solid #e2e8e5;
  border-radius: 7px;
  color: #475569;
  background: #fff;
  font: inherit;
  font-size: 11px;
}
.rr-status-pill {
  display: inline-flex;
  border-radius: 20px;
  padding: 5px 9px;
  font-size: 10px;
  font-weight: 700;
}
.rr-status-pill.approved { color: #38842c; background: #edf8eb; }
.rr-status-pill.pending { color: #b7791f; background: #fff6db; }
.rr-status-pill.flagged { color: #b42318; background: #fcebea; }
.rr-delete-button {
  border: 0;
  background: transparent;
  color: #b42318;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.rr-centered-empty {
  flex: 1;
  min-height: 200px;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 10px;
  padding: 24px;
  color: #94a3b8;
  text-align: center;
  font-size: 13px;
}
.rr-centered-empty .rr-empty-icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #f3f7f4;
  color: #7a9a82;
  font-size: 22px;
}
.rr-loading {
  padding: 32px 14px;
  color: #94a3b8;
  text-align: center;
  font-size: 13px;
}
@media (max-width: 900px) {
  .ratings-reviews-page {
    position: relative;
    inset: auto !important;
    min-height: calc(100vh - var(--top-nav-height, 64px));
    overflow: auto;
  }
  .ratings-reviews-page .books-header {
    padding-left: 18px;
    padding-right: 18px;
  }
  .rr-toolbar {
    padding-left: 18px;
    padding-right: 18px;
  }
  .rr-layout {
    grid-template-columns: 1fr;
    padding: 0 18px 18px;
  }
  .rr-panel.book-panel {
    min-height: 400px;
    max-height: 48vh;
  }
  .rr-panel.review-panel {
    min-height: 480px;
  }
}
@media (max-width: 560px) {
  .rr-detail-header,
  .rr-date-tools {
    align-items: flex-start;
    flex-direction: column;
  }
  .rr-custom-range {
    flex-wrap: wrap;
  }
  .rr-range-summary {
    text-align: left;
  }
  .rr-review-top {
    flex-direction: column;
  }
}
`

const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
})

const getStatusClass = status => String(status || 'Approved').toLowerCase()

const matchesBookReview = (review, book) => {
  const reviewBookId = String(review?.bookId || '').trim()
  if (!reviewBookId || !book) return false
  return (
    reviewBookId === String(book.id || '') ||
    (book.uuid && reviewBookId === String(book.uuid)) ||
    (book.bookId && reviewBookId === String(book.bookId))
  )
}

const resolvePurchaseAmount = (review, book, ordersByUser) => {
  const userOrders = ordersByUser.get(String(review.user_id || ''))
  if (!userOrders || userOrders.length === 0) return null

  const candidateIds = new Set(
    [review.book_id, book?.uuid, book?.bookId, book?.id]
      .filter(Boolean)
      .map((v) => String(v))
  )

  for (const order of userOrders) {
    const items = Array.isArray(order.items) ? order.items : []
    for (const item of items) {
      const itemIds = [item?.book_id, item?.bookId, item?.id, item?._id]
        .filter(Boolean)
        .map((v) => String(v))
      if (itemIds.some((id) => candidateIds.has(id))) {
        const unitPrice = Number(item?.price ?? item?.amount ?? item?.total)
        const qty = Number(item?.quantity || 1)
        if (Number.isFinite(unitPrice) && unitPrice > 0) {
          return unitPrice * (Number.isFinite(qty) && qty > 0 ? qty : 1)
        }
        const orderTotal = Number(order.total)
        if (Number.isFinite(orderTotal)) return orderTotal
      }
    }
  }

  return null
}

const formatDateTime = value => {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

const formatPurchaseAmount = amount => (
  Number.isFinite(Number(amount))
    ? `₹${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
    : ''
)

function Stars({ value, showValue = false }) {
  const rating = Number(value) || 0
  return (
    <span className="rr-review-rating" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(star => (
        <span key={star} className="rr-star" style={{ opacity: star <= rating ? 1 : 0.25 }}>★</span>
      ))}
      {showValue && <strong>{rating.toFixed(1)}</strong>}
    </span>
  )
}

function ReviewCard({ review, saving, onStatusChange, onDelete }) {
  return (
    <article className="rr-review-card">
      <div className="rr-review-top">
        <div className="rr-customer">
          <span className="rr-avatar" style={{ background: avatarColor(review.customerName) }}>
            {getInitials(review.customerName)}
          </span>
          <div>
            <div className="rr-customer-name">{review.customerName}</div>
            <div className="rr-review-meta">
              {formatDateTime(review.createdAt)}
              {review.purchaseAmount !== null && review.purchaseAmount !== undefined
                ? ` · Purchase ${formatPurchaseAmount(review.purchaseAmount)}`
                : ''}
            </div>
          </div>
        </div>
        <Stars value={review.rating} showValue />
      </div>
      <p className="rr-review-text">{review.comment}</p>
      <div className="rr-review-actions">
        {review.status !== 'Pending' && (
          <span className={`rr-status-pill ${getStatusClass(review.status)}`}>{review.status}</span>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <label>
            <span className="sr-only">Moderation status for {review.customerName}'s review</span>
            <select
              className="rr-status-select"
              value={review.status === 'Pending' ? '' : review.status}
              disabled={saving}
              onChange={event => onStatusChange(review.id, event.target.value)}
            >
              <option value="" disabled>Select status</option>
              <option value="Approved">Approve</option>
              <option value="Flagged">Flag</option>
            </select>
          </label>
          <button
            type="button"
            className="rr-delete-button"
            disabled={saving}
            onClick={() => onDelete(review.id)}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  )
}

export default function RatingsReviewsPage() {
  const [books, setBooks] = useState([])
  const [genres, setGenres] = useState(BOOK_GENRES)
  const [reviews, setReviews] = useState([])
  const [selectedBookId, setSelectedBookId] = useState('')
  const [genre, setGenre] = useState('All Genres')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingReviewId, setSavingReviewId] = useState('')
  const [dateFilter, setDateFilter] = useState('all')
  const [startDateDraft, setStartDateDraft] = useState('')
  const [endDateDraft, setEndDateDraft] = useState('')
  const [appliedRange, setAppliedRange] = useState(null)
  const [isRangeOpen, setIsRangeOpen] = useState(false)
  const [rangeError, setRangeError] = useState('')

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const [
        { data: booksData, error: booksErr },
        { data: reviewsData, error: reviewsErr },
        { data: ordersData },
      ] = await Promise.all([
        supabase.from('books').select('id, book_id, title, author, category, image').order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
        supabase.from('orders').select('user_id, items, total'),
      ])
      if (booksErr || reviewsErr) {
        throw new Error(booksErr?.message || reviewsErr?.message || 'Unable to load reviews.')
      }

      const mappedBooks = (booksData || []).map((b) => ({
        id: b.book_id || b.id,
        _id: b.id,
        uuid: b.id,
        bookId: b.book_id || '',
        title: b.title,
        author: b.author,
        genre: b.category,
        image: b.image || '',
        cover: b.image || '',
      }))
      setBooks(mappedBooks)
      const catalogGenres = mappedBooks.map((b) => b.genre).filter(Boolean)
      setGenres([...new Set([...BOOK_GENRES, ...catalogGenres])]
        .sort((left, right) => left.localeCompare(right)))

      const bookById = new Map()
      for (const b of mappedBooks) {
        if (b.uuid) bookById.set(String(b.uuid), b)
        if (b.bookId) bookById.set(String(b.bookId), b)
        if (b.id) bookById.set(String(b.id), b)
      }

      const ordersByUser = new Map()
      for (const o of ordersData || []) {
        const uid = String(o.user_id || '')
        if (!uid) continue
        if (!ordersByUser.has(uid)) ordersByUser.set(uid, [])
        ordersByUser.get(uid).push(o)
      }

      setReviews((reviewsData || []).map((r) => {
        const matchedBook = bookById.get(String(r.book_id || ''))
        return {
          id: r.id,
          bookId: r.book_id,
          userId: r.user_id,
          customerName: r.user_name || 'Customer',
          userName: r.user_name || 'Customer',
          rating: r.rating,
          comment: r.comment,
          status: r.status || 'Pending',
          purchaseAmount: resolvePurchaseAmount(r, matchedBook, ordersByUser),
          createdAt: r.created_at,
        }
      }))
    } catch (requestError) {
      setError(requestError.message || 'Unable to load reviews. Check the Supabase connection and try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchReviews, 0)
    return () => window.clearTimeout(timer)
  }, [fetchReviews])

  const booksWithStats = useMemo(() => books.map(book => {
    const bookReviews = reviews.filter(review => matchesBookReview(review, book))
    const approvedReviews = bookReviews.filter(review => !review.status || review.status === 'Approved')
    return {
      ...book,
      reviewCount: bookReviews.length,
      averageRating: approvedReviews.length
        ? approvedReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / approvedReviews.length
        : 0,
    }
  }), [books, reviews])
  const visibleBooks = useMemo(() => {
    const normalizedQuery = search.trim().toLocaleLowerCase()
    return booksWithStats.filter(book => (
      book.reviewCount > 0 &&
      (genre === 'All Genres' || book.genre === genre) &&
      (!normalizedQuery || book.title.toLocaleLowerCase().includes(normalizedQuery))
    ))
  }, [booksWithStats, genre, search])
  const selectedBook = visibleBooks.find(book => book.id === selectedBookId) || null

  const selectedReviews = useMemo(() => {
    const bookReviews = selectedBook ? reviews.filter(review => matchesBookReview(review, selectedBook)) : []
    if (dateFilter === 'today') {
      const now = new Date()
      return bookReviews.filter(review => {
        const date = new Date(review.createdAt)
        return !Number.isNaN(date.getTime()) &&
          date.getFullYear() === now.getFullYear() &&
          date.getMonth() === now.getMonth() &&
          date.getDate() === now.getDate()
      })
    }
    if (dateFilter === 'range' && appliedRange) {
      const from = new Date(`${appliedRange.start}T00:00:00`)
      const through = new Date(`${appliedRange.end}T23:59:59.999`)
      return bookReviews.filter(review => {
        const date = new Date(review.createdAt)
        return !Number.isNaN(date.getTime()) && date >= from && date <= through
      })
    }
    return bookReviews
  }, [appliedRange, dateFilter, reviews, selectedBook])

  const totalReviews = reviews.length

  const applyRange = () => {
    if (!startDateDraft || !endDateDraft) {
      setRangeError('Choose both a start date and an end date.')
      return
    }
    if (startDateDraft > endDateDraft) {
      setRangeError('The start date must be on or before the end date.')
      return
    }
    setRangeError('')
    setAppliedRange({ start: startDateDraft, end: endDateDraft })
    setDateFilter('range')
    setIsRangeOpen(true)
  }

  const resetRange = () => {
    setStartDateDraft('')
    setEndDateDraft('')
    setAppliedRange(null)
    setDateFilter('all')
    setIsRangeOpen(false)
    setRangeError('')
  }

  const updateReviewStatus = async (id, status) => {
    try {
      setSavingReviewId(id)
      setError('')
      const { data, error: updateErr } = await supabase
        .from('reviews')
        .update({ status })
        .eq('id', id)
        .select('id, status')
        .single()
      if (updateErr) throw new Error(updateErr.message || 'Unable to update review status.')
      setReviews(current => current.map(review => (
        review.id === id ? { ...review, status: data.status } : review
      )))
    } catch (requestError) {
      setError(requestError.message || 'Unable to update review status.')
    } finally {
      setSavingReviewId('')
    }
  }

  const deleteReview = async id => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return
    try {
      setSavingReviewId(id)
      setError('')
      const { error: deleteErr } = await supabase
        .from('reviews')
        .delete()
        .eq('id', id)
      if (deleteErr) throw new Error(deleteErr.message || 'Unable to delete review.')
      setReviews(current => current.filter(review => review.id !== id))
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete review.')
    } finally {
      setSavingReviewId('')
    }
  }

  const appliedRangeLabel = appliedRange
    ? `${new Date(`${appliedRange.start}T00:00:00`).toLocaleDateString()} – ${new Date(`${appliedRange.end}T00:00:00`).toLocaleDateString()}`
    : ''

  return (
    <section className="books-page ratings-reviews-page">
      <style dangerouslySetInnerHTML={{ __html: `${BOOKS_PAGE_CSS}\n${RATINGS_REVIEWS_CSS}` }} />

      <div className="books-header">
        <div className="books-title">
          <h1>Ratings &amp; Reviews</h1>
          <p>Monitor reader feedback, book ratings, and manage customer reviews moderation.</p>
        </div>
        <div className="books-stat-cards">
          <div className="books-stat-card total">
            <div className="books-stat-icon total"><span className="rr-star">★</span></div>
            <div className="books-stat-info"><span className="books-stat-label">All Reviews</span><strong className="books-stat-val">{totalReviews}</strong></div>
          </div>
        </div>
      </div>

      <div className="rr-toolbar">
        <span className="rr-summary">Browse real book reviews and manage moderation.</span>
        <button type="button" className="rr-filter-button" onClick={fetchReviews} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
      {error && <div className="rr-error" role="alert">{error}</div>}

      <div className="rr-layout">
        <aside className="rr-panel book-panel">
          <div className="rr-panel-heading">
            <h2>Books with Reviews</h2>
            <p>{visibleBooks.length} of {books.length} books</p>
          </div>
          <div className="rr-book-controls">
            <select
              className="rr-genre-select"
              aria-label="Filter books by genre"
              value={genre}
              onChange={event => setGenre(event.target.value)}
            >
              <option>All Genres</option>
              {genres.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
            <label className="rr-search-wrap">
              <Icon name="search" />
              <input
                className="rr-search"
                type="search"
                placeholder="Search by Book Title"
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </label>
          </div>
          <div className="rr-book-list">
            {loading && books.length === 0 && <div className="rr-loading">Loading books…</div>}
            {!loading && visibleBooks.length === 0 && (
              <div className="rr-empty-list">{error ? 'Unable to load books.' : 'No books with reviews match these filters.'}</div>
            )}
            {visibleBooks.map(book => (
              <button
                key={book.id}
                type="button"
                className={`rr-book-card ${selectedBookId === book.id ? 'selected' : ''}`}
                onClick={() => setSelectedBookId(book.id)}
                aria-pressed={selectedBookId === book.id}
              >
                {book.image
                  ? <img className="rr-book-cover" src={book.image} alt="" />
                  : <span className="rr-book-cover rr-book-cover-placeholder" aria-hidden="true">▤</span>}
                <span className="rr-book-copy">
                  <span className="rr-book-title" title={book.title}>{book.title}</span>
                  <span className="rr-book-author">By {book.author}</span>
                  <span className="rr-book-rating">
                    <span className="rr-star">★</span>
                    <strong>{Number(book.averageRating).toFixed(1)}</strong>
                    <span>({book.reviewCount} {book.reviewCount === 1 ? 'Review' : 'Reviews'})</span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        </aside>

        <main className="rr-panel review-panel">
          {!selectedBook ? (
            <div className="rr-centered-empty">
              <span className="rr-empty-icon" aria-hidden="true">☆</span>
              <span>Select a book to view ratings and feedback</span>
            </div>
          ) : (
            <>
              <header className="rr-detail-header">
                <div className="rr-detail-title">
                  <h2>{selectedBook.title}</h2>
                  <p>By {selectedBook.author} · {selectedBook.reviewCount} {selectedBook.reviewCount === 1 ? 'review' : 'reviews'}</p>
                </div>
                <div className="rr-average">
                  <span className="rr-star">★</span>
                  <strong>{Number(selectedBook.averageRating).toFixed(1)}</strong>
                  <span>average rating</span>
                </div>
              </header>
              <div className="rr-date-tools">
                <div className="rr-date-tabs">
                  <button
                    type="button"
                    className={`rr-date-tab ${dateFilter === 'today' ? 'active' : ''}`}
                    onClick={() => { setDateFilter('today'); setIsRangeOpen(false); setRangeError('') }}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    className={`rr-date-tab ${isRangeOpen ? 'active' : ''}`}
                    onClick={() => { setIsRangeOpen(true); setRangeError('') }}
                  >
                    Custom Date Range
                  </button>
                  <button
                    type="button"
                    className={`rr-date-tab ${dateFilter === 'all' ? 'active' : ''}`}
                    onClick={resetRange}
                  >
                    All dates
                  </button>
                </div>
                <div className="rr-range-summary">
                  {dateFilter === 'today' ? 'Showing reviews submitted today' : appliedRangeLabel || 'Showing all review dates'}
                </div>
              </div>
              {isRangeOpen && (
                <div className="rr-custom-range">
                  <label className="rr-date-field">
                    Start date
                    <input type="date" value={startDateDraft} onChange={event => { setStartDateDraft(event.target.value); setRangeError('') }} />
                  </label>
                  <label className="rr-date-field">
                    End date
                    <input type="date" value={endDateDraft} onChange={event => { setEndDateDraft(event.target.value); setRangeError('') }} />
                  </label>
                  <button type="button" className="rr-filter-button" onClick={resetRange}>Reset</button>
                  <button type="button" className="rr-filter-button apply" onClick={applyRange}>Apply</button>
                  {rangeError && <span className="rr-error" role="alert">{rangeError}</span>}
                </div>
              )}
              <div className="rr-review-list">
                {selectedReviews.length === 0 && (
                  <div className="rr-centered-empty">
                    <span className="rr-empty-icon" aria-hidden="true">☆</span>
                    <span>No reviews for this book in the selected date range.</span>
                  </div>
                )}
                {selectedReviews.map(review => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    saving={savingReviewId === review.id}
                    onStatusChange={updateReviewStatus}
                    onDelete={deleteReview}
                  />
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </section>
  )
}

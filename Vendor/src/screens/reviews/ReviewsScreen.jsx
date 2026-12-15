import { useEffect, useMemo, useState } from 'react'
import Icon from '../../components/common/Icon'
import { supabase } from '../../config/supabase'

const filters = ['All', '5 Star', '4 Star', '3 Star']

function getInitials(name) {
  return String(name || 'Reader').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()
}

function formatReview(review, book) {
  const date = review.created_at || review.createdAt || review.date
  return {
    id: String(review.id || review._id),
    bookId: String(book.book_id || book.bookId || book.id || book._id),
    book: book.title || 'Untitled',
    genre: book.category || '—',
    reader: review.user_name || review.userName || 'Reader',
    rating: Number(review.rating || 0),
    text: review.comment || review.text || '',
    date: date ? new Date(date).toLocaleDateString() : '—',
  }
}

function ReviewsScreen({ vendor }) {
  const [books, setBooks] = useState([])
  const [reviews, setReviews] = useState([])
  const [selectedBookId, setSelectedBookId] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const fetchReviews = async () => {
      setLoading(true)
      setError('')
      try {
        const { data: booksData, error: booksError } = await supabase
          .from('books')
          .select('*')
        if (booksError) {
          throw new Error(booksError.message || 'Unable to load books.')
        }

        const storeName = String(vendor?.storeName || '').toLocaleLowerCase()
        const vendorCode = String(vendor?.vendorId || '').toLocaleLowerCase()
        const vendorId = String(vendor?._id || vendor?.id || '')
        const ownBooks = (booksData || []).filter(book => (
          (vendorId && String(book.vendor || '') === vendorId) ||
          (vendorCode && String(book.vendor || '').toLocaleLowerCase() === vendorCode) ||
          (storeName && [book.vendor, book.publisher_name].some(value => String(value || '').toLocaleLowerCase() === storeName))
        ))

        const bookByKey = new Map()
        const bookKeys = []
        ownBooks.forEach(book => {
          const primaryId = String(book.book_id || book.bookId || book.id || book._id)
          bookKeys.push(primaryId)
          bookByKey.set(primaryId, book)
          if (book.id && String(book.id) !== primaryId) {
            bookKeys.push(String(book.id))
            bookByKey.set(String(book.id), book)
          }
        })

        let formattedReviews = []
        if (bookKeys.length > 0) {
          const { data: reviewsData, error: reviewsError } = await supabase
            .from('reviews')
            .select('*')
            .in('book_id', bookKeys)
            .order('created_at', { ascending: false })
          if (reviewsError) {
            throw new Error(reviewsError.message || 'Unable to load reviews.')
          }
          formattedReviews = (reviewsData || [])
            .map(review => {
              const book = bookByKey.get(String(review.book_id || review.bookId))
              return book ? formatReview(review, book) : null
            })
            .filter(Boolean)
        }

        if (active) {
          const nextBooks = ownBooks.map(book => ({
            id: String(book.book_id || book.bookId || book.id || book._id),
            title: book.title || 'Untitled',
            genre: book.category || '—',
          }))
          setBooks(nextBooks)
          setReviews(formattedReviews)
          setSelectedBookId(currentId => (
            nextBooks.some(book => book.id === currentId) ? currentId : (nextBooks[0]?.id || '')
          ))
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load reviews.')
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchReviews()
    return () => { active = false }
  }, [vendor?._id, vendor?.id, vendor?.vendorId, vendor?.storeName])

  const visibleBooks = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase()
    return books.filter(book => !normalizedSearch || book.title.toLocaleLowerCase().includes(normalizedSearch))
  }, [books, search])
  const selectedBook = books.find(book => book.id === selectedBookId) || null
  const bookReviews = reviews.filter(review => review.bookId === selectedBookId)
  const filteredReviews = filter === 'All' ? bookReviews : bookReviews.filter(review => review.rating === Number(filter[0]))
  const averageRating = bookReviews.length
    ? (bookReviews.reduce((sum, review) => sum + review.rating, 0) / bookReviews.length).toFixed(1)
    : '0'
  const totalAverage = reviews.length
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
    : '0'

  const changeBook = bookId => {
    setSelectedBookId(bookId)
    setFilter('All')
  }

  return (
    <section className="vd-page vd-reviews-admin-page">
      <header className="vd-reviews-page-header">
        <div><h1>Reviews</h1><p>Reader feedback across all your books</p></div>
        <div className="vd-reviews-total">
          <span className="vd-reviews-total-icon">★</span>
          <span>All Reviews</span>
          <strong>{reviews.length}</strong>
        </div>
      </header>
      {error && <p className="form-message form-message--error" role="alert">{error}</p>}
      <div className="vd-reviews-layout">
        <aside className="vd-reviews-panel vd-reviews-book-panel">
          <div className="vd-reviews-panel-heading">
            <h2>Books with Reviews</h2>
            <p>{visibleBooks.length} of {books.length} books</p>
          </div>
          <label className="vd-reviews-search">
            <Icon name="search" />
            <input
              type="search"
              placeholder="Search by book title"
              value={search}
              onChange={event => setSearch(event.target.value)}
              aria-label="Search books with reviews"
            />
          </label>
          <div className="vd-reviews-book-list">
            {loading ? <div className="vd-reviews-empty">Loading reviews…</div> : visibleBooks.length === 0 ? (
              <div className="vd-reviews-empty">{error ? 'Reviews could not be loaded.' : 'No books with reviews found.'}</div>
            ) : visibleBooks.map(book => {
              const bookRatings = reviews.filter(review => review.bookId === book.id)
              const bookAverage = bookRatings.length
                ? (bookRatings.reduce((sum, review) => sum + review.rating, 0) / bookRatings.length).toFixed(1)
                : '0'
              return (
                <button
                  key={book.id}
                  type="button"
                  className={`vd-reviews-book-card ${selectedBookId === book.id ? 'selected' : ''}`}
                  onClick={() => changeBook(book.id)}
                  aria-pressed={selectedBookId === book.id}
                >
                  <span className="vd-reviews-book-cover" aria-hidden="true">{book.title.slice(0, 1)}</span>
                  <span className="vd-reviews-book-copy">
                    <strong title={book.title}>{book.title}</strong>
                    <small>{book.genre}</small>
                    <span><b>★</b> {bookAverage} <small>({bookRatings.length} {bookRatings.length === 1 ? 'review' : 'reviews'})</small></span>
                  </span>
                </button>
              )
            })}
          </div>
        </aside>
        <main className="vd-reviews-panel vd-reviews-detail-panel">
          {selectedBook ? (
            <>
              <header className="vd-reviews-detail-header">
                <div><h2>{selectedBook.title}</h2><p>{selectedBook.genre} · {bookReviews.length} {bookReviews.length === 1 ? 'review' : 'reviews'}</p></div>
                <div className="vd-reviews-average"><span>★</span><strong>{averageRating}</strong><small>average rating</small></div>
              </header>
              <div className="vd-reviews-filters" role="tablist" aria-label="Filter reviews by rating">
                {filters.map(ratingFilter => {
                  const rating = Number(ratingFilter[0])
                  const count = ratingFilter === 'All' ? bookReviews.length : bookReviews.filter(review => review.rating === rating).length
                  return (
                    <button
                      key={ratingFilter}
                      type="button"
                      role="tab"
                      aria-selected={filter === ratingFilter}
                      className={`vd-reviews-filter ${filter === ratingFilter ? 'active' : ''}`}
                      onClick={() => setFilter(ratingFilter)}
                    >
                      {ratingFilter}<span>{count}</span>
                    </button>
                  )
                })}
              </div>
              <div className="vd-reviews-list">
                {filteredReviews.length === 0 ? <div className="vd-reviews-empty">No reviews match this rating.</div> : filteredReviews.map(review => (
                  <article className="vd-reviews-card" key={review.id}>
                    <div className="vd-reviews-card-top">
                      <div className="vd-reviews-reader">
                        <span className="vd-reviews-avatar">{getInitials(review.reader)}</span>
                        <div><strong>{review.reader}</strong><small>{review.date}</small></div>
                      </div>
                      <span className="vd-reviews-rating" aria-label={`${review.rating} out of 5 stars`}><span>★</span> {review.rating}/5</span>
                    </div>
                    <p>{review.text}</p>
                  </article>
                ))}
              </div>
              <p className="vd-reviews-footer">Showing {filteredReviews.length} of {bookReviews.length} reviews for this book · Overall average {totalAverage}/5</p>
            </>
          ) : <div className="vd-reviews-empty">{loading ? 'Loading reviews…' : 'No reviews available for your books.'}</div>}
        </main>
      </div>
    </section>
  )
}

export default ReviewsScreen

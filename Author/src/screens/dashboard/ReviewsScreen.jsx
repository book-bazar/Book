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

function ReviewsScreen({ author }) {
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
        const authorIds = [author?.authorId, author?.author_id, author?._id, author?.id]
          .filter(Boolean)
          .map(String)
        const name = String(author?.name || '').toLocaleLowerCase()
        const penName = String(author?.penName || author?.pen_name || '').toLocaleLowerCase()
        const ownBooks = (booksData || []).filter(book => (
          (book.author_id && authorIds.includes(String(book.author_id))) ||
          (name && String(book.author || '').toLocaleLowerCase() === name) ||
          (penName && String(book.author || '').toLocaleLowerCase() === penName)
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
          setSelectedBookId(currentId => nextBooks.some(book => book.id === currentId) ? currentId : (nextBooks[0]?.id || ''))
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load reviews.')
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchReviews()
    return () => { active = false }
  }, [author?._id, author?.id, author?.authorId, author?.author_id, author?.name, author?.penName, author?.pen_name])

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
    <section className="ad-page ad-reviews-admin-page">
      <header className="ad-reviews-page-header">
        <div><h1>Reviews</h1><p>Reader feedback across all your books</p></div>
        <div className="ad-reviews-total">
          <span className="ad-reviews-total-icon">★</span>
          <span>All Reviews</span>
          <strong>{reviews.length}</strong>
        </div>
      </header>
      {error && <p className="form-message form-message--error" role="alert">{error}</p>}
      <div className="ad-reviews-layout">
        <aside className="ad-reviews-panel ad-reviews-book-panel">
          <div className="ad-reviews-panel-heading">
            <h2>Books with Reviews</h2>
            <p>{visibleBooks.length} of {books.length} books</p>
          </div>
          <label className="ad-reviews-search">
            <Icon name="search" />
            <input type="search" placeholder="Search by book title" value={search} onChange={event => setSearch(event.target.value)} aria-label="Search books with reviews" />
          </label>
          <div className="ad-reviews-book-list">
            {loading ? <div className="ad-reviews-empty">Loading reviews…</div> : visibleBooks.length === 0 ? (
              <div className="ad-reviews-empty">{error ? 'Reviews could not be loaded.' : 'No books with reviews found.'}</div>
            ) : visibleBooks.map(book => {
              const bookRatings = reviews.filter(review => review.bookId === book.id)
              const bookAverage = bookRatings.length ? (bookRatings.reduce((sum, review) => sum + review.rating, 0) / bookRatings.length).toFixed(1) : '0'
              return (
                <button key={book.id} type="button" className={`ad-reviews-book-card ${selectedBookId === book.id ? 'selected' : ''}`} onClick={() => changeBook(book.id)} aria-pressed={selectedBookId === book.id}>
                  <span className="ad-reviews-book-cover" aria-hidden="true">{book.title.slice(0, 1)}</span>
                  <span className="ad-reviews-book-copy">
                    <strong title={book.title}>{book.title}</strong>
                    <small>{book.genre}</small>
                    <span><b>★</b> {bookAverage} <small>({bookRatings.length} {bookRatings.length === 1 ? 'review' : 'reviews'})</small></span>
                  </span>
                </button>
              )
            })}
          </div>
        </aside>
        <main className="ad-reviews-panel ad-reviews-detail-panel">
          {selectedBook ? (
            <>
              <header className="ad-reviews-detail-header">
                <div><h2>{selectedBook.title}</h2><p>{selectedBook.genre} · {bookReviews.length} {bookReviews.length === 1 ? 'review' : 'reviews'}</p></div>
                <div className="ad-reviews-average"><span>★</span><strong>{averageRating}</strong><small>average rating</small></div>
              </header>
              <div className="ad-reviews-filters" role="tablist" aria-label="Filter reviews by rating">
                {filters.map(ratingFilter => {
                  const rating = Number(ratingFilter[0])
                  const count = ratingFilter === 'All' ? bookReviews.length : bookReviews.filter(review => review.rating === rating).length
                  return (
                    <button key={ratingFilter} type="button" role="tab" aria-selected={filter === ratingFilter} className={`ad-reviews-filter ${filter === ratingFilter ? 'active' : ''}`} onClick={() => setFilter(ratingFilter)}>
                      {ratingFilter}<span>{count}</span>
                    </button>
                  )
                })}
              </div>
              <div className="ad-reviews-list">
                {filteredReviews.length === 0 ? <div className="ad-reviews-empty">No reviews match this rating.</div> : filteredReviews.map(review => (
                  <article className="ad-reviews-card" key={review.id}>
                    <div className="ad-reviews-card-top">
                      <div className="ad-reviews-reader">
                        <span className="ad-reviews-avatar">{getInitials(review.reader)}</span>
                        <div><strong>{review.reader}</strong><small>{review.date}</small></div>
                      </div>
                      <span className="ad-reviews-rating" aria-label={`${review.rating} out of 5 stars`}><span>★</span> {review.rating}/5</span>
                    </div>
                    <p>{review.text}</p>
                  </article>
                ))}
              </div>
              <p className="ad-reviews-footer">Showing {filteredReviews.length} of {bookReviews.length} reviews for this book · Overall average {totalAverage}/5</p>
            </>
          ) : <div className="ad-reviews-empty">{loading ? 'Loading reviews…' : 'No reviews available for your books.'}</div>}
        </main>
      </div>
    </section>
  )
}

export default ReviewsScreen

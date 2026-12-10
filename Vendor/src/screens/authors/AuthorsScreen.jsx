import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../../components/common/Icon'
import { addAuthorForVendor, mapAuthorRow, sendAuthorSignupEmailOtp, verifySignupEmailOtp } from '../../services/vendorService'
import { supabase } from '../../config/supabase'

const initialForm = {
  name: '', penName: '', email: '', phone: '', password: '', confirmPassword: '',
  genre: '', experience: '', publishedBooks: '', bio: '',
}
const personNamePattern = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u
const penNamePattern = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .'-]*$/u
const hasDistinctLetters = value => new Set(value.toLocaleLowerCase().match(/\p{L}/gu) || []).size >= 2

function AuthorsScreen({ vendor }) {
  const [showAdd, setShowAdd] = useState(false)
  const [tab, setTab] = useState('Active')
  const [query, setQuery] = useState('')
  const [authors, setAuthors] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [openActionAuthorId, setOpenActionAuthorId] = useState(null)
  const [selectedAuthor, setSelectedAuthor] = useState(null)
  const [form, setForm] = useState(initialForm)
  const [formError, setFormError] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [otpBusy, setOtpBusy] = useState(false)
  const [otpFeedback, setOtpFeedback] = useState('')
  const [agreedTerms, setAgreedTerms] = useState(false)
  const upd = field => event => {
    let value = event.target.value
    if (field === 'phone' || field === 'publishedBooks') {
      value = value.replace(/\D/g, '')
      if (field === 'phone') value = value.slice(0, 10)
    }
    setForm(previous => ({ ...previous, [field]: value }))
    setFormError('')
    if (field === 'email') {
      setOtp('')
      setOtpSent(false)
      setEmailVerified(false)
      setOtpFeedback('')
    }
  }

  const openAdd = () => {
    setForm(initialForm)
    setFormError('')
    setOtp('')
    setOtpSent(false)
    setEmailVerified(false)
    setOtpFeedback('')
    setAgreedTerms(false)
    setShowAdd(true)
  }

  const sendEmailOtp = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError('Enter a valid email address before requesting a code.')
      return
    }
    setOtpBusy(true)
    setFormError('')
    setOtpFeedback('')
    try {
      const response = await sendAuthorSignupEmailOtp(form.email.trim())
      const data = await response.json()
      if (!response.ok || !data.success) {
        setFormError(data.message || 'Unable to send the verification code.')
        return
      }
      setOtp('')
      setOtpSent(true)
      setEmailVerified(false)
      setOtpFeedback(data.data?.mode === 'demo' && data.data?.otp
        ? `Demo OTP: ${data.data.otp}`
        : 'Verification code sent. Check the author’s email.')
    } catch (error) {
      setFormError(error.message || 'Unable to connect to the server.')
    } finally {
      setOtpBusy(false)
    }
  }

  const verifyEmail = async () => {
    if (!otpSent || !/^\d{6}$/.test(otp)) {
      setFormError('Request a code and enter the six-digit verification code.')
      return
    }
    setOtpBusy(true)
    setFormError('')
    setOtpFeedback('Checking verification code...')
    try {
      const response = await verifySignupEmailOtp(form.email.trim(), otp)
      const data = await response.json()
      if (!response.ok || !data.success) {
        setEmailVerified(false)
        setFormError(data.message || 'The verification code could not be confirmed.')
        return
      }
      setEmailVerified(true)
      setOtpFeedback('Email verified successfully.')
    } catch (error) {
      setFormError(error.message || 'Unable to connect to the server.')
    } finally {
      setOtpBusy(false)
    }
  }

  useEffect(() => {
    let active = true
    const fetchAuthors = async () => {
      setLoading(true)
      setLoadError('')
      try {
        const { data: rows, error: fetchError } = await supabase
          .from('authors')
          .select('*')
          .eq('publisher_type', 'vendor')
          .order('created_at', { ascending: false })

        if (fetchError) {
          throw new Error(fetchError.message || 'Unable to load authors.')
        }

        const storeName = String(vendor?.storeName || '').toLocaleLowerCase()
        const vendorId = String(vendor?._id || vendor?.id || '')
        const vendorAuthors = (rows || []).map(mapAuthorRow).filter(author => (
          (vendorId && String(author.publisherVendorId || '') === vendorId) ||
          (storeName && String(author.publisherName || '').toLocaleLowerCase() === storeName)
        )).map(author => ({
          id: String(author.id || author.authorId),
          authorId: author.authorId || '—',
          name: author.name || '—',
          penName: author.penName || '',
          genre: author.genre || '—',
          books: Number(author.publishedBooks || 0),
          email: author.email || '—',
          phone: author.phone || '—',
          publisherType: author.publisherType || 'bookbazar',
          publisherName: author.publisherName || '',
          experience: author.experience || '',
          bio: author.bio || '',
          createdAt: author.createdAt || '',
          status: String(author.status || '').toLowerCase(),
        }))
        if (active) setAuthors(vendorAuthors)
      } catch (error) {
        if (active) setLoadError(error.message || 'Unable to load authors.')
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchAuthors()
    return () => { active = false }
  }, [vendor?._id, vendor?.id, vendor?.storeName])

  const colors = ['#2ecc71','#3498db','#9b59b6','#e67e22','#e74c3c','#1abc9c']
  const initials = name => String(name || 'A').split(' ').map(word => word[0]).join('').slice(0, 2).toUpperCase()
  const avatarColor = name => colors[String(name || 'A').charCodeAt(0) % colors.length]
  const counts = {
    total: authors.length,
    active: authors.filter(author => author.status === 'approved' || author.status === 'active').length,
    pending: authors.filter(author => author.status === 'pending').length,
    rejected: authors.filter(author => author.status === 'rejected').length,
  }
  const normalizedQuery = query.trim().toLowerCase()
  const filtered = authors.filter(author => {
    const matchesTab = tab === 'Active'
      ? author.status === 'approved' || author.status === 'active'
      : author.status === tab.toLowerCase()
    const matchesQuery = !normalizedQuery || [
      author.name, author.penName, author.authorId, author.genre, author.email, author.phone,
    ].some(value => String(value || '').toLowerCase().includes(normalizedQuery))
    return matchesTab && matchesQuery
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)
  const changeTab = nextTab => {
    setTab(nextTab)
    setCurrentPage(1)
    setOpenActionAuthorId(null)
  }
  const changeQuery = event => {
    setQuery(event.target.value)
    setCurrentPage(1)
    setOpenActionAuthorId(null)
  }
  const formatDate = value => value
    ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—'

  const handleAdd = async e => {
    e.preventDefault()
    const name = form.name.trim()
    const penName = form.penName.trim()
    const email = form.email.trim()
    if (!name || !penName || !email || !form.password || !form.confirmPassword || !form.genre || !form.experience || !form.bio.trim()) {
      setFormError('Complete all required fields.')
      return
    }
    if (!personNamePattern.test(name) || !hasDistinctLetters(name)) {
      setFormError('Enter a valid full name using letters only.')
      return
    }
    if (!penNamePattern.test(penName) || !hasDistinctLetters(penName)) {
      setFormError('Enter a valid pen name using letters or numbers.')
      return
    }
    if (form.phone && !/^\d{10}$/.test(form.phone)) {
      setFormError('Phone number must contain exactly 10 digits.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setFormError('Passwords do not match.')
      return
    }
    if (!emailVerified) {
      setFormError('Verify the author’s email address before continuing.')
      return
    }
    if (!agreedTerms) {
      setFormError('Accept the Terms of Service and Privacy Policy.')
      return
    }
    try {
      const res = await addAuthorForVendor({ ...form, name, penName, email, termsAccepted: agreedTerms }, vendor)
      if (!res.ok || !res.data) {
        setFormError(res.message || 'Unable to add author. Please try again.')
        return
      }
      const author = res.data
      setAuthors(prev => [{
        id: String(author?.id || author?.authorId),
        authorId: author?.authorId || '—',
        name: author?.name || form.name,
        penName: author?.penName || form.penName,
        genre: author?.genre || form.genre || '—',
        email: author?.email || form.email,
        phone: author?.phone || form.phone || '—',
        books: Number(author?.publishedBooks || 0),
        publisherType: author?.publisherType || 'vendor',
        publisherName: author?.publisherName || vendor?.storeName || '',
        experience: author?.experience || form.experience,
        bio: author?.bio || form.bio,
        createdAt: author?.createdAt || new Date().toISOString(),
        status: String(author?.status || 'pending').toLowerCase(),
      }, ...prev])
      setTab('Pending')
      setCurrentPage(1)
      setForm(initialForm)
      setShowAdd(false)
    } catch (error) {
      setFormError(error.message || 'Unable to connect to the server. Please try again.')
    }
  }

  return (
    <div className="vd-page">
      <div className="vd-page-header vd-authors-header">
        <div><h1>Authors</h1><p>Manage authors associated with your store</p></div>
        <div className="vd-authors-stats" aria-label="Author summary">
          {[
            ['Total Authors', counts.total, 'total'],
            ['Active', counts.active, 'active'],
            ['Pending', counts.pending, 'pending'],
            ['Rejected', counts.rejected, 'rejected'],
          ].map(([label, count, tone]) => (
            <div className={`vd-authors-stat ${tone}`} key={label}>
              <span>{label}</span>
              <strong>{count}</strong>
            </div>
          ))}
        </div>
        <button className="vd-primary-btn" type="button" onClick={openAdd}>
          <Icon name="plus" /> Add New Author
        </button>
      </div>

      <div className="vd-authors-controls">
        <div className="vd-authors-tabs" role="tablist" aria-label="Filter authors by status">
          {['Active', 'Pending', 'Rejected'].map(status => (
            <button
              key={status}
              className={`vd-authors-tab ${tab === status ? 'active' : ''}`}
              onClick={() => changeTab(status)}
              type="button"
              role="tab"
              aria-selected={tab === status}
            >
              {status}
              <span>{counts[status.toLowerCase()]}</span>
            </button>
          ))}
        </div>
        <label className="vd-authors-search">
          <Icon name="search" />
          <input type="search" value={query} onChange={changeQuery} placeholder="Search authors…" aria-label="Search authors" />
        </label>
      </div>

      {loadError && <p className="form-message form-message--error" role="alert">{loadError}</p>}
      <div className="vd-table-wrap vd-authors-table-wrap">
        <table className="vd-table">
          <colgroup>
            <col className="vd-authors-col-sno" />
            <col className="vd-authors-col-author" />
            <col className="vd-authors-col-publisher" />
            <col className="vd-authors-col-id" />
            <col className="vd-authors-col-contact" />
            <col className="vd-authors-col-genre" />
            <col className="vd-authors-col-books" />
            <col className="vd-authors-col-date" />
            <col className="vd-authors-col-status" />
            <col className="vd-authors-col-action" />
          </colgroup>
          <thead>
            <tr>
              <th className="vd-authors-cell-center">S No</th>
              <th>Author</th>
              <th>Publisher</th>
              <th>Author ID</th>
              <th>Contact</th>
              <th>Genre</th>
              <th className="vd-authors-cell-center">Books</th>
              <th>Applied On</th>
              <th>Status</th>
              <th className="vd-authors-cell-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="vd-authors-empty" colSpan={10}>Loading authors…</td></tr>
            ) : paginated.length === 0 ? (
              <tr><td className="vd-authors-empty" colSpan={10}>{loadError ? 'Authors could not be loaded.' : `No ${tab.toLowerCase()} authors found.`}</td></tr>
            ) : paginated.map((author, index) => (
              <tr key={author.id}>
                <td className="vd-authors-cell-center">{(safeCurrentPage - 1) * pageSize + index + 1}</td>
                <td>
                  <div className="vd-identity">
                    <span className="vd-avatar-sm" style={{background: avatarColor(author.name)}}>{initials(author.name)}</span>
                    <span className="vd-authors-name">
                      <strong>{author.name}</strong>
                      <small>{author.penName || author.email}</small>
                    </span>
                  </div>
                </td>
                <td>
                  <span className={`vd-authors-publisher ${author.publisherType === 'vendor' ? 'vendor' : ''}`} title={author.publisherName || 'BookBazar'}>
                    {author.publisherType === 'vendor' ? 'Vendor' : 'BookBazar'}
                  </span>
                </td>
                <td>{author.authorId}</td>
                <td>
                  <div className="vd-contact-cell">
                    <span>{author.email}</span>
                    <span>{author.phone}</span>
                  </div>
                </td>
                <td>{author.genre}</td>
                <td className="vd-authors-cell-center">{author.books}</td>
                <td>{formatDate(author.createdAt)}</td>
                <td>
                  <span className={`vd-authors-status ${author.status}`}>
                    {author.status === 'approved' || author.status === 'active' ? 'Active' : author.status ? author.status[0].toUpperCase() + author.status.slice(1) : '—'}
                  </span>
                </td>
                <td className="vd-authors-cell-center vd-authors-action-cell">
                  <button
                    className={`vd-authors-more-btn ${openActionAuthorId === author.id ? 'is-open' : ''}`}
                    type="button"
                    aria-label={`More actions for ${author.name}`}
                    aria-expanded={openActionAuthorId === author.id}
                    onClick={() => setOpenActionAuthorId(currentId => currentId === author.id ? null : author.id)}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <circle cx="12" cy="5" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="12" cy="19" r="1.7" />
                    </svg>
                  </button>
                  {openActionAuthorId === author.id && (
                    <div className="vd-authors-action-menu">
                      <strong>{author.name}</strong>
                      <button type="button" onClick={() => { setSelectedAuthor(author); setOpenActionAuthorId(null) }}>View details</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="vd-authors-footer">
        <span>Showing {filtered.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to {Math.min(safeCurrentPage * pageSize, filtered.length)} of {filtered.length} entries</span>
        <div className="vd-authors-pagination">
          <span>Show</span>
          <select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setCurrentPage(1) }} aria-label="Entries per page">
            {[5, 10, 20].map(size => <option key={size} value={size}>{size}</option>)}
          </select>
          <span>entries</span>
          <button type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage(page => page - 1)} aria-label="Previous page">‹</button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(page => (
            <button key={page} className={page === safeCurrentPage ? 'current' : ''} type="button" onClick={() => setCurrentPage(page)} aria-label={`Page ${page}`}>{page}</button>
          ))}
          <button className="next" type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage(page => page + 1)}>Next ›</button>
        </div>
      </div>

      {selectedAuthor && (
        <div className="vd-author-details-overlay" onClick={event => { if (event.target === event.currentTarget) setSelectedAuthor(null) }}>
          <section className="vd-author-details" role="dialog" aria-modal="true" aria-labelledby="vd-author-details-title">
            <header>
              <div><h2 id="vd-author-details-title">{selectedAuthor.name}</h2><p>{selectedAuthor.penName || selectedAuthor.authorId}</p></div>
              <button type="button" aria-label="Close author details" onClick={() => setSelectedAuthor(null)}>×</button>
            </header>
            <div className="vd-author-details-grid">
              <div><span>Author ID</span><strong>{selectedAuthor.authorId}</strong></div>
              <div><span>Status</span><strong>{selectedAuthor.status === 'approved' ? 'Active' : selectedAuthor.status}</strong></div>
              <div><span>Email</span><strong>{selectedAuthor.email}</strong></div>
              <div><span>Phone</span><strong>{selectedAuthor.phone}</strong></div>
              <div><span>Publisher</span><strong>{selectedAuthor.publisherName || 'BookBazar'}</strong></div>
              <div><span>Genre</span><strong>{selectedAuthor.genre}</strong></div>
              <div><span>Writing experience</span><strong>{selectedAuthor.experience || '—'}</strong></div>
              <div><span>Published books</span><strong>{selectedAuthor.books}</strong></div>
              <div className="vd-author-details-bio"><span>Biography</span><p>{selectedAuthor.bio || '—'}</p></div>
            </div>
          </section>
        </div>
      )}

      {/* Add Author Modal */}
      {showAdd && createPortal(
        <div className="vd-modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowAdd(false) }}>
          <div className="vd-modal vd-author-modal">
            <div className="vd-modal-head">
              <h2>Add New Author</h2>
              <button type="button" className="vd-modal-close" onClick={() => setShowAdd(false)}>✕</button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="vd-modal-body vd-author-form-grid">
                <label className="vd-field"><span>Full Name <em>*</em></span>
                  <input value={form.name} onChange={upd('name')} placeholder="Your full name" autoComplete="name" />
                </label>
                <label className="vd-field"><span>Pen Name <em>*</em></span>
                  <input value={form.penName} onChange={upd('penName')} placeholder="J.D. Writer" autoComplete="nickname" />
                </label>
                <label className="vd-field vd-author-field-full"><span>Email Address <em>*</em></span>
                  <div className="vd-author-email-row">
                    <input type="email" value={form.email} onChange={upd('email')} placeholder="jane@example.com" autoComplete="email" readOnly={emailVerified} disabled={otpBusy} />
                    <button className="vd-author-otp-button" type="button" onClick={sendEmailOtp} disabled={otpBusy || emailVerified}>
                      {emailVerified ? 'Verified' : otpSent ? 'Resend' : 'Send Code'}
                    </button>
                  </div>
                  {otpSent && !emailVerified && (
                    <div className="vd-author-otp-row">
                      <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={event => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6-digit code" aria-label="Email verification code" />
                      <button className="vd-author-otp-button" type="button" onClick={verifyEmail} disabled={otpBusy || otp.length !== 6}>Verify Code</button>
                    </div>
                  )}
                  {otpFeedback && <small className={`vd-author-otp-feedback ${emailVerified ? 'verified' : ''}`} role="status">{otpFeedback}</small>}
                </label>
                <label className="vd-field"><span>Phone Number</span>
                  <input type="text" inputMode="numeric" maxLength={10} value={form.phone} onChange={upd('phone')} placeholder="10-digit phone number" autoComplete="tel-national" />
                </label>
                <label className="vd-field"><span>Password <em>*</em></span>
                  <input type="password" value={form.password} onChange={upd('password')} placeholder="Create a password" autoComplete="new-password" />
                </label>
                <label className="vd-field"><span>Confirm Password <em>*</em></span>
                  <input type="password" value={form.confirmPassword} onChange={upd('confirmPassword')} placeholder="Confirm your password" autoComplete="new-password" />
                </label>
                <label className="vd-field"><span>Primary Genre <em>*</em></span>
                  <select value={form.genre} onChange={upd('genre')}>
                    <option value="">Select a genre</option>
                    {['Fiction', 'Non-Fiction', 'Mystery & Thriller', 'Romance', 'Science Fiction', 'Fantasy', 'Horror', 'Biography', 'Self-Help', 'Poetry', "Children's", 'History'].map(genre => <option key={genre} value={genre}>{genre}</option>)}
                  </select>
                </label>
                <label className="vd-field"><span>Years of Writing Experience <em>*</em></span>
                  <select value={form.experience} onChange={upd('experience')}>
                    <option value="">Select experience</option>
                    {['Less than 1 year', '1–3 years', '3–5 years', '5–10 years', '10+ years'].map(experience => <option key={experience} value={experience}>{experience}</option>)}
                  </select>
                </label>
                <label className="vd-field"><span>Number of Published Books</span>
                  <input type="text" inputMode="numeric" value={form.publishedBooks} onChange={upd('publishedBooks')} placeholder="0" />
                </label>
                <label className="vd-field vd-author-field-full"><span>Short Biography <em>*</em></span>
                  <textarea value={form.bio} onChange={upd('bio')} placeholder="Tell readers about yourself, your writing journey, and what inspires you…" rows={4} />
                </label>
                <label className="vd-author-terms vd-author-field-full">
                  <input type="checkbox" checked={agreedTerms} onChange={event => setAgreedTerms(event.target.checked)} />
                  <span>I agree to the Terms of Service and Privacy Policy <em>*</em></span>
                </label>
                {formError && <p style={{margin:'0',color:'#bd554b',fontSize:'11px'}}>{formError}</p>}
              </div>
              <div className="vd-modal-foot">
                <button type="button" className="vd-modal-cancel" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="vd-modal-submit">Add Author</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

export default AuthorsScreen

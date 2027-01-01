import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../../components/common/Icon'
import LegalPoliciesModal from '../../components/common/LegalPoliciesModal'
import { addAuthorForVendor, mapAuthorRow } from '../../services/vendorService'
import { supabase } from '../../config/supabase'

const genreOptions = ['Fiction', 'Non-Fiction', 'Mystery & Thriller', 'Romance', 'Science Fiction', 'Fantasy', 'Horror', 'Biography', 'Self-Help', 'Poetry', "Children's", 'History']
const experienceOptions = ['Less than 1 year', '1–3 years', '3–5 years', '5–10 years', '10+ years']

function ThemedSelect({ value, onChange, options, placeholder }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    const handleOutside = event => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  return (
    <div className="vd-themed-select" ref={containerRef}>
      <button
        type="button"
        className={`vd-themed-select-trigger ${open ? 'is-open' : ''} ${!value ? 'is-placeholder' : ''}`}
        onClick={() => setOpen(prev => !prev)}
        aria-expanded={open}
      >
        <span>{value || placeholder}</span>
        <svg className="vd-themed-select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="vd-themed-select-menu" role="listbox">
          {options.map(option => {
            const isSelected = value === option
            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`vd-themed-select-option ${isSelected ? 'is-selected' : ''}`}
                onClick={() => {
                  onChange(option)
                  setOpen(false)
                }}
              >
                {option}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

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
  const [agreedTerms, setAgreedTerms] = useState(false)
  const [modalStep, setModalStep] = useState(1)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({ penName: '', email: '', phone: '' })
  const [legalPolicy, setLegalPolicy] = useState(null)

  const checkAuthorFieldUnique = async (field, rawValue) => {
    const val = String(rawValue || '').trim()
    if (!val) {
      setFieldErrors(prev => ({ ...prev, [field]: '' }))
      return false
    }
    try {
      const col = field === 'penName' ? 'pen_name' : field === 'phone' ? 'phone' : 'email'
      const normalized = field === 'email' ? val.toLowerCase() : val
      const { data, error: lookupError } = await supabase
        .from('authors')
        .select('id')
        .ilike(col, normalized)
        .limit(1)
        .maybeSingle()
      if (lookupError) return false
      const exists = Boolean(data)
      const label = field === 'penName' ? 'Pen name' : field === 'phone' ? 'Phone number' : 'Email'
      setFieldErrors(prev => ({
        ...prev,
        [field]: exists ? `An author account with this ${label.toLowerCase()} already exists.` : '',
      }))
      return exists
    } catch {
      return false
    }
  }

  const upd = field => event => {
    let value = event.target.value
    if (field === 'phone' || field === 'publishedBooks') {
      value = value.replace(/\D/g, '')
      if (field === 'phone') value = value.slice(0, 10)
    }
    setForm(previous => ({ ...previous, [field]: value }))
    setFormError('')
    if (field === 'penName' || field === 'email' || field === 'phone') {
      setFieldErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  const openAdd = () => {
    setForm(initialForm)
    setFormError('')
    setAgreedTerms(false)
    setModalStep(1)
    setShowPassword(false)
    setShowConfirmPassword(false)
    setFieldErrors({ penName: '', email: '', phone: '' })
    setShowAdd(true)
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

  const goToStepTwo = async () => {
    const name = form.name.trim()
    const penName = form.penName.trim()
    const email = form.email.trim()
    if (!name || !penName || !email || !form.password || !form.confirmPassword) {
      setFormError('Complete all required personal information fields.')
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError('Enter a valid email address.')
      return
    }
    if (form.phone && !/^\d{10}$/.test(form.phone)) {
      setFormError('Phone number must contain exactly 10 digits.')
      return
    }
    if (form.password.length < 6) {
      setFormError('Password must be at least 6 characters.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setFormError('Passwords do not match.')
      return
    }
    const [penTaken, emailTaken, phoneTaken] = await Promise.all([
      checkAuthorFieldUnique('penName', penName),
      checkAuthorFieldUnique('email', email),
      form.phone ? checkAuthorFieldUnique('phone', form.phone) : Promise.resolve(false),
    ])
    if (penTaken || emailTaken || phoneTaken) {
      setFormError('Resolve duplicate account details before continuing.')
      return
    }
    setFormError('')
    setModalStep(2)
  }

  const handleAdd = async e => {
    e.preventDefault()
    if (modalStep === 1) {
      await goToStepTwo()
      return
    }
    const name = form.name.trim()
    const penName = form.penName.trim()
    const email = form.email.trim()
    if (!form.genre || !form.experience || !form.bio.trim()) {
      setFormError('Complete all required writing profile fields.')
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
    <div className="vd-page vd-authors-page">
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
            <form onSubmit={handleAdd} noValidate autoComplete="off">
              <div className="vd-modal-body vd-author-form-grid">
                <div className="vd-author-steps" role="tablist" aria-label="Author signup steps">
                  <span className={`vd-author-step ${modalStep === 1 ? 'active' : 'done'}`}>
                    <span className="vd-author-step-num">{modalStep > 1 ? '✓' : '1'}</span>
                    Personal Information
                  </span>
                  <span className={`vd-author-step ${modalStep === 2 ? 'active' : ''}`}>
                    <span className="vd-author-step-num">2</span>
                    Writing Profile
                  </span>
                </div>

                {modalStep === 1 ? (
                  <>
                    <label className="vd-field"><span>Full Name <em>*</em></span>
                      <input value={form.name} onChange={upd('name')} placeholder="Your full name" autoComplete="name" />
                    </label>
                    <label className="vd-field"><span>Pen Name <em>*</em></span>
                      <input
                        value={form.penName}
                        onChange={upd('penName')}
                        onBlur={() => checkAuthorFieldUnique('penName', form.penName)}
                        placeholder="J.D. Writer"
                        autoComplete="nickname"
                      />
                      {fieldErrors.penName && <small className="vd-author-field-error">{fieldErrors.penName}</small>}
                    </label>
                    <label className="vd-field"><span>Email Address <em>*</em></span>
                      <input
                        type="email"
                        value={form.email}
                        onChange={upd('email')}
                        onBlur={() => checkAuthorFieldUnique('email', form.email)}
                        placeholder="jane@example.com"
                        autoComplete="email"
                      />
                      {fieldErrors.email && <small className="vd-author-field-error">{fieldErrors.email}</small>}
                    </label>
                    <label className="vd-field"><span>Phone Number</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        value={form.phone}
                        onChange={upd('phone')}
                        onBlur={() => checkAuthorFieldUnique('phone', form.phone)}
                        placeholder="10-digit phone number"
                        autoComplete="tel-national"
                      />
                      {fieldErrors.phone && <small className="vd-author-field-error">{fieldErrors.phone}</small>}
                    </label>
                    <label className="vd-field"><span>Password <em>*</em></span>
                      <div className="vd-author-pass-wrap">
                        <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={upd('password')} placeholder="Create a password" autoComplete="new-password" />
                        <button type="button" className="vd-author-pass-toggle" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            {showPassword
                              ? <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>
                              : <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a15.7 15.7 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 3-.4" /></>}
                          </svg>
                        </button>
                      </div>
                    </label>
                    <label className="vd-field"><span>Confirm Password <em>*</em></span>
                      <div className="vd-author-pass-wrap">
                        <input type={showConfirmPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={upd('confirmPassword')} placeholder="Confirm your password" autoComplete="new-password" />
                        <button type="button" className="vd-author-pass-toggle" onClick={() => setShowConfirmPassword(v => !v)} aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}>
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            {showConfirmPassword
                              ? <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>
                              : <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a15.7 15.7 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 3-.4" /></>}
                          </svg>
                        </button>
                      </div>
                    </label>
                  </>
                ) : (
                  <>
                    <div className="vd-field"><span>Primary Genre <em>*</em></span>
                      <ThemedSelect
                        value={form.genre}
                        onChange={val => { setForm(prev => ({ ...prev, genre: val })); setFormError('') }}
                        options={genreOptions}
                        placeholder="Select a genre"
                      />
                    </div>
                    <div className="vd-field"><span>Years of Writing Experience <em>*</em></span>
                      <ThemedSelect
                        value={form.experience}
                        onChange={val => { setForm(prev => ({ ...prev, experience: val })); setFormError('') }}
                        options={experienceOptions}
                        placeholder="Select experience"
                      />
                    </div>
                    <label className="vd-field vd-author-field-full"><span>Number of Published Books</span>
                      <input type="text" inputMode="numeric" value={form.publishedBooks} onChange={upd('publishedBooks')} placeholder="0" />
                    </label>
                    <label className="vd-field vd-author-field-full"><span>Short Biography <em>*</em></span>
                      <textarea value={form.bio} onChange={upd('bio')} placeholder="Tell readers about yourself, your writing journey, and what inspires you…" rows={4} />
                    </label>
                    <label className="vd-author-terms vd-author-field-full">
                      <input type="checkbox" checked={agreedTerms} onChange={event => setAgreedTerms(event.target.checked)} />
                      <span>
                        I agree to the{' '}
                        <button type="button" className="bb-legal-inline-btn" onClick={e => { e.preventDefault(); e.stopPropagation(); setLegalPolicy('terms') }}>Terms &amp; Conditions</button>,{' '}
                        <button type="button" className="bb-legal-inline-btn" onClick={e => { e.preventDefault(); e.stopPropagation(); setLegalPolicy('privacy') }}>Privacy Policy</button>,{' '}
                        <button type="button" className="bb-legal-inline-btn" onClick={e => { e.preventDefault(); e.stopPropagation(); setLegalPolicy('security') }}>Data Security Policy</button> &amp;{' '}
                        <button type="button" className="bb-legal-inline-btn" onClick={e => { e.preventDefault(); e.stopPropagation(); setLegalPolicy('payment') }}>Payment Terms</button>{' '}
                        <em>*</em>
                      </span>
                    </label>
                  </>
                )}
                {formError && <p className="vd-author-field-full" style={{margin:'0',color:'#bd554b',fontSize:'11px'}}>{formError}</p>}
              </div>
              <div className="vd-modal-foot">
                <button type="button" className="vd-modal-cancel" onClick={() => (modalStep === 2 ? (setModalStep(1), setFormError('')) : setShowAdd(false))}>
                  {modalStep === 2 ? 'Back' : 'Cancel'}
                </button>
                {modalStep === 1 ? (
                  <button type="button" className="vd-modal-submit" onClick={goToStepTwo}>
                    Next
                  </button>
                ) : (
                  <button type="submit" className="vd-modal-submit">
                    Add Author
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
      <LegalPoliciesModal open={Boolean(legalPolicy)} initialPolicy={legalPolicy || 'terms'} onClose={() => setLegalPolicy(null)} />
    </div>
  )
}

export default AuthorsScreen

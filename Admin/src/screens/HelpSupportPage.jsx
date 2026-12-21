import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { API_BASE_URL } from '../constants'
import { supabase } from '../config/supabase'
import Icon from './components/Icon'
import { getInitials } from './CustomersPage'
import { BOOKS_PAGE_CSS } from './BooksPage'

const HELP_SUPPORT_CSS = `
/* ── Help & Support Mail Inbox ── */
.help-support-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  height: calc(100vh - var(--top-nav-height, 64px)) !important;
  min-height: 0 !important;
  overflow: hidden;
  transition: left 0.22s ease;
  display: flex;
  flex-direction: column;
}

@media (min-width: 1024px) {
  body.sidebar-open .help-support-page { left: 240px !important; }
  body.sidebar-collapsed .help-support-page { left: 72px !important; }
}

.help-support-page > * {
  flex-shrink: 0;
}

.help-support-page .books-table-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 0 32px;
}

.help-books-table {
  width: 100%;
  min-width: 680px;
  border-collapse: collapse;
  table-layout: fixed;
}

.help-books-table th,
.help-books-table td {
  box-sizing: border-box;
  padding: 0 10px;
}

.help-books-table .hs-col-sno { width: 6%; text-align: center; }
.help-books-table .hs-col-customer { width: 16%; }
.help-books-table .hs-col-email { width: 18%; }
.help-books-table .hs-col-subject { width: 17%; }
.help-books-table .hs-col-message { width: 19%; }
.help-books-table .hs-col-date { width: 11%; }
.help-books-table .hs-col-actions { width: 13%; text-align: center; }

.help-subject-btn {
  border: 0;
  background: transparent;
  padding: 0;
  color: #1f2937;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  display: block;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.help-subject-btn:hover {
  color: #54ae44;
  text-decoration: underline;
}

.help-message-preview {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #64748b;
  font-size: 12px;
}

.help-email-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #475569;
  font-size: 12px;
}

.help-support-page .cust-identity {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.help-support-page .cust-avatar {
  display: grid;
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 50%;
  background: #edf8eb;
  color: #38842c;
  font-size: 10px;
  font-weight: 700;
}

.help-support-page .cust-identity strong {
  overflow: hidden;
  color: #1e2a24;
  font-size: 12.5px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.help-date-text {
  color: #64748b;
  font-size: 12px;
  white-space: nowrap;
}

.hs-banner {
  margin: 0 32px 12px;
  border-radius: 9px;
  padding: 10px 12px;
  font-size: 13px;
}

.hs-banner-error {
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #b91c1c;
}

.hs-banner-notice {
  border: 1px solid #bbf7d0;
  background: #f0fdf4;
  color: #166534;
}

.hs-reply-row-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border: 1px solid #d4ebd0;
  border-radius: 8px;
  background: #f4faf3;
  color: #2e6924;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.16s ease;
}

.hs-reply-row-btn:hover {
  background: #54ae44;
  border-color: #54ae44;
  color: #ffffff;
}

.hs-toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.hs-toolbar-right .books-search {
  display: inline-flex;
  align-items: center;
  height: 38px;
  margin: 0 !important;
  box-sizing: border-box;
}

.help-support-page .books-pg-btn:not(.books-pg-next):disabled {
  color: #94a3b8;
  opacity: 1;
}

.help-support-page .books-pg-btn.books-pg-next:disabled {
  color: #ffffff;
  opacity: 0.55;
}

.hs-sync-mail-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 38px;
  padding: 0 14px;
  border: 1px solid #d4ebd0;
  border-radius: 10px;
  background: #f4faf3;
  color: #2e6924;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.16s ease;
}

.hs-sync-mail-btn:hover:not(:disabled) {
  background: #54ae44;
  border-color: #54ae44;
  color: #ffffff;
}

.hs-sync-mail-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

/* ── Mail View & Reply Modal ── */
.hs-conversation-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(4px);
}

.hs-conversation-modal {
  display: flex;
  flex-direction: column;
  width: min(860px, 100%);
  max-height: min(760px, calc(100vh - 40px));
  overflow: hidden;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 28px 64px rgba(15, 23, 42, 0.25);
  font-family: var(--dashboard-font);
}

.hs-conversation-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px 18px;
  border-bottom: 1px solid #edf2ee;
}

.hs-conversation-title {
  margin: 0;
  color: #172a1e;
  font-size: 19px;
  font-weight: 700;
  line-height: 1.3;
}

.hs-conversation-subtitle {
  margin: 4px 0 0;
  color: #647b69;
  font-size: 12px;
}

.hs-conversation-close {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  border: 1px solid #dfe8e1;
  border-radius: 10px;
  color: #536757;
  background: transparent;
  font-size: 20px;
  cursor: pointer;
}

.hs-conversation-close:hover {
  border-color: #b9dcb4;
  color: #38842c;
}

.hs-conversation-content {
  display: grid;
  grid-template-columns: minmax(210px, 0.72fr) minmax(0, 1.8fr);
  min-height: 0;
  flex: 1;
}

.hs-conversation-sidebar {
  padding: 22px 20px;
  border-right: 1px solid #edf2ee;
  overflow-y: auto;
}

.hs-conversation-section-label {
  display: block;
  margin: 0 0 10px;
  color: #5f7565;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.hs-customer-card {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 13px;
  border: 1px solid #e4ebe4;
  border-radius: 13px;
  background: #f9fbf9;
}

.hs-customer-avatar {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  border-radius: 50%;
  background: #edf8eb;
  color: #38842c;
  font-size: 13px;
  font-weight: 700;
}

.hs-customer-details { min-width: 0; }
.hs-customer-details strong {
  display: block;
  color: #172a1e;
  font-size: 13px;
  font-weight: 700;
}
.hs-customer-details span {
  display: block;
  overflow: hidden;
  color: #647b69;
  font-size: 11.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hs-ticket-meta { margin-top: 18px; }
.hs-ticket-meta-item + .hs-ticket-meta-item { margin-top: 14px; }
.hs-ticket-meta-item strong {
  display: block;
  color: #172a1e;
  font-size: 11.5px;
  font-weight: 700;
}
.hs-ticket-meta-item span {
  display: block;
  margin-top: 3px;
  color: #647b69;
  font-size: 12px;
}

.hs-conversation-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 20px 24px 20px;
}

.hs-original-message {
  padding: 14px 16px;
  border: 1px solid #e5ece6;
  border-radius: 13px;
  background: #f9fbf9;
  max-height: 220px;
  overflow-y: auto;
}

.hs-original-message p {
  margin: 0;
  color: #1f3325;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

.hs-sent-replies {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 160px;
  overflow-y: auto;
}

.hs-sent-reply-item {
  padding: 10px 14px;
  border-radius: 12px;
  background: #54ae44;
  color: #ffffff;
  font-size: 12.5px;
  line-height: 1.5;
}

.hs-sent-reply-item strong {
  display: block;
  font-size: 10.5px;
  opacity: 0.9;
  margin-bottom: 4px;
}

.hs-mail-composer {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 14px;
  padding: 14px;
  border: 1px solid #dce6e0;
  border-radius: 12px;
  background: #fafcf9;
}

.hs-mail-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.hs-mail-input,
.hs-mail-textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #dce6e0;
  border-radius: 8px;
  padding: 9px 11px;
  font: 13px var(--dashboard-font);
  color: #172a1e;
  background: #ffffff;
  outline: none;
}

.hs-mail-input:focus,
.hs-mail-textarea:focus {
  border-color: #54ae44;
}

.hs-mail-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}

.hs-mail-close-btn {
  height: 38px;
  padding: 0 16px;
  border: 1px solid #dce5de;
  border-radius: 9px;
  background: #ffffff;
  color: #324638;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}

.hs-mail-send-btn {
  height: 38px;
  padding: 0 18px;
  border: 0;
  border-radius: 9px;
  background: #54ae44;
  color: #ffffff;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}

.hs-mail-send-btn:hover:not(:disabled) {
  background: #469837;
}

.hs-mail-send-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Dark Mode */
html[data-theme="dark"] .help-subject-btn,
html[data-theme="dark"] .help-support-page .cust-identity strong {
  color: #f5f5f5 !important;
}

html[data-theme="dark"] .help-subject-btn:hover {
  color: #7ee06e !important;
}

html[data-theme="dark"] .help-email-text,
html[data-theme="dark"] .help-message-preview,
html[data-theme="dark"] .help-date-text,
html[data-theme="dark"] .hs-conversation-subtitle,
html[data-theme="dark"] .hs-conversation-section-label,
html[data-theme="dark"] .hs-customer-details span,
html[data-theme="dark"] .hs-ticket-meta-item span {
  color: #a3a3a3 !important;
}

html[data-theme="dark"] .hs-banner-error {
  background: rgba(185, 28, 28, 0.14) !important;
  border-color: rgba(248, 113, 113, 0.35) !important;
  color: #fca5a5 !important;
}

html[data-theme="dark"] .hs-banner-notice {
  background: rgba(84, 174, 68, 0.14) !important;
  border-color: rgba(126, 224, 110, 0.35) !important;
  color: #86efac !important;
}

html[data-theme="dark"] .hs-sync-mail-btn,
html[data-theme="dark"] .hs-reply-row-btn {
  background: #161616 !important;
  border-color: #2a2a2a !important;
  color: #7ee06e !important;
}

html[data-theme="dark"] .help-support-page .books-stat-icon.total {
  background: #1a1a1a !important;
  color: #7ee06e !important;
  border-color: #2a2a2a !important;
}

html[data-theme="dark"] .help-support-page .books-pg-btn:not(.books-pg-next):disabled {
  color: #737373 !important;
  opacity: 1 !important;
}

html[data-theme="dark"] .help-support-page .books-pg-btn.books-pg-next:disabled {
  color: #ffffff !important;
  opacity: 0.55 !important;
}

html[data-theme="dark"] .hs-sync-mail-btn:hover:not(:disabled),
html[data-theme="dark"] .hs-reply-row-btn:hover {
  background: #54ae44 !important;
  border-color: #54ae44 !important;
  color: #ffffff !important;
}

html[data-theme="dark"] .hs-conversation-modal {
  background: #111111 !important;
  border: 1px solid #262626 !important;
  color: #f5f5f5 !important;
}

html[data-theme="dark"] .hs-conversation-header,
html[data-theme="dark"] .hs-conversation-sidebar {
  border-color: #262626 !important;
}

html[data-theme="dark"] .hs-conversation-title,
html[data-theme="dark"] .hs-customer-details strong,
html[data-theme="dark"] .hs-ticket-meta-item strong,
html[data-theme="dark"] .hs-original-message p {
  color: #f5f5f5 !important;
}

html[data-theme="dark"] .hs-customer-card,
html[data-theme="dark"] .hs-original-message,
html[data-theme="dark"] .hs-mail-composer {
  background: #161616 !important;
  border-color: #2a2a2a !important;
  color: #e5e5e5 !important;
}

html[data-theme="dark"] .hs-mail-input,
html[data-theme="dark"] .hs-mail-textarea {
  background: #0a0a0a !important;
  border-color: #2a2a2a !important;
  color: #f5f5f5 !important;
}

html[data-theme="dark"] .hs-mail-close-btn,
html[data-theme="dark"] .hs-conversation-close {
  background: #161616 !important;
  border-color: #2a2a2a !important;
  color: #ededed !important;
}

@media (max-width: 720px) {
  .hs-conversation-content { grid-template-columns: 1fr; overflow-y: auto; }
  .hs-conversation-sidebar { border-right: 0; border-bottom: 1px solid #edf2ee; }
  .hs-mail-row { grid-template-columns: 1fr; }
}
`

const formatMailDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

const formatMailTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

const getSupportApiBases = () => {
  const bases = [API_BASE_URL]
  if (
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
    !String(API_BASE_URL).includes('localhost:5004')
  ) {
    bases.push('http://localhost:5004/api')
  }
  return bases
}

const fetchSupportApi = async (path, options = {}) => {
  const bases = getSupportApiBases()
  let lastPayload = {}
  let lastResponse = null
  for (let i = 0; i < bases.length; i += 1) {
    const base = String(bases[i]).replace(/\/+$/, '')
    try {
      const response = await fetch(`${base}${path}`, options)
      const payload = await response.json().catch(() => ({}))
      if (response.status === 404 && i < bases.length - 1) {
        lastResponse = response
        lastPayload = payload
        continue
      }
      return { response, payload }
    } catch (err) {
      if (i === bases.length - 1) throw err
    }
  }
  return { response: lastResponse, payload: lastPayload }
}

function MailReplyModal({ mail, sentReplies, onClose, onReplySent }) {
  const [mailTo, setMailTo] = useState(mail.email || '')
  const [mailSubject, setMailSubject] = useState(
    mail.subject
      ? (mail.subject.toLowerCase().startsWith('re:') ? mail.subject : `Re: ${mail.subject}`)
      : 'Re: BookBazar Support'
  )
  const [mailDraft, setMailDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const sendReply = async (event) => {
    event.preventDefault()
    const to = mailTo.trim()
    const text = mailDraft.trim()
    if (!to || !text || sending) return
    setSending(true)
    setError('')
    setSuccess('')
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token || localStorage.getItem('token') || ''
      const { response, payload } = await fetchSupportApi('/admin/support-mail/reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          to,
          subject: mailSubject.trim() || `Re: ${mail.subject}`,
          text,
          customerName: mail.name,
          originalMessage: mail.message,
        }),
      })
      if (!response?.ok || !payload?.success) {
        throw new Error(payload?.message || 'Unable to send email reply.')
      }
      onReplySent?.(mail.id, payload.data)
      setMailDraft('')
      setSuccess(payload.message || `Email reply sent to ${to}`)
    } catch (requestError) {
      setError(requestError.message || 'Unable to send email reply.')
    } finally {
      setSending(false)
    }
  }

  return createPortal(
    <div className="hs-conversation-overlay" onClick={onClose}>
      <div className="hs-conversation-modal" onClick={(e) => e.stopPropagation()}>
        <div className="hs-conversation-header">
          <div>
            <h2 className="hs-conversation-title">{mail.subject}</h2>
            <p className="hs-conversation-subtitle">Received {formatMailTime(mail.createdAt) || mail.date}</p>
          </div>
          <button type="button" className="hs-conversation-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="hs-conversation-content">
          <aside className="hs-conversation-sidebar">
            <span className="hs-conversation-section-label">Sender</span>
            <div className="hs-customer-card">
              <span className="hs-customer-avatar">{getInitials(mail.name)}</span>
              <div className="hs-customer-details">
                <strong>{mail.name}</strong>
                <span title={mail.email}>{mail.email || 'No email available'}</span>
              </div>
            </div>
            <div className="hs-ticket-meta">
              <div className="hs-ticket-meta-item">
                <strong>Date</strong>
                <span>{mail.date}</span>
              </div>
              {mail.phone && (
                <div className="hs-ticket-meta-item">
                  <strong>Phone</strong>
                  <span>{mail.phone}</span>
                </div>
              )}
              {mail.category && (
                <div className="hs-ticket-meta-item">
                  <strong>Category</strong>
                  <span>{mail.category}</span>
                </div>
              )}
            </div>
          </aside>

          <main className="hs-conversation-main">
            <div className="hs-original-message">
              <span className="hs-conversation-section-label">Support Form / Email Message</span>
              <p>{mail.message || mail.subject}</p>
            </div>

            {sentReplies.length > 0 && (
              <div className="hs-sent-replies">
                {sentReplies.map((reply) => (
                  <div key={reply.id} className="hs-sent-reply-item">
                    <strong>Replied to {reply.to} · {formatMailTime(reply.createdAt)}</strong>
                    <div>{reply.text}</div>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 12 }} role="alert">
                {error}
              </div>
            )}

            {success && (
              <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', fontSize: 12 }} role="status">
                ✓ {success}
              </div>
            )}

            <form className="hs-mail-composer" onSubmit={sendReply}>
              <span className="hs-conversation-section-label" style={{ marginBottom: 2 }}>Reply by Mail</span>
              <div className="hs-mail-row">
                <input
                  type="email"
                  className="hs-mail-input"
                  value={mailTo}
                  onChange={(e) => setMailTo(e.target.value)}
                  placeholder="Recipient email"
                  aria-label="Recipient email"
                  required
                />
                <input
                  type="text"
                  className="hs-mail-input"
                  value={mailSubject}
                  onChange={(e) => setMailSubject(e.target.value)}
                  placeholder="Subject"
                  aria-label="Subject"
                  required
                />
              </div>
              <textarea
                className="hs-mail-textarea"
                rows={4}
                maxLength={4000}
                value={mailDraft}
                onChange={(e) => setMailDraft(e.target.value)}
                placeholder="Write your reply email…"
                aria-label="Reply email message"
                required
              />
              <div className="hs-mail-footer">
                <button type="button" className="hs-mail-close-btn" onClick={onClose}>Close</button>
                <button
                  type="submit"
                  className="hs-mail-send-btn"
                  disabled={!mailTo.trim() || !mailDraft.trim() || sending}
                >
                  {sending ? 'Sending Mail…' : 'Send Mail Reply'}
                </button>
              </div>
            </form>
          </main>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default function HelpSupportPage() {
  const [mails, setMails] = useState([])
  const [repliesByMailId, setRepliesByMailId] = useState({})
  const [selectedMail, setSelectedMail] = useState(null)
  const [query, setQuery] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const fetchMailInbox = useCallback(async (silent = false) => {
    try {
      setLoading(true)
      if (!silent) {
        setError('')
        setNotice('')
      }
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token || localStorage.getItem('token') || ''
      const { response, payload } = await fetchSupportApi('/admin/support-mail', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!response?.ok || !payload?.success) {
        throw new Error(payload?.message || 'Unable to fetch support emails.')
      }
      const result = payload.data || {}
      if (!result.configured) {
        setMails([])
        setNotice('IMAP mailbox is not configured yet. Add IMAP_HOST, IMAP_USER, and IMAP_PASS in Api/.env to fetch support form emails.')
        return
      }
      const normalized = (result.mails || []).map((item) => ({
        ...item,
        date: formatMailDate(item.createdAt),
      }))
      setMails(normalized)
      if (!silent) {
        setNotice(`Fetched ${normalized.length} email(s) from support inbox.`)
      }
    } catch (requestError) {
      setError(requestError.message || 'Unable to fetch support emails.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMailInbox(true)
  }, [fetchMailInbox])

  const handleReplySent = (mailId, replyData) => {
    if (!replyData) return
    setRepliesByMailId((prev) => ({
      ...prev,
      [mailId]: [...(prev[mailId] || []), replyData],
    }))
  }

  const filtered = mails.filter((item) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return [item.name, item.email, item.subject, item.message].join(' ').toLowerCase().includes(q)
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)

  return (
    <section className="books-page help-support-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + HELP_SUPPORT_CSS }} />

      {selectedMail && (
        <MailReplyModal
          mail={selectedMail}
          sentReplies={repliesByMailId[selectedMail.id] || []}
          onClose={() => setSelectedMail(null)}
          onReplySent={handleReplySent}
        />
      )}

      <div className="books-header">
        <div className="books-title">
          <h1>Help & Support</h1>
          <p>Read incoming help &amp; support form emails and reply directly by mail.</p>
        </div>

        <div className="books-stat-cards">
          <div className="books-stat-card total" title="Total Mails">
            <div className="books-stat-icon total">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Total Mails</span>
              <strong className="books-stat-val">{mails.length}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="books-tabs-row">
        <div className="hs-toolbar-right">
          <button
            type="button"
            className="hs-sync-mail-btn"
            onClick={() => fetchMailInbox(false)}
            disabled={loading}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            {loading ? 'Fetching Mail…' : 'Fetch Mail'}
          </button>
          <label className="books-search">
            <Icon name="search" />
            <input
              id="hs-search"
              name="hs-search"
              aria-label="Search support emails"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setCurrentPage(1) }}
              placeholder="Search sender, email, subject, message…"
            />
          </label>
        </div>
      </div>

      {error && (
        <div role="alert" className="hs-banner hs-banner-error">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="hs-banner hs-banner-notice">
          {notice}
        </div>
      )}

      <div className="books-table-wrap">
        <div className="books-table-scroll">
          <table className="books-table help-books-table">
            <colgroup>
              <col className="hs-col-sno" />
              <col className="hs-col-customer" />
              <col className="hs-col-email" />
              <col className="hs-col-subject" />
              <col className="hs-col-message" />
              <col className="hs-col-date" />
              <col className="hs-col-actions" />
            </colgroup>
            <thead>
              <tr>
                <th className="hs-col-sno">S NO</th>
                <th className="hs-col-customer">SENDER</th>
                <th className="hs-col-email">EMAIL</th>
                <th className="hs-col-subject">SUBJECT</th>
                <th className="hs-col-message">MESSAGE</th>
                <th className="hs-col-date">DATE</th>
                <th className="hs-col-actions">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={7} className="books-empty">
                    {loading ? 'Fetching support emails…' : 'No support emails found.'}
                  </td>
                </tr>
              )}
              {paginated.map((mail, index) => (
                <tr key={mail.id}>
                  <td className="hs-col-sno">{(safeCurrentPage - 1) * pageSize + index + 1}</td>
                  <td className="hs-col-customer">
                    <div className="cust-identity">
                      <span className="cust-avatar">{getInitials(mail.name)}</span>
                      <strong>{mail.name}</strong>
                    </div>
                  </td>
                  <td className="hs-col-email">
                    <span className="help-email-text" title={mail.email}>{mail.email || '—'}</span>
                  </td>
                  <td className="hs-col-subject">
                    <button
                      type="button"
                      className="help-subject-btn"
                      title={mail.subject}
                      onClick={() => setSelectedMail(mail)}
                    >
                      {mail.subject}
                    </button>
                  </td>
                  <td className="hs-col-message">
                    <span className="help-message-preview" title={mail.message}>{mail.message || '—'}</span>
                  </td>
                  <td className="hs-col-date help-date-text">
                    {mail.date}
                  </td>
                  <td className="hs-col-actions">
                    <button
                      type="button"
                      className="hs-reply-row-btn"
                      onClick={() => setSelectedMail(mail)}
                    >
                      Reply Mail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="books-footer">
        <span className="books-showing">
          Showing {filtered.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to {Math.min(safeCurrentPage * pageSize, filtered.length)} of {filtered.length} entries
        </span>
        <div className="books-pagination">
          <span className="books-page-size-label">Show</span>
          <select
            id="hs-page-size"
            name="hs-page-size"
            aria-label="Entries per page"
            className="books-page-size"
            value={pageSize}
            onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1) }}
          >
            {[5, 10, 20].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <span className="books-page-size-label">entries</span>
          <button className="books-pg-btn" type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage((p) => p - 1)}>‹</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button key={p} type="button" className={`books-pg-btn ${p === safeCurrentPage ? 'current' : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
          ))}
          <button className="books-pg-btn books-pg-next" type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage((p) => p + 1)}>Next ›</button>
        </div>
      </div>
    </section>
  )
}

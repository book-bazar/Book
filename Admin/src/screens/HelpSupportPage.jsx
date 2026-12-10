import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../config/supabase'
import Icon from './components/Icon'
import { getInitials } from './CustomersPage'
import { BOOKS_PAGE_CSS } from './BooksPage'

const HELP_SUPPORT_CSS = `
/* ── Help & Support Page ── */
.help-support-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  margin-left: 0 !important;
  width: 100% !important;
  display: flex;
  flex-direction: column;
  background: #fff;
  overflow: visible;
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
  min-width: 1270px;
  border-collapse: collapse;
  table-layout: fixed;
}

.help-books-table th,
.help-books-table td {
  box-sizing: border-box;
  padding: 0 12px;
}

.help-books-table .hs-col-id { width: 105px; }
.help-books-table .hs-col-customer { width: 185px; }
.help-books-table .hs-col-email { width: 220px; }
.help-books-table .hs-col-subject { width: 320px; }
.help-books-table .hs-col-priority { width: 110px; text-align: center; }
.help-books-table .hs-col-date { width: 125px; }
.help-books-table .hs-col-status { width: 130px; text-align: center; }
.help-books-table .hs-col-actions { width: 75px; text-align: center; }

.help-books-table th.hs-col-priority,
.help-books-table td.hs-col-priority,
.help-books-table th.hs-col-status,
.help-books-table td.hs-col-status,
.help-books-table th.hs-col-actions,
.help-books-table td.hs-col-actions {
  text-align: center;
}

.help-ticket-id {
  font-size: 12px;
  font-weight: 700;
  color: #1e2a24;
  font-family: var(--dashboard-font);
}

.help-subject-text {
  color: #1f2937;
  font-size: 13px;
  font-weight: 500;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.help-priority-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 64px;
  height: 22px;
  padding: 0 8px;
  border-radius: 11px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.3px;
  text-transform: uppercase;
}
.help-priority-pill.high { color: #dc2626; background: #fee2e2; }
.help-priority-pill.medium { color: #d97706; background: #fef3c7; }
.help-priority-pill.low { color: #0284c7; background: #e0f2fe; }

.help-status-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 82px;
  height: 24px;
  padding: 0 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 700;
}
.help-status-pill.request { color: #2563eb; background: #eff6ff; }
.help-status-pill.in-progress { color: #d97706; background: #fef3c7; }
.help-status-pill.resolved { color: #38842c; background: #edf8eb; }
.help-status-pill.rejected { color: #b91c1c; background: #fef2f2; }

.help-ticket-link {
  padding: 0;
  border: 0;
  color: #38842c;
  background: none;
  font: inherit;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.hs-conversation-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: grid;
  place-items: center;
  padding: 22px;
  background: rgba(14, 31, 23, 0.58);
  backdrop-filter: blur(8px);
}

.hs-conversation-modal {
  display: flex;
  flex-direction: column;
  width: min(900px, calc(100vw - 40px));
  max-width: 900px;
  max-height: min(860px, 92vh);
  overflow: hidden;
  margin: 0;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.75);
  border-radius: 22px;
  background: linear-gradient(145deg, #fff 0%, #fbfdfb 100%);
  box-shadow: 0 34px 100px rgba(11, 35, 22, 0.34);
}

.hs-conversation-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 0;
  padding: 23px 28px;
  border-bottom: 1px solid #edf2ee;
  background: radial-gradient(ellipse at 10% 0%, rgba(84, 174, 68, 0.12), transparent 55%), #fff;
}

.hs-conversation-title {
  margin: 7px 0 0;
  color: #172a1e;
  font-size: 20px;
  font-weight: 750;
  letter-spacing: -0.3px;
}

.hs-conversation-close {
  display: grid;
  place-items: center;
  flex: 0 0 36px;
  width: 36px;
  height: 36px;
  border: 1px solid #d1d5db;
  border-radius: 9px;
  color: #4b5563;
  background: #fff;
  font-size: 21px;
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease, border-color 150ms ease;
}

.hs-conversation-close:hover {
  border-color: #b9dcb4;
  color: #38842c;
  background: #f0f8ef;
}

.hs-conversation-content {
  display: grid;
  grid-template-columns: minmax(210px, 0.72fr) minmax(0, 1.8fr);
  min-height: 0;
  flex: 1;
}

.hs-conversation-sidebar {
  padding: 23px 20px;
  border-right: 1px solid #edf2ee;
  background: linear-gradient(180deg, #f8fbf8 0%, #f5f8f5 100%);
}

.hs-conversation-section-label {
  display: block;
  margin: 0 0 11px;
  color: #89978d;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.9px;
  text-transform: uppercase;
}

.hs-customer-card {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 13px;
  border: 1px solid #e8eee8;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 5px 18px rgba(31, 53, 39, 0.04);
}

.hs-customer-avatar {
  display: grid;
  flex: 0 0 40px;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 13px;
  color: #fff;
  background: linear-gradient(145deg, #6cc45a, #3e9631);
  font-size: 13px;
  font-weight: 800;
  box-shadow: 0 5px 12px rgba(84, 174, 68, 0.2);
}

.hs-customer-details { min-width: 0; }
.hs-customer-details strong,
.hs-customer-details span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.hs-customer-details strong { color: #22372a; font-size: 12px; }
.hs-customer-details span { margin-top: 3px; color: #839087; font-size: 10px; }

.hs-ticket-meta {
  display: grid;
  gap: 15px;
  margin-top: 23px;
}
.hs-ticket-meta-item strong,
.hs-ticket-meta-item span { display: block; }
.hs-ticket-meta-item strong {
  margin-bottom: 5px;
  color: #89978d;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
}
.hs-ticket-meta-item > span { color: #35493b; font-size: 12px; font-weight: 600; }
.hs-conversation-priority { margin-top: 6px; }

.hs-conversation-main {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  padding: 20px 24px 18px;
}

.hs-original-message {
  margin-bottom: 15px;
  padding: 13px 15px;
  border: 1px solid #e3eee1;
  border-left: 3px solid #54ae44;
  border-radius: 0 12px 12px 0;
  background: #f5faf4;
}
.hs-original-message .hs-conversation-section-label { margin-bottom: 6px; }
.hs-original-message p {
  margin: 0;
  color: #344a39;
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.hs-conversation-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 13px;
  padding-top: 14px;
  border-top: 1px solid #edf2ee;
}

.hs-conversation-actions button {
  min-height: 40px;
  padding: 0 16px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  color: #38842c;
  background: #fff;
  font: 600 13px var(--dashboard-font);
  cursor: pointer;
}

.hs-conversation-actions button:last-child {
  border-color: #54ae44;
  color: #fff;
  background: #54ae44;
}

.hs-conversation-actions button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.hs-conversation-messages {
  flex: 1;
  min-height: 180px;
  max-height: min(48vh, 500px);
  overflow-y: auto;
  padding: 16px;
  border: 1px solid #e8eee8;
  border-radius: 15px;
  background:
    radial-gradient(circle at 1px 1px, rgba(89, 132, 96, 0.075) 1px, transparent 0) 0 0 / 18px 18px,
    #f8faf8;
}
.hs-chat-message { display: flex; align-items: flex-end; gap: 8px; margin-bottom: 15px; }
.hs-chat-message:last-child { margin-bottom: 0; }
.hs-chat-message.customer { justify-content: flex-start; }
.hs-chat-message.admin { justify-content: flex-end; }
.hs-chat-bubble {
  max-width: min(78%, 540px);
  padding: 11px 14px 9px;
  border-radius: 15px;
  overflow-wrap: anywhere;
  box-shadow: 0 4px 12px rgba(31, 53, 39, 0.055);
}
.hs-chat-message.customer .hs-chat-bubble {
  border: 1px solid #e7ece8;
  border-bottom-left-radius: 5px;
  background: #fff;
}
.hs-chat-message.admin .hs-chat-bubble {
  border: 1px solid #d5ead1;
  border-bottom-right-radius: 5px;
  background: linear-gradient(145deg, #eaf7e7, #e2f2df);
}
.hs-chat-sender { color: #38842c; font-size: 10px; font-weight: 750; }
.hs-chat-bubble p { margin: 5px 0 7px; color: #26352b; font-size: 13px; line-height: 1.55; white-space: pre-wrap; }
.hs-chat-bubble time { display: block; color: #8b978e; font-size: 9px; text-align: right; }
.hs-conversation-placeholder { color: #647b69; font-size: 12px; text-align: center; }
.hs-conversation-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 10px 0 0;
  padding: 10px 12px;
  border: 1px solid #fecaca;
  border-radius: 10px;
  color: #b91c1c;
  background: #fff7f7;
  font-size: 12px;
}
.hs-conversation-error button {
  flex: 0 0 auto;
  border: 0;
  color: #38842c;
  background: transparent;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.hs-chat-composer {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  margin-top: 13px;
  padding: 8px;
  border: 1px solid #e4ebe4;
  border-radius: 15px;
  background: #fff;
  box-shadow: 0 5px 18px rgba(31, 53, 39, 0.045);
}
.hs-chat-composer textarea {
  flex: 1;
  resize: none;
  min-height: 42px;
  max-height: 120px;
  padding: 9px 11px;
  border: 0;
  outline: 0;
  border-radius: 9px;
  font: inherit;
  font-size: 13px;
}
.hs-chat-composer button {
  min-width: 88px;
  height: 42px;
  padding: 0 17px;
  border: 0;
  border-radius: 11px;
  color: white;
  background: linear-gradient(135deg, #61b94f, #429a35);
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 5px 12px rgba(67, 151, 53, 0.2);
}
.hs-chat-composer button:disabled { background: #a9cda6; cursor: not-allowed; }
.hs-conversation-closed {
  margin-top: 13px;
  padding: 12px;
  border: 1px solid #e4ebe4;
  border-radius: 11px;
  color: #64748b;
  background: #f6f8f6;
  font-size: 12px;
  text-align: center;
}

@media (max-width: 560px) {
  .hs-conversation-overlay { padding: 10px; }
  .hs-conversation-modal { width: calc(100vw - 20px); max-height: 96vh; border-radius: 16px; }
  .hs-conversation-header { padding: 16px; }
  .hs-conversation-content { grid-template-columns: 1fr; overflow-y: auto; }
  .hs-conversation-sidebar { padding: 14px 16px; border-right: 0; border-bottom: 1px solid #edf2ee; }
  .hs-conversation-sidebar > .hs-conversation-section-label,
  .hs-conversation-sidebar .hs-ticket-meta { display: none; }
  .hs-conversation-main { padding: 14px 16px 16px; }
  .hs-conversation-messages { min-height: 160px; max-height: 42vh; }
  .hs-chat-bubble { max-width: 92%; }
  .hs-chat-composer button { min-width: 68px; padding: 0 11px; }
}
`


function TicketActionMenu({ ticket, onView, onApprove, onReject, onDelete }) {
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  const open = () => {
    const rect = btnRef.current.getBoundingClientRect()
    const menuWidth = 148
    const left = Math.min(
      window.innerWidth - menuWidth - 12,
      Math.max(12, rect.left + (rect.width / 2) - (menuWidth / 2))
    )
    setPos({ top: rect.bottom + 6, left })
    setIsOpen((o) => !o)
  }

  useEffect(() => {
    if (!isOpen) return
    const close = (e) => {
      if (!btnRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) {
        setIsOpen(false)
      }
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
        aria-label="Ticket actions"
      >
        ⋮
      </button>
      {isOpen && createPortal(
        <div
          ref={menuRef}
          className="books-action-menu"
          style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999, width: 148 }}
        >
          {ticket.status === 'Open' ? (
            <>
              <button type="button" onClick={() => { setIsOpen(false); onApprove(ticket) }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Approve
              </button>
              <button type="button" className="books-action-delete" onClick={() => { setIsOpen(false); onReject(ticket) }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m18 6-12 12M6 6l12 12" />
                </svg>
                Reject
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => { setIsOpen(false); onView(ticket) }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                Open Conversation
              </button>
              {ticket.status !== 'Rejected' && (
                <button type="button" className="books-action-delete" onClick={() => { setIsOpen(false); onDelete(ticket.id) }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6M14 11v6" />
                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                  </svg>
                  Delete
                </button>
              )}
            </>
          )}
        </div>,
        document.body
      )}
    </div>
  )
}

function TicketConversationModal({ ticket, onClose, onUpdateStatus, onTicketUpdated }) {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [conversationError, setConversationError] = useState('')
  const scrollRef = useRef(null)
  const canReply = ticket.status === 'In Progress'

  useEffect(() => {
    let active = true
    const loadMessages = async () => {
      try {
        const { data, error } = await supabase
          .from('support_tickets')
          .select('*')
          .eq('id', ticket.id)
          .single()
        if (error) throw new Error(error.message || 'Unable to load conversation.')
        if (!active) return
        setMessages(Array.isArray(data?.messages) ? data.messages : [])
        if (data) {
          onTicketUpdated({
            ...data,
            ticketId: data.ticket_id || data.id,
            createdAt: data.created_at,
          })
        }
        setConversationError('')
      } catch (requestError) {
        if (active) {
          setConversationError(requestError.message || 'Unable to load conversation.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadMessages()

    const channel = supabase
      .channel(`support-ticket-${ticket.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'support_tickets', filter: `id=eq.${ticket.id}` },
        (payload) => {
          if (!active || !payload.new) return
          const updated = payload.new
          setMessages(Array.isArray(updated.messages) ? updated.messages : [])
          onTicketUpdated({
            ...updated,
            ticketId: updated.ticket_id || updated.id,
            createdAt: updated.created_at,
          })
        }
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [ticket.id, onTicketUpdated, reloadKey])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  const sendMessage = async event => {
    event.preventDefault()
    const text = draft.trim()
    if (!text || sending || !canReply) return
    setSending(true)
    setConversationError('')
    try {
      const { data: currentRow, error: fetchErr } = await supabase
        .from('support_tickets')
        .select('messages')
        .eq('id', ticket.id)
        .single()
      if (fetchErr) throw new Error(fetchErr.message || 'Unable to send reply.')
      let adminName = 'Admin'
      try {
        const stored = JSON.parse(localStorage.getItem('adminUser') || '{}')
        if (stored?.name) adminName = stored.name
      } catch {}
      const newMessage = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        sender: 'admin',
        senderRole: 'admin',
        senderName: adminName,
        text,
        createdAt: new Date().toISOString(),
      }
      const nextMessages = [...(Array.isArray(currentRow?.messages) ? currentRow.messages : []), newMessage]
      const { error: updateErr } = await supabase
        .from('support_tickets')
        .update({ messages: nextMessages })
        .eq('id', ticket.id)
      if (updateErr) throw new Error(updateErr.message || 'Unable to send reply.')
      setMessages(previous => [...previous, newMessage])
      setDraft('')
    } catch (requestError) {
      setConversationError(requestError.message || 'Unable to send reply.')
    } finally {
      setSending(false)
    }
  }

  const resolveTicket = async () => {
    if (resolving) return
    if (!window.confirm(`Mark ticket ${ticket.ticketId} as resolved?`)) return
    setResolving(true)
    try {
      await onUpdateStatus(ticket.id, 'Resolved')
    } finally {
      setResolving(false)
    }
  }

  return createPortal(
    <div className="hs-conversation-overlay" onClick={onClose}>
      <div className="hs-conversation-modal" onClick={(e) => e.stopPropagation()}>
        <div className="hs-conversation-header">
          <div>
            <div className="hs-conversation-ticket">
              <span className="help-ticket-id" style={{ fontSize: 16 }}>{ticket.ticketId}</span>
              <span className={`help-status-pill ${getTicketStatusClass(ticket.status)}`}>{getTicketStatusLabel(ticket.status)}</span>
            </div>
            <h2 className="hs-conversation-title">{ticket.subject}</h2>
          </div>
          <button type="button" className="hs-conversation-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="hs-conversation-content">
          <aside className="hs-conversation-sidebar">
            <span className="hs-conversation-section-label">Customer</span>
            <div className="hs-customer-card">
              <span className="hs-customer-avatar">{getInitials(ticket.name)}</span>
              <div className="hs-customer-details">
                <strong>{ticket.name}</strong>
                <span title={ticket.email}>{ticket.email || 'No email available'}</span>
              </div>
            </div>
            <div className="hs-ticket-meta">
              <div className="hs-ticket-meta-item">
                <strong>Ticket ID</strong>
                <span>{ticket.ticketId}</span>
              </div>
              <div className="hs-ticket-meta-item">
                <strong>Created</strong>
                <span>{ticket.date}</span>
              </div>
              <div className="hs-ticket-meta-item">
                <strong>Priority</strong>
                <span><span className={`help-priority-pill hs-conversation-priority ${(ticket.priority || 'Medium').toLowerCase()}`}>{ticket.priority || 'Medium'}</span></span>
              </div>
            </div>
          </aside>
          <main className="hs-conversation-main">
            <div className="hs-original-message">
              <span className="hs-conversation-section-label">Original customer message</span>
              <p>{ticket.message || ticket.subject}</p>
            </div>
            <div ref={scrollRef} className="hs-conversation-messages" aria-live="polite">
              {loading && messages.length === 0 && <p className="hs-conversation-placeholder">Loading conversation…</p>}
              {!loading && !conversationError && messages.length === 0 && <p className="hs-conversation-placeholder">No messages in this conversation yet.</p>}
              {messages.map(message => (
                <div key={message.id} className={`hs-chat-message ${message.senderRole === 'admin' ? 'admin' : 'customer'}`}>
                  <div className="hs-chat-bubble">
                    <span className="hs-chat-sender">{message.senderRole === 'admin' ? 'BookBazar Support' : ticket.name}</span>
                    <p>{message.text}</p>
                    <time>{formatMessageTime(message.createdAt)}</time>
                  </div>
                </div>
              ))}
            </div>

            {conversationError && (
              <div className="hs-conversation-error" role="alert">
                <span>{conversationError}</span>
                <button type="button" onClick={() => {
                  setConversationError('')
                  setReloadKey(value => value + 1)
                }}>Retry</button>
              </div>
            )}
            {canReply ? (
              <form className="hs-chat-composer" onSubmit={sendMessage}>
                <textarea value={draft} onChange={event => setDraft(event.target.value)} maxLength={4000} rows={2} placeholder="Write a reply…" aria-label="Write a reply" />
                <button type="submit" disabled={!draft.trim() || sending}>{sending ? 'Sending…' : 'Send reply'}</button>
              </form>
            ) : (
              <div className="hs-conversation-closed">
                {ticket.status === 'Resolved' ? 'This ticket is resolved. Conversation history is read-only.' : 'This ticket is not open for replies.'}
              </div>
            )}
            <div className="hs-conversation-actions">
              <button type="button" onClick={onClose}>Close</button>
              {canReply && (
                <button type="button" onClick={resolveTicket} disabled={resolving}>
                  {resolving ? 'Resolving…' : 'Mark as Resolved'}
                </button>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>,
    document.body
  )
}

const formatMessageTime = value => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
})

const formatTicketDate = value => {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

const normalizeTicketStatus = status => {
  const normalized = String(status || '').trim().toLowerCase().replace(/_/g, ' ')
  if (normalized === 'open' || normalized === 'request') return 'Open'
  if (normalized === 'in progress') return 'In Progress'
  if (normalized === 'resolved') return 'Resolved'
  if (normalized === 'rejected') return 'Rejected'
  return status || 'Open'
}

const getTicketStatusLabel = status => status === 'Open' ? 'Request' : status
const getTicketStatusClass = status => (
  status === 'Open' ? 'request' : status.toLowerCase().replace(/\s+/g, '-')
)

export default function HelpSupportPage() {
  const [tickets, setTickets] = useState([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [updatingTicketId, setUpdatingTicketId] = useState('')
  const updatingTicketIds = useRef(new Set())

  const fetchTickets = async () => {
    try {
      setLoading(true)
      setError('')
      const [{ data, error: fetchErr }, { data: usersData }] = await Promise.all([
        supabase.from('support_tickets').select('*').order('created_at', { ascending: false }),
        supabase.from('users').select('id, customer_id, name, email'),
      ])
      if (fetchErr) {
        throw new Error(fetchErr.message || 'Unable to load support tickets.')
      }
      const userMap = new Map()
      for (const u of usersData || []) {
        userMap.set(String(u.id), u)
        if (u.customer_id) userMap.set(String(u.customer_id), u)
      }
      setTickets((data || []).map(ticket => {
        const u = userMap.get(String(ticket.user_id)) || {}
        return {
          ...ticket,
          id: String(ticket.id),
          ticketId: ticket.ticket_id || String(ticket.id),
          name: u.name || 'Customer',
          email: u.email || '—',
          status: normalizeTicketStatus(ticket.status),
          date: formatTicketDate(ticket.created_at),
          priority: ticket.priority || 'Medium',
        }
      }))
    } catch (requestError) {
      setError(requestError.message || 'Unable to load support tickets.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(fetchTickets, 0)
    return () => window.clearTimeout(timer)
  }, [])

  const counts = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'Open').length,
    progress: tickets.filter((t) => t.status === 'In Progress').length,
    resolved: tickets.filter((t) => t.status === 'Resolved').length,
    rejected: tickets.filter((t) => t.status === 'Rejected').length,
  }

  const changeTab = (nextTab) => {
    setStatusFilter(nextTab)
    setCurrentPage(1)
  }

  const changeQuery = (e) => {
    setQuery(e.target.value)
    setCurrentPage(1)
  }

  const updateStatus = async (id, newStatus, note) => {
    if (updatingTicketIds.current.has(id)) return false
    updatingTicketIds.current.add(id)
    try {
      setUpdatingTicketId(id)
      setError('')
      setNotice('')
      const dbStatus = newStatus === 'Open' ? 'open' : newStatus === 'Rejected' ? 'rejected' : newStatus
      const { data, error: updateErr } = await supabase
        .from('support_tickets')
        .update({ status: dbStatus, ...(note !== undefined ? { note } : {}) })
        .eq('id', id)
        .select()
        .single()
      if (updateErr || !data) throw new Error(updateErr?.message || 'Unable to update ticket.')
      const updatedTicket = {
        ...data,
        id: String(data.id),
        ticketId: data.ticket_id || String(data.id),
        status: normalizeTicketStatus(data.status),
      }
      setTickets(previous => previous.map(ticket => ticket.id === id ? { ...ticket, ...updatedTicket } : ticket))
      setSelectedTicket(current => current?.id === id ? { ...current, ...updatedTicket } : current)
      setNotice(`${updatedTicket.ticketId || 'Ticket'} ${newStatus === 'In Progress' ? 'approved and moved to In Progress' : newStatus === 'Rejected' ? 'rejected' : 'marked as resolved'}.`)
      return true
    } catch (requestError) {
      setError(requestError.message || 'Unable to update ticket.')
      return false
    } finally {
      updatingTicketIds.current.delete(id)
      setUpdatingTicketId('')
    }
  }

  const approveTicket = ticket => {
    if (!window.confirm(`Approve support request ${ticket.ticketId}?`)) return
    updateStatus(ticket.id, 'In Progress')
  }

  const rejectTicket = ticket => {
    if (!window.confirm(`Reject ${ticket.ticketId}? The ticket will be preserved in Rejected history.`)) return
    updateStatus(ticket.id, 'Rejected')
  }

  const updateConversationTicket = useCallback(updatedTicket => {
    const normalized = {
      ...updatedTicket,
      id: String(updatedTicket.id || updatedTicket._id),
      status: normalizeTicketStatus(updatedTicket.status),
      date: formatTicketDate(updatedTicket.createdAt || updatedTicket.date),
      priority: updatedTicket.priority || 'Medium',
    }
    setTickets(previous => previous.map(ticket => ticket.id === normalized.id ? { ...ticket, ...normalized } : ticket))
    setSelectedTicket(current => current?.id === normalized.id ? { ...current, ...normalized } : current)
  }, [])

  const removeTicket = async id => {
    if (!window.confirm('Delete this support ticket? This cannot be undone.')) return
    try {
      setError('')
      const { error: delErr } = await supabase
        .from('support_tickets')
        .delete()
        .eq('id', id)
      if (delErr) throw new Error(delErr.message || 'Unable to delete ticket.')
      setTickets(previous => previous.filter(ticket => ticket.id !== id))
      setSelectedTicket(current => current?.id === id ? null : current)
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete ticket.')
    }
  }

  const filtered = tickets.filter((t) => {
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter
    const q = query.trim().toLowerCase()
    const matchesSearch =
      !q ||
      [t.ticketId, t.name, t.email, t.subject, t.priority, t.status]
        .join(' ')
        .toLowerCase()
        .includes(q)
    return matchesStatus && matchesSearch
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)

  return (
    <section className="books-page help-support-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + HELP_SUPPORT_CSS }} />
      {selectedTicket && (
        <TicketConversationModal
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          onUpdateStatus={updateStatus}
          onTicketUpdated={updateConversationTicket}
        />
      )}

      <div className="books-header">
        <div className="books-title">
          <h1>Help & Support</h1>
          <p>Review customer inquiries, resolve support tickets, and monitor satisfaction.</p>
        </div>

        <div className="books-stat-cards">
          <div
            className="books-stat-card total"
            onClick={() => changeTab('All')}
            title="Total Tickets"
          >
            <div className="books-stat-icon total">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 9a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v2a2 2 0 0 0 0 4v2a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-2a2 2 0 0 0 0-4V9z" />
                <line x1="9" y1="12" x2="15" y2="12" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Total Tickets</span>
              <strong className="books-stat-val">{counts.total}</strong>
            </div>
          </div>

          <div
            className="books-stat-card open"
            onClick={() => changeTab('Open')}
            title="Request Tickets"
          >
            <div className="books-stat-icon open">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Request</span>
              <strong className="books-stat-val">{counts.open}</strong>
            </div>
          </div>

          <div
            className="books-stat-card progress"
            onClick={() => changeTab('In Progress')}
            title="In Progress"
          >
            <div className="books-stat-icon progress">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">In Progress</span>
              <strong className="books-stat-val">{counts.progress}</strong>
            </div>
          </div>

          <div
            className="books-stat-card resolved"
            onClick={() => changeTab('Resolved')}
            title="Resolved Tickets"
          >
            <div className="books-stat-icon resolved">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Resolved</span>
              <strong className="books-stat-val">{counts.resolved}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="books-tabs-row">
        <div className="books-tabs">
          <button type="button" className={statusFilter === 'All' ? 'active' : ''} onClick={() => changeTab('All')}>
            All <span className={`books-tab-count ${statusFilter === 'All' ? 'active-count' : ''}`}>{counts.total}</span>
          </button>
          <button type="button" className={statusFilter === 'Open' ? 'active' : ''} onClick={() => changeTab('Open')}>
            Request <span className={`books-tab-count ${statusFilter === 'Open' ? 'active-count' : ''}`}>{counts.open}</span>
          </button>
          <button type="button" className={statusFilter === 'In Progress' ? 'active' : ''} onClick={() => changeTab('In Progress')}>
            In Progress <span className={`books-tab-count ${statusFilter === 'In Progress' ? 'active-count' : ''}`}>{counts.progress}</span>
          </button>
          <button type="button" className={statusFilter === 'Resolved' ? 'active' : ''} onClick={() => changeTab('Resolved')}>
            Resolved <span className={`books-tab-count ${statusFilter === 'Resolved' ? 'active-count' : ''}`}>{counts.resolved}</span>
          </button>
          <button type="button" className={statusFilter === 'Rejected' ? 'active' : ''} onClick={() => changeTab('Rejected')}>
            Rejected <span className={`books-tab-count ${statusFilter === 'Rejected' ? 'active-count' : ''}`}>{counts.rejected}</span>
          </button>
        </div>

        <label className="books-search">
          <Icon name="search" />
          <input value={query} onChange={changeQuery} placeholder="Search tickets, customers, subjects…" />
        </label>
      </div>

      {error && (
        <div
          role="alert"
          style={{ margin: '0 32px 12px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', borderRadius: 9, padding: '10px 12px', fontSize: 13 }}
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          style={{ margin: '0 32px 12px', border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#166534', borderRadius: 9, padding: '10px 12px', fontSize: 13 }}
        >
          {notice}
        </div>
      )}
      <div className="books-table-wrap">
        <div className="books-table-scroll">
          <table className="books-table help-books-table">
            <colgroup>
              <col className="hs-col-id" />
              <col className="hs-col-customer" />
              <col className="hs-col-email" />
              <col className="hs-col-subject" />
              <col className="hs-col-priority" />
              <col className="hs-col-date" />
              <col className="hs-col-status" />
              <col className="hs-col-actions" />
            </colgroup>
            <thead>
              <tr>
                <th className="hs-col-id">TICKET ID</th>
                <th className="hs-col-customer">CUSTOMER</th>
                <th className="hs-col-email">EMAIL</th>
                <th className="hs-col-subject">SUBJECT</th>
                <th className="hs-col-priority">PRIORITY</th>
                <th className="hs-col-date">DATE</th>
                <th className="hs-col-status">STATUS</th>
                <th className="hs-col-actions">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 && (
                <tr><td colSpan={8} className="books-empty">{loading ? 'Loading support tickets…' : 'No support tickets found.'}</td></tr>
              )}
              {paginated.map((ticket) => (
                <tr key={ticket.id}>
                  <td className="hs-col-id">
                    {ticket.status === 'In Progress' ? (
                      <button type="button" className="help-ticket-link" onClick={() => setSelectedTicket(ticket)} aria-label={`Open conversation for ${ticket.ticketId}`}>
                        {ticket.ticketId}
                      </button>
                    ) : (
                      <span className="help-ticket-id">{ticket.ticketId}</span>
                    )}
                  </td>
                  <td className="hs-col-customer">
                    <div className="cust-identity">
                      <span className="cust-avatar">
                        {getInitials(ticket.name)}
                      </span>
                      <strong>{ticket.name}</strong>
                    </div>
                  </td>
                  <td className="hs-col-email">
                    <span className="help-email-text" title={ticket.email}>{ticket.email || '—'}</span>
                  </td>
                  <td className="hs-col-subject">
                    <span className="help-subject-text" title={ticket.subject}>
                      {ticket.subject}
                    </span>
                  </td>
                  <td className="hs-col-priority">
                    <span className={`help-priority-pill ${ticket.priority.toLowerCase()}`}>
                      {ticket.priority}
                    </span>
                  </td>
                  <td className="hs-col-date" style={{ color: '#64748b', fontSize: 12 }}>
                    {ticket.date}
                  </td>
                  <td className="hs-col-status">
                    <span className={`help-status-pill ${getTicketStatusClass(ticket.status)}`}>
                      {updatingTicketId === ticket.id ? 'Updating…' : getTicketStatusLabel(ticket.status)}
                    </span>
                  </td>
                  <td className="hs-col-actions">
                    <TicketActionMenu
                      ticket={ticket}
                      onView={setSelectedTicket}
                      onApprove={approveTicket}
                      onReject={rejectTicket}
                      onDelete={removeTicket}
                    />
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
          <select className="books-page-size" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}>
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

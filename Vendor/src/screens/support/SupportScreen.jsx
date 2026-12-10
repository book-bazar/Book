import { useEffect, useState } from 'react'
import { supabase } from '../../config/supabase'

const CATEGORIES = ['Account & Verification', 'Book Upload', 'Payments & Payouts', 'Orders', 'Technical Issue', 'Other']
const PRIORITIES = ['Low', 'Medium', 'High']

export default function SupportScreen({ partnerData, vendor }) {
  const activeVendor = partnerData || vendor
  const [authUserId, setAuthUserId] = useState(activeVendor?.authUserId || '')
  const [tickets, setTickets] = useState([])
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [form, setForm] = useState({
    subject: '',
    category: CATEGORIES[0],
    priority: 'Medium',
    message: '',
  })

  useEffect(() => {
    let active = true
    const init = async () => {
      let uid = activeVendor?.authUserId || ''
      if (!uid) {
        const { data } = await supabase.auth.getUser()
        uid = data?.user?.id || ''
      }
      if (!active) return
      setAuthUserId(uid)
      if (!uid) {
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')
      const { data: rows, error: fetchError } = await supabase
        .from('support_tickets')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })

      if (!active) return
      if (fetchError) {
        setError(fetchError.message || 'Unable to load support tickets.')
      } else {
        setTickets(rows || [])
        if (rows?.length) setSelectedTicket(prev => prev ? rows.find(r => r.id === prev.id) || rows[0] : rows[0])
      }
      setLoading(false)
    }

    init()
    return () => { active = false }
  }, [activeVendor?.authUserId])

  useEffect(() => {
    if (!authUserId) return
    const channel = supabase
      .channel(`vendor-support-${authUserId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'support_tickets', filter: `user_id=eq.${authUserId}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setTickets(prev => [payload.new, ...prev.filter(t => t.id !== payload.new.id)])
          } else if (payload.eventType === 'UPDATE') {
            setTickets(prev => prev.map(t => (t.id === payload.new.id ? payload.new : t)))
            setSelectedTicket(prev => (prev?.id === payload.new.id ? payload.new : prev))
          } else if (payload.eventType === 'DELETE') {
            setTickets(prev => prev.filter(t => t.id !== payload.old.id))
            setSelectedTicket(prev => (prev?.id === payload.old.id ? null : prev))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [authUserId])

  const handleCreateTicket = async (e) => {
    e.preventDefault()
    if (!form.subject.trim() || !form.message.trim()) {
      setError('Please enter both a subject and a message.')
      return
    }
    if (!authUserId) {
      setError('Please sign in again to submit a support ticket.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      let ticketId = `TKT${String(Date.now()).slice(-6)}`
      try {
        const { data: generatedId, error: rpcError } = await supabase.rpc('next_formatted_id', {
          p_counter_name: 'support_ticket',
          p_prefix: 'TKT',
          p_pad_length: 3,
        })
        if (!rpcError && generatedId) ticketId = generatedId
      } catch {
        // Fallback ID
      }

      const initialMessage = {
        sender: activeVendor?.storeName || activeVendor?.ownerName || 'Vendor',
        role: 'vendor',
        text: form.message.trim(),
        timestamp: new Date().toISOString(),
      }

      const { data: created, error: insertError } = await supabase
        .from('support_tickets')
        .insert({
          ticket_id: ticketId,
          user_id: authUserId,
          subject: form.subject.trim(),
          category: form.category,
          priority: form.priority,
          message: form.message.trim(),
          status: 'open',
          messages: [initialMessage],
        })
        .select('*')
        .single()

      if (insertError) throw new Error(insertError.message || 'Unable to submit ticket.')

      setTickets(prev => [created, ...prev.filter(t => t.id !== created.id)])
      setSelectedTicket(created)
      setForm({ subject: '', category: CATEGORIES[0], priority: 'Medium', message: '' })
    } catch (err) {
      setError(err.message || 'Unable to submit support ticket.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSendReply = async (e) => {
    e.preventDefault()
    if (!selectedTicket || !replyText.trim()) return
    setError('')
    const nextMessages = [
      ...(Array.isArray(selectedTicket.messages) ? selectedTicket.messages : []),
      {
        sender: activeVendor?.storeName || activeVendor?.ownerName || 'Vendor',
        role: 'vendor',
        text: replyText.trim(),
        timestamp: new Date().toISOString(),
      },
    ]

    const { data: updated, error: updateError } = await supabase
      .from('support_tickets')
      .update({ messages: nextMessages })
      .eq('id', selectedTicket.id)
      .select('*')
      .single()

    if (updateError) {
      setError(updateError.message || 'Unable to send reply.')
      return
    }
    setReplyText('')
    setSelectedTicket(updated)
    setTickets(prev => prev.map(t => (t.id === updated.id ? updated : t)))
  }

  return (
    <div className="vd-page">
      <div className="vd-page-header">
        <div><h1>Chat & Support</h1><p>Create a support ticket or chat with BookBazar support</p></div>
      </div>

      {error && <p className="form-message form-message--error" role="alert">{error}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 1fr) minmax(320px, 1.4fr)', gap: 20, alignItems: 'start' }}>
        <form className="vd-profile-form" onSubmit={handleCreateTicket} style={{ margin: 0 }}>
          <h2 style={{ marginBottom: 14 }}>New Support Ticket</h2>
          <div className="vd-form-grid" style={{ gridTemplateColumns: '1fr' }}>
            <label className="vd-field">
              <span>Subject</span>
              <input
                value={form.subject}
                onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                placeholder="Brief summary of your issue"
                required
              />
            </label>
            <label className="vd-field">
              <span>Category</span>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="vd-field">
              <span>Priority</span>
              <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>
            <label className="vd-field">
              <span>Message</span>
              <textarea
                rows={4}
                value={form.message}
                onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                placeholder="Describe your question or issue..."
                required
              />
            </label>
          </div>
          <button className="vd-save-btn" type="submit" disabled={submitting} style={{ marginTop: 14 }}>
            {submitting ? 'Submitting…' : 'Submit Ticket'}
          </button>
        </form>

        <div className="vd-profile-form" style={{ margin: 0 }}>
          <h2 style={{ marginBottom: 14 }}>Your Tickets ({tickets.length})</h2>
          {loading ? (
            <p style={{ color: '#94a09b' }}>Loading tickets…</p>
          ) : tickets.length === 0 ? (
            <p style={{ color: '#94a09b' }}>No support tickets yet. Submit one using the form.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {tickets.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    className={`vd-tab ${selectedTicket?.id === t.id ? 'active' : ''}`}
                    onClick={() => setSelectedTicket(t)}
                  >
                    {t.ticket_id} · {t.subject}
                  </button>
                ))}
              </div>

              {selectedTicket && (
                <div style={{ border: '1px solid #e5ebe7', borderRadius: 10, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <strong>{selectedTicket.subject}</strong>
                    <span className="vd-badge">{selectedTicket.status}</span>
                  </div>
                  <p style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>
                    {selectedTicket.category} · Priority: {selectedTicket.priority}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto', marginBottom: 12 }}>
                    {(Array.isArray(selectedTicket.messages) && selectedTicket.messages.length > 0
                      ? selectedTicket.messages
                      : [{ sender: 'You', text: selectedTicket.message, timestamp: selectedTicket.created_at }]
                    ).map((msg, idx) => (
                      <div key={idx} style={{ background: '#f8faf9', padding: '8px 12px', borderRadius: 8 }}>
                        <strong style={{ fontSize: 12 }}>{msg.sender || 'Support'}</strong>
                        <p style={{ margin: '4px 0 0', fontSize: 14 }}>{msg.text}</p>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendReply} style={{ display: 'flex', gap: 8 }}>
                    <input
                      value={replyText}
                      onChange={e => setReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid #d5ded8' }}
                    />
                    <button className="vd-save-btn" type="submit">Send</button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

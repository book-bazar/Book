import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../config/supabase'
import Icon from './components/Icon'
import Stat from './components/Stat'

function CommunityId({ communityId, compact = false }) {
  const [copyState, setCopyState] = useState('')

  const copyId = async event => {
    event.stopPropagation()
    if (!communityId) return

    try {
      await navigator.clipboard.writeText(communityId)
      setCopyState('Copied')
    } catch {
      setCopyState('Copy failed')
    }

    window.setTimeout(() => setCopyState(''), 1800)
  }

  return (
    <div className={`comm-id-control${compact ? ' compact' : ''}`}>
      {!compact && <span className="comm-id-label">Community ID</span>}
      <div className="comm-id-value">
        <code>{communityId || '—'}</code>
        {communityId && (
          <button
            className="comm-id-copy"
            type="button"
            onClick={copyId}
            aria-label={`Copy community ID ${communityId}`}
            title={copyState || 'Copy ID'}
          >
            {copyState || (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
                <rect x="8" y="8" width="13" height="13" rx="2" />
                <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

function CommunityCard({ c, coverColor, onSelect, onAction, actionLoading }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const btnRef  = useRef(null)

  useEffect(() => {
    if (!menuOpen) return
    const close = e => {
      if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  return (
    <div className="comm-approval-card" onClick={() => onSelect(c)} style={{ cursor: 'pointer' }}>
      {/* Cover */}
      <div
        className="comm-approval-cover"
        style={{ background: c.image ? `url(${c.image}) center/cover no-repeat` : `linear-gradient(135deg, ${coverColor(c.name)}, ${coverColor(c.name)}99)` }}
      >
        {!c.image && <span className="comm-approval-initial">{c.name.slice(0,1).toUpperCase()}</span>}
        <span className="comm-type-tag">{c.type || 'public'}</span>

        {/* 3-dot menu — top right of cover */}
        <div style={{ position:'absolute', top:8, right:8 }} onClick={e => e.stopPropagation()}>
          <button
            ref={btnRef}
            className="comm-card-dots"
            type="button"
            onClick={() => setMenuOpen(o => !o)}
          >⋯</button>

          {menuOpen && createPortal(
            <div
              ref={menuRef}
              className="comm-card-menu"
              style={{
                position: 'fixed',
                top:  btnRef.current?.getBoundingClientRect().bottom + 6,
                left: btnRef.current?.getBoundingClientRect().left - 100,
                zIndex: 9999,
              }}
            >
              <button type="button" className="comm-card-menu-item danger"
                onClick={() => { setMenuOpen(false); onAction(c.id, 'remove') }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" width="13" height="13">
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
                Remove
              </button>
              <button type="button" className="comm-card-menu-item"
                onClick={() => { setMenuOpen(false); onAction(c.id, 'blocked') }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" width="13" height="13">
                  <circle cx="12" cy="12" r="10"/><path d="M4.93 4.93l14.14 14.14"/>
                </svg>
                Block
              </button>
            </div>,
            document.body
          )}
        </div>
      </div>

      {/* Body */}
      <div className="comm-approval-body">
        <div className="comm-card-title-row">
          <span className="comm-card-name">{c.name}</span>
          <p className="comm-approval-meta">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="13" height="13" style={{ marginRight:4, verticalAlign:'middle' }}>
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            {c.memberCount ?? 0}
          </p>
        </div>
        <CommunityId communityId={c.communityId} compact />
      </div>
    </div>
  )
}

function MembersDropdown({ members }) {
  const [open, setOpen] = useState(false)
  const colors = ['#54ae44','#3498db','#9b59b6','#e67e22','#e74c3c','#1abc9c']
  return (
    <div className="cd-card cd-members-dropdown">
      <button
        className="cd-members-toggle"
        type="button"
        onClick={() => setOpen(o => !o)}
      >
        <div className="cd-members-toggle-left">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="15" height="15">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          <span>Members</span>
          <span className="cd-members-count">{members.length}</span>
        </div>
        <svg
          viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          width="14" height="14"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 200ms' }}
        >
          <path d="M6 9l6 6 6-6"/>
        </svg>
      </button>

      {open && (
        <div className="cd-members-list">
          {members.map((m, i) => {
            const name = typeof m === 'object' ? (m.name || m.username || 'User') : 'User'
            const initials = name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()
            const bg = colors[name.charCodeAt(0) % colors.length]
            return (
              <div className="cd-member-row" key={m.id || i}>
                <span className="cd-member-avatar" style={{ background: bg }}>{initials}</span>
                <span className="cd-member-name">{name}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function CommunityDetail({ community, onBack, onCommunityUpdate, onStatusChange, actionLoading }) {
  const coverColors = ['#1a4a28','#1a3a5a','#3a1a2a','#2a1a4a','#1a3a2a','#4a2a10','#10203a','#3a2a10']
  const coverColor  = name => coverColors[name.charCodeAt(0) % coverColors.length]
  const fmt = iso => iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
  const avatarColors = ['#54ae44','#3498db','#9b59b6','#e67e22','#e74c3c','#1abc9c','#f39c12','#16a085']
  const avatarBg = name => avatarColors[(name || 'U').charCodeAt(0) % avatarColors.length]
  const initials = name => (name || 'U').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()

  const [editing, setEditing] = useState(false)
  const [saving, setSaving]   = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [c, setC]             = useState(community)
  const [form, setForm]       = useState({
    name:        community.name        || '',
    description: community.description || '',
    type:        community.type        || 'public',
  })
  const [photoFile, setPhotoFile]       = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [chatLoading, setChatLoading]   = useState(false)
  const [chatError, setChatError]       = useState('')
  const [chatMessages, setChatMessages] = useState(null)
  const [newMsgText, setNewMsgText]     = useState('')
  const [sendingMsg, setSendingMsg]     = useState(false)
  const [membersData, setMembersData]   = useState(null)
  const [membersLoading, setMembersLoading] = useState(false)
  const [membersError, setMembersError] = useState('')
  const [memberSearch, setMemberSearch] = useState('')
  const [activeTab, setActiveTab]       = useState('info')
  const [membersDropdownOpen, setMembersDropdownOpen] = useState(false)
  const photoInputRef = useRef(null)
  const chatFeedRef   = useRef(null)

  useEffect(() => { setC(prev => ({ ...prev, status: community.status })) }, [community.status])

  useEffect(() => {
    if (activeTab === 'chat' && chatFeedRef.current) {
      chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight
    }
  }, [activeTab, chatMessages])

  const upd = f => e => setForm(p => ({ ...p, [f]: e.target.value }))

  const cancelEdit = () => {
    setForm({ name: c.name, description: c.description || '', type: c.type || 'public' })
    setPhotoFile(null)
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(null)
    setEditing(false)
    setSaveMsg('')
  }

  const onPhotoChange = e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const loadChat = async (force = false) => {
    if (chatMessages !== null && !force) return
    setChatLoading(true)
    setChatError('')
    try {
      const { data, error } = await supabase
        .from('communities')
        .select('chat')
        .eq('id', c.id)
        .single()
      if (error) {
        throw new Error(error.message || 'Unable to load chat')
      }
      const list = Array.isArray(data?.chat?.messages) ? data.chat.messages : []
      setChatMessages(list)
    } catch (err) {
      setChatError(err.message || 'Unable to load chat')
    } finally {
      setChatLoading(false)
    }
  }

  const sendAdminMessage = async (e) => {
    e?.preventDefault()
    const text = newMsgText.trim()
    if (!text || sendingMsg) return
    setSendingMsg(true)
    try {
      const { data: row } = await supabase
        .from('communities')
        .select('chat')
        .eq('id', c.id)
        .single()
      const currentChat = row?.chat && typeof row.chat === 'object' ? row.chat : {}
      const existingMsgs = Array.isArray(currentChat.messages) ? currentChat.messages : []
      let adminName = 'Admin'
      let adminId = 'admin'
      try {
        const stored = JSON.parse(localStorage.getItem('adminUser') || '{}')
        if (stored?.name) adminName = stored.name
        if (stored?.id) adminId = stored.id
      } catch {}
      const newMsg = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        senderId: adminId,
        senderName: adminName,
        senderRole: 'admin',
        text,
        createdAt: new Date().toISOString(),
      }
      const updatedChat = { ...currentChat, messages: [...existingMsgs, newMsg] }
      const { error } = await supabase
        .from('communities')
        .update({ chat: updatedChat })
        .eq('id', c.id)
      if (!error) {
        setChatMessages(prev => [...(prev || []), newMsg])
        setNewMsgText('')
      } else {
        alert(error.message || 'Could not send message')
      }
    } catch (err) {
      alert(err.message || 'Network error while sending message')
    } finally {
      setSendingMsg(false)
    }
  }

  const deleteMessage = async (messageId) => {
    if (!window.confirm('Delete this message from community chat?')) return
    try {
      const { data: row } = await supabase
        .from('communities')
        .select('chat')
        .eq('id', c.id)
        .single()
      const currentChat = row?.chat && typeof row.chat === 'object' ? row.chat : {}
      const existingMsgs = Array.isArray(currentChat.messages) ? currentChat.messages : []
      const updatedChat = { ...currentChat, messages: existingMsgs.filter(m => m.id !== messageId) }
      const { error } = await supabase
        .from('communities')
        .update({ chat: updatedChat })
        .eq('id', c.id)
      if (!error) {
        setChatMessages(prev => (prev || []).filter(m => m.id !== messageId))
      }
    } catch (_) {}
  }

  const loadMembers = async (force = false) => {
    if (membersData !== null && !force) return
    setMembersLoading(true)
    setMembersError('')
    try {
      const { data: comm, error: commErr } = await supabase
        .from('communities')
        .select('members')
        .eq('id', c.id)
        .single()
      if (commErr) throw new Error(commErr.message || 'Unable to load members')
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      const rawMembers = Array.isArray(comm?.members) ? comm.members : []
      const memberIds = rawMembers.filter(id => typeof id === 'string' && uuidRegex.test(id))
      if (memberIds.length === 0) {
        setMembersData([])
        return
      }
      const { data: usersList, error: usersErr } = await supabase
        .from('users')
        .select('id, name, email, username')
        .in('id', memberIds)
      if (usersErr) throw new Error(usersErr.message || 'Unable to load members')
      setMembersData((usersList || []).map(member => ({
        ...member,
        isCreator: member.id === community.creator_id,
      })))
    } catch (err) {
      setMembersError(err.message || 'Unable to load members')
    } finally {
      setMembersLoading(false)
    }
  }

  const removeMember = async (memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName || 'this member'} from ${c.name}?`)) return
    try {
      const { data: comm } = await supabase
        .from('communities')
        .select('members')
        .eq('id', c.id)
        .single()
      const nextMembers = (Array.isArray(comm?.members) ? comm.members : []).filter(id => id !== memberId)
      const { error } = await supabase
        .from('communities')
        .update({ members: nextMembers })
        .eq('id', c.id)
      if (!error) {
        setMembersData(prev => (prev || []).filter(m => m.id !== memberId))
        setC(prev => ({ ...prev, memberCount: Math.max(0, (prev.memberCount || 1) - 1) }))
      }
    } catch (_) {}
  }

  const handleTabChange = tab => {
    setActiveTab(tab)
    if (tab === 'chat') loadChat()
    if (tab === 'members') loadMembers()
  }

  const saveChanges = async () => {
    if (!form.name.trim()) { setSaveMsg('Name is required'); return }
    setSaving(true); setSaveMsg('')
    try {
      let imageUrl = c.image
      if (photoFile) {
        const ext = photoFile.name.split('.').pop() || 'png'
        const filePath = `community-${c.id}-${Date.now()}.${ext}`
        const { error: uploadErr } = await supabase.storage
          .from('community-images')
          .upload(filePath, photoFile, { upsert: true })
        if (uploadErr) {
          setSaveMsg(uploadErr.message || 'Failed to upload image')
          return
        }
        const { data: urlData } = supabase.storage.from('community-images').getPublicUrl(filePath)
        imageUrl = urlData?.publicUrl || c.image
      }
      const { data, error } = await supabase
        .from('communities')
        .update({
          name: form.name.trim(),
          description: form.description.trim(),
          type: form.type,
          ...(imageUrl ? { image: imageUrl } : {}),
        })
        .eq('id', c.id)
        .select()
        .single()
      if (!error && data) {
        const updated = { ...c, ...data, name: form.name.trim(), description: form.description.trim(), type: form.type, image: data.image || imageUrl }
        setC(updated)
        onCommunityUpdate(updated)
        setPhotoFile(null)
        if (photoPreview) URL.revokeObjectURL(photoPreview)
        setPhotoPreview(null)
        setSaveMsg('saved')
        setEditing(false)
        setTimeout(() => setSaveMsg(''), 3000)
      } else {
        setSaveMsg(error?.message || 'Failed to save')
      }
    } catch { setSaveMsg('Network error') }
    finally { setSaving(false) }
  }

  const bgStyle = (photoPreview || c.image)
    ? { backgroundImage: `url(${photoPreview || c.image})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: `linear-gradient(145deg, ${coverColor(c.name)}, ${coverColor(c.name)}99)` }

  const statusColor = { approved: '#54ae44', pending: '#f59e0b', rejected: '#ef4444' }[c.status] || '#8a9a93'

  const membersList = Array.isArray(c.members) ? c.members : []

  return (
    <section className="cdv-page">
      {/* ── TOP HEADER ── */}
      <div className="cdv-header">
        <div className="cdv-header-left">
          <button className="cdv-back-btn" type="button" onClick={onBack}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" width="16" height="16"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
            Back
          </button>
          <div className="cdv-title-row">
            <h1 className="cdv-title">{c.name}</h1>
            <span className="cdv-status-badge" style={{ '--s-color': statusColor }}>{c.status}</span>
          </div>
        </div>

        <div className="cdv-header-actions">
          {saveMsg === 'saved' && <span className="cdv-saved-badge">✓ Saved</span>}
          {!editing ? (
            <button className="cdv-edit-btn" type="button" onClick={() => setEditing(true)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
              Edit
            </button>
          ) : (
            <>
              <button className="cdv-cancel-btn" type="button" onClick={cancelEdit}>Cancel</button>
              <button className="cdv-save-btn" type="button" disabled={saving} onClick={saveChanges}>
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </>
          )}
        </div>
      </div>
      <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display:'none' }} onChange={onPhotoChange} />

      {/* ── MAIN BODY ── */}
      <div className="cdv-body">
        {/* LEFT — TABS + CONTENT */}
        <div className="cdv-main">
          {/* Tab Navigation */}
          <div className="cdv-tabs">
            {[
              { key: 'info',    label: 'Basic Details', icon: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 0 2-2h2a2 2 0 0 0 2 2' },
              { key: 'chat',   label: 'Community Chat', icon: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' },
              { key: 'members', label: `Members (${c.memberCount ?? membersList.length})`, icon: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z' },
            ].map(t => (
              <button
                key={t.key}
                type="button"
                className={`cdv-tab${activeTab === t.key ? ' cdv-tab-active' : ''}`}
                onClick={() => handleTabChange(t.key)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
                  <path d={t.icon}/>
                </svg>
                {t.label}
              </button>
            ))}
          </div>

          {/* ── DETAILS TAB ── */}
          {activeTab === 'info' && (
            <div className="cdv-details-panel">
              <div className="cdv-section-heading-group">
                <h2 className="cdv-section-heading">Basic Details</h2>
                <p className="cdv-section-sub">Community information</p>
              </div>

              <div className="cdv-fields-grid">
                <div className="cdv-field">
                  <CommunityId communityId={c.communityId} />
                </div>

                <div className="cdv-field">
                  <span className="cdv-field-label">Community Name</span>
                  {editing
                    ? <input className="cdv-field-input" value={form.name} onChange={upd('name')} placeholder="Community name" maxLength={80} />
                    : <div className="cdv-field-value">{c.name}</div>
                  }
                </div>

                <div className="cdv-field">
                  <span className="cdv-field-label">Type</span>
                  {editing
                    ? <select className="cdv-field-input" value={form.type} onChange={upd('type')}>
                        <option value="public">Public</option>
                        <option value="private">Private</option>
                      </select>
                    : <div className="cdv-field-value" style={{ textTransform:'capitalize' }}>{c.type || 'public'}</div>
                  }
                </div>

                <div className="cdv-field">
                  <span className="cdv-field-label">Created By</span>
                  <div className="cdv-field-value">{c.creatorName || '—'}</div>
                </div>

                <div className="cdv-field">
                  <span className="cdv-field-label">Submitted On</span>
                  <div className="cdv-field-value">{fmt(c.createdAt)}</div>
                </div>

                <div className="cdv-field">
                  <span className="cdv-field-label">Members</span>
                  <div className="cdv-field-value">{(c.memberCount ?? 0).toLocaleString('en-IN')}</div>
                </div>

                <div className="cdv-field">
                  <span className="cdv-field-label">Posts</span>
                  <div className="cdv-field-value">{(c.posts?.length ?? 0).toLocaleString('en-IN')}</div>
                </div>

                <div className="cdv-field">
                  <span className="cdv-field-label">Description</span>
                  {editing
                    ? <input className="cdv-field-input" value={form.description} onChange={upd('description')} placeholder="Community description…" maxLength={500} />
                    : <div className="cdv-field-value" title={c.description}>{c.description || '—'}</div>
                  }
                </div>

                <div className="cdv-field cdv-field-members-toggle">
                  <span className="cdv-field-label">Members</span>
                  <div className="cdv-member-toggle-box" onClick={() => setMembersDropdownOpen(p => !p)}>
                    <div className="cdv-member-toggle-left">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                      </svg>
                      <span>Members</span>
                      <span className="cdv-member-pill-count">{membersList.length}</span>
                    </div>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="14" height="14" style={{ transform: membersDropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }}>
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </div>
                  {membersDropdownOpen && (
                    <div className="cdv-member-dropdown-popover">
                      {membersList.length === 0 ? (
                        <div className="cdv-member-empty-text">No members yet</div>
                      ) : (
                        membersList.map((m, idx) => {
                          const name = typeof m === 'object' ? (m.name || m.username || 'User') : 'User'
                          return (
                            <div className="cdv-member-dropdown-row" key={m.id || idx}>
                              <div className="cdv-member-dropdown-avatar" style={{ background: avatarBg(name) }}>
                                {initials(name)}
                              </div>
                              <span className="cdv-member-dropdown-name">{name}</span>
                            </div>
                          )
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>

              {saveMsg && saveMsg !== 'saved' && <p className="cdv-err">{saveMsg}</p>}

              {c.status === 'pending' && (
                <div className="cdv-action-row">
                  <button className="cdv-approve-btn" type="button"
                    disabled={actionLoading === c.id}
                    onClick={() => onStatusChange(c.id, 'approved')}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="14" height="14"><path d="M20 6L9 17l-5-5"/></svg>
                    {actionLoading === c.id ? 'Approving…' : 'Approve Community'}
                  </button>
                  <button className="cdv-reject-btn" type="button"
                    disabled={actionLoading === c.id}
                    onClick={() => onStatusChange(c.id, 'rejected')}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="14" height="14"><path d="M18 6 6 18M6 6l12 12"/></svg>
                    {actionLoading === c.id ? 'Rejecting…' : 'Reject Community'}
                  </button>
                </div>
              )}

              {Array.isArray(c.posts) && c.posts.length > 0 && (
                <div className="cdv-posts-section">
                  <div className="cdv-section-title">Recent Posts</div>
                  {c.posts.slice(0,6).map((p, i) => (
                    <div className="cdv-post-row" key={p.id || i}>
                      <div className="cdv-post-avatar" style={{ background: avatarBg(p.author?.name || 'M') }}>
                        {initials(p.author?.name || 'M')}
                      </div>
                      <div className="cdv-post-body">
                        <span className="cdv-post-author">{p.author?.name || 'Member'}</span>
                        <p className="cdv-post-text">{p.text || '(image post)'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── CHAT TAB ── */}
          {activeTab === 'chat' && (
            <div className="cdv-exact-chat-container">
              <div className="cdv-exact-chat-header">
                <div className="cdv-exact-chat-header-left">
                  <div className="cdv-exact-chat-header-avatar">
                    {(photoPreview || c.image) ? (
                      <img src={photoPreview || c.image} alt={c.name} />
                    ) : (
                      <div className="cdv-exact-avatar-svg-wrap">
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2f6c38" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="cdv-exact-chat-header-titles">
                    <h3 className="cdv-exact-chat-header-name">{c.name}</h3>
                    <p className="cdv-exact-chat-header-sub">Community conversation</p>
                  </div>
                </div>

                <div className="cdv-exact-chat-header-right">
                  <span className="cdv-exact-chat-pill">COMMUNITY</span>
                  <button className="cdv-exact-chat-refresh-icon" type="button" onClick={() => loadChat(true)} title="Refresh messages">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
                      <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
                    </svg>
                  </button>
                </div>
              </div>

              <div className="cdv-exact-chat-feed" ref={chatFeedRef}>
                <div className="cdv-exact-chat-divider">
                  <div className="cdv-exact-divider-line" />
                  <span className="cdv-exact-divider-pill">CONVERSATION</span>
                  <div className="cdv-exact-divider-line" />
                </div>

                {chatLoading && (
                  <div className="cdv-chat-state">
                    <div className="cdv-chat-spinner" />
                    <span>Loading messages…</span>
                  </div>
                )}

                {chatError && !chatLoading && (
                  <div className="cdv-chat-state cdv-chat-err">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="28" height="28"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
                    <span>{chatError}</span>
                    <button className="cdv-retry-btn" type="button" onClick={() => loadChat(true)}>Retry</button>
                  </div>
                )}

                {!chatLoading && !chatError && chatMessages !== null && chatMessages.length === 0 && (
                  <div className="cdv-chat-empty-state">
                    <div className="cdv-chat-empty-bubble">
                      <svg viewBox="0 0 24 24" fill="none" stroke="#54ae44" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="44" height="44">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                      </svg>
                    </div>
                    <h3>No messages yet</h3>
                    <p>Be the first to say hello or send an announcement to this community!</p>
                  </div>
                )}

                {!chatLoading && !chatError && chatMessages && chatMessages.length > 0 && chatMessages.map((msg, i) => {
                  const senderName = msg.senderName || (msg.mine ? 'You' : 'Member')
                  const timeFormatted = msg.createdAt
                    ? new Date(msg.createdAt).toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit', hour12: true })
                    : ''
                  return (
                    <div className="cdv-exact-msg-card" key={msg.id || i}>
                      <div className="cdv-exact-msg-text">{msg.text}</div>
                      <div className="cdv-exact-msg-meta">
                        <span className="cdv-exact-msg-author">{senderName}</span>
                        <span className="cdv-exact-msg-time">{timeFormatted}</span>
                        <button
                          className="cdv-exact-msg-del-btn"
                          type="button"
                          title="Delete message"
                          onClick={() => deleteMessage(msg.id)}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="12" height="12">
                            <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <form className="cdv-exact-chat-footer" onSubmit={sendAdminMessage}>
                <div className="cdv-exact-input-wrap">
                  <input
                    className="cdv-exact-input-pill"
                    placeholder="Message your community..."
                    value={newMsgText}
                    onChange={e => setNewMsgText(e.target.value)}
                    maxLength={1000}
                  />
                </div>
                <button
                  className="cdv-exact-send-btn"
                  type="submit"
                  disabled={!newMsgText.trim() || sendingMsg}
                  title="Send message"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                  </svg>
                </button>
              </form>
            </div>
          )}

          {/* ── MEMBERS TAB ── */}
          {activeTab === 'members' && (
            <div className="cdv-exact-members-container">
              <div className="cdv-exact-mem-topbar">
                <button
                  className="cdv-exact-mem-back-btn"
                  type="button"
                  onClick={() => handleTabChange('info')}
                  title="Back to Basic Details"
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 18 9 12 15 6"/>
                  </svg>
                </button>
              </div>

              <div className="cdv-exact-hero-card">
                <div className="cdv-exact-hero-glow" />
                <div className="cdv-exact-hero-top">
                  <div className="cdv-exact-hero-badge">
                    <span className="cdv-exact-hero-badge-dot" />
                    BOOKBAZAR COMMUNITY
                  </div>
                  <div className="cdv-exact-hero-logo-badge">
                    B
                  </div>
                </div>

                <div className="cdv-exact-hero-center">
                  <div className="cdv-exact-hero-avatar-box">
                    {(photoPreview || c.image) ? (
                      <img src={photoPreview || c.image} alt={c.name} />
                    ) : (
                      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#2e6930" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                      </svg>
                    )}
                  </div>
                  <div className="cdv-exact-hero-info">
                    <h3 className="cdv-exact-hero-name">{c.name}</h3>
                    <p className="cdv-exact-hero-desc">{c.description || 'Collections of knowledge'}</p>
                  </div>
                </div>

                <div className="cdv-exact-hero-footer">
                  <div className="cdv-exact-hero-count">
                    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
                    </svg>
                    <span>{((membersData !== null ? membersData : membersList) || []).length} members</span>
                  </div>
                </div>
              </div>

              <div className="cdv-exact-people-card">
                {membersLoading && (
                  <div className="cdv-chat-state">
                    <div className="cdv-chat-spinner" />
                    <span>Loading members…</span>
                  </div>
                )}

                {membersError && !membersLoading && (
                  <div className="cdv-chat-state cdv-chat-err">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="28" height="28"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
                    <span>{membersError}</span>
                    <button className="cdv-retry-btn" type="button" onClick={() => loadMembers(true)}>Retry</button>
                  </div>
                )}

                {!membersLoading && !membersError && (() => {
                  const list = membersData !== null ? membersData : membersList.map(m => {
                    const isObj = typeof m === 'object'
                    return {
                      id: isObj ? (m.id || m._id) : String(m),
                      name: isObj ? (m.name || m.username || 'User') : 'User',
                      username: isObj ? m.username : '',
                      email: isObj ? m.email : '',
                      role: 'Member',
                    }
                  })
                  const filtered = list.filter(m => {
                    if (!memberSearch.trim()) return true
                    const q = memberSearch.toLowerCase()
                    return (
                      (m.name || '').toLowerCase().includes(q) ||
                      (m.username || '').toLowerCase().includes(q) ||
                      (m.email || '').toLowerCase().includes(q)
                    )
                  })

                  return (
                    <>
                      <div className="cdv-exact-people-header">
                        <div>
                          <h3 className="cdv-exact-people-title">People</h3>
                          <p className="cdv-exact-people-subtitle">The readers in this community</p>
                        </div>
                        <span className="cdv-exact-people-count-pill">{filtered.length}</span>
                      </div>

                      <div className="cdv-exact-search-input-wrap">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                        </svg>
                        <input
                          placeholder="Search members…"
                          value={memberSearch}
                          onChange={e => setMemberSearch(e.target.value)}
                        />
                        {memberSearch && (
                          <button className="cdv-clear-search-btn" type="button" onClick={() => setMemberSearch('')}>×</button>
                        )}
                      </div>

                      {filtered.length === 0 ? (
                        <div className="cdv-chat-empty-state">
                          <div className="cdv-chat-empty-bubble">
                            <svg viewBox="0 0 24 24" fill="none" stroke="#54ae44" strokeWidth="1.8" strokeLinecap="round" width="44" height="44">
                              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/>
                            </svg>
                          </div>
                          <h3>No members found</h3>
                          <p>{memberSearch ? 'Try a different search term.' : 'This community has no members yet.'}</p>
                        </div>
                      ) : (
                        <div className="cdv-exact-people-list">
                          {filtered.map((m, i) => {
                            const name = m.name || m.username || 'User'
                            const isCreator = m.isCreator || m.role === 'Creator'
                            const handle = m.username
                              ? `@${m.username}`
                              : (name.startsWith('@') ? name : `@${name.toLowerCase().replace(/\s+/g, '')}`)
                            const rawInitial = (m.username || name).replace(/^@/, '').slice(0, 1).toUpperCase() || 'U'

                            return (
                              <div className="cdv-exact-people-row" key={m.id || i}>
                                <div className="cdv-exact-people-avatar">
                                  {rawInitial}
                                </div>
                                <div className="cdv-exact-people-details">
                                  <span className="cdv-exact-people-name">{handle}</span>
                                  <span className={`cdv-exact-people-role-text${isCreator ? ' cdv-exact-role-admin-text' : ''}`}>
                                    {isCreator ? 'Community admin' : 'Community member'}
                                  </span>
                                </div>
                                <div className="cdv-exact-people-action">
                                  {isCreator ? (
                                    <span className="cdv-exact-creator-pill">CREATOR</span>
                                  ) : (
                                    <button
                                      className="cdv-exact-remove-action-btn"
                                      type="button"
                                      title="Remove member"
                                      onClick={() => removeMember(m.id, name)}
                                    >
                                      Remove
                                    </button>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </>
                  )
                })()}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="cdv-sidebar">
          <div className="cdv-sidebar-card">
            <div className="cdv-sidebar-photo-header">
              <span className="cdv-sidebar-card-title">Community Photo</span>
              <span className="cdv-photo-status-badge" style={{ '--s-color': statusColor }}>{c.status}</span>
            </div>
            <div
              className={`cdv-sidebar-photo${editing ? ' cdv-sidebar-photo-editable' : ''}`}
              style={bgStyle}
              onClick={() => editing && photoInputRef.current?.click()}
            >
              {!(photoPreview || c.image) && (
                <span className="cdv-sidebar-photo-initial">{c.name.slice(0,1).toUpperCase()}</span>
              )}
              {editing && (
                <div className="cdv-sidebar-photo-overlay">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="22" height="22">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                  <span>Change Photo</span>
                </div>
              )}
            </div>
          </div>

          <div className="cdv-sidebar-card">
            <div className="cdv-sidebar-card-title">Quick Stats</div>
            <div className="cdv-stats-grid">
              <div className="cdv-stat">
                <div className="cdv-stat-val">{(c.memberCount ?? 0).toLocaleString('en-IN')}</div>
                <div className="cdv-stat-label">Members</div>
              </div>
              <div className="cdv-stat">
                <div className="cdv-stat-val">{(c.posts?.length ?? 0).toLocaleString('en-IN')}</div>
                <div className="cdv-stat-label">Posts</div>
              </div>
              <div className="cdv-stat cdv-stat-wide">
                <div className="cdv-stat-val" style={{ color: statusColor, textTransform:'capitalize' }}>{c.status}</div>
                <div className="cdv-stat-label">Status</div>
              </div>
            </div>
          </div>

          {c.status === 'pending' && (
            <div className="cdv-sidebar-card">
              <div className="cdv-sidebar-card-title">Actions</div>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                <button className="cdv-approve-btn" type="button"
                  disabled={actionLoading === c.id}
                  onClick={() => onStatusChange(c.id, 'approved')}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="13" height="13"><path d="M20 6L9 17l-5-5"/></svg>
                  {actionLoading === c.id ? 'Approving…' : 'Approve'}
                </button>
                <button className="cdv-reject-btn" type="button"
                  disabled={actionLoading === c.id}
                  onClick={() => onStatusChange(c.id, 'rejected')}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="13" height="13"><path d="M18 6 6 18M6 6l12 12"/></svg>
                  {actionLoading === c.id ? 'Rejecting…' : 'Reject'}
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}

export default function CommunityPage() {
  const [tab, setTab]                   = useState('All')
  const [communities, setCommunities]   = useState([])
  const [loading, setLoading]           = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [successMsg, setSuccessMsg]     = useState('')
  const [query, setQuery]               = useState('')
  const [selected, setSelected]         = useState(null)

  const fetchCommunities = useCallback(async () => {
    setLoading(true)
    try {
      const [{ data, error }, { data: usersData }] = await Promise.all([
        supabase.from('communities').select('*').order('created_at', { ascending: false }),
        supabase.from('users').select('id, name, email, username'),
      ])
      if (!error && Array.isArray(data)) {
        const userMap = new Map((usersData || []).map((u) => [u.id, u]))
        setCommunities(data.map((c) => {
          const creator = userMap.get(c.creator_id) || {}
          return {
            ...c,
            communityId: c.community_id,
            chatAccess: c.chat_access,
            creatorName: creator.name || creator.username || 'User',
            creatorEmail: creator.email || '',
            memberCount: Array.isArray(c.members) ? c.members.length : 0,
            createdAt: c.created_at,
          }
        }))
      }
    } catch (e) {
      console.error('Failed to fetch communities', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchCommunities() }, [fetchCommunities])

  const handleStatus = async (id, status) => {
    if (status === 'remove' && !window.confirm('Are you sure you want to delete this community?')) {
      return
    }
    setActionLoading(id)
    setSuccessMsg('')
    try {
      if (status === 'remove') {
        const { error } = await supabase
          .from('communities')
          .delete()
          .eq('id', id)
        if (!error) {
          setCommunities(prev => prev.filter(c => c.id !== id))
          setSelected(prev => (prev?.id === id ? null : prev))
          setSuccessMsg('removed')
          setTimeout(() => setSuccessMsg(''), 3000)
        }
        return
      }
      const existing = communities.find(c => c.id === id) || selected
      const nextChat = {
        ...(existing?.chat && typeof existing.chat === 'object' ? existing.chat : {}),
        status,
      }
      const updates = {
        status,
        chat: nextChat,
        ...(status === 'approved' ? { approved_at: new Date().toISOString() } : {}),
      }
      const { error } = await supabase
        .from('communities')
        .update(updates)
        .eq('id', id)
      if (!error) {
        setCommunities(prev => prev.map(c => c.id === id ? { ...c, status, chat: nextChat } : c))
        setSelected(prev => prev?.id === id ? { ...prev, status, chat: nextChat } : prev)
        setSuccessMsg(status)
        setTimeout(() => setSuccessMsg(''), 3000)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setActionLoading(null)
    }
  }

  const counts = {
    All:      communities.length,
    Active:   communities.filter(c => c.status === 'approved').length,
    Approved: communities.filter(c => c.status === 'approved').length,
    Pending:  communities.filter(c => c.status === 'pending').length,
    Blocked:  communities.filter(c => c.status === 'blocked').length,
    Rejected: communities.filter(c => c.status === 'rejected').length,
  }

  const tabs = ['All', 'Active', 'Pending', 'Blocked', 'Rejected']

  const filtered = communities
    .filter(c => {
      if (tab === 'All') return true
      if (tab === 'Active' || tab === 'Approved') return c.status === 'approved'
      return c.status === tab.toLowerCase()
    })
    .filter(c => [c.name, c.description, c.creatorName, c.type].join(' ').toLowerCase().includes(query.toLowerCase()))

  const coverColors = ['#1a4a28','#1a3a5a','#3a1a2a','#2a1a4a','#1a3a2a','#4a2a10','#10203a','#3a2a10']
  const coverColor  = name => coverColors[name.charCodeAt(0) % coverColors.length]

  if (selected) {
    return (
      <>
        <CommunityInfileStyles />
        <CommunityDetail
        community={selected}
        onBack={() => setSelected(null)}
        onCommunityUpdate={updatedCommunity => {
          setSelected(updatedCommunity)
          setCommunities(previous => previous.map(item => (
            item.id === updatedCommunity.id ? updatedCommunity : item
          )))
        }}
        onStatusChange={handleStatus}
        actionLoading={actionLoading}
        />
      </>
    )
  }

  return (
    <section className="comm-page">
      <CommunityInfileStyles />
      {/* Header */}
      <div className="comm-header">
        <div className="comm-title">
          <h1>Community</h1>
          <p>Manage and monitor all BookBazar communities</p>
        </div>

        <div className="comm-stat-cards">
          <div className="comm-stat-card total" onClick={() => setTab('All')} title="Total Communities">
            <div className="comm-stat-icon total">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </div>
            <div className="comm-stat-info">
              <span className="comm-stat-label">Total Communities</span>
              <strong className="comm-stat-val">{counts.All}</strong>
            </div>
          </div>

          <div className="comm-stat-card active" onClick={() => setTab('Active')} title="Active Communities">
            <div className="comm-stat-icon active">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            </div>
            <div className="comm-stat-info">
              <span className="comm-stat-label">Active</span>
              <strong className="comm-stat-val">{counts.Active}</strong>
            </div>
          </div>

          <div className="comm-stat-card pending" onClick={() => setTab('Pending')} title="Pending Review">
            <div className="comm-stat-icon pending">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </div>
            <div className="comm-stat-info">
              <span className="comm-stat-label">Pending</span>
              <strong className="comm-stat-val">{counts.Pending}</strong>
            </div>
          </div>

          <div className="comm-stat-card blocked" onClick={() => setTab('Blocked')} title="Blocked Communities">
            <div className="comm-stat-icon blocked">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <div className="comm-stat-info">
              <span className="comm-stat-label">Blocked</span>
              <strong className="comm-stat-val">{counts.Blocked}</strong>
            </div>
          </div>

          <div className="comm-stat-card rejected" onClick={() => setTab('Rejected')} title="Rejected Communities">
            <div className="comm-stat-icon rejected">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
            </div>
            <div className="comm-stat-info">
              <span className="comm-stat-label">Rejected</span>
              <strong className="comm-stat-val">{counts.Rejected}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Success banner */}
      {successMsg && (
        <div className="comm-success-banner">
          Community {successMsg === 'approved' ? 'approved ✓' : successMsg === 'removed' ? 'removed' : successMsg === 'blocked' ? 'blocked' : 'rejected'} successfully
        </div>
      )}

      {/* Tabs Row with Search */}
      <div className="comm-tabs-row">
        <div className="comm-tabs">
          {tabs.map(t => (
            <button
              key={t}
              className={`comm-tab ${tab === t ? 'active' : ''}`}
              type="button"
              onClick={() => setTab(t)}
            >
              {t}
              <span className={`comm-tab-count ${tab === t ? 'active-count' : ''}`}>{counts[t]}</span>
            </button>
          ))}
        </div>

        <label className="comm-search-bar">
          <Icon name="search" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search communities…" />
        </label>
      </div>

      {/* Cards */}
      {loading ? (
        <div className="comm-empty">Loading communities…</div>
      ) : filtered.length === 0 ? (
        <div className="comm-empty">No {tab === 'All' ? '' : tab.toLowerCase()} communities found.</div>
      ) : (
        <div className="comm-approval-grid">
          {filtered.map(c => (
            <CommunityCard
              key={c.id}
              c={c}
              coverColor={coverColor}
              onSelect={setSelected}
              onAction={handleStatus}
              actionLoading={actionLoading}
            />
          ))}
        </div>
      )}
    </section>
  )
}


const COMMUNITY_INFILE_CSS = `
/* ═══════════════════════════════════════════
   COMMUNITY PAGE  (.comm-*)
═══════════════════════════════════════════ */

.comm-page {
  position: fixed;
  inset: 68px 0 0 69px;
  overflow-y: auto;
  padding: 24px clamp(16px, 3vw, 40px) 48px;
  background: #fff;
  font-family: var(--dashboard-font);
}

/* Header */
.comm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}
.comm-title h1 {
  margin: 0 0 3px;
  color: #54ae44;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.2px;
}
.comm-title p {
  margin: 0;
  color: #94a09b;
  font-size: 12px;
}

/* Stat Cards in Header (matched with Books layout) */
.comm-stat-cards {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.comm-stat-card {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 40px;
  padding: 0 14px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #e5ede8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  cursor: pointer;
  transition: all 160ms ease;
  user-select: none;
}

.comm-stat-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.06);
}

.comm-stat-card.total {
  border-color: #dce5df;
  background: linear-gradient(135deg, #f7faf8 0%, #ffffff 100%);
}
.comm-stat-card.total:hover {
  border-color: #7b9485;
}

.comm-stat-card.active {
  border-color: #d8ebd6;
  background: linear-gradient(135deg, #f7fdf7 0%, #ffffff 100%);
}
.comm-stat-card.active:hover {
  border-color: #54ae44;
}

.comm-stat-card.pending {
  border-color: #f7e6c4;
  background: linear-gradient(135deg, #fffdf7 0%, #ffffff 100%);
}
.comm-stat-card.pending:hover {
  border-color: #e09612;
}

.comm-stat-card.blocked {
  border-color: #fed7aa;
  background: linear-gradient(135deg, #fffaf5 0%, #ffffff 100%);
}
.comm-stat-card.blocked:hover {
  border-color: #ea580c;
}

.comm-stat-card.rejected {
  border-color: #fbd6d6;
  background: linear-gradient(135deg, #fffafa 0%, #ffffff 100%);
}
.comm-stat-card.rejected:hover {
  border-color: #d33f3f;
}

.comm-stat-icon {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.comm-stat-icon.total {
  background: #edf3ef;
  color: #4a6154;
}

.comm-stat-icon.active {
  background: #edf8eb;
  color: #54ae44;
}

.comm-stat-icon.pending {
  background: #fff4de;
  color: #d97706;
}

.comm-stat-icon.blocked {
  background: #ffedd5;
  color: #ea580c;
}

.comm-stat-icon.rejected {
  background: #fde8e8;
  color: #dc2626;
}

.comm-stat-info {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.comm-stat-label {
  font-size: 11px;
  font-weight: 600;
  color: #64776d;
  white-space: nowrap;
}

.comm-stat-val {
  font-size: 15px;
  font-weight: 700;
  color: #1e2a24;
  font-family: var(--dashboard-font);
}

.comm-stat-card.total .comm-stat-val {
  color: #27382f;
}

.comm-stat-card.active .comm-stat-val {
  color: #2b7021;
}

.comm-stat-card.pending .comm-stat-val {
  color: #b45309;
}

.comm-stat-card.blocked .comm-stat-val {
  color: #c2410c;
}

.comm-stat-card.rejected .comm-stat-val {
  color: #b91c1c;
}

.comm-create-btn {
  flex-shrink: 0;
  height: 38px;
  padding: 0 18px;
  border-radius: 8px;
  border: 0;
  color: #fff;
  background: #54ae44;
  font: 600 12px var(--dashboard-font);
  cursor: pointer;
  transition: background 160ms, box-shadow 160ms;
  width: auto;
  margin: 0;
}
.comm-create-btn:hover { background: #47973a; box-shadow: 0 4px 12px rgba(84,174,68,0.3); }

/* Two-column layout */
.comm-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 18px;
  align-items: start;
}

/* Panel wrapper */
.comm-panel {
  border: 1px solid #edf2ee;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(43,64,48,0.04);
  overflow: hidden;
  margin-bottom: 16px;
}
.comm-panel:last-child { margin-bottom: 0; }

.comm-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px 10px;
  border-bottom: 1px solid #edf2ee;
}
.comm-panel-title { color: #1e2a24; font-size: 14px; font-weight: 700; }
.comm-view-all {
  width: auto; height: auto; margin: 0; padding: 0; border: 0;
  color: #54ae44; background: transparent; font: 600 11px var(--dashboard-font); cursor: pointer;
}
.comm-view-all:hover { color: #398d2d; background: transparent; box-shadow: none; }

/* Category bubbles */
.comm-categories {
  display: flex;
  gap: 24px;
  padding: 16px 18px;
  overflow-x: auto;
  scrollbar-width: none;
}
.comm-categories::-webkit-scrollbar { display: none; }
.comm-cat-item {
  display: flex; flex-direction: column; align-items: center; gap: 7px;
  width: auto; height: auto; margin: 0; padding: 0; border: 0;
  background: transparent; cursor: pointer; flex-shrink: 0;
}
.comm-cat-item:hover .comm-cat-bubble { transform: scale(1.06); box-shadow: 0 4px 12px rgba(84,174,68,0.2); }
.comm-cat-item.active .comm-cat-bubble { outline: 2.5px solid #54ae44; outline-offset: 2px; }
.comm-cat-bubble {
  width: 60px; height: 60px; border-radius: 50%;
  display: grid; place-items: center;
  color: #54ae44; font-size: 13px; font-weight: 700;
  transition: transform 160ms, box-shadow 160ms;
  border: 1px solid #edf2ee;
}
.comm-cat-label { color: #546058; font-size: 10px; font-weight: 600; text-align: center; white-space: nowrap; }

/* Tabs Row with Search (matched with Books layout) */
.comm-tabs-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  border-bottom: 1px solid #e8ecee;
  gap: 16px;
  flex-wrap: wrap;
}

.comm-tabs {
  display: flex;
  align-items: center;
  gap: 0;
  margin-bottom: 0;
  border-bottom: none;
  overflow-x: auto;
  scrollbar-width: none;
}
.comm-tabs::-webkit-scrollbar { display: none; }

.comm-tab {
  position: relative;
  width: auto;
  height: 36px;
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 24px 0 0;
  padding: 0 2px;
  border: 0;
  border-radius: 0;
  color: #9aa39d;
  background: transparent;
  box-shadow: none;
  font: 600 13px var(--dashboard-font);
  cursor: pointer;
  white-space: nowrap;
}
.comm-tab:hover {
  color: #54ae44;
  background: transparent;
  box-shadow: none;
}
.comm-tab.active {
  color: #1e2a24;
}
.comm-tab.active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: #54ae44;
}

.comm-tab-count {
  display: inline-grid;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  place-items: center;
  border-radius: 10px;
  color: #fff;
  background: #c8d4ce;
  font-size: 10px;
  font-weight: 700;
}
.comm-tab.active .comm-tab-count.active-count {
  background: #54ae44;
}

/* Community cards grid */
.comm-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0,1fr));
  gap: 14px;
}

.comm-card {
  border: 1px solid #edf2ee;
  border-radius: 12px;
  background: #fff;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(43,64,48,0.04);
  transition: box-shadow 200ms, transform 200ms;
}
.comm-card:hover { box-shadow: 0 6px 20px rgba(43,64,48,0.10); transform: translateY(-2px); }

.comm-cover {
  height: 130px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.comm-cover-initial {
  font-size: 48px;
  font-weight: 800;
  color: rgba(255,255,255,0.25);
  font-family: Georgia, serif;
  user-select: none;
}
.comm-cover-badge {
  position: absolute;
  top: 10px; right: 10px;
  padding: 3px 9px;
  border-radius: 99px;
  background: rgba(255,255,255,0.2);
  backdrop-filter: blur(4px);
  color: #fff;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.3px;
}

.comm-card-body { padding: 12px 14px 13px; }
.comm-card-body h3 {
  margin: 0 0 5px;
  color: #1e2a24; font-size: 14px; font-weight: 700;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.comm-card-body p {
  margin: 0 0 12px;
  color: #8a9a93; font-size: 11px; line-height: 1.5;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}

.comm-card-footer { display: flex; align-items: center; justify-content: space-between; }

.comm-members {
  display: flex; align-items: center; gap: 5px;
  color: #6a7570; font-size: 11px; font-weight: 600;
}
.comm-members .ui-icon { width: 13px; height: 13px; color: #54ae44; }

.comm-share-btn {
  display: inline-flex; align-items: center; gap: 4px;
  width: auto; height: 26px; margin: 0; padding: 0 9px;
  border: 1px solid #e4ece5; border-radius: 6px;
  color: #6a7570; background: #fff;
  font: 600 10px var(--dashboard-font); cursor: pointer;
}
.comm-share-btn .ui-icon { width: 12px; height: 12px; }
.comm-share-btn:hover { color: #54ae44; border-color: #b8ddb2; background: #f4faf4; box-shadow: none; }

.comm-empty {
  padding: 40px; text-align: center;
  color: #94a09b; font-size: 13px;
}

/* Feeds sidebar */
.comm-feeds-panel { margin-bottom: 0; }

.comm-feeds { display: flex; flex-direction: column; }

.comm-feed-item {
  padding: 14px 16px;
  border-bottom: 1px solid #f0f4f2;
}
.comm-feed-item:last-child { border-bottom: 0; }
.comm-feed-item:hover { background: #fafcf9; }

.comm-feed-top {
  display: flex; align-items: flex-start; justify-content: space-between;
  margin-bottom: 8px;
}
.comm-feed-user { display: flex; align-items: center; gap: 9px; }
.comm-feed-avatar {
  width: 34px; height: 34px; border-radius: 50%; flex-shrink: 0;
  display: grid; place-items: center;
  color: #fff; font-size: 11px; font-weight: 700;
}
.comm-feed-info strong { display: block; color: #1e2a24; font-size: 12px; font-weight: 700; }
.comm-feed-info small  { color: #94a09b; font-size: 10px; }

.comm-feed-more {
  width: auto; height: auto; margin: 0; padding: 0 4px;
  border: 0; background: transparent; color: #94a09b;
  font-size: 15px; letter-spacing: 2px; line-height: 1; cursor: pointer;
}
.comm-feed-more:hover { color: #54ae44; background: transparent; box-shadow: none; }

.comm-feed-text {
  margin: 0 0 10px;
  color: #2c3730; font-size: 12px; font-weight: 600; line-height: 1.4;
}

.comm-feed-images { display: flex; gap: 4px; align-items: center; flex-wrap: wrap; }
.comm-feed-img-thumb {
  width: 38px; height: 38px; border-radius: 6px; flex-shrink: 0;
  display: grid; place-items: center; overflow: hidden;
}
.comm-feed-img-thumb svg { width: 18px; height: 18px; }
.comm-feed-img-more {
  width: 38px; height: 38px; border-radius: 6px; flex-shrink: 0;
  display: grid; place-items: center;
  background: #54ae44; color: #fff;
  font-size: 11px; font-weight: 700;
}

/* FAB */
.comm-fab {
  position: fixed;
  bottom: 28px; right: 28px;
  width: 48px; height: 48px;
  border-radius: 50%; border: 0;
  color: #fff; background: #54ae44;
  font-size: 26px; line-height: 1;
  box-shadow: 0 4px 14px rgba(84,174,68,0.40);
  cursor: pointer; z-index: 6; margin: 0; padding: 0;
  display: grid; place-items: center;
  transition: background 160ms, box-shadow 160ms, transform 160ms;
}
.comm-fab:hover { background: #47973a; box-shadow: 0 6px 18px rgba(84,174,68,0.5); transform: scale(1.08); }

/* Create modal */
.comm-modal-overlay {
  position: fixed; inset: 0; z-index: 50;
  background: rgba(0,0,0,0.5);
  display: flex; align-items: center; justify-content: center;
  padding: 20px;
}
.comm-modal {
  width: min(100%, 460px);
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 20px 60px rgba(0,0,0,0.25);
  overflow: hidden;
}
.comm-modal-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 18px 22px 14px;
  border-bottom: 1px solid #edf2ee;
}
.comm-modal-head h2 { margin: 0; color: #1e2a24; font-size: 16px; font-weight: 700; }
.comm-modal-close {
  width: 28px; height: 28px; margin: 0; border: 0; padding: 0;
  display: grid; place-items: center; border-radius: 6px;
  color: #8a9a93; background: transparent; font-size: 13px; cursor: pointer;
}
.comm-modal-close:hover { background: #f0f4f2; color: #54ae44; box-shadow: none; }

.comm-modal-body { padding: 18px 22px; display: flex; flex-direction: column; gap: 14px; }
.comm-field { display: flex; flex-direction: column; gap: 6px; }
.comm-field > span { color: #66716a; font-size: 11px; font-weight: 650; }
.comm-field em { color: #54ae44; font-style: normal; }
.comm-field input,
.comm-field select,
.comm-field textarea {
  width: 100%; padding: 0 12px;
  border: 1px solid #dce4dd; border-radius: 7px; outline: 0;
  color: #27332b; background: #fff;
  font: 13px var(--dashboard-font);
  transition: border-color 160ms, box-shadow 160ms;
}
.comm-field input  { height: 40px; }
.comm-field select { height: 40px; }
.comm-field textarea { padding: 9px 12px; resize: vertical; }
.comm-field input:focus, .comm-field select:focus, .comm-field textarea:focus {
  border-color: #54ae44; box-shadow: 0 0 0 3px rgba(84,174,68,0.13);
}
.comm-field-error { margin: -4px 0 0; color: #bd554b; font-size: 11px; }

.comm-modal-foot {
  display: flex; align-items: center; justify-content: flex-end; gap: 10px;
  padding: 14px 22px 18px;
  border-top: 1px solid #edf2ee;
  background: #f8fbf8;
}
.comm-cancel-btn {
  width: auto; height: 36px; margin: 0; padding: 0 16px;
  border: 1px solid #d5dfd7; border-radius: 7px;
  color: #68746b; background: #fff;
  font: 600 12px var(--dashboard-font); cursor: pointer;
}
.comm-cancel-btn:hover { color: #54ae44; background: #f5fbf4; box-shadow: none; }
.comm-submit-btn {
  width: auto; height: 36px; margin: 0; padding: 0 18px;
  border: 0; border-radius: 7px;
  color: #fff; background: #54ae44;
  font: 600 12px var(--dashboard-font); cursor: pointer;
}
.comm-submit-btn:hover { background: #47973a; box-shadow: 0 3px 10px rgba(84,174,68,0.28); }

/* Responsive */
@media (max-width: 1100px) {
  .comm-layout { grid-template-columns: 1fr; }
}
@media (max-width: 700px) {
  .comm-page { inset: 58px 0 0 55px; padding: 18px 14px 40px; }
  .comm-grid  { grid-template-columns: 1fr; }
  .comm-header { flex-direction: column; gap: 10px; }
}

/* ── Community Approvals ── */
.comm-search-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 300px;
  max-width: 100%;
  height: 36px;
  padding: 0 14px;
  border: 1px solid #dce6e0;
  border-radius: 8px;
  color: #9aa39d;
  background: #fff;
  margin-bottom: 6px;
  transition: border-color 160ms, box-shadow 160ms;
}
.comm-search-bar:focus-within {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.12);
}
.comm-search-bar .ui-icon {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  color: #9aa39d;
}
.comm-search-bar input {
  flex: 1;
  width: 100%;
  border: 0;
  outline: 0;
  color: #2c3a34;
  font: 13px var(--dashboard-font);
  background: transparent;
}
.comm-search-bar input::placeholder {
  color: #b0bab3;
}

.comm-success-banner {
  padding: 10px 16px; border-radius: 8px;
  background: #edfaee; border: 1px solid #b8e6bb;
  color: #1a7a2a; font-size: 13px; font-weight: 500;
  margin-bottom: 4px;
}

/* Approval cards grid */
.comm-approval-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.comm-approval-card {
  border: 1px solid #edf2ee; border-radius: 12px;
  background: #fff; overflow: hidden;
  box-shadow: 0 2px 8px rgba(43,64,48,0.05);
  transition: box-shadow 200ms, transform 200ms;
}
.comm-approval-card:hover { box-shadow: 0 6px 20px rgba(43,64,48,0.10); transform: translateY(-2px); }

.comm-approval-cover {
  height: 160px; position: relative;
  display: flex; align-items: center; justify-content: center;
  background-size: cover; background-position: center;
}
.comm-approval-initial {
  font-size: 64px; font-weight: 800;
  color: rgba(255,255,255,0.2);
  font-family: Georgia, serif; user-select: none;
}
.comm-approval-tag {
  position: absolute; top: 10px; right: 10px;
  padding: 3px 10px; border-radius: 99px;
  font-size: 10px; font-weight: 700; letter-spacing: 0.3px;
}
.comm-approval-tag.approved { background: rgba(84,174,68,0.85); color: #fff; }
.comm-approval-tag.rejected { background: rgba(220,38,38,0.85);  color: #fff; }
.comm-approval-tag.pending  { background: rgba(245,158,11,0.85); color: #fff; }

.comm-approval-body { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 9px; }
.comm-card-title-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.comm-card-name { color: #1e2a24; font-size: 13px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.comm-card-title-row .comm-approval-meta { margin: 0; flex-shrink: 0; }
.comm-approval-body h3 { margin: 0 0 5px; color: #1e2a24; font-size: 15px; font-weight: 700; }
.comm-approval-desc {
  margin: 0 0 8px; color: #8a9a93; font-size: 12px; line-height: 1.5;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.comm-approval-meta { margin: 0 0 3px; color: #6a7570; font-size: 11px; }
.comm-approval-meta strong { color: #2c3730; }
.comm-approval-chat {
  display: inline-flex; align-items: center; gap: 5px;
  margin: 6px 0 0; color: #54ae44; font-size: 11px; font-weight: 600;
}
.comm-approval-date { margin: 8px 0 0; color: #a8b4ae; font-size: 10px; }

.comm-approval-actions { display: flex; gap: 8px; margin-top: 12px; }
.comm-approve-btn {
  flex: 1; height: 32px; margin: 0; border: 0; border-radius: 7px;
  color: #fff; background: #54ae44; font: 600 12px var(--dashboard-font); cursor: pointer;
}
.comm-approve-btn:hover:not(:disabled) { background: #47973a; box-shadow: 0 3px 10px rgba(84,174,68,0.28); }
.comm-approve-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.comm-reject-btn {
  flex: 1; height: 32px; margin: 0;
  border: 1px solid #f1c1bd; border-radius: 7px;
  color: #c0392b; background: #fff; font: 600 12px var(--dashboard-font); cursor: pointer;
}
.comm-reject-btn:hover:not(:disabled) { background: #fff1f0; }
.comm-reject-btn:disabled { opacity: 0.55; cursor: not-allowed; }

@media (max-width: 700px) {
  .comm-approval-grid { grid-template-columns: 1fr; }
}

/* Community page — 4-col stat row */
.comm-stat-row {
  grid-template-columns: repeat(3, 1fr) !important;
  margin-bottom: 8px;
}
@media (max-width: 900px) {
  .comm-stat-row { grid-template-columns: repeat(2, 1fr) !important; }
}
@media (max-width: 520px) {
  .comm-stat-row { grid-template-columns: 1fr !important; }
}

/* Blue tone for stat icon */
.stat-icon.blue { background: #e0f2fe; color: #0284c7; }

/* ── Community Detail Page ── */
.cd-page {
  position: fixed;
  inset: 68px 0 0 69px;
  overflow-y: auto;
  background: #f4f6f8;
  padding: 24px 32px 48px;
}
.cd-page-editing {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-bottom: 24px;
  box-sizing: border-box;
}

/* Topbar: breadcrumb + back */
.cd-topbar {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 6px;
}
.cd-breadcrumb {
  font-size: 11px; font-weight: 600; color: #8a9a93;
  letter-spacing: 0.4px;
}
.cd-breadcrumb-link {
  cursor: pointer; color: #54ae44;
}
.cd-breadcrumb-link:hover { text-decoration: underline; }
.cd-breadcrumb-sep { margin: 0 4px; color: #c0ccc4; }

.cd-back-btn {
  border: 0 !important; background: none !important; box-shadow: none !important;
  cursor: pointer; color: #6a7570;
  font: 500 13px var(--dashboard-font);
  display: inline-flex; align-items: center; gap: 5px;
  padding: 0; width: auto !important; height: auto !important;
  margin: 0 !important; flex-shrink: 0;
}
.cd-back-btn:hover { color: #36433a; background: none !important; box-shadow: none !important; }

.cd-page-title {
  font-size: 24px; font-weight: 800; color: #1e2a24;
  margin: 0 0 20px;
}

/* Two-column layout */
/* Single full-width container */
.cd-single-card {
  background: #fff;
  border: 1px solid #e4ece6;
  border-radius: 14px;
  padding: 28px 28px 24px;
}
.cd-single-layout {
  display: flex;
  gap: 48px;
  align-items: start;
}
.cd-fields-col { flex-shrink: 0; }
.cd-photo-col  { display: flex; flex-direction: column; width: 220px; flex-shrink: 0; }

.cd-posts-section {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #f0f4f1;
}
.cd-posts-title {
  font-size: 14px; font-weight: 700; color: #1e2a24;
  margin: 0 0 12px;
}

/* Cards (keep for any legacy usage) */
.cd-card {
  background: #fff;
  border: 1px solid #e4ece6;
  border-radius: 12px;
  padding: 22px 24px;
  margin-bottom: 16px;
}
.cd-card:last-child { margin-bottom: 0; }
.cd-card-head { margin-bottom: 18px; }
.cd-card-head h2 { font-size: 16px; font-weight: 700; color: #1e2a24; margin: 0 0 3px; }
.cd-card-head p  { font-size: 12px; color: #8a9a93; margin: 0; }

/* Fields */
.cd-field-row {
  display: flex;
  gap: 20px;
  margin-bottom: 16px;
}
.cd-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: flex-start;
}
.cd-field-label {
  font-size: 10px; font-weight: 700; color: #8a9a93;
  text-transform: uppercase; letter-spacing: 0.5px;
}
.cd-input {
  width: 140px;
  height: 40px;
  padding: 0 12px;
  box-sizing: border-box;
  border: 1.5px solid #dde6df;
  border-radius: 8px;
  font: 13px var(--dashboard-font);
  color: #2c3730;
  background: #fff;
  outline: none;
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
}
.cd-input:focus { border-color: #54ae44; }
.cd-input:disabled { background: #f6f9f7; color: #4a5750; cursor: not-allowed; }
.cd-select {
  width: 140px;
  height: 40px;
  padding: 0 12px;
  box-sizing: border-box;
  border: 1.5px solid #dde6df;
  border-radius: 8px;
  font: 13px var(--dashboard-font);
  color: #2c3730;
  background: #fff;
  outline: none;
  cursor: pointer;
}
.cd-select:focus { border-color: #54ae44; }
.cd-textarea {
  width: 140px;
  height: 40px;
  line-height: 38px;
  padding: 0 12px;
  box-sizing: border-box;
  border: 1.5px solid #dde6df;
  border-radius: 8px;
  font: 13px var(--dashboard-font);
  color: #2c3730;
  background: #fff;
  outline: none;
  resize: none;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cd-textarea:focus { border-color: #54ae44; }
.cd-save-err { font-size: 12px; color: #c0392b; margin: 8px 0 0; }

/* Sidebar */
.cd-sidebar { position: sticky; top: 0; }
.cd-sidebar-card {
  background: #fff; border: 1px solid #e4ece6;
  border-radius: 12px; padding: 16px;
  margin-bottom: 14px;
}
.cd-sidebar-card-head {
  font-size: 12px; font-weight: 700; color: #36433a;
  display: flex; align-items: center; margin-bottom: 12px;
}
.cd-photo-box {
  width: 100%; aspect-ratio: 1 / 1;
  border-radius: 10px; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  border: 1px solid #e4ece6;
}
.cd-chat-toggle {
  width: 100%; min-height: 38px; margin-top: 10px;
  border: 1px solid #54ae44; border-radius: 8px;
  background: #54ae44; color: #fff;
  font: 700 13px var(--dashboard-font); cursor: pointer;
}
.cd-chat-toggle:hover { background: #47973a; }
.cd-chat-panel {
  display: flex; flex: 1 1 auto; flex-direction: column;
  min-height: 110px; max-height: 260px; margin-top: 10px;
  border: 1px solid #e4ece6; border-radius: 10px;
  background: #fbfdfb; overflow: hidden;
}
.cd-chat-community-info {
  display: flex; align-items: center; gap: 9px;
  padding: 10px; border-bottom: 1px solid #e4ece6;
  background: #fff;
}
.cd-chat-community-image {
  width: 38px; height: 38px; flex: 0 0 38px;
  border: 1px solid #e4ece6; border-radius: 8px;
  object-fit: cover;
}
.cd-chat-community-initial {
  display: grid; place-items: center;
  color: #fff; background: #54ae44;
  font-size: 18px; font-weight: 800;
}
.cd-chat-community-copy { min-width: 0; }
.cd-chat-community-copy strong {
  display: block; overflow: hidden;
  color: #1e2a24; font-size: 12px; text-overflow: ellipsis; white-space: nowrap;
}
.cd-chat-community-copy > span {
  display: block; margin-top: 2px;
  color: #718078; font-size: 10px; text-transform: capitalize;
}
.cd-chat-community-copy p {
  display: -webkit-box; overflow: hidden; margin: 4px 0 0;
  color: #718078; font-size: 10px; line-height: 1.35;
  -webkit-box-orient: vertical; -webkit-line-clamp: 2;
}
.cd-chat-title {
  margin: 0; padding: 10px 12px;
  border-bottom: 1px solid #e4ece6;
  font-size: 13px; font-weight: 700; color: #1e2a24;
}
.cd-chat-state {
  margin: 0; padding: 14px 12px;
  color: #718078; font-size: 12px;
}
.cd-chat-error { color: #c0392b; }
.cd-chat-messages { overflow-y: auto; padding: 8px; }
.cd-chat-message {
  padding: 8px 10px; margin-bottom: 7px;
  border: 1px solid #e4ece6; border-radius: 8px;
  background: #fff;
}
.cd-chat-message:last-child { margin-bottom: 0; }
.cd-chat-message-meta {
  display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
  color: #36433a; font-size: 11px;
}
.cd-chat-message-meta time {
  color: #8a9a93; font-size: 10px; white-space: nowrap;
}
.cd-chat-message p {
  margin: 5px 0 0; color: #2c3730; font-size: 12px;
  overflow-wrap: anywhere; white-space: pre-wrap;
}
.cd-photo-initial {
  font-size: 64px; font-weight: 900;
  color: rgba(255,255,255,0.25);
  font-family: Georgia, serif; user-select: none;
}

.cd-save-primary {
  width: 100%; height: 40px; border: 0; border-radius: 8px;
  background: #54ae44; color: #fff;
  font: 700 13px var(--dashboard-font); cursor: pointer;
}
.cd-save-primary:hover:not(:disabled) { background: #47973a; }
.cd-save-primary:disabled { opacity: 0.6; cursor: not-allowed; }

@media (min-width: 761px) {
  .cd-page {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding-bottom: 24px;
    box-sizing: border-box;
  }
  .cd-page-title { flex: 0 0 auto; }
  .cd-single-card {
    width: 100%;
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
  }
  .cd-single-layout {
    flex: 1 1 auto;
    grid-template-columns: minmax(0, 1fr) 220px;
    min-height: 0;
    align-items: stretch;
  }
  .cd-page-editing .cd-posts-section { display: none; }
  .cd-fields-col {
    display: flex;
    flex-direction: column;
  }
  .cd-fields-col .cd-field-row {
    flex: 1 1 0;
    min-height: 0;
    align-items: center;
  }
}

@media (max-width: 760px) {
  .cd-page         { inset: 58px 0 0 55px; padding: 16px 14px 40px; }
  .cd-page-editing { overflow-y: auto; }
  .cd-single-layout { flex-direction: column; gap: 24px; }
  .cd-field-row    { flex-direction: column; gap: 12px; }
}

/* Community type tag — top-left of card cover, green */
.comm-type-tag {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 3px 10px;
  border-radius: 99px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.3px;
  text-transform: capitalize;
  background: #54ae44;
  color: #fff;
}

/* Members dropdown — inside Basic Details card */
.cd-members-dropdown {
  width: 140px !important;
  height: 40px !important;
  box-sizing: border-box !important;
  padding: 0 !important;
  position: relative !important;
  overflow: visible !important;
  border: 1.5px solid #dde6df !important;
  border-radius: 8px !important;
  margin-top: 0;
  background: #f6f9f7 !important;
}

.cd-members-toggle {
  width: 100% !important;
  height: 37px !important;
  min-height: 37px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  margin: 0 !important;
  padding: 0 10px !important;
  cursor: pointer;
  border-radius: 7px;
  box-sizing: border-box;
}
.cd-members-toggle:hover { background: rgba(0, 0, 0, 0.02) !important; box-shadow: none !important; }

.cd-members-toggle-left {
  display: flex; align-items: center; gap: 6px;
  font: 500 12px var(--dashboard-font); color: #2c3730;
}
.cd-members-count {
  background: #e5ece7; color: #526359;
  font-size: 10px; font-weight: 700;
  padding: 1px 6px; border-radius: 99px;
}

.cd-members-list {
  border-top: 1px solid #f0f4f1;
  padding: 8px 12px 12px;
  display: flex; flex-direction: column; gap: 2px;
}
.cd-member-row {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 8px; border-radius: 8px;
}
.cd-member-row:hover { background: #f6faf6; }
.cd-member-avatar {
  width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 11px; font-weight: 700; color: #fff;
}
.cd-member-name { font-size: 13px; color: #2c3730; font-weight: 500; }

/* Community card 3-dot menu */
.comm-card-dots {
  width: 28px !important; height: 28px !important;
  margin: 0 !important; padding: 0 !important;
  border: 1px solid #e4ece5 !important;
  border-radius: 6px !important;
  background: #fff !important;
  color: #6a7570 !important;
  font-size: 16px; line-height: 1;
  display: flex !important; align-items: center !important; justify-content: center !important;
  cursor: pointer; box-shadow: none !important;
}
.comm-card-dots:hover { background: #f4f8f4 !important; color: #2c3730 !important; box-shadow: none !important; }

.comm-card-menu {
  min-width: 140px;
  background: #fff;
  border: 1px solid #e4ece5;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(30,42,36,0.12);
  padding: 5px;
  overflow: hidden;
}
.comm-card-menu-item {
  width: 100% !important; height: 34px !important;
  margin: 0 !important; padding: 0 10px !important;
  display: flex !important; align-items: center !important; gap: 8px !important;
  border: 0 !important; border-radius: 7px !important;
  background: transparent !important;
  color: #36433a !important; font: 500 12px var(--dashboard-font) !important;
  cursor: pointer; text-align: left; box-shadow: none !important;
}
.comm-card-menu-item:hover { background: #f4f8f4 !important; box-shadow: none !important; }
.comm-card-menu-item.danger { color: #c0392b !important; }
.comm-card-menu-item.danger:hover { background: #fff1f0 !important; }

/* Detail page — Edit / Save top-right buttons */
.cd-edit-topbtn {
  height: 32px !important; padding: 0 14px !important;
  width: auto !important; margin: 0 !important;
  border: 1.5px solid #d0dcd2 !important; border-radius: 7px !important;
  background: #fff !important; color: #36433a !important;
  font: 600 12px var(--dashboard-font) !important;
  display: inline-flex !important; align-items: center !important; gap: 5px !important;
  cursor: pointer; box-shadow: none !important;
}
.cd-edit-topbtn:hover { border-color: #54ae44 !important; color: #3d8a30 !important; background: #f4faf5 !important; box-shadow: none !important; }

.cd-save-topbtn {
  height: 32px !important; padding: 0 16px !important;
  width: auto !important; margin: 0 !important;
  border: 0 !important; border-radius: 7px !important;
  background: #54ae44 !important; color: #fff !important;
  font: 700 12px var(--dashboard-font) !important;
  cursor: pointer; box-shadow: none !important;
}
.cd-save-topbtn:hover:not(:disabled) { background: #47973a !important; box-shadow: none !important; }
.cd-save-topbtn:disabled { opacity: 0.6 !important; cursor: not-allowed !important; }

/* Photo edit overlay */
.cd-photo-editable { cursor: pointer; position: relative; }
.cd-photo-edit-overlay {
  position: absolute; inset: 0;
  background: rgba(0,0,0,0.45);
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  gap: 6px; color: #fff; border-radius: 10px;
  opacity: 0; transition: opacity 180ms;
}
.cd-photo-editable:hover .cd-photo-edit-overlay { opacity: 1; }
.cd-photo-edit-overlay span { font-size: 12px; font-weight: 600; }

/* ════════════════════════════════════════════════════
   COMMUNITY DETAIL VIEW  (cdv-)
   Professional redesign with hero + tabs + chat panel
   ════════════════════════════════════════════════════ */

/* Page wrapper */
.cdv-page {
  position: fixed;
  inset: 68px 0 0 69px;
  display: flex;
  flex-direction: column;
  background: #f1f4f2;
  overflow: hidden;
}

/* Reset buttons inside cdv-page to avoid inheriting global button { width: 100%; margin-top: 13px; } */
.cdv-page button {
  width: auto;
  margin: 0;
  box-sizing: border-box;
}

/* ── TOP HEADER (Clean back button alone + title + actions) ── */
.cdv-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 28px 12px;
  background: #fff;
  border-bottom: 1px solid #e5ebe7;
  flex-shrink: 0;
}
.cdv-header-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cdv-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: 0;
  padding: 0;
  margin: 0;
  font: 600 13px var(--dashboard-font);
  color: #55655d;
  cursor: pointer;
  width: fit-content;
  transition: color 150ms;
}
.cdv-back-btn:hover {
  color: #388a2c;
}
.cdv-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.cdv-title {
  margin: 0;
  font-size: 24px;
  font-weight: 800;
  color: #17241b;
  letter-spacing: -0.3px;
}
.cdv-status-badge {
  font: 700 11px var(--dashboard-font);
  letter-spacing: 0.5px;
  text-transform: uppercase;
  padding: 3px 10px;
  border-radius: 99px;
  background: rgba(84,174,68,0.12);
  color: var(--s-color, #54ae44);
  border: 1px solid rgba(84,174,68,0.25);
}
.cdv-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.cdv-saved-badge {
  font: 600 12px var(--dashboard-font);
  color: #54ae44;
  background: #edfaeb;
  border: 1px solid #b6e8a9;
  padding: 4px 12px;
  border-radius: 99px;
}
.cdv-edit-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 16px;
  border: 1.5px solid #d0dcd2;
  border-radius: 8px;
  background: #fff;
  color: #36433a;
  font: 600 13px var(--dashboard-font);
  cursor: pointer;
  transition: all 150ms;
}
.cdv-edit-btn:hover {
  border-color: #54ae44;
  color: #3d8a30;
  background: #f4faf5;
}
.cdv-cancel-btn {
  height: 36px;
  padding: 0 16px;
  border: 1.5px solid #d0dcd2;
  border-radius: 8px;
  background: #fff;
  color: #36433a;
  font: 600 13px var(--dashboard-font);
  cursor: pointer;
  transition: all 150ms;
}
.cdv-cancel-btn:hover {
  border-color: #999;
}
.cdv-save-btn {
  height: 36px;
  padding: 0 20px;
  border: 0;
  border-radius: 8px;
  background: #54ae44;
  color: #fff;
  font: 700 13px var(--dashboard-font);
  cursor: pointer;
  transition: background 150ms;
}
.cdv-save-btn:hover:not(:disabled) {
  background: #47973a;
}
.cdv-save-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* ── BODY LAYOUT ── */
.cdv-body {
  display: flex;
  flex: 1;
  min-height: 0;
  gap: 0;
  background: #f4f6f4;
}

/* ── MAIN CONTENT ── */
.cdv-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ── TABS ── */
.cdv-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 12px 28px 0;
  background: #fff;
  border-bottom: 1px solid #e5ebe7;
  flex-shrink: 0;
}
.cdv-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 10px 18px;
  border: 0;
  border-radius: 8px 8px 0 0;
  background: none;
  color: #6a7570;
  font: 600 13px var(--dashboard-font);
  cursor: pointer;
  position: relative;
  bottom: -1px;
  border-bottom: 2px solid transparent;
  transition: all 150ms;
}
.cdv-tab:hover {
  color: #2c3730;
  background: #f4f8f4;
}
.cdv-tab-active {
  color: #54ae44 !important;
  border-bottom-color: #54ae44 !important;
  background: #fff !important;
}

/* ── DETAILS PANEL ── */
.cdv-details-panel {
  flex: 1;
  overflow-y: auto;
  padding: 28px;
}
.cdv-section-heading-group {
  margin-bottom: 22px;
}
.cdv-section-heading {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: #17241b;
}
.cdv-section-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #78897f;
}

/* The grid: identical size, height, width, and gap for every box */
.cdv-fields-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px 24px;
}
.cdv-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  position: relative;
}
.cdv-field-label {
  font-size: 11px;
  font-weight: 700;
  color: #78897f;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.cdv-field-value {
  font-size: 14px;
  font-weight: 500;
  color: #1e2a24;
  background: #f8faf8;
  border: 1.5px solid #dbe3dc;
  border-radius: 8px;
  padding: 0 16px;
  height: 48px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.comm-id-control { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.comm-id-label {
  font-size: 11px;
  font-weight: 700;
  color: #78897f;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.comm-id-value {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-width: 0;
  height: 48px;
  padding: 0 12px 0 16px;
  box-sizing: border-box;
  border: 1.5px solid #dbe3dc;
  border-radius: 8px;
  background: #f8faf8;
}
.comm-id-value code {
  color: #286d32;
  font: 700 14px ui-monospace, SFMono-Regular, Consolas, monospace;
  letter-spacing: 0.3px;
}
.comm-id-control.compact {
  align-self: flex-start;
  max-width: 100%;
}
.comm-id-control.compact .comm-id-value {
  width: auto;
  min-height: 26px;
  height: 26px;
  gap: 8px;
  padding: 0 6px 0 9px;
  border-color: #e2eee0;
  border-radius: 7px;
  background: #f5faf4;
}
.comm-id-control.compact .comm-id-value code { font-size: 10px; }
.comm-id-copy {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: auto;
  min-width: 24px;
  height: 24px;
  margin: 0;
  padding: 0 4px;
  border: 0;
  border-radius: 5px;
  color: #528452;
  background: transparent;
  font: 600 10px var(--dashboard-font);
  white-space: nowrap;
  cursor: pointer;
}
.comm-id-copy:hover { color: #286d32; background: #e9f4e7; box-shadow: none; }
.cdv-field-input {
  height: 48px;
  padding: 0 16px;
  box-sizing: border-box;
  border: 1.5px solid #54ae44;
  border-radius: 8px;
  font: 14px var(--dashboard-font);
  font-weight: 500;
  color: #1e2a24;
  background: #fff;
  outline: none;
  width: 100%;
  box-shadow: 0 0 0 3px rgba(84,174,68,0.12);
  transition: border-color 150ms;
}
.cdv-field-input:focus {
  border-color: #388a2c;
}

/* Members interactive toggle box in grid */
.cdv-member-toggle-box {
  height: 48px;
  box-sizing: border-box;
  background: #f8faf8;
  border: 1.5px solid #dbe3dc;
  border-radius: 8px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 150ms;
}
.cdv-member-toggle-box:hover {
  background: #f1f6f2;
  border-color: #54ae44;
}
.cdv-member-toggle-left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #1e2a24;
}
.cdv-member-pill-count {
  background: #e2ede4;
  color: #366d30;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 99px;
}
.cdv-member-dropdown-popover {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin-top: 6px;
  background: #fff;
  border: 1.5px solid #dbe3dc;
  border-radius: 8px;
  padding: 8px;
  box-shadow: 0 6px 18px rgba(0,0,0,0.08);
  max-height: 180px;
  overflow-y: auto;
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cdv-member-empty-text {
  font-size: 12px;
  color: #8a9a93;
  padding: 8px;
  text-align: center;
}
.cdv-member-dropdown-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 6px;
  transition: background 120ms;
}
.cdv-member-dropdown-row:hover {
  background: #f4f8f4;
}
.cdv-member-dropdown-avatar {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}
.cdv-member-dropdown-name {
  font-size: 13px;
  font-weight: 500;
  color: #1e2a24;
}
.cdv-field-textarea {
  height: auto; padding: 10px 14px; resize: vertical;
  line-height: 1.5; min-height: 80px;
}
.cdv-err { font-size: 12px; color: #ef4444; margin: 8px 0 0; }

/* Action buttons */
.cdv-action-row {
  display: flex; gap: 10px; margin-top: 20px;
  padding-top: 20px; border-top: 1px solid #f0f4f1;
}
.cdv-approve-btn {
  display: inline-flex; align-items: center; gap: 6px;
  height: 38px; padding: 0 18px;
  border: 0; border-radius: 8px;
  background: #54ae44; color: #fff;
  font: 700 13px var(--dashboard-font); cursor: pointer;
  transition: background 150ms;
}
.cdv-approve-btn:hover:not(:disabled) { background: #47973a; }
.cdv-approve-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.cdv-reject-btn {
  display: inline-flex; align-items: center; gap: 6px;
  height: 38px; padding: 0 18px;
  border: 1.5px solid #fca5a5; border-radius: 8px;
  background: #fff5f5; color: #ef4444;
  font: 700 13px var(--dashboard-font); cursor: pointer;
  transition: all 150ms;
}
.cdv-reject-btn:hover:not(:disabled) { background: #fee2e2; border-color: #ef4444; }
.cdv-reject-btn:disabled { opacity: 0.5; cursor: not-allowed; }

/* Posts section */
.cdv-posts-section {
  margin-top: 24px; padding-top: 24px;
  border-top: 1px solid #f0f4f1;
}
.cdv-section-title {
  font-size: 13px; font-weight: 700; color: #1e2a24;
  margin-bottom: 12px;
}
.cdv-post-row {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 12px 0; border-bottom: 1px solid #f4f7f5;
}
.cdv-post-row:last-child { border-bottom: 0; }
.cdv-post-avatar {
  width: 32px; height: 32px; border-radius: 50%; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  font: 700 11px var(--dashboard-font); color: #fff;
}
.cdv-post-body { flex: 1; min-width: 0; }
.cdv-post-author { font: 600 12px var(--dashboard-font); color: #1e2a24; display: block; }
.cdv-post-text { font: 13px/1.5 var(--dashboard-font); color: #6a7570; margin: 3px 0 0; }

/* ── CHAT PANEL ── */
.cdv-chat-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #f8faf8;
}

/* Chat Subbar */
.cdv-chat-subbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 28px;
  background: #fff;
  border-bottom: 1px solid #e5ebe7;
  flex-shrink: 0;
}
.cdv-chat-subbar-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
}
.cdv-chat-avatar-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #54ae44;
  color: #fff;
  font: 700 16px var(--dashboard-font);
  flex-shrink: 0;
}
.cdv-chat-subbar-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font: 700 16px var(--dashboard-font);
  color: #17241b;
}
.cdv-chat-live-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font: 700 11px var(--dashboard-font);
  color: #388a2c;
  background: #edfaeb;
  border: 1px solid #c2ebbc;
  padding: 2px 8px;
  border-radius: 99px;
  white-space: nowrap;
}
.cdv-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #54ae44;
  box-shadow: 0 0 0 2px rgba(84,174,68,0.3);
}
.cdv-chat-subbar-meta {
  font: 12px var(--dashboard-font);
  color: #78897f;
  margin-top: 2px;
}
.cdv-chat-refresh-btn {
  display: inline-flex !important;
  align-items: center;
  gap: 6px;
  width: auto !important;
  max-width: fit-content !important;
  height: 32px !important;
  padding: 0 14px !important;
  margin: 0 !important;
  border: 1.5px solid #d4ded6;
  border-radius: 8px;
  background: #fff;
  color: #4a5550;
  font: 600 12px var(--dashboard-font);
  cursor: pointer;
  flex-shrink: 0 !important;
  transition: all 150ms;
}
.cdv-chat-refresh-btn:hover {
  background: #f3f7f4;
  border-color: #54ae44;
  color: #388a2c;
}

/* Chat Messages Feed */
.cdv-chat-messages-area {
  flex: 1;
  overflow-y: auto;
  padding: 24px 28px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.cdv-chat-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
  color: #78897f;
  font: 14px var(--dashboard-font);
  padding: 48px 24px;
  flex: 1;
}
.cdv-chat-err {
  color: #dc2626;
}
.cdv-chat-spinner {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 3px solid #e2e8e4;
  border-top-color: #54ae44;
  animation: cdv-spin 0.7s linear infinite;
}
.cdv-retry-btn {
  padding: 6px 16px;
  border: 1.5px solid #d4ded6;
  border-radius: 8px;
  background: #fff;
  color: #17241b;
  font: 600 12px var(--dashboard-font);
  cursor: pointer;
}

/* Empty chat state */
.cdv-chat-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: auto;
  padding: 40px;
  text-align: center;
}
.cdv-chat-empty-bubble {
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background: #edfaeb;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
}
.cdv-chat-empty-state h3 {
  margin: 0;
  font: 700 18px var(--dashboard-font);
  color: #17241b;
}
.cdv-chat-empty-state p {
  margin: 6px 0 0;
  font: 13px var(--dashboard-font);
  color: #78897f;
  max-width: 320px;
}

/* Message Rows */
.cdv-chat-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  max-width: 75%;
}
.cdv-chat-row-mine {
  margin-left: auto;
  flex-direction: row;
  justify-content: flex-end;
}
.cdv-chat-msg-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font: 700 13px var(--dashboard-font);
  color: #fff;
}
.cdv-chat-avatar-admin {
  background: #2563eb !important;
}
.cdv-chat-msg-bubble-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cdv-chat-row-mine .cdv-chat-msg-bubble-wrap {
  align-items: flex-end;
}
.cdv-chat-msg-header {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cdv-chat-msg-name {
  font: 700 12px var(--dashboard-font);
  color: #1e2a24;
}
.cdv-admin-pill {
  font: 700 9px var(--dashboard-font);
  text-transform: uppercase;
  background: #dbeafe;
  color: #1d4ed8;
  padding: 1px 6px;
  border-radius: 99px;
  letter-spacing: 0.4px;
}
.cdv-chat-msg-time {
  font: 11px var(--dashboard-font);
  color: #94a39a;
}
.cdv-msg-del-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 0;
  background: transparent;
  color: #a0aca6;
  border-radius: 4px;
  cursor: pointer;
  opacity: 0;
  transition: all 120ms;
}
.cdv-chat-row:hover .cdv-msg-del-btn {
  opacity: 1;
}
.cdv-msg-del-btn:hover {
  background: #fee2e2;
  color: #dc2626;
}

/* Chat bubble */
.cdv-chat-msg-bubble {
  background: #fff;
  border: 1.5px solid #e1e8e2;
  border-radius: 14px;
  padding: 12px 16px;
  font: 14px/1.5 var(--dashboard-font);
  color: #1e2a24;
  box-shadow: 0 1px 4px rgba(0,0,0,0.03);
  word-break: break-word;
  white-space: pre-wrap;
}
.cdv-chat-bubble-mine {
  background: #54ae44;
  border-color: #54ae44;
  color: #fff;
  border-bottom-right-radius: 4px;
}

/* Chat Input Bar */
.cdv-chat-input-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 24px;
  background: #fff;
  border-top: 1px solid #e5ebe7;
  flex-shrink: 0;
  box-sizing: border-box;
}
.cdv-chat-input {
  flex: 1;
  height: 42px;
  padding: 0 16px;
  border: 1.5px solid #d4ded6;
  border-radius: 8px;
  background: #f8faf8;
  font: 14px var(--dashboard-font);
  color: #1e2a24;
  outline: none;
  box-sizing: border-box;
  transition: all 150ms;
}
.cdv-chat-input:focus {
  background: #fff;
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84,174,68,0.12);
}
.cdv-chat-send-btn {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: auto !important;
  min-width: 92px !important;
  max-width: fit-content !important;
  height: 42px !important;
  padding: 0 18px !important;
  margin: 0 !important;
  border: 0;
  border-radius: 8px;
  background: #54ae44;
  color: #fff;
  font: 700 13px var(--dashboard-font);
  cursor: pointer;
  flex-shrink: 0 !important;
  box-shadow: 0 1px 4px rgba(84,174,68,0.25);
  transition: all 150ms;
}
.cdv-chat-send-btn:hover:not(:disabled) {
  background: #47973a;
}
.cdv-chat-send-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  box-shadow: none;
}

/* ── MEMBERS PANEL ── */
.cdv-members-panel {
  flex: 1;
  overflow-y: auto;
  padding: 24px 28px;
  background: #f8faf8;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.cdv-members-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.cdv-members-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}
.cdv-members-headline {
  margin: 0;
  font: 800 18px var(--dashboard-font);
  color: #17241b;
}
.cdv-members-total-badge {
  background: #e2ede4;
  color: #366d30;
  font: 700 12px var(--dashboard-font);
  padding: 3px 10px;
  border-radius: 99px;
}
.cdv-members-search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  border: 1.5px solid #d4ded6;
  border-radius: 8px;
  padding: 0 12px;
  height: 40px;
  width: 320px;
  box-sizing: border-box;
  color: #78897f;
}
.cdv-members-search-box input {
  border: 0;
  outline: none;
  font: 13px var(--dashboard-font);
  color: #17241b;
  width: 100%;
  background: transparent;
}
.cdv-clear-search-btn {
  border: 0;
  background: none;
  font-size: 16px;
  color: #8a9a93;
  cursor: pointer;
  padding: 0 4px;
}

/* Members Grid */
.cdv-members-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.cdv-member-card {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  background: #fff;
  border: 1.5px solid #dbe3dc;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.03);
  position: relative;
  transition: transform 120ms, box-shadow 120ms;
}
.cdv-member-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.06);
  border-color: #cbd8cf;
}
.cdv-member-card-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font: 800 15px var(--dashboard-font);
  color: #fff;
}
.cdv-member-card-details {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.cdv-member-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.cdv-member-card-name {
  font: 700 14px var(--dashboard-font);
  color: #17241b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cdv-member-role-badge {
  font: 700 10px var(--dashboard-font);
  text-transform: uppercase;
  letter-spacing: 0.4px;
  padding: 2px 7px;
  border-radius: 99px;
  background: #f1f4f2;
  color: #617066;
  flex-shrink: 0;
}
.cdv-role-creator {
  background: #edfaeb;
  color: #388a2c;
  border: 1px solid #c2ebbc;
}
.cdv-member-card-user {
  font: 12px var(--dashboard-font);
  color: #78897f;
}
.cdv-member-card-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font: 12px var(--dashboard-font);
  color: #617066;
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cdv-member-card-meta svg {
  flex-shrink: 0;
  color: #8a9a93;
}
.cdv-member-card-meta span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cdv-member-remove-btn {
  align-self: flex-end;
  margin-top: 6px;
  border: 0;
  background: #fff;
  color: #dc2626;
  font: 600 11px var(--dashboard-font);
  padding: 4px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 120ms;
}
.cdv-member-remove-btn:hover {
  background: #fee2e2;
}

/* ── RIGHT SIDEBAR ── */
/* ── RIGHT SIDEBAR ── */
.cdv-sidebar {
  width: 320px;
  flex-shrink: 0;
  background: #f8faf8;
  border-left: 1px solid #e5ebe7;
  overflow-y: auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.cdv-sidebar-card {
  background: #fff;
  border: 1.5px solid #dbe3dc;
  border-radius: 12px;
  padding: 18px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.03);
}
.cdv-sidebar-photo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}
.cdv-sidebar-card-title {
  font: 700 13px var(--dashboard-font);
  color: #17241b;
  letter-spacing: 0.2px;
  margin: 0;
}
.cdv-photo-status-badge {
  font: 700 10px var(--dashboard-font);
  letter-spacing: 0.5px;
  text-transform: uppercase;
  padding: 3px 9px;
  border-radius: 99px;
  background: rgba(84,174,68,0.12);
  color: var(--s-color, #54ae44);
  border: 1px solid rgba(84,174,68,0.25);
}
.cdv-sidebar-photo {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid #e1e8e2;
  position: relative;
  background: #f2f6f3;
  cursor: default;
}
.cdv-sidebar-photo-editable {
  cursor: pointer;
}
.cdv-sidebar-photo-initial {
  font-size: 56px;
  font-weight: 900;
  color: rgba(84,174,68,0.35);
  font-family: Georgia, serif;
  user-select: none;
}
.cdv-sidebar-photo-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #fff;
  border-radius: 10px;
  opacity: 0;
  transition: opacity 180ms;
  font: 600 12px var(--dashboard-font);
}
.cdv-sidebar-photo-editable:hover .cdv-sidebar-photo-overlay {
  opacity: 1;
}

/* Big green View Chat button right under photo */
.cdv-view-chat-main-btn {
  margin-top: 14px;
  width: 100%;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 0;
  border-radius: 8px;
  background: #54ae44;
  color: #fff;
  font: 700 14px var(--dashboard-font);
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(84,174,68,0.25);
  transition: all 150ms;
}
.cdv-view-chat-main-btn:hover {
  background: #469639;
  transform: translateY(-1px);
}
.cdv-view-chat-main-btn:active {
  transform: translateY(0);
}

/* Quick stats */
.cdv-stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 10px;
}
.cdv-stat {
  background: #f8faf8;
  border: 1px solid #e5ebe7;
  border-radius: 8px;
  padding: 10px 12px;
  text-align: center;
}
.cdv-stat-wide {
  grid-column: 1 / -1;
}
.cdv-stat-val {
  font: 800 20px var(--dashboard-font);
  color: #1e2a24;
}
.cdv-stat-label {
  font: 11px var(--dashboard-font);
  color: #8a9a93;
  margin-top: 2px;
}

/* ── RESPONSIVE ── */
@media (max-width: 860px) {
  .cdv-page { inset: 58px 0 0 0; }
  .cdv-body { flex-direction: column; }
  .cdv-sidebar { width: 100%; border-left: 0; border-top: 1px solid #e8efea; }
  .cdv-fields-grid { grid-template-columns: 1fr; }
}

/* ══════════════════════════════════════════════
   EXACT CHAT DESIGN (Image 1 Match)
══════════════════════════════════════════════ */
.cdv-exact-chat-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #f2f5f2;
}

/* Green solid header banner */
.cdv-exact-chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 22px;
  background: #357a38;
  flex-shrink: 0;
  gap: 12px;
}
.cdv-exact-chat-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.cdv-exact-chat-header-avatar {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: #fff;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(255,255,255,0.3);
}
.cdv-exact-chat-header-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.cdv-exact-avatar-svg-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}
.cdv-exact-chat-header-titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.cdv-exact-chat-header-name {
  margin: 0;
  font: 700 17px var(--dashboard-font);
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cdv-exact-chat-header-sub {
  margin: 0;
  font: 13px var(--dashboard-font);
  color: rgba(255,255,255,0.75);
}
.cdv-exact-chat-header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.cdv-exact-chat-pill {
  font: 700 10px var(--dashboard-font);
  letter-spacing: 0.7px;
  text-transform: uppercase;
  color: #fff;
  background: rgba(255,255,255,0.18);
  border: 1.5px solid rgba(255,255,255,0.45);
  padding: 4px 12px;
  border-radius: 99px;
  white-space: nowrap;
}
.cdv-exact-chat-refresh-icon {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  width: 32px !important;
  height: 32px !important;
  min-width: unset !important;
  max-width: unset !important;
  border: 1.5px solid rgba(255,255,255,0.4) !important;
  border-radius: 50% !important;
  background: rgba(255,255,255,0.15) !important;
  color: #fff !important;
  cursor: pointer;
  padding: 0 !important;
  margin: 0 !important;
  transition: background 150ms;
  flex-shrink: 0 !important;
}
.cdv-exact-chat-refresh-icon:hover {
  background: rgba(255,255,255,0.28) !important;
}

/* Chat feed area */
.cdv-exact-chat-feed {
  flex: 1;
  overflow-y: auto;
  padding: 20px 22px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #f2f5f2;
}

/* CONVERSATION divider */
.cdv-exact-chat-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}
.cdv-exact-divider-line {
  flex: 1;
  height: 1px;
  background: #d2dbd4;
}
.cdv-exact-divider-pill {
  font: 700 10px var(--dashboard-font);
  letter-spacing: 0.8px;
  color: #6b8571;
  background: #e5ede8;
  border: 1px solid #c9d9cd;
  padding: 3px 12px;
  border-radius: 99px;
  white-space: nowrap;
}

/* Message card (bubble style from Image 1) */
.cdv-exact-msg-card {
  background: #fff;
  border-radius: 18px;
  padding: 13px 18px 10px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.05);
  max-width: 72%;
  align-self: flex-start;
  word-break: break-word;
  position: relative;
}
.cdv-exact-msg-text {
  font: 14px/1.55 var(--dashboard-font);
  color: #1e2a24;
  margin-bottom: 8px;
  white-space: pre-wrap;
}
.cdv-exact-msg-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cdv-exact-msg-author {
  font: 700 12px var(--dashboard-font);
  color: #2e6930;
}
.cdv-exact-msg-time {
  font: 11px var(--dashboard-font);
  color: #94a39a;
}
.cdv-exact-msg-del-btn {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  width: 22px !important;
  height: 22px !important;
  min-width: unset !important;
  max-width: unset !important;
  border: 0 !important;
  background: transparent !important;
  color: #b0bdb6 !important;
  border-radius: 4px !important;
  cursor: pointer;
  padding: 0 !important;
  margin: 0 0 0 auto !important;
  opacity: 0;
  transition: all 120ms;
}
.cdv-exact-msg-card:hover .cdv-exact-msg-del-btn {
  opacity: 1;
}
.cdv-exact-msg-del-btn:hover {
  background: #fee2e2 !important;
  color: #dc2626 !important;
}

/* Chat footer / input bar */
.cdv-exact-chat-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: #fff;
  border-top: 1px solid #e3ebe5;
  flex-shrink: 0;
  box-sizing: border-box;
}
.cdv-exact-input-wrap {
  flex: 1;
  min-width: 0;
}
.cdv-exact-input-pill {
  width: 100%;
  height: 40px;
  padding: 0 18px;
  border: 1.5px solid #d5dfd7;
  border-radius: 99px;
  background: #f2f5f2;
  font: 14px var(--dashboard-font);
  color: #1e2a24;
  outline: none;
  box-sizing: border-box;
  transition: all 150ms;
}
.cdv-exact-input-pill:focus {
  background: #fff;
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84,174,68,0.12);
}
.cdv-exact-input-pill::placeholder {
  color: #9bab9f;
}

/* Circular send button — compact size */
.cdv-exact-send-btn {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  width: 38px !important;
  height: 38px !important;
  min-width: unset !important;
  max-width: unset !important;
  padding: 0 !important;
  margin: 0 !important;
  border: 0;
  border-radius: 50% !important;
  background: #88c27a !important;
  color: #fff !important;
  cursor: pointer;
  flex-shrink: 0 !important;
  transition: background 150ms, transform 100ms;
  box-shadow: 0 2px 6px rgba(84,174,68,0.28);
}
.cdv-exact-send-btn svg {
  width: 17px !important;
  height: 17px !important;
}
.cdv-exact-send-btn:hover:not(:disabled) {
  background: #54ae44 !important;
  transform: scale(1.06);
}
.cdv-exact-send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
}

/* ══════════════════════════════════════════════
   EXACT MEMBERS DESIGN (Image 2 Match)
══════════════════════════════════════════════ */
.cdv-exact-members-container {
  flex: 1;
  overflow-y: auto;
  padding: 0 0 32px;
  background: #f2f5f2;
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* Topbar — back + titles */
.cdv-exact-mem-topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 16px 10px;
  background: #f2f5f2;
}
.cdv-exact-mem-back-btn {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  width: 36px !important;
  height: 36px !important;
  min-width: unset !important;
  max-width: unset !important;
  padding: 0 !important;
  margin: 0 !important;
  border: 1.5px solid #c8d6ca !important;
  border-radius: 50% !important;
  background: #fff !important;
  color: #2e6930 !important;
  cursor: pointer;
  flex-shrink: 0 !important;
  transition: all 150ms;
}
.cdv-exact-mem-back-btn:hover {
  background: #edfaeb !important;
  border-color: #54ae44 !important;
}
.cdv-exact-mem-title-block {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.cdv-exact-mem-pretitle {
  font: 700 10px var(--dashboard-font);
  letter-spacing: 0.9px;
  text-transform: uppercase;
  color: #54ae44;
}
.cdv-exact-mem-maintitle {
  margin: 0;
  font: 800 22px var(--dashboard-font);
  color: #17241b;
}

/* Green hero card */
.cdv-exact-hero-card {
  margin: 0 16px 18px;
  background: linear-gradient(145deg, #2e7d32, #388e3c);
  border-radius: 22px;
  padding: 18px 18px;
  overflow: hidden;
  position: relative;
  color: #fff;
  box-shadow: 0 6px 24px rgba(46,125,50,0.28);
}
.cdv-exact-hero-glow {
  position: absolute;
  top: -20px;
  right: -20px;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: rgba(255,255,255,0.07);
  pointer-events: none;
}
.cdv-exact-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.cdv-exact-hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: 700 10px var(--dashboard-font);
  letter-spacing: 0.7px;
  text-transform: uppercase;
  color: rgba(255,255,255,0.9);
  background: rgba(255,255,255,0.15);
  border: 1px solid rgba(255,255,255,0.3);
  padding: 4px 12px 4px 10px;
  border-radius: 99px;
}
.cdv-exact-hero-badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #a5d6a7;
  display: inline-block;
}
.cdv-exact-hero-logo-badge {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: rgba(255,255,255,0.2);
  border: 1.5px solid rgba(255,255,255,0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  font: 800 15px var(--dashboard-font);
  color: #fff;
}

.cdv-exact-hero-center {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 14px;
}
.cdv-exact-hero-avatar-box {
  width: 54px;
  height: 54px;
  border-radius: 14px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15);
}
.cdv-exact-hero-avatar-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.cdv-exact-hero-info {
  min-width: 0;
}
.cdv-exact-hero-name {
  margin: 0 0 4px;
  font: 700 18px var(--dashboard-font);
  color: #fff;
  text-transform: capitalize;
}
.cdv-exact-hero-desc {
  margin: 0;
  font: 13px var(--dashboard-font);
  color: rgba(255,255,255,0.72);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Hero footer strip — sits flush at bottom of card */
.cdv-exact-hero-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  border-top: 1px solid rgba(255,255,255,0.18);
  margin-top: 6px;
}
.cdv-exact-hero-count {
  display: flex;
  align-items: center;
  gap: 7px;
  font: 600 13px var(--dashboard-font);
  color: rgba(255,255,255,0.85);
}
.cdv-exact-hero-details-link {
  display: inline-flex !important;
  align-items: center;
  border: 0 !important;
  background: transparent !important;
  color: rgba(255,255,255,0.85) !important;
  font: 600 13px var(--dashboard-font) !important;
  cursor: pointer;
  padding: 0 !important;
  margin: 0 !important;
  text-decoration: underline;
  text-underline-offset: 2px;
  width: auto !important;
  min-width: unset !important;
  transition: color 120ms;
}
.cdv-exact-hero-details-link:hover {
  color: #fff !important;
}

/* White "People" card */
.cdv-exact-people-card {
  margin: 0 16px;
  background: #fff;
  border-radius: 22px;
  padding: 22px 22px 8px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.05);
  display: flex;
  flex-direction: column;
  gap: 0;
}

.cdv-exact-people-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}
.cdv-exact-people-title {
  margin: 0 0 2px;
  font: 800 19px var(--dashboard-font);
  color: #17241b;
}
.cdv-exact-people-subtitle {
  margin: 0;
  font: 13px var(--dashboard-font);
  color: #78897f;
}
.cdv-exact-people-count-pill {
  background: #357a38;
  color: #fff;
  font: 700 13px var(--dashboard-font);
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}

/* Search inside people card */
.cdv-exact-search-input-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f4f6f4;
  border: 1.5px solid #dde6df;
  border-radius: 10px;
  padding: 0 12px;
  height: 38px;
  margin: 14px 0 10px;
  color: #78897f;
}
.cdv-exact-search-input-wrap input {
  border: 0;
  outline: none;
  font: 13px var(--dashboard-font);
  color: #17241b;
  width: 100%;
  background: transparent;
}

/* People list rows */
.cdv-exact-people-list {
  display: flex;
  flex-direction: column;
  margin-top: 4px;
}
.cdv-exact-people-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid #eff3f0;
  position: relative;
}
.cdv-exact-people-row:last-child {
  border-bottom: 0;
  padding-bottom: 4px;
}
.cdv-exact-people-avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #e2ede4;
  color: #2e6930;
  font: 800 16px var(--dashboard-font);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.cdv-exact-people-details {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.cdv-exact-people-name {
  font: 700 14px var(--dashboard-font);
  color: #17241b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cdv-exact-people-role-text {
  font: 12px var(--dashboard-font);
  color: #78897f;
}
.cdv-exact-role-admin-text {
  color: #357a38;
  font-weight: 600;
}
.cdv-exact-people-action {
  flex-shrink: 0;
}
.cdv-exact-creator-pill {
  font: 700 10px var(--dashboard-font);
  letter-spacing: 0.5px;
  text-transform: uppercase;
  color: #2e6930;
  background: #e2ede4;
  border: 1px solid #bdd8c0;
  padding: 3px 10px;
  border-radius: 99px;
  white-space: nowrap;
}
.cdv-exact-remove-action-btn {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  border: 1.5px solid #e0e6e2 !important;
  border-radius: 8px !important;
  background: #fff !important;
  color: #617066 !important;
  font: 600 12px var(--dashboard-font) !important;
  cursor: pointer;
  padding: 4px 12px !important;
  margin: 0 !important;
  width: auto !important;
  min-width: unset !important;
  max-width: unset !important;
  transition: all 150ms;
}
.cdv-exact-remove-action-btn:hover {
  background: #fee2e2 !important;
  border-color: #fca5a5 !important;
  color: #dc2626 !important;
}
`

function CommunityInfileStyles() {
  return <style dangerouslySetInnerHTML={{ __html: COMMUNITY_INFILE_CSS }} />
}

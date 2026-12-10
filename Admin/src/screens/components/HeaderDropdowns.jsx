import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../config/supabase'
import Icon from './Icon'

const DROPDOWNS_CSS = `
/* ── Profile Dropdown ── */
.profile-dropdown-wrap { position: relative; }

.profile-dropdown-trigger {
  display: flex; align-items: center; gap: 10px;
  padding: 5px 12px 5px 6px;
  border: none; border-radius: 50px;
  background: #f0faf0; cursor: pointer;
  transition: background 0.18s;
  width: auto; height: auto; margin: 0;
  box-shadow: none;
}
.profile-dropdown-trigger:hover,
.profile-dropdown-trigger.open { background: #e2f5e2; box-shadow: none; }

/* Green square avatar with initial */
.pd-avatar {
  width: 38px; height: 38px; flex-shrink: 0;
  border-radius: 10px;
  background: #54ae44;
  display: grid; place-items: center;
  color: #fff; font-size: 15px; font-weight: 800;
  font-family: var(--dashboard-font);
  letter-spacing: 0;
}

.pd-info {
  min-width: 72px; max-width: 140px;
  display: flex; flex-direction: column;
  line-height: 1.25; text-align: left;
}
.pd-info strong { font-size: 13px; font-weight: 700; color: #1e2a24; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pd-info small  { font-size: 10px; color: #8a9a93; }

.pd-chevron {
  display: flex; align-items: center;
  color: #6b7280; margin-left: 2px; flex-shrink: 0;
}

/* Dropdown menu */
.profile-dropdown-menu {
  position: absolute; top: 46px; right: 0;
  width: 160px; padding: 5px;
  border: 1px solid #e8ede9; border-radius: 12px;
  background: #fff;
  box-shadow: 0 8px 28px rgba(40,56,44,0.12);
  overflow: visible; z-index: 100;
  animation: dropIn 160ms ease-out both;
}
@keyframes dropIn {
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: translateY(0); }
}

.pd-menu-item {
  width: 100%; height: 34px;
  display: flex; align-items: center; gap: 8px;
  padding: 0 10px; border-radius: 7px;
  border: none; background: transparent;
  color: #4a5850; font-size: 12px; font-weight: 500;
  cursor: pointer; text-align: left;
  margin: 0; transition: background 0.14s;
}
.pd-menu-item:hover { background: #f4faf4; color: #54ae44; box-shadow: none; }

.pd-menu-icon {
  width: 15px; height: 15px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; color: inherit;
}
.pd-menu-icon svg { width: 15px; height: 15px; }

.pd-menu-divider { height: 1px; margin: 4px 0; background: #edf2ee; }

.pd-menu-logout { color: #4a5850; }
.pd-menu-logout:hover { color: #e74c3c; background: #fff5f5; }

/* ── Notification Dropdown ── */
.notification-dropdown-wrap { position: relative; }

.notification-dropdown-wrap .header-icon {
  position: relative !important;
  width: 38px !important;
  height: 38px !important;
  min-width: 38px !important;
  min-height: 38px !important;
  max-width: 38px !important;
  max-height: 38px !important;
  flex: 0 0 38px !important;
  aspect-ratio: 1 / 1 !important;
  margin: 0 !important;
  padding: 0 !important;
  border-radius: 8px !important;
  border: 1px solid #d5ebd3 !important;
  background: #f4faf3 !important;
  color: #2e6924 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  transition: all 0.18s ease !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03) !important;
  box-sizing: border-box !important;
}

.notification-dropdown-wrap .header-icon:hover,
.notification-dropdown-wrap .header-icon.is-open {
  background: #54ae44 !important;
  border-color: #54ae44 !important;
  color: #ffffff !important;
  box-shadow: 0 3px 10px rgba(84, 174, 68, 0.35) !important;
}

.notification-dropdown-wrap .header-icon svg,
.notification-dropdown-wrap .header-icon .ui-icon {
  width: 18px !important;
  height: 18px !important;
  min-width: 18px !important;
  min-height: 18px !important;
  max-width: 18px !important;
  max-height: 18px !important;
  display: block !important;
  stroke: currentColor !important;
  stroke-width: 1.8 !important;
  fill: none !important;
  flex-shrink: 0 !important;
  transition: transform 0.18s ease, stroke 0.18s ease !important;
}

.notification-dropdown-wrap .header-icon:hover svg,
.notification-dropdown-wrap .header-icon.is-open svg {
  transform: rotate(12deg) scale(1.08) !important;
  stroke: #ffffff !important;
}

.top-nav-notif-dot {
  position: absolute !important;
  top: 7px !important;
  right: 7px !important;
  width: 7px !important;
  height: 7px !important;
  border-radius: 50% !important;
  background: #ff5252 !important;
  border: 1.5px solid #ffffff !important;
  box-shadow: 0 0 0 1px rgba(255, 82, 82, 0.25) !important;
  pointer-events: none !important;
  transition: border-color 0.18s ease !important;
}
.notification-dropdown-wrap .header-icon:hover .top-nav-notif-dot,
.notification-dropdown-wrap .header-icon.is-open .top-nav-notif-dot {
  border-color: #54ae44 !important;
}

.nd-menu {
  position: absolute; top: calc(100% + 8px); right: 0;
  width: 320px; background: #fff;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid #edf0f1;
  overflow: hidden; z-index: 1100;
  animation: ndDropIn 0.16s ease-out;
  display: flex; flex-direction: column;
}
@keyframes ndDropIn {
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: translateY(0); }
}
.nd-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px;
  background: #f8faf8;
  border-bottom: 1px solid #edf2ee;
}
.nd-header-title-row {
  display: flex; align-items: center; gap: 8px;
}
.nd-header h3 { margin: 0; font-size: 14px; font-weight: 700; color: #1e2a24; }
.nd-badge {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 10px;
  background: #eaf7e7;
  color: #2e6924;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}
.nd-mark-read {
  border: none; background: transparent;
  color: #54ae44; font-size: 11px; font-weight: 600;
  cursor: pointer; padding: 2px 4px;
}
.nd-mark-read:hover { text-decoration: underline; color: #2e6924; }
.nd-body {
  display: flex; flex-direction: column;
  max-height: 280px; overflow-y: auto;
  padding: 4px 0;
}
.nd-item {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 10px 16px;
  border-bottom: 1px solid #f4f7f5;
  transition: background 0.14s ease;
  cursor: pointer;
  text-decoration: none;
}
.nd-item:hover { background: #f9fbf9; }
.nd-item.unread { background: #fdfefe; }
.nd-item-dot {
  width: 7px; height: 7px; border-radius: 50%;
  background: #54ae44; margin-top: 5px; flex-shrink: 0;
}
.nd-item-dot.read { background: #d0dad3; }
.nd-item-content { flex: 1; min-width: 0; text-align: left; }
.nd-item-content strong { display: block; font-size: 12.5px; font-weight: 600; color: #1f2937; line-height: 1.3; }
.nd-item-content p { margin: 2px 0 4px; font-size: 11.5px; color: #6b7280; line-height: 1.35; }
.nd-item-content small { font-size: 10px; color: #9ca3af; font-weight: 500; }
.nd-footer {
  padding: 8px 16px; background: #fafcfa;
  border-top: 1px solid #edf2ee; text-align: center;
}
.nd-footer-link {
  border: none; background: transparent;
  color: #2e6924; font-size: 12px; font-weight: 600;
  cursor: pointer; padding: 4px 8px;
}
.nd-footer-link:hover { text-decoration: underline; color: #54ae44; }
`

export function ProfileDropdown({ onLogout }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const profileUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('adminUser') || 'null')
    } catch {
      return null
    }
  })()

  const profileName = profileUser?.name || profileUser?.username || 'Admin'
  const profileRole = profileUser?.role === 'admin' ? 'Super Admin' : (profileUser?.role || 'Super Admin')

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div className="profile-dropdown-wrap" ref={ref}>
      <style dangerouslySetInnerHTML={{ __html: DROPDOWNS_CSS }} />
      <button
        className={`profile-dropdown-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-haspopup="true"
        aria-expanded={open}
        type="button"
      >
        <span className="pd-avatar">
          {profileName.slice(0, 1).toUpperCase()}
        </span>
        <span className="pd-info">
          <strong>{profileName}</strong>
          <small>{profileRole}</small>
        </span>
        <span className={`pd-chevron ${open ? 'up' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
            {open ? <path d="M18 15l-6-6-6 6"/> : <path d="M6 9l6 6 6-6"/>}
          </svg>
        </span>
      </button>

      {open && (
        <div className="profile-dropdown-menu" role="menu">
          <button className="pd-menu-item" role="menuitem" onClick={() => setOpen(false)}>
            <span className="pd-menu-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </span>
            Profile
          </button>
          <div className="pd-menu-divider" />
          <button className="pd-menu-item pd-menu-logout" role="menuitem" onClick={() => { setOpen(false); onLogout() }}>
            <span className="pd-menu-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </span>
            Logout
          </button>
        </div>
      )}
    </div>
  )
}

function formatNotificationTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins} min${diffMins === 1 ? '' : 's'} ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function NotificationDropdown({ onNavigateNotifications }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [readIds, setReadIds] = useState(() => new Set())
  const ref = useRef(null)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('id, title, message, type, created_at, sent_at')
        .order('created_at', { ascending: false })
        .limit(10)
      if (!error && Array.isArray(data)) {
        setItems(data)
      }
    } catch {
      // Keep existing items if fetch fails
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const unreadCount = items.filter((n) => !readIds.has(n.id)).length
  const markAllRead = () => {
    setReadIds(new Set(items.map((n) => n.id)))
  }

  return (
    <div className="notification-dropdown-wrap" ref={ref}>
      <style dangerouslySetInnerHTML={{ __html: DROPDOWNS_CSS }} />
      <button
        className={`header-icon ${open ? 'is-open' : ''}`}
        aria-label="Notifications"
        type="button"
        title="Admin Notifications"
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) fetchNotifications()
        }}
      >
        <Icon name="bell" />
        {unreadCount > 0 && <span className="top-nav-notif-dot" />}
      </button>

      {open && (
        <div className="nd-menu" role="menu">
          <div className="nd-header">
            <div className="nd-header-title-row">
              <h3>Notifications</h3>
              {unreadCount > 0 && <span className="nd-badge">{unreadCount} New</span>}
            </div>
            <button
              type="button"
              className="nd-mark-read"
              onClick={markAllRead}
            >
              Mark all as read
            </button>
          </div>
          <div className="nd-body">
            {loading && items.length === 0 && (
              <div className="nd-item">
                <div className="nd-item-content">
                  <p>Loading notifications...</p>
                </div>
              </div>
            )}
            {!loading && items.length === 0 && (
              <div className="nd-item">
                <div className="nd-item-content">
                  <p>No notifications found.</p>
                </div>
              </div>
            )}
            {items.map((n) => {
              const isRead = readIds.has(n.id)
              return (
                <div
                  key={n.id}
                  className={`nd-item${isRead ? '' : ' unread'}`}
                  onClick={() => setReadIds((prev) => new Set(prev).add(n.id))}
                >
                  <span className={`nd-item-dot${isRead ? ' read' : ''}`} />
                  <div className="nd-item-content">
                    <strong>{n.title || 'Notification'}</strong>
                    <p>{n.message || ''}</p>
                    <small>{formatNotificationTime(n.created_at || n.sent_at)}</small>
                  </div>
                </div>
              )
            })}
          </div>
          {onNavigateNotifications && (
            <div className="nd-footer">
              <button
                type="button"
                className="nd-footer-link"
                onClick={() => {
                  setOpen(false)
                  onNavigateNotifications()
                }}
              >
                View all in Notifications &rarr;
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

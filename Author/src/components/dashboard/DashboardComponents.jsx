import { useEffect, useRef, useState } from 'react'
import Icon from '../common/Icon'

export function ProfileMenu({ author, onLogout, onNavigate }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const authorName = author?.name || 'Author'
  const initials = authorName.slice(0, 1).toUpperCase()
  return (
    <div className="ad-profile-wrap" ref={ref}>
      <button className="ad-profile-btn" onClick={() => setOpen(o => !o)} type="button" aria-haspopup="true" aria-expanded={open}>
        <span className="ad-avatar">{initials}</span>
        <span className="ad-profile-info">
          <strong>{authorName}</strong>
          <small>{author?.penName || author?.genre || 'Author'}</small>
        </span>
        <span className="portal-top-nav-chevron" aria-hidden="true">
          <svg viewBox="0 0 24 24"><polyline points={open ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} /></svg>
        </span>
      </button>
      {open && (
        <div className="ad-profile-menu">
          <button className="ad-menu-item" onClick={() => { setOpen(false); onNavigate('Profile') }}><Icon name="profile" /> Profile</button>
          <div className="ad-menu-divider" />
          <button className="ad-menu-item ad-menu-logout" onClick={() => { setOpen(false); onLogout() }}><Icon name="logout" /> Logout</button>
        </div>
      )}
    </div>
  )
}

/* ── Shared stat card ── */
export function StatCard({ title, value, sub, tone, icon }) {
  return (
    <div className="ad-stat">
      <div className="ad-stat-icon" data-tone={tone}><Icon name={icon} /></div>
      <p className="ad-stat-title">{title}</p>
      <strong className="ad-stat-value">{value}</strong>
      {sub && <small className="ad-stat-sub">{sub}</small>}
    </div>
  )
}

/* ══════════════════════════════════════════
   PAGES
══════════════════════════════════════════ */

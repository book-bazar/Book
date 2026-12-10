import { useEffect, useRef, useState } from 'react'

import Icon from '../common/Icon'

function ProfileMenu({ vendor, onLogout, onNavigate }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const storeName = vendor?.storeName || 'My Store'
  const initials = storeName.slice(0, 1).toUpperCase()
  return (
    <div className="vd-profile-wrap" ref={ref}>
      <button className="vd-profile-btn" onClick={() => setOpen(o => !o)} type="button" aria-haspopup="true" aria-expanded={open}>
        <span className="vd-avatar">{initials}</span>
        <span className="vd-profile-info">
          <strong>{storeName}</strong>
          <small>{vendor?.ownerName || 'Vendor'}</small>
        </span>
        <span className="portal-top-nav-chevron" aria-hidden="true">
          <svg viewBox="0 0 24 24"><polyline points={open ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} /></svg>
        </span>
      </button>
      {open && (
        <div className="vd-profile-menu">
          <button className="vd-menu-item" onClick={() => { setOpen(false); onNavigate('Profile') }}>
            <Icon name="profile" /> Profile
          </button>
          <div className="vd-menu-divider" />
          <button className="vd-menu-item vd-menu-logout" onClick={() => { setOpen(false); onLogout() }}>
            <Icon name="logout" /> Logout
          </button>
        </div>
      )}
    </div>
  )
}

export default ProfileMenu

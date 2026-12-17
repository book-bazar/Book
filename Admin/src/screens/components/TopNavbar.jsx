import { useEffect, useRef, useState } from 'react'
import bookBazarLogoSvg from '../../assets/BookBazar logo.svg'
import Icon from './Icon'
import { NotificationDropdown } from './HeaderDropdowns'

const TOP_NAVBAR_CSS = `
:root {
  --top-nav-height: 64px;
}

@media (max-width: 1023px) {
  :root {
    --top-nav-height: 62px;
  }
}

@media (max-width: 768px) {
  :root {
    --top-nav-height: 56px;
  }
}

/* Full Width Top Nav Header */
.top-nav-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  width: 100%;
  height: var(--top-nav-height, 64px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: #ffffff;
  border-bottom: 1px solid #e2ebe0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 2px 8px rgba(84, 174, 68, 0.04);
  box-sizing: border-box;
  border-radius: 0 !important;
}

.top-nav-bar-inner,
.top-nav-pill {
  width: 100% !important;
  max-width: 100% !important;
  height: 100% !important;
  background: transparent !important;
  border-radius: 0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 0 !important;
  margin: 0 !important;
  box-shadow: none !important;
  border: none !important;
  gap: 16px !important;
  box-sizing: border-box !important;
}

.top-nav-brand-left-wrap {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
}

.top-nav-menu-btn {
  width: 38px;
  height: 38px;
  border-radius: 8px;
  border: 1px solid #d5ebd3;
  background: #f4faf3;
  color: #2e6924;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
  transition: all 0.18s ease;
}
.top-nav-menu-btn:hover {
  background: #eaf6ea;
  border-color: #54ae44;
  color: #1a4d16;
}

/* Left Brand Section */
.top-nav-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  flex-shrink: 0;
  user-select: none;
  text-decoration: none;
}
.top-nav-brand:hover .top-nav-logo-badge {
  transform: scale(1.04);
  border-color: #54ae44;
  box-shadow: 0 3px 10px rgba(84, 174, 68, 0.22);
}
.top-nav-logo-badge {
  width: 40px !important;
  height: 40px !important;
  min-width: 40px !important;
  min-height: 40px !important;
  max-width: 40px !important;
  max-height: 40px !important;
  flex: 0 0 40px !important;
  aspect-ratio: 1 / 1 !important;
  border-radius: 10px;
  background: #ffffff;
  border: 1.5px solid #d5ebd3;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 5px;
  box-sizing: border-box;
  box-shadow: 0 2px 6px rgba(84, 174, 68, 0.1);
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}
.top-nav-logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}
.top-nav-brand-info {
  display: flex;
  align-items: center;
  gap: 8px;
}
.top-nav-brand-title {
  color: #54ae44;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.4px;
  line-height: 1;
}
.top-nav-brand-badge {
  background: #eaf6ea;
  color: #2e6924;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.6px;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid #cce5c9;
  line-height: 1;
}

/* Right Section */
.top-nav-right {
  display: flex !important;
  align-items: center !important;
  gap: 10px !important;
  flex-shrink: 0 !important;
}
.top-nav-theme-btn {
  width: 38px !important;
  height: 38px !important;
  min-width: 38px !important;
  padding: 0 !important;
  border-radius: 8px !important;
  border: 1px solid #d5ebd3 !important;
  background: #f4faf3 !important;
  color: #2e6924 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  transition: all 0.18s ease !important;
}
.top-nav-theme-btn:hover {
  background: #54ae44 !important;
  border-color: #54ae44 !important;
  color: #ffffff !important;
}
.top-nav-notification-wrap {
  display: flex !important;
  align-items: center !important;
  flex-shrink: 0 !important;
}
.top-nav-notification-wrap .header-icon {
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
  position: relative !important;
}
.top-nav-notification-wrap .header-icon:hover,
.top-nav-notification-wrap .header-icon.is-open {
  background: #54ae44 !important;
  border-color: #54ae44 !important;
  color: #ffffff !important;
  box-shadow: 0 3px 10px rgba(84, 174, 68, 0.35) !important;
}
.top-nav-notification-wrap .header-icon svg,
.top-nav-notification-wrap .header-icon .ui-icon {
  width: 18px !important;
  height: 18px !important;
  display: block !important;
  stroke: currentColor !important;
  stroke-width: 1.8 !important;
  fill: none !important;
  flex-shrink: 0 !important;
}

/* Profile Pill */
.top-nav-profile-container {
  position: relative;
}
.top-nav-profile-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 12px 0 6px;
  border-radius: 8px;
  border: 1px solid #d5ebd3;
  background: #f4faf3;
  cursor: pointer;
  transition: all 0.18s ease;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}
.top-nav-profile-pill:hover,
.top-nav-profile-pill.is-open {
  background: #eaf6ea;
  border-color: #54ae44;
}
.top-nav-profile-avatar {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  background: #54ae44;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.top-nav-user-name {
  color: #1a2e16;
  font-size: 13px;
  font-weight: 600;
  max-width: 150px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.top-nav-chevron {
  color: #68746b;
  display: inline-flex;
  align-items: center;
  transition: transform 0.2s ease;
}
.top-nav-profile-pill.is-open .top-nav-chevron {
  transform: rotate(180deg);
}

/* Profile Dropdown */
.top-nav-profile-dropdown {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  width: 230px;
  background: #ffffff;
  border: 1px solid #e2ebe0;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(26, 46, 22, 0.12);
  padding: 6px;
  z-index: 1050;
}
.top-nav-profile-menu-header {
  padding: 10px 12px 12px;
  border-bottom: 1px solid #eef3ed;
  margin-bottom: 6px;
}
.top-nav-profile-menu-header strong {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: #1a2e16;
}
.top-nav-profile-menu-header small {
  display: block;
  font-size: 12px;
  color: #68746b;
  margin-top: 2px;
  word-break: break-all;
}
.top-nav-profile-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: #324634;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s ease, color 0.15s ease;
}
.top-nav-profile-menu-item:hover {
  background: #f2f9f0;
  color: #2e6924;
}
.top-nav-profile-menu-item.logout {
  color: #c0392b;
}
.top-nav-profile-menu-item.logout:hover {
  background: #fdf2f2;
  color: #a93226;
}
.top-nav-profile-menu-item svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.top-nav-profile-menu-divider {
  height: 1px;
  background: #eef3ed;
  margin: 4px 0;
}

/* Left-Side Navigation Sidebar */
.left-side-nav {
  position: fixed;
  top: var(--top-nav-height, 64px);
  left: 0;
  bottom: 0;
  width: 240px;
  background: #ffffff;
  border-right: 1px solid #e2ebe0;
  box-shadow: 4px 0 18px rgba(26, 46, 22, 0.05);
  padding: 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  z-index: 950;
  overflow-y: auto;
  scrollbar-width: none;
  transform: translateX(0);
  transition: transform 0.22s ease, width 0.22s ease, padding 0.22s ease;
  box-sizing: border-box;
}
.left-side-nav::-webkit-scrollbar {
  display: none;
}
.left-side-nav.is-closed {
  transform: translateX(-100%);
  pointer-events: none;
}
.left-side-nav.is-collapsed {
  width: 72px;
  padding: 16px 10px;
}
.left-side-nav.is-collapsed .left-side-nav-item {
  justify-content: center;
  padding: 11px;
}
.left-side-nav.is-collapsed .left-side-nav-item-label,
.left-side-nav.is-collapsed .left-side-nav-user-meta {
  display: none;
}
.left-side-nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 14px;
  border-radius: 10px;
  border: none;
  background: transparent;
  color: #324634;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  transition: background 0.16s ease, color 0.16s ease;
}
.left-side-nav-item:hover {
  background: #f2f9f0;
  color: #2e6924;
}
.left-side-nav-item.active {
  background: #54ae44;
  color: #ffffff;
  box-shadow: 0 3px 10px rgba(84, 174, 68, 0.24);
}
.left-side-nav-item-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  flex-shrink: 0;
}
.left-side-nav-item-icon svg {
  width: 20px;
  height: 20px;
}

.left-side-nav-backdrop {
  position: fixed;
  top: var(--top-nav-height, 64px);
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(18, 30, 16, 0.35);
  z-index: 940;
}

@media (max-width: 640px) {
  .top-nav-header { padding: 0 12px; }
  .top-nav-bar-inner,
  .top-nav-pill { gap: 8px !important; }
  .top-nav-brand-left-wrap { gap: 10px; }
  .top-nav-brand-title { font-size: 17px; }
  .top-nav-brand-badge { display: none; }
  .top-nav-logo-badge {
    width: 34px !important;
    height: 34px !important;
    min-width: 34px !important;
    min-height: 34px !important;
    max-width: 34px !important;
    max-height: 34px !important;
    flex: 0 0 34px !important;
  }
  .top-nav-menu-btn,
  .top-nav-theme-btn,
  .top-nav-notification-wrap .header-icon {
    width: 34px !important;
    height: 34px !important;
    min-width: 34px !important;
    min-height: 34px !important;
  }
  .top-nav-user-name { display: none; }
  .top-nav-profile-pill { padding: 0 6px; gap: 4px; height: 34px; }
  .top-nav-profile-dropdown { right: 4px; max-width: calc(100vw - 16px); }
}
`

export default function TopNavbar({
  navigation = [],
  activePage,
  onSelectPage,
  onLogout,
  signedInAdmin,
  sidebarOpen = true,
  isMobile = false,
  onToggleSidebar,
}) {
  const profileRef = useRef(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(() => (
    typeof window !== 'undefined' && window.localStorage.getItem('bb-admin-theme') === 'dark'
  ))

  useEffect(() => {
    const nextTheme = darkMode ? 'dark' : 'light'
    document.documentElement.setAttribute('data-theme', nextTheme)
    window.localStorage.setItem('bb-admin-theme', nextTheme)
  }, [darkMode])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    if (profileOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [profileOpen])

  const adminName = signedInAdmin?.name || signedInAdmin?.username || 'BookBazar Admin'
  const adminEmail = signedInAdmin?.email || 'admin@bookbazar.com'

  return (
    <>
      <header className="top-nav-header">
        <style dangerouslySetInnerHTML={{ __html: TOP_NAVBAR_CSS }} />
        <div className="top-nav-bar-inner top-nav-pill">
          {/* Left: Hamburger Toggle + Brand Logo & Title */}
          <div className="top-nav-brand-left-wrap">
            <button
              type="button"
              className="top-nav-menu-btn"
              onClick={onToggleSidebar}
              aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={sidebarOpen}
              title={sidebarOpen ? 'Collapse navigation' : 'Expand navigation'}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <div
              className="top-nav-brand"
              onClick={() => onSelectPage('Dashboard')}
              title="Go to Dashboard"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') onSelectPage('Dashboard') }}
            >
              <div className="top-nav-logo-badge">
                <img src={bookBazarLogoSvg} alt="Book Bazar" className="top-nav-logo-img" />
              </div>
              <div className="top-nav-brand-info">
                <span className="top-nav-brand-title">BookBazar</span>
                <span className="top-nav-brand-badge">ADMIN</span>
              </div>
            </div>
          </div>

          {/* Right: Theme Toggle, Notifications & Profile Pill */}
          <div className="top-nav-right">
            <button
              type="button"
              className="top-nav-theme-btn"
              onClick={() => setDarkMode(prev => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            <div className="top-nav-notification-wrap">
              <NotificationDropdown onNavigateNotifications={() => onSelectPage('Notifications')} />
            </div>

            <div className="top-nav-profile-container" ref={profileRef}>
              <button
                type="button"
                className={`top-nav-profile-pill ${profileOpen ? 'is-open' : ''}`}
                onClick={() => setProfileOpen(prev => !prev)}
                aria-haspopup="true"
                aria-expanded={profileOpen}
                title={`Signed in as ${adminName}`}
              >
                <span className="top-nav-profile-avatar">
                  {adminName.slice(0, 1).toUpperCase()}
                </span>
                <span className="top-nav-user-name">
                  {adminName}
                </span>
                <span className="top-nav-chevron">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" width="12" height="12">
                    <polyline points={profileOpen ? "18 15 12 9 6 15" : "6 9 12 15 18 9"} />
                  </svg>
                </span>
              </button>

              {profileOpen && (
                <div className="top-nav-profile-dropdown" role="menu">
                  <div className="top-nav-profile-menu-header">
                    <strong>{adminName}</strong>
                    <small>{adminEmail}</small>
                  </div>
                  <button
                    type="button"
                    className="top-nav-profile-menu-item"
                    onClick={() => {
                      setProfileOpen(false)
                      onSelectPage('Settings', 'profile')
                    }}
                    role="menuitem"
                  >
                    <Icon name="profile" />
                    <span>My Profile</span>
                  </button>
                  <div className="top-nav-profile-menu-divider" />
                  <button
                    type="button"
                    className="top-nav-profile-menu-item logout"
                    onClick={() => {
                      setProfileOpen(false)
                      onLogout()
                    }}
                    role="menuitem"
                  >
                    <Icon name="logout" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {isMobile && sidebarOpen && (
        <div
          className="left-side-nav-backdrop"
          onClick={onToggleSidebar}
          aria-hidden="true"
        />
      )}

      <aside className={`left-side-nav ${!sidebarOpen ? (isMobile ? 'is-closed' : 'is-collapsed') : ''}`} aria-label="Admin navigation">
        {navigation.map(([icon, label]) => {
          const isActive = activePage === label
          return (
            <button
              key={label}
              type="button"
              className={`left-side-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectPage(label)}
              title={!sidebarOpen && !isMobile ? label : undefined}
              aria-label={label}
            >
              <span className="left-side-nav-item-icon">
                <Icon name={icon} />
              </span>
              <span className="left-side-nav-item-label">{label}</span>
            </button>
          )
        })}
        <div style={{ marginTop: 'auto', borderTop: '1px solid #eef3ed', paddingTop: '12px' }}>
          <div className="left-side-nav-user-meta" style={{ padding: '6px 14px 10px' }}>
            <strong style={{ display: 'block', fontSize: '13.5px', fontWeight: 700, color: '#1a2e16', lineHeight: 1.3 }}>{adminName}</strong>
            <small style={{ display: 'block', fontSize: '12px', color: '#68746b', marginTop: '2px', wordBreak: 'break-all' }}>{adminEmail}</small>
          </div>
          <button
            type="button"
            className="left-side-nav-item"
            onClick={onLogout}
            style={{ color: '#c0392b' }}
            title={!sidebarOpen && !isMobile ? 'Sign Out' : undefined}
            aria-label="Sign Out"
          >
            <span className="left-side-nav-item-icon">
              <Icon name="logout" />
            </span>
            <span className="left-side-nav-item-label">Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  )
}

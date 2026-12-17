import { useCallback, useEffect, useRef, useState } from 'react'
import bookBazarLogoSvg from '../../assets/BookBazar logo.svg'
import Icon from '../common/Icon'
import LegalPoliciesModal from '../common/LegalPoliciesModal'

const TOP_NAVBAR_CSS = `
:root {
  --top-nav-height: 64px;
}

@media (max-width: 1023px) {
  :root { --top-nav-height: 62px; }
}

@media (max-width: 768px) {
  :root { --top-nav-height: 56px; }
}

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
}

.top-nav-bar-inner {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

/* Left Brand */
.top-nav-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  flex-shrink: 0;
  user-select: none;
  background: transparent;
  border: none;
  padding: 0;
}
.top-nav-brand:hover .top-nav-logo-badge {
  transform: scale(1.04);
  border-color: #54ae44;
  box-shadow: 0 3px 10px rgba(84, 174, 68, 0.22);
}
.top-nav-logo-badge {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px;
  border: 1.5px solid #d4ebd0;
  box-shadow: 0 1px 4px rgba(84, 174, 68, 0.12);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
  box-sizing: border-box;
}
.top-nav-logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.top-nav-brand-info {
  display: flex;
  align-items: center;
  gap: 7px;
}
.top-nav-brand-title {
  font-size: 20px;
  font-weight: 700;
  color: #54ae44;
  letter-spacing: -0.3px;
}
.top-nav-brand-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  background: #eaf7e7;
  color: #000000;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.top-nav-menu-btn {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: 1px solid #d4ebd0;
  background: #f5fbf4;
  color: #2e6924;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
  transition: background 0.16s ease, border-color 0.16s ease, transform 0.16s ease;
}
.top-nav-menu-btn:hover {
  background: #eaf7e7;
  border-color: #54ae44;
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
  transform: translateX(0);
  transition: transform 0.22s ease, width 0.22s ease, padding 0.22s ease;
  box-sizing: border-box;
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
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}
.left-side-nav-item-icon svg {
  width: 18px;
  height: 18px;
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
  .top-nav-header {
    padding: 0 12px;
  }
  .top-nav-bar-inner {
    gap: 8px;
  }
  .top-nav-brand-left-wrap {
    gap: 10px !important;
  }
  .top-nav-brand-title {
    font-size: 17px;
  }
  .top-nav-brand-badge {
    display: none;
  }
  .top-nav-logo-badge {
    width: 34px;
    height: 34px;
  }
  .top-nav-menu-btn {
    width: 34px;
    height: 34px;
  }
  .top-nav-user-info {
    display: none;
  }
  .top-nav-dropdown-menu,
  .top-nav-profile-dropdown {
    max-width: calc(100vw - 24px);
    right: 0;
  }
}

/* Center Slider */
.top-nav-slider-container {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
  max-width: 860px;
  justify-content: center;
  margin: 0 auto;
}
.top-nav-arrow {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid #d5ebd3;
  background: #f4faf3;
  color: #2e6924;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.18s ease;
  padding: 0;
}
.top-nav-arrow:hover:not(:disabled) {
  background: #54ae44;
  border-color: #54ae44;
  color: #ffffff;
  transform: translateY(-1px);
  box-shadow: 0 3px 10px rgba(84, 174, 68, 0.35);
}
.top-nav-arrow:disabled,
.top-nav-arrow.is-disabled {
  opacity: 0.28;
  cursor: not-allowed;
  pointer-events: none;
}

.top-nav-track {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-behavior: smooth;
  scrollbar-width: none;
  padding: 4px 2px;
  flex: 1 1 auto;
  min-width: 0;
  user-select: none;
  cursor: grab;
  -webkit-overflow-scrolling: touch;
}
.top-nav-track:active {
  cursor: grabbing;
}
.top-nav-track::-webkit-scrollbar {
  display: none;
}

.top-nav-item {
  height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0 14px;
  border-radius: 8px;
  background: transparent;
  border: 1px solid transparent;
  color: #374151;
  font-size: 13px;
  font-weight: 550;
  cursor: pointer;
  transition: all 0.18s ease;
  white-space: nowrap;
}
.top-nav-item:hover {
  color: #2e6924;
  background: #f0f9ee;
  border-color: #d6ebd4;
}
.top-nav-item:hover .top-nav-item-icon {
  color: #2e6924;
  transform: scale(1.08);
}
.top-nav-item.active {
  background: #54ae44;
  border-color: #54ae44;
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 2px 10px rgba(84, 174, 68, 0.35);
}
.top-nav-item.active .top-nav-item-icon {
  color: #ffffff;
}
.top-nav-item.active .top-nav-item-icon svg {
  stroke: #ffffff;
}
.top-nav-item-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  color: #54ae44;
  flex-shrink: 0;
  transition: transform 0.18s ease, color 0.18s ease;
}
.top-nav-item-label {
  line-height: 1;
}

/* Right Section */
.top-nav-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.top-nav-notification-wrap {
  position: relative;
}
.top-nav-notification-btn {
  width: 38px;
  height: 38px;
  border-radius: 8px;
  border: 1px solid #d5ebd3;
  background: #f4faf3;
  color: #2e6924;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.18s ease;
  position: relative;
  padding: 0;
}
.top-nav-notification-btn:hover {
  background: #eaf6ea;
  border-color: #54ae44;
  color: #1a4d16;
}
.top-nav-theme-btn {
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
  transition: all 0.18s ease;
  padding: 0;
  flex-shrink: 0;
}
.top-nav-theme-btn:hover {
  background: #54ae44;
  border-color: #54ae44;
  color: #ffffff;
}
.top-nav-notification-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 9px;
  background: #ef4444;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #ffffff;
}

/* Notification Dropdown */
.top-nav-dropdown-menu {
  position: absolute;
  top: 48px;
  right: 0;
  width: 320px;
  background: #ffffff;
  border: 1px solid #e7eee9;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
  z-index: 1100;
  overflow: hidden;
  animation: navDropIn 0.16s ease-out;
}
@keyframes navDropIn {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
}
.dropdown-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #edf2ee;
  background: #fafdfa;
}
.dropdown-head h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
}
.dropdown-badge-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 10px;
  background: #eaf7e7;
  color: #2e6924;
}
.dropdown-list {
  max-height: 280px;
  overflow-y: auto;
  padding: 6px 0;
}
.dropdown-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 16px;
  border-bottom: 1px solid #f8faf8;
  cursor: pointer;
  transition: background 0.14s ease;
}
.dropdown-item:hover {
  background: #f4faf4;
}
.dropdown-item-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #54ae44;
  margin-top: 5px;
  flex-shrink: 0;
}
.dropdown-item-content strong {
  display: block;
  font-size: 12.5px;
  color: #1e293b;
  margin-bottom: 2px;
}
.dropdown-item-content p {
  margin: 0;
  font-size: 11.5px;
  color: #64748b;
  line-height: 1.3;
}
.dropdown-item-time {
  font-size: 10px;
  color: #94a3b8;
  margin-top: 4px;
  display: block;
}

/* Profile Pill */
.top-nav-profile-container {
  position: relative;
}
.top-nav-profile-pill {
  height: 38px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px 0 6px;
  border-radius: 8px;
  border: 1px solid #d5ebd3;
  background: #f4faf3;
  color: #1f2937;
  font-size: 12.5px;
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  user-select: none;
  cursor: pointer;
  transition: all 0.18s ease;
}
.top-nav-profile-pill:hover,
.top-nav-profile-pill.is-open {
  background: #eef8ed;
  border-color: #54ae44;
  box-shadow: 0 2px 8px rgba(84, 174, 68, 0.2);
}
.top-nav-profile-avatar {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  background: #54ae44;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13.5px;
  font-weight: 700;
  flex-shrink: 0;
  overflow: hidden;
}
.top-nav-profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.top-nav-user-info {
  display: flex;
  flex-direction: row;
  text-align: left;
  line-height: 1;
}
.top-nav-user-name {
  font-size: 12.5px;
  font-weight: 600;
  color: #1f2937;
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.top-nav-user-role {
  display: none;
}
.top-nav-chevron {
  color: #718278;
  display: flex;
  align-items: center;
}

/* Profile Menu */
.top-nav-profile-dropdown {
  position: absolute;
  top: 48px;
  right: 0;
  width: 220px;
  background: #ffffff;
  border: 1px solid #e7eee9;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
  z-index: 1100;
  padding: 6px;
  animation: navDropIn 0.16s ease-out;
}
.profile-menu-header {
  padding: 10px 12px;
  border-bottom: 1px solid #edf2ee;
  margin-bottom: 4px;
}
.profile-menu-header strong {
  display: block;
  font-size: 13px;
  color: #1e293b;
}
.profile-menu-header small {
  display: block;
  font-size: 11px;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.profile-menu-item {
  width: 100%;
  min-width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 12px;
  border: none;
  border-radius: 7px;
  background-color: transparent;
  color: #334155;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: background 0.14s ease, color 0.14s ease;
}
.profile-menu-item:hover {
  background-color: #e7f5e4;
  color: #2e6924;
}
.profile-menu-item:focus-visible {
  outline: 2px solid #54ae44;
  outline-offset: -2px;
  background-color: #e7f5e4;
}
.profile-menu-item.logout {
  color: #dc2626;
}
.profile-menu-item.logout:hover {
  background-color: #fee2e2;
  color: #b91c1c;
}
.profile-menu-item.logout:focus-visible {
  outline-color: #ef4444;
  background-color: #fee2e2;
}
.profile-menu-divider {
  height: 1px;
  background: #edf2ee;
  margin: 4px 0;
}

@media (min-width: 1400px) {
  .top-nav-header { padding: 0 28px; }
  .top-nav-slider-container { max-width: 1020px; }
}

@media (max-width: 1399px) {
  .top-nav-header { padding: 0 20px; }
  .top-nav-slider-container { max-width: 780px; }
}

@media (max-width: 1023px) {
  .top-nav-header { padding: 0 14px; }
  .top-nav-brand-title,
  .top-nav-brand-badge { display: none; }
  .top-nav-slider-container { max-width: none; gap: 6px; }
  .top-nav-item { height: 36px; padding: 0 10px; font-size: 12.5px; gap: 6px; }
  .top-nav-user-name { max-width: 95px; }
}

@media (max-width: 768px) {
  .top-nav-header { padding: 0 10px; }
  .top-nav-brand-info { display: none; }
  .top-nav-logo-badge { width: 34px; height: 34px; padding: 4px; border-radius: 8px; }
  .top-nav-slider-container { gap: 4px; flex: 1 1 0; min-width: 0; }
  .top-nav-arrow { width: 28px; height: 28px; border-radius: 6px; }
  .top-nav-arrow svg { width: 12px; height: 12px; }
  .top-nav-track { gap: 4px; }
  .top-nav-item { height: 34px; padding: 0 9px; font-size: 12px; gap: 5px; border-radius: 6px; }
  .top-nav-item-icon,
  .top-nav-item-icon svg { width: 15px; height: 15px; }
  .top-nav-right { gap: 6px; }
  .top-nav-notification-btn { width: 34px; height: 34px; border-radius: 6px; }
  .top-nav-profile-pill { height: 34px; padding: 0 6px; gap: 4px; border-radius: 6px; }
  .top-nav-user-name { display: none; }
  .top-nav-profile-dropdown { right: 4px; max-width: calc(100vw - 16px); }
}

@media (max-width: 440px) {
  .top-nav-header { padding: 0 6px; }
  .top-nav-bar-inner { gap: 6px; }
  .top-nav-item-label { font-size: 11.5px; }
}
`

export default function TopNavbar({
  navigation = [],
  activePage,
  onSelectPage,
  onLogout,
  vendor,
  sidebarOpen = true,
  isMobile = false,
  onToggleSidebar,
}) {
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [legalOpen, setLegalOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(() => (
    typeof window !== 'undefined' && window.localStorage.getItem('bb-vendor-theme') === 'dark'
  ))

  useEffect(() => {
    const nextTheme = darkMode ? 'dark' : 'light'
    document.documentElement.setAttribute('data-theme', nextTheme)
    window.localStorage.setItem('bb-vendor-theme', nextTheme)
  }, [darkMode])

  // Drag-to-scroll tracking
  const isDraggingRef = useRef(false)
  const startXRef = useRef(0)
  const scrollLeftRef = useRef(0)
  const hasDraggedRef = useRef(false)

  const trackRef = useRef(null)
  const activeItemRef = useRef(null)
  const profileRef = useRef(null)
  const notifRef = useRef(null)

  const storeName = vendor?.storeName || vendor?.ownerName || 'Vendor Store'
  const storeEmail = vendor?.email || '—'
  const storeInitial = storeName.slice(0, 1).toUpperCase()

  const notifications = []

  const updateScrollState = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    setCanScrollLeft(track.scrollLeft > 4)
    setCanScrollRight(track.scrollLeft < track.scrollWidth - track.clientWidth - 4)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    updateScrollState()
    track.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('resize', updateScrollState)
    return () => {
      track.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [updateScrollState, navigation])

  // Mouse wheel horizontal scroll handler on track
  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    const handleWheel = (e) => {
      if (Math.abs(e.deltaY) > 0 || Math.abs(e.deltaX) > 0) {
        e.preventDefault()
        const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX
        track.scrollLeft += delta * 0.95
      }
    }

    track.addEventListener('wheel', handleWheel, { passive: false })
    return () => track.removeEventListener('wheel', handleWheel)
  }, [])

  // Drag to scroll handlers
  const handleMouseDown = (e) => {
    const el = trackRef.current
    if (!el) return
    isDraggingRef.current = true
    hasDraggedRef.current = false
    startXRef.current = e.pageX - el.offsetLeft
    scrollLeftRef.current = el.scrollLeft
  }

  const handleMouseMove = (e) => {
    if (!isDraggingRef.current) return
    const el = trackRef.current
    if (!el) return
    const x = e.pageX - el.offsetLeft
    const walk = (x - startXRef.current) * 1.15
    if (Math.abs(walk) > 4) {
      hasDraggedRef.current = true
    }
    el.scrollLeft = scrollLeftRef.current - walk
  }

  const handleMouseUp = () => {
    isDraggingRef.current = false
  }

  const handleItemClick = (label) => {
    if (hasDraggedRef.current) {
      hasDraggedRef.current = false
      return
    }
    onSelectPage(label)
  }

  useEffect(() => {
    const track = trackRef.current
    const activeItem = activeItemRef.current
    if (!track || !activeItem) return
    const trackBounds = track.getBoundingClientRect()
    const itemBounds = activeItem.getBoundingClientRect()
    if (itemBounds.left < trackBounds.left) {
      track.scrollBy({ left: itemBounds.left - trackBounds.left - 12, behavior: 'smooth' })
    } else if (itemBounds.right > trackBounds.right) {
      track.scrollBy({ left: itemBounds.right - trackBounds.right + 12, behavior: 'smooth' })
    }
  }, [activePage])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <>
      <header className="top-nav-header">
        <style dangerouslySetInnerHTML={{ __html: TOP_NAVBAR_CSS }} />
        <div className="top-nav-bar-inner">
          {/* Left: 3-lines Menu + Logo + BookBazar + VENDOR */}
          <div className="top-nav-brand-left-wrap" style={{ display: 'inline-flex', alignItems: 'center', gap: '20px' }}>
            <button
              type="button"
              className="top-nav-menu-btn"
              onClick={onToggleSidebar}
              aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={sidebarOpen}
              title={sidebarOpen ? 'Close menu' : 'Open menu'}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </button>

            <button
              type="button"
              className="top-nav-brand"
              onClick={() => onSelectPage('Dashboard')}
              aria-label="Go to Dashboard"
            >
              <div className="top-nav-logo-badge">
                <img src={bookBazarLogoSvg} alt="BookBazar Logo" className="top-nav-logo-img" />
              </div>
              <div className="top-nav-brand-info">
                <span className="top-nav-brand-title">BookBazar</span>
                <span className="top-nav-brand-badge">VENDOR</span>
              </div>
            </button>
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

          <div className="top-nav-notification-wrap" ref={notifRef}>
            <button
              type="button"
              className="top-nav-notification-btn"
              onClick={() => setNotifOpen(prev => !prev)}
              aria-label="Notifications"
            >
              <Icon name="bell" />
              {notifications.length > 0 && <span className="top-nav-notification-badge">{notifications.length}</span>}
            </button>

            {notifOpen && (
              <div className="top-nav-dropdown-menu">
                <div className="dropdown-head">
                  <h3>Notifications</h3>
                  <span className="dropdown-badge-pill">{notifications.length} New</span>
                </div>
                <div className="dropdown-list">
                  {notifications.length === 0 && <p className="dropdown-empty">No notifications available.</p>}
                  {notifications.map((n, i) => (
                    <div className="dropdown-item" key={i}>
                      <span className="dropdown-item-dot" />
                      <div className="dropdown-item-content">
                        <strong>{n.title}</strong>
                        <p>{n.desc}</p>
                        <span className="dropdown-item-time">{n.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Profile Pill with Dropdown */}
          <div className="top-nav-profile-container" ref={profileRef}>
            <button
              type="button"
              className={`top-nav-profile-pill ${profileOpen ? 'is-open' : ''}`}
              onClick={() => setProfileOpen(prev => !prev)}
              aria-haspopup="true"
              aria-expanded={profileOpen}
              title={`Signed in as ${storeName}`}
            >
              <span className="top-nav-profile-avatar">
                {vendor?.profilePhoto ? <img src={vendor.profilePhoto} alt="" /> : storeInitial}
              </span>
              <div className="top-nav-user-info">
                <span className="top-nav-user-name">{storeName}</span>
                <span className="top-nav-user-role">Vendor Store</span>
              </div>
              <span className="top-nav-chevron">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points={profileOpen ? "18 15 12 9 6 15" : "6 9 12 15 18 9"} />
                </svg>
              </span>
            </button>

            {profileOpen && (
              <div className="top-nav-profile-dropdown" role="menu">
                <div className="profile-menu-header">
                  <strong>{storeName}</strong>
                  <small>{storeEmail}</small>
                </div>
                <div className="profile-menu-divider" />
                <button
                  type="button"
                  className="profile-menu-item"
                  onClick={() => {
                    setProfileOpen(false)
                    setLegalOpen(true)
                  }}
                >
                  <Icon name="books" />
                  <span>Legal &amp; Policies</span>
                </button>
                <div className="profile-menu-divider" />
                <button
                  type="button"
                  className="profile-menu-item logout"
                  onClick={() => {
                    setProfileOpen(false)
                    onLogout()
                  }}
                >
                  <Icon name="logout" />
                  <span>Logout</span>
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

      <aside className={`left-side-nav ${!sidebarOpen ? (isMobile ? 'is-closed' : 'is-collapsed') : ''}`} aria-label="Vendor navigation">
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
            <strong style={{ display: 'block', fontSize: '13.5px', fontWeight: 700, color: '#1a2e16', lineHeight: 1.3 }}>{storeName}</strong>
            <small style={{ display: 'block', fontSize: '12px', color: '#68746b', marginTop: '2px', wordBreak: 'break-all' }}>{storeEmail}</small>
          </div>
          <button
            type="button"
            className="left-side-nav-item"
            onClick={onLogout}
            style={{ color: '#c0392b' }}
            title={!sidebarOpen && !isMobile ? 'Logout' : undefined}
            aria-label="Logout"
          >
            <span className="left-side-nav-item-icon">
              <Icon name="logout" />
            </span>
            <span className="left-side-nav-item-label">Logout</span>
          </button>
        </div>
      </aside>
      <LegalPoliciesModal open={legalOpen} initialPolicy="terms" allowSwitch onClose={() => setLegalOpen(false)} />
    </>
  )
}

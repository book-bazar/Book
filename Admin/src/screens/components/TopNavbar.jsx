import { useCallback, useEffect, useRef, useState } from 'react'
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

/* Full bar inner content */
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
  border-radius: 10px !important;
  background: #ffffff;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer;
  flex-shrink: 0 !important;
  padding: 5px;
  border: 1.5px solid #d4ebd0;
  box-shadow: 0 1px 4px rgba(84, 174, 68, 0.12);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
  user-select: none;
  box-sizing: border-box !important;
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
  font-size: 16px;
  font-weight: 700;
  color: #1a2e16;
  letter-spacing: -0.3px;
  font-family: inherit;
}
.top-nav-brand-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  background: #eaf7e7;
  color: #2e6924;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* Center Slider with Left & Right Arrows */
.top-nav-slider-container {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
  max-width: 960px;
  justify-content: center;
  margin: 0 auto;
}

/* Reset global button rule for top-nav elements */
.top-nav-header button {
  width: auto !important;
  margin: 0 !important;
  font-family: inherit !important;
  box-shadow: none;
}

.top-nav-arrow {
  width: 32px !important;
  height: 32px !important;
  min-width: 32px !important;
  min-height: 32px !important;
  max-width: 32px !important;
  max-height: 32px !important;
  flex: 0 0 32px !important;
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
.top-nav-arrow:hover:not(:disabled) {
  background: #54ae44 !important;
  border-color: #54ae44 !important;
  transform: translateY(-1px) !important;
  color: #ffffff !important;
  box-shadow: 0 3px 10px rgba(84, 174, 68, 0.35) !important;
}
.top-nav-arrow:disabled,
.top-nav-arrow.is-disabled {
  opacity: 0.28 !important;
  cursor: not-allowed !important;
  pointer-events: none !important;
  box-shadow: none !important;
  transform: none !important;
}

/* Scrollable Track */
.top-nav-track {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-behavior: smooth;
  scrollbar-width: none;
  -ms-overflow-style: none;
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

/* Nav Option Tab Item - Crisp rounded rectangle without oval capsule */
.top-nav-item {
  width: auto !important;
  height: 38px !important;
  margin: 0 !important;
  flex: 0 0 auto !important;
  flex-shrink: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 7px !important;
  padding: 0 13px !important;
  border-radius: 8px !important;
  background: transparent !important;
  border: 1px solid transparent !important;
  color: #374151 !important;
  font-size: 13px !important;
  font-weight: 550 !important;
  line-height: 1 !important;
  cursor: pointer !important;
  transition: all 0.18s ease !important;
  white-space: nowrap !important;
  user-select: none !important;
  box-shadow: none !important;
}
.top-nav-item:hover {
  color: #2e6924 !important;
  background: #f0f9ee !important;
  border-color: #d6ebd4 !important;
}
.top-nav-item:hover .top-nav-item-icon {
  color: #2e6924 !important;
  transform: scale(1.08);
}
.top-nav-item:hover .top-nav-item-icon svg {
  stroke: #2e6924 !important;
}
.top-nav-item.active {
  background: #54ae44 !important;
  border-color: #54ae44 !important;
  color: #ffffff !important;
  font-weight: 600 !important;
  box-shadow: 0 2px 10px rgba(84, 174, 68, 0.35) !important;
}
.top-nav-item.active .top-nav-item-icon {
  color: #ffffff !important;
}
.top-nav-item.active .top-nav-item-icon svg {
  color: #ffffff !important;
  stroke: #ffffff !important;
}
.top-nav-item-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  color: #54ae44 !important;
  flex-shrink: 0;
  transition: transform 0.18s ease, color 0.18s ease;
}
.top-nav-item-icon svg {
  width: 17px;
  height: 17px;
  display: block;
  stroke: #54ae44;
}
.top-nav-item-label {
  line-height: 1;
}

/* Right Section */
.top-nav-right {
  display: flex !important;
  align-items: center !important;
  gap: 10px !important;
  flex-shrink: 0 !important;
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
.top-nav-notification-wrap .header-icon:hover svg,
.top-nav-notification-wrap .header-icon.is-open svg {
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
.top-nav-notification-wrap .header-icon:hover .top-nav-notif-dot,
.top-nav-notification-wrap .header-icon.is-open .top-nav-notif-dot {
  border-color: #54ae44 !important;
}

/* Profile button */
.top-nav-profile-container {
  position: relative;
}
.top-nav-profile-pill {
  background: #f4faf3;
  color: #1f2937;
  border: 1px solid #d5ebd3;
  border-radius: 8px;
  height: 38px;
  padding: 0 12px 0 6px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  transition: all 0.18s ease;
  user-select: none;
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
  font-size: 11px;
  font-weight: 700;
  box-shadow: 0 1px 3px rgba(84, 174, 68, 0.35);
}
.top-nav-user-name,
.top-nav-user-email {
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #1f2937;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.2;
}
.top-nav-chevron {
  display: inline-flex;
  align-items: center;
  color: #4b5563;
  transition: transform 0.2s;
}

/* Profile Dropdown Popover */
.top-nav-profile-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 220px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
  border: 1px solid #e7eee9;
  padding: 6px;
  z-index: 1100;
  color: #27272a;
  animation: topNavFadeIn 0.15s ease-out;
}
@keyframes topNavFadeIn {
  from { opacity: 0; transform: translateY(-6px); }
  to { opacity: 1; transform: translateY(0); }
}
.top-nav-profile-menu-header {
  padding: 10px 12px;
  border-bottom: 1px solid #edf2ee;
  margin-bottom: 4px;
}
.top-nav-profile-menu-header strong {
  display: block;
  font-size: 13px;
  color: #1e293b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.top-nav-profile-menu-header small {
  display: block;
  font-size: 11px;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.top-nav-profile-menu-divider {
  height: 1px;
  background: #edf2ee;
  margin: 4px 0;
}
.top-nav-profile-menu-item {
  width: 100%;
  min-width: 100%;
  box-sizing: border-box;
  height: 36px;
  padding: 0 10px;
  border: 0;
  border-radius: 7px;
  background-color: transparent;
  color: #334155;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 9px;
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  margin: 0;
}
.top-nav-profile-menu-item:hover {
  background-color: #e7f5e4;
  color: #2e6924;
  box-shadow: none;
}
.top-nav-profile-menu-item:focus-visible {
  outline: 2px solid #54ae44;
  outline-offset: -2px;
  background-color: #e7f5e4;
}
.top-nav-profile-menu-item .ui-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.top-nav-profile-menu-item.logout {
  color: #dc2626;
}
.top-nav-profile-menu-item.logout:hover {
  background-color: #fee2e2;
  color: #b91c1c;
}
.top-nav-profile-menu-item.logout:focus-visible {
  outline-color: #ef4444;
  background-color: #fee2e2;
}
.top-nav-profile-menu-item.logout .ui-icon {
  color: currentColor;
}

/* Responsive Overrides */
@media (min-width: 1400px) {
  .top-nav-header { padding: 0 28px; }
  .top-nav-slider-container { max-width: 1020px; }
}

@media (max-width: 1399px) {
  .top-nav-header { padding: 0 20px; }
  .top-nav-slider-container { max-width: 780px; }
  .top-nav-user-name { max-width: 120px; }
}

@media (max-width: 1023px) {
  .top-nav-header { padding: 0 14px; }
  .top-nav-brand-title { display: none; }
  .top-nav-brand-badge { display: none; }
  .top-nav-slider-container { max-width: none; gap: 6px; }
  .top-nav-item {
    height: 36px !important;
    padding: 0 10px !important;
    font-size: 12.5px !important;
    gap: 6px !important;
  }
  .top-nav-user-name { max-width: 95px; }
}

@media (max-width: 768px) {
  .top-nav-header { padding: 0 10px; }
  .top-nav-brand-info { display: none; }
  .top-nav-logo-badge {
    width: 34px !important;
    height: 34px !important;
    min-width: 34px !important;
    min-height: 34px !important;
    max-width: 34px !important;
    max-height: 34px !important;
    flex: 0 0 34px !important;
    padding: 4px;
    border-radius: 8px !important;
  }
  .top-nav-slider-container {
    gap: 4px;
    flex: 1 1 0;
    min-width: 0;
  }
  .top-nav-arrow {
    width: 28px !important;
    height: 28px !important;
    min-width: 28px !important;
    min-height: 28px !important;
    max-width: 28px !important;
    max-height: 28px !important;
    flex: 0 0 28px !important;
    border-radius: 6px !important;
  }
  .top-nav-arrow svg {
    width: 12px;
    height: 12px;
  }
  .top-nav-track { gap: 4px; }
  .top-nav-item {
    height: 34px !important;
    padding: 0 9px !important;
    font-size: 12px !important;
    gap: 5px !important;
    border-radius: 6px !important;
  }
  .top-nav-item-icon { width: 15px; height: 15px; }
  .top-nav-item-icon svg { width: 15px; height: 15px; }
  .top-nav-right { gap: 6px !important; }
  .top-nav-notification-wrap .header-icon {
    width: 34px !important;
    height: 34px !important;
    min-width: 34px !important;
    min-height: 34px !important;
    max-width: 34px !important;
    max-height: 34px !important;
    flex: 0 0 34px !important;
    border-radius: 6px !important;
  }
  .top-nav-notification-wrap .header-icon svg,
  .top-nav-notification-wrap .header-icon .ui-icon {
    width: 16px !important;
    height: 16px !important;
  }
  .top-nav-profile-pill {
    height: 34px;
    padding: 0 6px;
    gap: 4px;
    border-radius: 6px;
  }
  .top-nav-user-name { display: none; }
  .top-nav-profile-dropdown {
    right: 4px;
    max-width: calc(100vw - 16px);
  }
}

@media (max-width: 440px) {
  .top-nav-header { padding: 0 6px; }
  .top-nav-bar-inner,
  .top-nav-pill { gap: 6px !important; }
  .top-nav-item-label { font-size: 11.5px; }
}
`

export default function TopNavbar({ navigation, activePage, onSelectPage, onLogout, signedInAdmin }) {
  const trackRef = useRef(null)
  const activeItemRef = useRef(null)
  const profileRef = useRef(null)

  const [hasOverflow, setHasOverflow] = useState(false)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  // Drag-to-scroll tracking
  const isDraggingRef = useRef(false)
  const startXRef = useRef(0)
  const scrollLeftRef = useRef(0)
  const hasDraggedRef = useRef(false)

  // Update arrow enabled states based on scroll position
  const updateScrollState = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    const overflow = scrollWidth > clientWidth + 4
    setHasOverflow(overflow)
    setCanScrollLeft(scrollLeft > 4)
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4)
  }, [])

  // Listen to track scroll and window resize
  useEffect(() => {
    const el = trackRef.current
    if (!el) return

    updateScrollState()
    el.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('resize', updateScrollState)

    return () => {
      el.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [updateScrollState, navigation])

  // Mouse wheel horizontal scroll handler
  useEffect(() => {
    const el = trackRef.current
    if (!el) return

    const handleWheel = (e) => {
      if (Math.abs(e.deltaY) > 0 || Math.abs(e.deltaX) > 0) {
        e.preventDefault()
        const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX
        el.scrollLeft += delta * 0.95
      }
    }

    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [])

  // Scroll active item into view when active page changes
  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest',
      })
    }
    updateScrollState()
  }, [activePage, updateScrollState])

  // Click outside to close profile dropdown
  useEffect(() => {
    if (!profileOpen) return
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [profileOpen])

  const scrollLeftBy = () => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: -220, behavior: 'smooth' })
    }
  }

  const scrollRightBy = () => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: 220, behavior: 'smooth' })
    }
  }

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

  const adminName = signedInAdmin?.name || signedInAdmin?.username || 'BookBazar Admin'
  const adminEmail = signedInAdmin?.email || 'admin@bookbazar.com'

  return (
    <header className="top-nav-header">
      <style dangerouslySetInnerHTML={{ __html: TOP_NAVBAR_CSS }} />
      <div className="top-nav-bar-inner top-nav-pill">
        {/* Left: Brand Logo & Title */}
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

        {/* Center: Slider with Left Arrow, Visible Options Track, Right Arrow */}
        <div className={`top-nav-slider-container ${hasOverflow ? 'has-overflow' : 'no-overflow'}`}>
          <button
            type="button"
            className={`top-nav-arrow top-nav-arrow--left ${!canScrollLeft ? 'is-disabled' : ''}`}
            onClick={scrollLeftBy}
            disabled={!canScrollLeft}
            aria-label="Scroll options left"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <div
            className="top-nav-track"
            ref={trackRef}
            tabIndex={0}
            role="region"
            aria-label="Navigation options slider"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            {navigation.map(([icon, label]) => {
              const isActive = activePage === label
              return (
                <button
                  key={label}
                  ref={isActive ? activeItemRef : null}
                  type="button"
                  className={`top-nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleItemClick(label)}
                  title={label}
                >
                  <span className="top-nav-item-icon">
                    <Icon name={icon} />
                  </span>
                  <span className="top-nav-item-label">{label}</span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            className={`top-nav-arrow top-nav-arrow--right ${!canScrollRight ? 'is-disabled' : ''}`}
            onClick={scrollRightBy}
            disabled={!canScrollRight}
            aria-label="Scroll options right"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>

        {/* Right: Notifications & Profile Pill */}
        <div className="top-nav-right">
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
  )
}

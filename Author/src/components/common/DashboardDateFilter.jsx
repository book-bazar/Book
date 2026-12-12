import { useEffect, useRef, useState } from 'react'

const PRESET_OPTIONS = [
  { key: 'Today', label: 'Today' },
  { key: 'This Week', label: 'This Week' },
  { key: 'This Month', label: 'This Month' },
  { key: 'All', label: 'All' },
]

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const toIsoDate = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const formatShortDate = (iso) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

export default function DashboardDateFilter({
  timeframe = 'Today',
  customRange = { start: '', end: '' },
  onChangeTimeframe,
  onApplyCustomRange,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [viewDate, setViewDate] = useState(() => new Date())
  const [draftStart, setDraftStart] = useState(customRange.start || '')
  const [draftEnd, setDraftEnd] = useState(customRange.end || '')
  const wrapRef = useRef(null)

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setDropdownOpen(false)
        setCalendarOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstDayOffset = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const handleDayClick = (dayNum) => {
    const clicked = toIsoDate(new Date(year, month, dayNum))
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(clicked)
      setDraftEnd('')
    } else if (clicked < draftStart) {
      setDraftEnd(draftStart)
      setDraftStart(clicked)
    } else {
      setDraftEnd(clicked)
    }
  }

  const handleApply = () => {
    if (!draftStart) return
    const start = draftStart
    const end = draftEnd || draftStart
    onApplyCustomRange?.({ start, end })
    onChangeTimeframe?.('Custom')
    setCalendarOpen(false)
  }

  const handleClear = () => {
    setDraftStart('')
    setDraftEnd('')
    onApplyCustomRange?.({ start: '', end: '' })
    onChangeTimeframe?.('Today')
    setCalendarOpen(false)
  }

  const isCustomActive = timeframe === 'Custom' && customRange.start
  const customLabel = isCustomActive
    ? `${formatShortDate(customRange.start)} – ${formatShortDate(customRange.end || customRange.start)}`
    : 'Custom'

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
      {/* Green-themed Timeframe Dropdown */}
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => {
            setDropdownOpen(o => !o)
            setCalendarOpen(false)
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            minWidth: '148px',
            height: '38px',
            padding: '0 14px',
            borderRadius: '10px',
            border: `1.5px solid ${dropdownOpen || timeframe !== 'Custom' ? '#54ae44' : '#d4ebd0'}`,
            background: timeframe !== 'Custom' ? '#f5fbf4' : '#ffffff',
            color: '#1a2e16',
            fontSize: '0.86rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.16s ease',
          }}
          aria-haspopup="listbox"
          aria-expanded={dropdownOpen}
        >
          <span>{timeframe === 'Custom' ? 'Select Period' : timeframe}</span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#54ae44" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points={dropdownOpen ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
          </svg>
        </button>

        {dropdownOpen && (
          <div
            role="listbox"
            style={{
              position: 'absolute',
              top: 'calc(100% + 6px)',
              right: 0,
              minWidth: '168px',
              background: '#ffffff',
              border: '1.5px solid #d4ebd0',
              borderRadius: '12px',
              boxShadow: '0 10px 28px rgba(26, 46, 22, 0.12)',
              padding: '6px',
              zIndex: 1200,
            }}
          >
            {PRESET_OPTIONS.map((opt) => {
              const active = timeframe === opt.key
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChangeTimeframe?.(opt.key)
                    setDropdownOpen(false)
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: active ? '#54ae44' : 'transparent',
                    color: active ? '#ffffff' : '#263128',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background 0.14s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!active) e.currentTarget.style.background = '#eaf7e7'
                  }}
                  onMouseLeave={(e) => {
                    if (!active) e.currentTarget.style.background = 'transparent'
                  }}
                >
                  <span>{opt.label}</span>
                  {active && (
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Green-themed Custom Calendar Button */}
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => {
            setDraftStart(customRange.start || '')
            setDraftEnd(customRange.end || '')
            setCalendarOpen(o => !o)
            setDropdownOpen(false)
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            height: '38px',
            padding: '0 14px',
            borderRadius: '10px',
            border: `1.5px solid ${isCustomActive || calendarOpen ? '#54ae44' : '#b7deb0'}`,
            background: isCustomActive ? '#eaf7e7' : '#ffffff',
            color: '#2e6924',
            fontSize: '0.86rem',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.16s ease',
          }}
        >
          <span>{customLabel}</span>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="3" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </button>

        {calendarOpen && (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              width: 'min(292px, calc(100vw - 24px))',
              background: '#ffffff',
              border: '1.5px solid #d4ebd0',
              borderRadius: '14px',
              boxShadow: '0 14px 34px rgba(26, 46, 22, 0.14)',
              padding: '14px',
              zIndex: 1200,
            }}
          >
            {/* Start / End Date Summary */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
              <div style={{ padding: '7px 10px', borderRadius: '8px', background: '#f5fbf4', border: '1px solid #d4ebd0' }}>
                <span style={{ display: 'block', fontSize: '10px', fontWeight: 700, color: '#68746b', textTransform: 'uppercase' }}>Start Date</span>
                <strong style={{ fontSize: '12px', color: '#1a2e16' }}>{draftStart ? formatShortDate(draftStart) : 'Select'}</strong>
              </div>
              <div style={{ padding: '7px 10px', borderRadius: '8px', background: '#f5fbf4', border: '1px solid #d4ebd0' }}>
                <span style={{ display: 'block', fontSize: '10px', fontWeight: 700, color: '#68746b', textTransform: 'uppercase' }}>End Date</span>
                <strong style={{ fontSize: '12px', color: '#1a2e16' }}>{draftEnd ? formatShortDate(draftEnd) : draftStart ? formatShortDate(draftStart) : 'Select'}</strong>
              </div>
            </div>

            {/* Month Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <button
                type="button"
                onClick={() => setViewDate(new Date(year, month - 1, 1))}
                style={{ width: '28px', height: '28px', borderRadius: '8px', border: '1px solid #d4ebd0', background: '#f5fbf4', color: '#2e6924', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
                aria-label="Previous month"
              >
                ‹
              </button>
              <strong style={{ fontSize: '13px', fontWeight: 700, color: '#1a2e16' }}>
                {MONTHS[month]} {year}
              </strong>
              <button
                type="button"
                onClick={() => setViewDate(new Date(year, month + 1, 1))}
                style={{ width: '28px', height: '28px', borderRadius: '8px', border: '1px solid #d4ebd0', background: '#f5fbf4', color: '#2e6924', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
                aria-label="Next month"
              >
                ›
              </button>
            </div>

            {/* Weekday Labels */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', textAlign: 'center', marginBottom: '4px' }}>
              {WEEKDAYS.map(day => (
                <span key={day} style={{ fontSize: '11px', fontWeight: 700, color: '#68746b', padding: '4px 0' }}>{day}</span>
              ))}
            </div>

            {/* Calendar Days */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '3px', textAlign: 'center' }}>
              {Array.from({ length: firstDayOffset }, (_, i) => (
                <span key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const dayNum = i + 1
                const iso = toIsoDate(new Date(year, month, dayNum))
                const isStart = draftStart === iso
                const isEnd = draftEnd === iso
                const inRange = draftStart && draftEnd && iso > draftStart && iso < draftEnd

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => handleDayClick(dayNum)}
                    style={{
                      height: '32px',
                      borderRadius: '8px',
                      border: 'none',
                      background: isStart || isEnd ? '#54ae44' : inRange ? '#eaf7e7' : 'transparent',
                      color: isStart || isEnd ? '#ffffff' : inRange ? '#2e6924' : '#263128',
                      fontSize: '12px',
                      fontWeight: isStart || isEnd || inRange ? 700 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    {dayNum}
                  </button>
                )
              })}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #eef3ed' }}>
              <button
                type="button"
                onClick={handleClear}
                style={{ flex: 1, height: '32px', borderRadius: '8px', border: '1px solid #d4ebd0', background: '#ffffff', color: '#324634', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={!draftStart}
                style={{ flex: 1, height: '32px', borderRadius: '8px', border: 'none', background: draftStart ? '#54ae44' : '#b9dcb3', color: '#ffffff', fontSize: '12px', fontWeight: 700, cursor: draftStart ? 'pointer' : 'not-allowed' }}
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

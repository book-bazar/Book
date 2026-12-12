import { useEffect, useState } from 'react'
import { supabase } from '../config/supabase'
import Stat from './components/Stat'
import DashboardDateFilter from './components/DashboardDateFilter'
const TIMEFRAME_LABELS = {
  Today: 'Today',
  'This Week': 'Last 7 Days',
  'This Month': 'Last 4 Weeks',
  All: 'All Time',
  Custom: 'Custom Range',
}

/* ── 1. Grouped Bar Chart: Customers vs Subscribers (Matching Image 2) ── */
function CustomerSubscriberBarChart({ data, timeframeLabel }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)
  const items = data?.items || []
  if (items.length === 0) {
    return (
      <div className="dashboard-chart-card">
        <h2>Customers vs Subscribers</h2>
        <p>Analytics data is not available from the API.</p>
      </div>
    )
  }
  const maxVal = data?.maxVal || 19000
  const ticks = data?.ticks || [19000, 15000, 11000, 7000, 4000, 0]

  const svgWidth = 560
  const svgHeight = 220
  const padLeft = 45
  const padRight = 18
  const padTop = 18
  const padBottom = 40
  const plotWidth = svgWidth - padLeft - padRight
  const plotHeight = svgHeight - padTop - padBottom

  const slotWidth = items.length > 0 ? plotWidth / items.length : 80
  const barWidth = items.length <= 4 ? 20 : items.length <= 6 ? 14 : 11
  const barGap = 4

  const formatTick = (val) => {
    if (val === 0) return '0'
    if (val >= 1000) return `${Math.round(val / 1000)}K`
    return String(val)
  }

  return (
    <div className="dashboard-chart-card customer-sub-card">
      <div className="dashboard-chart-head">
        <div className="dashboard-chart-title-wrap">
          <h2>Customers & Subscribers Trend</h2>
          <p>{timeframeLabel} • Monthly acquisition & subscriber growth</p>
        </div>
        <div className="chart-legend-row">
          <div className="chart-legend-item">
            <span className="chart-legend-pill" style={{ background: '#4a85f6' }} />
            <span>Customers</span>
          </div>
          <div className="chart-legend-item">
            <span className="chart-legend-pill" style={{ background: '#48bb78' }} />
            <span>Subscribers</span>
          </div>
        </div>
      </div>

      <div className="chart-svg-wrap">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="dashboard-svg-chart">
          {/* Horizontal Dashed Grid lines */}
          {ticks.map((t) => {
            const y = padTop + plotHeight - (t / maxVal) * plotHeight
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="#edf2ee"
                  strokeDasharray={t === 0 ? 'none' : '4 4'}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 9}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill="#94a3b8"
                  fontWeight="600"
                >
                  {formatTick(t)}
                </text>
              </g>
            )
          })}

          {/* Grouped Bars for each Month/Period */}
          {items.map((item, idx) => {
            const centerX = padLeft + (idx + 0.5) * slotWidth
            const custH = Math.max(4, (item.customers / maxVal) * plotHeight)
            const subH = Math.max(4, (item.subscribers / maxVal) * plotHeight)
            const custX = centerX - barWidth - barGap / 2
            const custY = padTop + plotHeight - custH
            const subX = centerX + barGap / 2
            const subY = padTop + plotHeight - subH
            const isHovered = hoveredIdx === idx

            return (
              <g
                key={item.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                {/* Hover Backdrop Highlight */}
                {isHovered && (
                  <rect
                    x={centerX - slotWidth / 2 + 6}
                    y={padTop}
                    width={slotWidth - 12}
                    height={plotHeight}
                    fill="rgba(74, 133, 246, 0.05)"
                    rx="6"
                  />
                )}

                {/* Customers Bar (Blue) */}
                <rect
                  x={custX}
                  y={custY}
                  width={barWidth}
                  height={custH}
                  fill="#4a85f6"
                  rx="4"
                  ry="4"
                  style={{
                    filter: isHovered ? 'drop-shadow(0 2px 6px rgba(74, 133, 246, 0.45))' : 'none',
                    transition: 'all 0.16s ease',
                  }}
                />

                {/* Subscribers Bar (Green) */}
                <rect
                  x={subX}
                  y={subY}
                  width={barWidth}
                  height={subH}
                  fill="#48bb78"
                  rx="4"
                  ry="4"
                  style={{
                    filter: isHovered ? 'drop-shadow(0 2px 6px rgba(72, 187, 120, 0.45))' : 'none',
                    transition: 'all 0.16s ease',
                  }}
                />

                {/* X-axis Labels */}
                <text
                  x={centerX}
                  y={padTop + plotHeight + 17}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight={isHovered ? '700' : '650'}
                  fill={isHovered ? '#1e293b' : '#4a5850'}
                >
                  {item.label}
                </text>
                <text
                  x={centerX}
                  y={padTop + plotHeight + 30}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="500"
                  fill="#94a3b8"
                >
                  {item.subLabel}
                </text>
              </g>
            )
          })}
        </svg>

        {/* Floating Tooltip */}
        {hoveredIdx !== null && items[hoveredIdx] && (
          <div
            className="bar-chart-tooltip"
            style={{
              left: `${((padLeft + (hoveredIdx + 0.5) * slotWidth) / svgWidth) * 100}%`,
              top: '12%',
            }}
          >
            <span className="tooltip-month">
              {items[hoveredIdx].label} {items[hoveredIdx].subLabel}
            </span>
            <div className="tooltip-stat">
              <span className="tooltip-dot blue" />
              <span>Customers: <strong>{items[hoveredIdx].customers.toLocaleString()}</strong></span>
            </div>
            <div className="tooltip-stat">
              <span className="tooltip-dot green" />
              <span>Subscribers: <strong>{items[hoveredIdx].subscribers.toLocaleString()}</strong></span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ── 2. Donut Pie Chart: Books Sold Breakdown (Matching Image 1) ── */
function getDonutArcPath(cx, cy, rInner, rOuter, startAngle, endAngle) {
  const delta = endAngle - startAngle
  const safeEnd = delta >= 2 * Math.PI ? startAngle + 2 * Math.PI - 0.0001 : endAngle

  const x1 = cx + rOuter * Math.cos(startAngle)
  const y1 = cy + rOuter * Math.sin(startAngle)
  const x2 = cx + rOuter * Math.cos(safeEnd)
  const y2 = cy + rOuter * Math.sin(safeEnd)

  const x3 = cx + rInner * Math.cos(safeEnd)
  const y3 = cy + rInner * Math.sin(safeEnd)
  const x4 = cx + rInner * Math.cos(startAngle)
  const y4 = cy + rInner * Math.sin(startAngle)

  const largeArc = delta > Math.PI ? 1 : 0

  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} ` +
         `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} ` +
         `L ${x3.toFixed(2)} ${y3.toFixed(2)} ` +
         `A ${rInner} ${rInner} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`
}

function BooksSoldPieChart({ data, timeframeLabel }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  const slicesData = data?.slices || []
  if (slicesData.length === 0) {
    return (
      <div className="dashboard-chart-card">
        <h2>Books Sold Breakdown</h2>
        <p>Analytics data is not available from the API.</p>
      </div>
    )
  }
  const totalCopiesSold = data?.totalSold || slicesData.reduce((sum, item) => sum + item.count, 0)
  const cx = 150
  const cy = 100
  const rOuter = 80
  const rInner = 50

  let currentAngle = -Math.PI / 2

  const slices = slicesData.map((item, idx) => {
    const sliceAngle = (item.percentage / 100) * 2 * Math.PI
    const startAngle = currentAngle
    const endAngle = currentAngle + sliceAngle
    const midAngle = currentAngle + sliceAngle / 2
    currentAngle += sliceAngle

    const isHovered = hoveredIdx === idx
    const effOuter = isHovered ? rOuter + 4 : rOuter
    const path = getDonutArcPath(cx, cy, rInner, effOuter, startAngle, endAngle)

    const labelR = (rInner + effOuter) / 2
    const labelX = cx + labelR * Math.cos(midAngle)
    const labelY = cy + labelR * Math.sin(midAngle)

    return {
      ...item,
      path,
      labelX,
      labelY,
      isHovered,
    }
  })

  const activeItem = hoveredIdx !== null ? slicesData[hoveredIdx] : null

  return (
    <div className="dashboard-chart-card books-sold-card">
      <div className="dashboard-chart-head">
        <div className="dashboard-chart-title-wrap">
          <h2>Books Sold Breakdown</h2>
          <p>{timeframeLabel} • Distribution of books sold across genres</p>
        </div>
      </div>

      <div className="donut-chart-container">
        <svg viewBox="0 0 300 200" className="donut-svg-chart">
          {slices.map((slice, idx) => (
            <g
              key={slice.category}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              <path
                d={slice.path}
                fill={slice.color}
                style={{
                  filter: slice.isHovered ? `drop-shadow(0 3px 8px ${slice.color}66)` : 'none',
                  transition: 'all 0.16s ease',
                  opacity: hoveredIdx !== null && !slice.isHovered ? 0.65 : 1,
                }}
              />
              {slice.percentage >= 10 && (
                <text
                  x={slice.labelX}
                  y={slice.labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#ffffff"
                  fontSize="10.5"
                  fontWeight="700"
                  pointerEvents="none"
                >
                  {slice.percentage}%
                </text>
              )}
            </g>
          ))}

          {/* Center Cutout Text */}
          <text
            x={cx}
            y={cy - 4}
            textAnchor="middle"
            fontSize="18"
            fontWeight="800"
            fill="#1e293b"
          >
            {activeItem ? activeItem.count.toLocaleString() : totalCopiesSold.toLocaleString()}
          </text>
          <text
            x={cx}
            y={cy + 13}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill="#64748b"
          >
            {activeItem ? activeItem.shortName : 'Books Sold'}
          </text>
        </svg>
      </div>

      {/* Legend Matching Image 1 */}
      <div className="pie-legend-row">
        {slicesData.map((item, idx) => (
          <div
            key={item.category}
            className={`pie-legend-item ${hoveredIdx === idx ? 'active' : ''}`}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            title={`${item.category}: ${item.count} books (${item.percentage}%)`}
          >
            <span className="pie-legend-dot" style={{ background: item.color }} />
            <span className="pie-legend-text">
              {item.shortName} <span className="pie-legend-count">({item.count})</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── 3. Sales Analytics Line Chart ── */
function SalesReportGraph({ salesData, metric }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  const points = salesData?.points || []
  if (points.length === 0) {
    return (
      <section className="sales-graph-section">
        <h2>Sales Analytics</h2>
        <p>Sales analytics data is not available from the API.</p>
      </section>
    )
  }
  const svgWidth = 820
  const svgHeight = 175
  const paddingLeft = 58
  const paddingRight = 24
  const paddingTop = 18
  const paddingBottom = 32

  const plotWidth = svgWidth - paddingLeft - paddingRight
  const plotHeight = svgHeight - paddingTop - paddingBottom

  const values = points.map((p) => (metric === 'revenue' ? p.revenue : p.copies))
  const maxRaw = Math.max(...values, 1)
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxRaw)))
  const maxValue = Math.ceil((maxRaw * 1.15) / magnitude) * magnitude

  const coords = points.map((p, i) => {
    const x = points.length === 1
      ? paddingLeft + plotWidth / 2
      : paddingLeft + (i / (points.length - 1)) * plotWidth
    const val = metric === 'revenue' ? p.revenue : p.copies
    const y = paddingTop + plotHeight - (val / maxValue) * plotHeight
    return { x, y, data: p, val }
  })

  const getCatmullRomPath = (pts) => {
    if (!pts || pts.length === 0) return ''
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i === 0 ? 0 : i - 1]
      const p1 = pts[i]
      const p2 = pts[i + 1]
      const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1]
      const cp1x = p1.x + (p2.x - p0.x) / 6
      const cp1y = p1.y + (p2.y - p0.y) / 6
      const cp2x = p2.x - (p3.x - p1.x) / 6
      const cp2y = p2.y - (p3.y - p1.y) / 6
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
    }
    return d
  }

  const linePath = getCatmullRomPath(coords)
  const baseY = paddingTop + plotHeight
  const areaPath = coords.length > 0
    ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY} L ${coords[0].x.toFixed(1)} ${baseY} Z`
    : ''

  const formatY = (v) => {
    if (metric === 'revenue') {
      if (v >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`
      if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`
      if (v >= 1000) return `₹${(v / 1000).toFixed(0)}k`
      return `₹${v}`
    }
    if (v >= 1000) return `${(v / 1000).toFixed(1)}k`
    return `${v}`
  }

  const yTicks = [0, 0.33, 0.66, 1].map((frac) => {
    const val = Math.round(maxValue * frac)
    const y = paddingTop + plotHeight - frac * plotHeight
    return { val, y }
  })

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const mouseX = ((e.clientX - rect.left) / rect.width) * svgWidth
    let closestIdx = 0
    let minDiff = Infinity
    coords.forEach((pt, idx) => {
      const diff = Math.abs(pt.x - mouseX)
      if (diff < minDiff) { minDiff = diff; closestIdx = idx }
    })
    setHoveredIdx(closestIdx)
  }

  const activePt = hoveredIdx !== null ? coords[hoveredIdx] : null

  return (
    <section className="sales-graph-section">
      <div className="sales-graph-head">
        <div className="sales-graph-header-left">
          <div className="sales-metric-headline">
            <span className="sales-headline-title">Sales Analytics</span>
            <span className="sales-badge-growth">
              <svg viewBox="0 0 16 16" width="10" height="10" fill="currentColor">
                <path d="M8 3.5l4.5 5.5h-9L8 3.5z" />
              </svg>
              {salesData.growth}
            </span>
          </div>
          <div className="sales-headline-stats">
            <strong className="sales-headline-val">
              {metric === 'revenue' ? salesData.totalRevenue : salesData.totalCopies}
            </strong>
            <span className="sales-headline-sub">
              {metric === 'revenue' ? `• ${salesData.totalCopies} books sold` : `• ${salesData.totalRevenue} total revenue`}
            </span>
          </div>
        </div>
      </div>

      <div className="sales-svg-container">
        <svg className="sales-svg-chart" viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="none" onMouseMove={handleMouseMove} onMouseLeave={() => setHoveredIdx(null)}>
          <defs>
            <linearGradient id="proSalesAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#54ae44" stopOpacity="0.22" />
              <stop offset="75%" stopColor="#54ae44" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#54ae44" stopOpacity="0.00" />
            </linearGradient>
            <filter id="proLineGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#54ae44" floodOpacity="0.32" />
            </filter>
          </defs>
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line x1={paddingLeft} y1={tick.y} x2={svgWidth - paddingRight} y2={tick.y} stroke="#eef3ef" strokeDasharray={idx === 0 ? 'none' : '4 4'} strokeWidth="1" />
              <text x={paddingLeft - 10} y={tick.y + 3.5} textAnchor="end" fontSize="9.5" fill="#8fa096" fontWeight="500">{formatY(tick.val)}</text>
            </g>
          ))}
          <path d={areaPath} fill="url(#proSalesAreaGrad)" />
          <path d={linePath} fill="none" stroke="#54ae44" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" filter="url(#proLineGlow)" />
          {activePt && <line x1={activePt.x} y1={paddingTop} x2={activePt.x} y2={baseY} stroke="rgba(84, 174, 68, 0.45)" strokeDasharray="3 3" strokeWidth="1.5" />}
          {coords.map((pt, idx) => <circle key={idx} cx={pt.x} cy={pt.y} r="3.5" fill="#ffffff" stroke="#54ae44" strokeWidth="2" />)}
          {activePt && (
            <g>
              <circle cx={activePt.x} cy={activePt.y} r="9" fill="rgba(84, 174, 68, 0.22)" stroke="#54ae44" strokeWidth="1.5" />
              <circle cx={activePt.x} cy={activePt.y} r="4.5" fill="#54ae44" stroke="#ffffff" strokeWidth="2.5" />
            </g>
          )}
          {coords.map((pt, idx) => (
            <text key={idx} x={pt.x} y={paddingTop + plotHeight + 19} textAnchor="middle" fontSize="10.5" fill={activePt?.data.name === pt.data.name ? '#1a261f' : '#85948b'} fontWeight={activePt?.data.name === pt.data.name ? '700' : '600'}>
              {pt.data.name}
            </text>
          ))}
        </svg>
        {activePt && (
          <div className="sales-graph-tooltip" style={{ left: `${(activePt.x / svgWidth) * 100}%`, top: `${(activePt.y / svgHeight) * 100}%` }}>
            <span className="tooltip-period">{activePt.data.name}</span>
            <span className="tooltip-val">
              {metric === 'revenue' ? `₹ ${activePt.data.revenue.toLocaleString('en-IN')}` : `${activePt.data.copies.toLocaleString()} Books`}
            </span>
            <span className="tooltip-sub">
              {metric === 'revenue' ? `${activePt.data.copies} copies sold` : `₹ ${activePt.data.revenue.toLocaleString('en-IN')} revenue`}
            </span>
          </div>
        )}
      </div>

      <div className="sales-graph-footer">
        <div className="sales-footer-item">
          <span className="sales-footer-dot" />
          <span>Active Period: <strong>{salesData.label || 'Active Range'}</strong></span>
        </div>
        <div className="sales-footer-item">
          <span>Top Genre: <strong>{salesData.topCategory}</strong></span>
        </div>
        <div className="sales-footer-item">
          <span>Peak: <strong>{salesData.peak}</strong></span>
        </div>
      </div>
    </section>
  )
}

const DASHBOARD_CSS = `
/* Dashboard Modern Page */
.dashboard-modern-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 24px 32px 28px;
  overflow: auto;
  background: #fff;
}
.dashboard-modern-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
}
.dashboard-modern-title h1 {
  margin: 0 0 4px;
  color: #54ae44;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.2px;
}
.dashboard-modern-title p {
  margin: 0;
  color: #9aa39d;
  font-size: 12px;
}
.dashboard-modern-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.sales-select-wrap {
  position: relative;
  display: inline-flex;
}
.sales-dropdown-select {
  height: 36px;
  padding: 0 14px;
  border: 1.5px solid #d4ebd0;
  border-radius: 8px;
  outline: none;
  background: #f8faf9;
  color: #1e293b;
  font: 600 12.5px var(--dashboard-font);
  cursor: pointer;
  transition: all 0.16s ease;
}
.sales-dropdown-select:hover,
.sales-dropdown-select:focus {
  border-color: #54ae44;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.12);
}

.dashboard-summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.dashboard-revenue-grid {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.dashboard-summary-grid .stat-card,
.dashboard-revenue-grid .stat-card,
.stat-card {
  position: relative;
  background: #ffffff;
  border: 1px solid #edf2ee;
  border-radius: 12px;
  padding: 22px 24px 20px;
  min-height: 132px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: none;
  box-sizing: border-box;
}
.dashboard-summary-grid .stat-title,
.dashboard-revenue-grid .stat-title,
.stat-title {
  color: #718278;
  font-size: 13px;
  font-weight: 500;
  margin: 0;
  line-height: 1.2;
}
.dashboard-summary-grid .stat-value,
.dashboard-revenue-grid .stat-value,
.stat-value {
  margin: 12px 0 10px 0;
  color: #1a2520;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.3px;
  display: block;
}
.dashboard-summary-grid .stat-icon,
.dashboard-revenue-grid .stat-icon,
.stat-icon {
  position: absolute;
  top: 18px;
  right: 20px;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.stat-icon svg,
.stat-icon .ui-icon {
  width: 22px;
  height: 22px;
  stroke-width: 1.8px;
  display: block;
}
.stat-icon.purple {
  background: #f3e8ff;
  color: #a855f7;
}
.stat-icon.yellow {
  background: #fef3c7;
  color: #f59e0b;
}
.stat-icon.green {
  background: #d1fae5;
  color: #10b981;
}
.stat-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fecdd3;
  color: #e11d48;
  font-size: 10.5px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  box-shadow: 0 1px 3px rgba(225, 29, 72, 0.2);
}
.dashboard-summary-grid .stat-card p,
.dashboard-revenue-grid .stat-card p,
.stat-card p {
  margin: 0;
  font-size: 11.5px;
  color: #8fa096;
  display: flex;
  align-items: center;
  gap: 4px;
  line-height: 1.3;
}
.dashboard-summary-grid .stat-card p b,
.dashboard-revenue-grid .stat-card p b,
.stat-card p b {
  color: #10b981;
  font-weight: 600;
}
.dashboard-summary-grid .stat-card p.down b,
.dashboard-revenue-grid .stat-card p.down b,
.stat-card p.down b {
  color: #ef4444;
}

/* ── Analytics Row (Bar Chart + Donut Chart) ── */
.dashboard-analytics-row {
  display: grid;
  grid-template-columns: minmax(0, 1.8fr) minmax(0, 1.2fr);
  gap: 16px;
  margin-top: 14px;
}

.dashboard-chart-card {
  background: #ffffff;
  border: 1px solid #edf2ee;
  border-radius: 14px;
  padding: 20px 22px 18px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-sizing: border-box;
  box-shadow: 0 2px 10px rgba(24, 36, 30, 0.03);
}

.dashboard-chart-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.dashboard-chart-title-wrap h2 {
  margin: 0 0 3px;
  color: #1e293b;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.2px;
}

.dashboard-chart-title-wrap p {
  margin: 0;
  color: #8fa096;
  font-size: 11.5px;
}

.chart-legend-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.chart-legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: #4a5850;
}

.chart-legend-pill {
  width: 10px;
  height: 10px;
  border-radius: 3px;
}

.chart-svg-wrap {
  position: relative;
  width: 100%;
  height: 205px;
}

.dashboard-svg-chart {
  width: 100%;
  height: 100%;
  overflow: visible;
}

.bar-chart-tooltip {
  position: absolute;
  transform: translate(-50%, -100%);
  background: #1e293b;
  color: #ffffff;
  padding: 8px 12px;
  border-radius: 8px;
  pointer-events: none;
  font-size: 11px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
  white-space: nowrap;
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.bar-chart-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border-width: 5px;
  border-style: solid;
  border-color: #1e293b transparent transparent transparent;
}

.tooltip-month {
  font-weight: 700;
  color: #94a3b8;
  font-size: 10.5px;
  text-transform: uppercase;
  margin-bottom: 2px;
}

.tooltip-stat {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #e2e8f0;
}

.tooltip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.tooltip-dot.blue { background: #4a85f6; }
.tooltip-dot.green { background: #48bb78; }

/* Donut Chart styles */
.donut-chart-container {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 170px;
  margin: 4px 0;
}

.donut-svg-chart {
  width: 100%;
  height: 100%;
  max-width: 290px;
  overflow: visible;
}

.pie-legend-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px 14px;
  padding-top: 10px;
  border-top: 1px solid #f1f5f3;
  margin-top: 4px;
}

.pie-legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  transition: all 0.15s ease;
}

.pie-legend-item.active {
  color: #0f172a;
  transform: scale(1.04);
}

.pie-legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.pie-legend-count {
  color: #94a3b8;
  font-weight: 500;
}

/* Sales Report Graph */
.sales-graph-section {
  background: #ffffff;
  border: 1px solid #e7eee9;
  border-radius: 14px;
  padding: 18px 22px 14px;
  margin-top: 14px;
  box-shadow: 0 2px 12px rgba(24, 36, 30, 0.04);
}
.sales-graph-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.sales-graph-header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}
.sales-metric-headline {
  display: flex;
  align-items: center;
  gap: 8px;
}
.sales-headline-title {
  font-size: 16px;
  font-weight: 700;
  color: #1e293b;
}
.sales-badge-growth {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 700;
  background: #dcfce7;
  color: #166534;
}
.sales-headline-stats {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.sales-headline-val {
  font-size: 18px;
  font-weight: 700;
  color: #1e293b;
}
.sales-headline-sub {
  font-size: 12px;
  color: #8fa096;
}

.sales-svg-container {
  position: relative;
  width: 100%;
  height: 180px;
}
.sales-svg-chart {
  width: 100%;
  height: 100%;
  overflow: visible;
}
.sales-graph-tooltip {
  position: absolute;
  transform: translate(-50%, -100%);
  background: #1e293b;
  color: #ffffff;
  padding: 6px 10px;
  border-radius: 6px;
  pointer-events: none;
  font-size: 11px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);
  white-space: nowrap;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.sales-graph-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border-width: 5px;
  border-style: solid;
  border-color: #1e293b transparent transparent transparent;
}
.tooltip-period {
  font-weight: 600;
  color: #a7d79d;
  font-size: 10px;
  text-transform: uppercase;
}
.tooltip-val {
  font-size: 13px;
  font-weight: 700;
  margin: 1px 0;
}
.tooltip-sub {
  font-size: 10px;
  color: #cfd8d3;
}
.sales-graph-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid #edf2ee;
  margin-top: 6px;
  font-size: 11px;
  color: #7d8b83;
}
.sales-footer-item {
  display: flex;
  align-items: center;
  gap: 6px;
}
.sales-footer-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #54ae44;
}
@media (max-width: 1024px) {
  .dashboard-analytics-row {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 850px) {
  .sales-graph-head { flex-direction: column; align-items: flex-start; }
  .sales-graph-footer { flex-direction: column; align-items: flex-start; }
  .dashboard-summary-grid, .dashboard-revenue-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 600px) {
  .dashboard-modern-page { padding: 18px 14px 24px; }
  .dashboard-modern-header { flex-direction: column; }
  .dashboard-summary-grid, .dashboard-revenue-grid { grid-template-columns: 1fr; }
}
`

const PIE_COLORS = ['#54ae44', '#4a85f6', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b']

function formatIsoShort(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

function buildTimeBuckets(timeframe, customRange = {}) {
  const now = new Date()
  const buckets = []

  if (timeframe === 'Today') {
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
    const slots = ['12 AM', '4 AM', '8 AM', '12 PM', '4 PM', '8 PM']
    for (let i = 0; i < 6; i++) {
      const start = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate(), i * 4, 0, 0, 0)
      const end = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate(), (i + 1) * 4, 0, 0, 0)
      buckets.push({
        label: slots[i],
        subLabel: dayStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        start,
        end,
      })
    }
    return buckets
  }

  if (timeframe === 'This Week') {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    for (let i = 6; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 0, 0, 0, 0)
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1, 0, 0, 0, 0)
      buckets.push({
        label: dayNames[start.getDay()],
        subLabel: start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        start,
        end,
      })
    }
    return buckets
  }

  if (timeframe === 'This Month') {
    for (let i = 3; i >= 0; i--) {
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1 - i * 7, 0, 0, 0, 0)
      const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 7, 0, 0, 0, 0)
      const endDisplay = new Date(end.getTime() - 1)
      buckets.push({
        label: `Wk ${4 - i}`,
        subLabel: `${start.getDate()}-${endDisplay.getDate()} ${endDisplay.toLocaleDateString('en-IN', { month: 'short' })}`,
        start,
        end,
      })
    }
    return buckets
  }

  if (timeframe === 'Custom' && customRange?.start) {
    const [sy, sm, sd] = customRange.start.split('-').map(Number)
    const endIso = customRange.end || customRange.start
    const [ey, em, ed] = endIso.split('-').map(Number)
    const rangeStart = new Date(sy, sm - 1, sd, 0, 0, 0, 0)
    const rangeEnd = new Date(ey, em - 1, ed + 1, 0, 0, 0, 0)
    const totalDays = Math.max(1, Math.round((rangeEnd - rangeStart) / (24 * 60 * 60 * 1000)))

    if (totalDays <= 14) {
      for (let i = 0; i < totalDays; i++) {
        const start = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), rangeStart.getDate() + i, 0, 0, 0, 0)
        const end = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), rangeStart.getDate() + i + 1, 0, 0, 0, 0)
        buckets.push({
          label: start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
          subLabel: String(start.getFullYear()),
          start,
          end,
        })
      }
      return buckets
    }

    const sliceCount = Math.min(8, totalDays)
    const stepMs = (rangeEnd - rangeStart) / sliceCount
    for (let i = 0; i < sliceCount; i++) {
      const start = new Date(rangeStart.getTime() + i * stepMs)
      const end = new Date(rangeStart.getTime() + (i + 1) * stepMs)
      buckets.push({
        label: start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        subLabel: String(start.getFullYear()),
        start,
        end,
      })
    }
    return buckets
  }

  // All: last 6 years up to current year
  const currentYear = now.getFullYear()
  for (let i = 5; i >= 0; i--) {
    const yr = currentYear - i
    const start = new Date(yr, 0, 1, 0, 0, 0, 0)
    const end = new Date(yr + 1, 0, 1, 0, 0, 0, 0)
    buckets.push({
      label: String(yr),
      subLabel: 'Annual',
      start,
      end,
    })
  }
  return buckets
}

function getOrderCopies(order) {
  if (Array.isArray(order?.items) && order.items.length > 0) {
    return order.items.reduce((sum, item) => sum + Math.max(1, Number(item?.qty ?? item?.quantity ?? 1)), 0)
  }
  return 1
}

function buildDashboardAnalytics(rawData, timeframe, customRange = {}) {
  const { books, users, orders, subscriptions } = rawData
  const buckets = buildTimeBuckets(timeframe, customRange)
  const rangeStart = buckets[0]?.start
  const rangeEnd = buckets[buckets.length - 1]?.end

  const customerUsers = users.filter((u) => !u.role || String(u.role).toLowerCase() === 'customer')
  const validOrders = orders.filter((o) => !['cancelled', 'refunded'].includes(String(o.status || '').toLowerCase()))

  // 1. Bar chart items (Customers vs Subscribers)
  const barItems = buckets.map((b) => {
    const customers = customerUsers.filter((u) => {
      if (!u.created_at) return false
      const d = new Date(u.created_at)
      return d >= b.start && d < b.end
    }).length

    const subscribers = subscriptions.filter((s) => {
      if (!s.created_at) return false
      const d = new Date(s.created_at)
      return d >= b.start && d < b.end
    }).length

    return {
      label: b.label,
      subLabel: b.subLabel,
      customers,
      subscribers,
    }
  })

  const rawBarMax = Math.max(4, ...barItems.flatMap((i) => [i.customers, i.subscribers]))
  const barStep = rawBarMax <= 10 ? 2 : Math.pow(10, Math.floor(Math.log10(rawBarMax)))
  const barMaxVal = Math.ceil(rawBarMax / barStep) * barStep
  const barTicks = [
    barMaxVal,
    Math.round(barMaxVal * 0.75),
    Math.round(barMaxVal * 0.5),
    Math.round(barMaxVal * 0.25),
    0,
  ]

  // 2. Pie chart slices (Books Sold Breakdown by genre)
  const bookCategoryById = new Map()
  books.forEach((b) => {
    const cat = b.category || 'General'
    if (b.id) bookCategoryById.set(String(b.id), cat)
    if (b.book_id) bookCategoryById.set(String(b.book_id), cat)
  })

  const ordersInRange = validOrders.filter((o) => {
    if (!o.created_at || !rangeStart || !rangeEnd) return false
    const d = new Date(o.created_at)
    return d >= rangeStart && d < rangeEnd
  })

  const categoryCounts = new Map()
  const addCategoryCount = (cat, qty) => {
    const key = (cat || 'General').trim() || 'General'
    categoryCounts.set(key, (categoryCounts.get(key) || 0) + qty)
  }

  const ordersForPie = ordersInRange.length > 0 ? ordersInRange : validOrders
  ordersForPie.forEach((o) => {
    if (Array.isArray(o.items) && o.items.length > 0) {
      o.items.forEach((item) => {
        const qty = Math.max(1, Number(item?.qty ?? item?.quantity ?? 1))
        const cat = item?.category || bookCategoryById.get(String(item?.book_id || item?.bookId || item?.id || '')) || 'General'
        addCategoryCount(cat, qty)
      })
    } else {
      addCategoryCount('General', 1)
    }
  })

  // If there are no orders yet, show real catalog distribution across genres
  if (categoryCounts.size === 0 && books.length > 0) {
    books.forEach((b) => addCategoryCount(b.category || 'General', 1))
  }

  const sortedCategories = Array.from(categoryCounts.entries()).sort((a, b) => b[1] - a[1])
  const topCategories = sortedCategories.slice(0, 5)
  const otherCount = sortedCategories.slice(5).reduce((sum, [, c]) => sum + c, 0)
  if (otherCount > 0) topCategories.push(['Other', otherCount])

  const totalSold = topCategories.reduce((sum, [, c]) => sum + c, 0)
  let runningPct = 0
  const pieSlices = topCategories.map(([category, count], idx) => {
    const isLast = idx === topCategories.length - 1
    const pct = totalSold > 0
      ? (isLast ? Math.max(0, 100 - runningPct) : Math.round((count / totalSold) * 100))
      : 0
    runningPct += pct
    return {
      category,
      shortName: category.length > 14 ? `${category.slice(0, 12)}…` : category,
      count,
      percentage: pct,
      color: PIE_COLORS[idx % PIE_COLORS.length],
    }
  })

  // 3. Sales Analytics points
  const salesPoints = buckets.map((b) => {
    const bucketOrders = validOrders.filter((o) => {
      if (!o.created_at) return false
      const d = new Date(o.created_at)
      return d >= b.start && d < b.end
    })
    const bucketSubs = subscriptions.filter((s) => {
      if (!s.created_at) return false
      const d = new Date(s.created_at)
      return d >= b.start && d < b.end
    })

    const orderRev = bucketOrders.reduce((sum, o) => sum + Number(o.total || 0), 0)
    const subRev = bucketSubs.reduce((sum, s) => sum + Number(s.amount || 0), 0)
    const copies = bucketOrders.reduce((sum, o) => sum + getOrderCopies(o), 0)

    return {
      name: b.label,
      revenue: orderRev + subRev,
      copies,
    }
  })

  const periodRevenue = salesPoints.reduce((sum, p) => sum + p.revenue, 0)
  const periodCopies = salesPoints.reduce((sum, p) => sum + p.copies, 0)
  const prevPt = salesPoints.length >= 2 ? salesPoints[salesPoints.length - 2] : null
  const lastPt = salesPoints.length >= 1 ? salesPoints[salesPoints.length - 1] : null
  let growthStr = '0%'
  if (prevPt && lastPt && prevPt.revenue > 0) {
    const pct = Math.round(((lastPt.revenue - prevPt.revenue) / prevPt.revenue) * 100)
    growthStr = `${pct >= 0 ? '+' : ''}${pct}%`
  } else if (lastPt && lastPt.revenue > 0) {
    growthStr = '+100%'
  }

  const peakPt = salesPoints.reduce(
    (best, p) => (p.revenue > best.revenue ? p : best),
    salesPoints[0] || { name: '—', revenue: 0 }
  )

  const periodLabel = timeframe === 'Custom' && customRange?.start
    ? `${formatIsoShort(customRange.start)} – ${formatIsoShort(customRange.end || customRange.start)}`
    : (TIMEFRAME_LABELS[timeframe] || 'Today')

  return {
    periodLabel,
    sales: {
      points: salesPoints,
      growth: growthStr,
      totalRevenue: `₹ ${periodRevenue.toLocaleString('en-IN')}`,
      totalCopies: periodCopies.toLocaleString('en-IN'),
      label: periodLabel,
      topCategory: pieSlices[0]?.category || '—',
      peak: peakPt ? `${peakPt.name} (₹ ${peakPt.revenue.toLocaleString('en-IN')})` : '—',
    },
    barChart: {
      items: barItems,
      maxVal: barMaxVal,
      ticks: barTicks,
    },
    pieChart: {
      slices: pieSlices,
      totalSold,
    },
  }
}

export default function DashboardHome() {
  const [counts, setCounts] = useState({
    books: null,
    authors: null,
    vendors: null,
    customers: null,
    orders: null,
    subscriptions: null,
  })
  const [totalRevenue, setTotalRevenue] = useState(0)
  const [analyticsRaw, setAnalyticsRaw] = useState({
    books: [],
    users: [],
    orders: [],
    subscriptions: [],
  })
  const [loadError, setLoadError] = useState('')

  // Unified global timeframe controller for ALL 3 charts
  const [timeframe, setTimeframe] = useState('Today')
  const [customRange, setCustomRange] = useState({ start: '', end: '' })
  const metric = 'revenue'

  useEffect(() => {
    let isMounted = true
    const fetchDashboardData = async () => {
      try {
        const [booksRes, authorsRes, vendorsRes, usersRes, ordersRes, subsRes] = await Promise.allSettled([
          supabase.from('books').select('id, book_id, category, status, created_at'),
          supabase.from('authors').select('id', { count: 'exact', head: true }),
          supabase.from('vendors').select('id', { count: 'exact', head: true }),
          supabase.from('users').select('id, role, status, created_at'),
          supabase.from('orders').select('id, total, items, status, created_at'),
          supabase.from('subscriptions').select('id, amount, status, created_at'),
        ])

        const errors = []
        const booksRows = booksRes.status === 'fulfilled' && !booksRes.value.error
          ? (booksRes.value.data || [])
          : (errors.push('books'), [])
        const authorsCount = authorsRes.status === 'fulfilled' && !authorsRes.value.error
          ? (authorsRes.value.count ?? 0)
          : (errors.push('authors'), null)
        const vendorsCount = vendorsRes.status === 'fulfilled' && !vendorsRes.value.error
          ? (vendorsRes.value.count ?? 0)
          : (errors.push('vendors'), null)
        const usersRows = usersRes.status === 'fulfilled' && !usersRes.value.error
          ? (usersRes.value.data || [])
          : (errors.push('users'), [])
        const ordersRows = ordersRes.status === 'fulfilled' && !ordersRes.value.error
          ? (ordersRes.value.data || [])
          : (errors.push('orders'), [])
        const subsRows = subsRes.status === 'fulfilled' && !subsRes.value.error
          ? (subsRes.value.data || [])
          : (errors.push('subscriptions'), [])

        const customersCount = usersRows.filter((u) => !u.role || String(u.role).toLowerCase() === 'customer').length
        const activeSubsCount = subsRows.filter((s) => String(s.status || '').toLowerCase() === 'active').length

        const orderRevenue = ordersRows
          .filter((o) => !['cancelled', 'refunded'].includes(String(o.status || '').toLowerCase()))
          .reduce((sum, o) => sum + Number(o.total || 0), 0)
        const subRevenue = subsRows
          .filter((s) => String(s.status || '').toLowerCase() !== 'cancelled')
          .reduce((sum, s) => sum + Number(s.amount || 0), 0)

        if (isMounted) {
          setCounts({
            books: booksRows.length,
            authors: authorsCount,
            vendors: vendorsCount,
            customers: customersCount,
            orders: ordersRows.length,
            subscriptions: activeSubsCount,
          })
          setTotalRevenue(orderRevenue + subRevenue)
          setAnalyticsRaw({
            books: booksRows,
            users: usersRows,
            orders: ordersRows,
            subscriptions: subsRows,
          })
          if (errors.length > 0) {
            setLoadError(`Unable to load ${errors.join(', ')} data.`)
          } else {
            setLoadError('')
          }
        }
      } catch (requestError) {
        if (isMounted) setLoadError(requestError.message || 'Unable to load dashboard totals.')
      }
    }
    fetchDashboardData()
    return () => { isMounted = false }
  }, [])

  const currentData = buildDashboardAnalytics(analyticsRaw, timeframe, customRange)

  return (
    <section className="dashboard-modern-page">
      <style dangerouslySetInnerHTML={{ __html: DASHBOARD_CSS }} />

      {/* Dashboard Header with Single Unified Controller */}
      <div className="dashboard-modern-header">
        <div className="dashboard-modern-title">
          <h1>Dashboard</h1>
          <p>Performance Analysis & Overview</p>
        </div>

        {/* Single Filter Controller: Controls All 3 Visualizations */}
        <div className="dashboard-modern-actions">
          <DashboardDateFilter
            timeframe={timeframe}
            customRange={customRange}
            onChangeTimeframe={setTimeframe}
            onApplyCustomRange={setCustomRange}
          />
        </div>
      </div>

      {/* Top Stat Cards */}
      <div className="dashboard-summary-grid">
        <Stat title="Total Books" value={counts.books ?? 0} icon="books" tone="purple" />
        <Stat title="Total Authors" value={counts.authors ?? 0} icon="author" tone="yellow" />
        <Stat title="Total Vendors" value={counts.vendors ?? 0} icon="vendor" tone="green" />
      </div>

      {loadError && <p className="books-load-error" role="alert">{loadError}</p>}

      <div className="dashboard-revenue-grid">
        <Stat
          title="Total Revenue"
          value={`₹ ${totalRevenue.toLocaleString('en-IN')}`}
          icon="chart"
          tone="green"
        />
        <Stat
          title="Total Customers"
          value={counts.customers ?? 0}
          icon="customer"
          tone="purple"
        />
        <Stat
          title="Orders / Subscriptions"
          value={`${counts.orders ?? 0} / ${counts.subscriptions ?? 0}`}
          icon="books"
          tone="yellow"
        />
      </div>

      {/* Analytics Row: Customers vs Subscribers Bar Chart + Books Sold Pie Chart */}
      <div className="dashboard-analytics-row">
        <CustomerSubscriberBarChart
          data={currentData.barChart}
          timeframeLabel={currentData.periodLabel}
        />
        <BooksSoldPieChart
          data={currentData.pieChart}
          timeframeLabel={currentData.periodLabel}
        />
      </div>

      {/* Sales Analytics Line Chart */}
      <SalesReportGraph
        salesData={currentData.sales}
        metric={metric}
      />
    </section>
  )
}

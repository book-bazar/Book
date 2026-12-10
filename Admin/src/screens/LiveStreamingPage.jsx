import { useState } from 'react'

const LIVE_PAGE_CSS = `
/* ── Live Streaming Page ── */
.live-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(18px, 4vw, 42px);
  background:
    linear-gradient(rgba(84, 174, 68, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(84, 174, 68, 0.045) 1px, transparent 1px),
    linear-gradient(135deg, #ffffff 0%, #fbfdf9 48%, #fff7ee 100%);
  background-size: 32px 32px, 32px 32px, auto;
  overflow: hidden;
  isolation: isolate;
}
.live-page::after {
  content: '';
  position: absolute;
  right: -18%;
  bottom: -28%;
  width: 76%;
  height: 62%;
  background: linear-gradient(135deg, rgba(250, 185, 91, 0.16), rgba(84, 174, 68, 0.12), transparent 70%);
  clip-path: polygon(18% 0, 100% 16%, 82% 100%, 0 78%);
  transform: rotate(-7deg);
  pointer-events: none;
  transition: opacity 300ms ease, transform 500ms ease;
  z-index: 0;
}
.live-page.is-live::after {
  opacity: 0.95;
  transform: rotate(-4deg) translateY(-8px);
}

/* Floating book tiles in background */
.live-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}
.live-particle {
  --rot: -8deg;
  --dx: 14px;
  position: absolute;
  width: 44px;
  height: 31px;
  border: 1px solid rgba(84, 174, 68, 0.18);
  border-radius: 6px 3px 3px 6px;
  background: linear-gradient(90deg, rgba(84, 174, 68, 0.16) 0 24%, rgba(255, 255, 255, 0.9) 24%);
  box-shadow: 0 10px 28px rgba(57, 83, 62, 0.08);
  opacity: 0.55;
  animation: live-book-drift 8.5s ease-in-out infinite;
}
.live-particle::before {
  content: '';
  position: absolute;
  top: 7px;
  left: 16px;
  width: 20px;
  height: 2px;
  border-radius: 2px;
  background: rgba(84, 174, 68, 0.34);
  box-shadow: 0 7px 0 rgba(84, 174, 68, 0.24), 0 14px 0 rgba(226, 143, 67, 0.18);
}
.live-particle::after {
  content: '';
  position: absolute;
  top: 5px;
  bottom: 5px;
  left: 9px;
  width: 2px;
  border-radius: 2px;
  background: rgba(84, 174, 68, 0.38);
}
.live-particle-1 { left: 7%; top: 17%; --rot: -12deg; --dx: 18px; animation-delay: 0s; animation-duration: 7.4s; }
.live-particle-2 { left: 81%; top: 12%; --rot: 10deg; --dx: -18px; animation-delay: 1.1s; animation-duration: 9s; }
.live-particle-3 { left: 16%; top: 74%; --rot: 7deg; --dx: 12px; animation-delay: 2.2s; animation-duration: 8.2s; }
.live-particle-4 { left: 72%; top: 68%; --rot: -6deg; --dx: -12px; animation-delay: 0.5s; animation-duration: 6.8s; }
.live-particle-5 { left: 44%; top: 86%; --rot: 13deg; --dx: 20px; animation-delay: 3s; animation-duration: 10s; }
.live-particle-6 { left: 54%; top: 9%; --rot: -16deg; --dx: -15px; animation-delay: 1.7s; animation-duration: 7.7s; }
.live-particle-7 { left: 90%; top: 44%; --rot: -10deg; --dx: -22px; animation-delay: 3.4s; animation-duration: 8.8s; }
.live-particle-8 { left: 32%; top: 28%; --rot: 15deg; --dx: 11px; animation-delay: 4s; animation-duration: 9.4s; }
.live-particle-9 { left: 5%; top: 49%; --rot: 4deg; --dx: 18px; animation-delay: 2.8s; animation-duration: 8s; }
@keyframes live-book-drift {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(var(--rot)); opacity: 0.34; }
  50% { transform: translate3d(var(--dx), -26px, 0) rotate(calc(var(--rot) + 9deg)); opacity: 0.74; }
}

.live-card {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 22px;
  width: min(820px, 100%);
  min-height: min(650px, calc(100svh - 116px));
  padding: clamp(30px, 5vw, 58px) clamp(24px, 6vw, 72px) clamp(30px, 5vw, 52px);
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: 24px;
  background:
    linear-gradient(#ffffff, #ffffff) padding-box,
    linear-gradient(135deg, rgba(84, 174, 68, 0.45), rgba(244, 171, 79, 0.38), rgba(84, 174, 68, 0.22)) border-box;
  box-shadow: 0 24px 70px rgba(51, 79, 56, 0.11), 0 2px 12px rgba(39, 56, 42, 0.06);
}
.live-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(115deg, transparent 0 35%, rgba(84, 174, 68, 0.06) 45%, transparent 56%),
    linear-gradient(180deg, rgba(255, 249, 242, 0.66), transparent 36%);
  opacity: 0.9;
  pointer-events: none;
}
.live-card.is-live {
  background:
    linear-gradient(#ffffff, #ffffff) padding-box,
    linear-gradient(135deg, rgba(84, 174, 68, 0.75), rgba(245, 116, 88, 0.48), rgba(84, 174, 68, 0.36)) border-box;
}

.live-card-sheen {
  position: absolute;
  top: -24%;
  left: -38%;
  width: 34%;
  height: 150%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.88), transparent);
  transform: rotate(18deg);
  opacity: 0.46;
  animation: live-card-sheen 6.4s ease-in-out infinite;
  pointer-events: none;
}
@keyframes live-card-sheen {
  0%, 28% { transform: translateX(0) rotate(18deg); opacity: 0; }
  45% { opacity: 0.52; }
  68%, 100% { transform: translateX(420%) rotate(18deg); opacity: 0; }
}

.live-card-top {
  position: relative;
  z-index: 2;
  height: 30px;
  display: flex;
  align-items: center;
}
.live-status-off {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #8d9992;
  font-size: 14px;
  font-weight: 650;
}
.live-status-off::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #54ae44;
  box-shadow: 0 0 0 6px rgba(84, 174, 68, 0.12);
  animation: live-ready-dot 1.8s ease-in-out infinite;
}
@keyframes live-ready-dot {
  0%, 100% { transform: scale(0.92); opacity: 0.58; }
  50% { transform: scale(1); opacity: 1; }
}
.live-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 16px;
  border: 1px solid rgba(220, 38, 38, 0.18);
  border-radius: 20px;
  background: #fff1f1;
  color: #dc2626;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.5px;
  box-shadow: 0 8px 22px rgba(220, 38, 38, 0.12);
  animation: blink-badge 1.1s ease-in-out infinite;
}
@keyframes blink-badge { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }

.live-anim-wrap {
  position: relative;
  z-index: 2;
  width: clamp(210px, 28vw, 280px);
  height: clamp(210px, 28vw, 280px);
  display: flex;
  align-items: center;
  justify-content: center;
}
.live-anim-wrap::before {
  content: '';
  position: absolute;
  inset: 18px;
  border-radius: 50%;
  background:
    repeating-conic-gradient(from 12deg, rgba(84, 174, 68, 0.08) 0 7deg, transparent 7deg 22deg),
    radial-gradient(circle, rgba(84, 174, 68, 0.11), transparent 62%);
  opacity: 0.66;
  animation: live-field-turn 16s linear infinite;
}
.live-anim-wrap.go::before {
  animation-duration: 8s;
  opacity: 0.9;
}
@keyframes live-field-turn {
  to { transform: rotate(360deg); }
}

.live-arc {
  position: absolute;
  border-radius: 50%;
  border: 2px solid rgba(84, 174, 68, 0.25);
  opacity: 0.65;
  transition: border-color 400ms, opacity 400ms;
  animation: live-idle-ring 3.6s ease-in-out infinite;
}
.live-arc-1 { width: 112px; height: 112px; animation-delay: 0s; }
.live-arc-2 { width: 174px; height: 174px; animation-delay: 0.5s; }
.live-arc-3 { width: 238px; height: 238px; animation-delay: 1s; }

.live-arc.go { border-color: rgba(84, 174, 68, 0.74); }
.live-arc-1.go { animation: pulse-arc 1.6s ease-out infinite; }
.live-arc-2.go { animation: pulse-arc 1.6s ease-out infinite 0.4s; }
.live-arc-3.go { animation: pulse-arc 1.6s ease-out infinite 0.8s; }
@keyframes live-idle-ring {
  0%, 100% { transform: scale(0.98); opacity: 0.48; }
  50% { transform: scale(1.035); opacity: 0.82; }
}
@keyframes pulse-arc {
  0%   { transform: scale(0.92); opacity: 0.9; }
  70%  { transform: scale(1.06); opacity: 0.3; }
  100% { transform: scale(1.1);  opacity: 0; }
}

.live-scan {
  position: absolute;
  border-radius: 50%;
  background: conic-gradient(from 0deg, transparent 0 64%, rgba(84, 174, 68, 0.36) 72%, transparent 82% 100%);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 13px), #000 calc(100% - 12px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 13px), #000 calc(100% - 12px));
  opacity: 0.45;
  animation: live-radar-spin 5.8s linear infinite;
}
.live-scan-1 { width: 248px; height: 248px; }
.live-scan-2 {
  width: 178px;
  height: 178px;
  opacity: 0.28;
  animation-duration: 4.7s;
  animation-direction: reverse;
}
.live-anim-wrap.go .live-scan { opacity: 0.72; animation-duration: 2.6s; }
@keyframes live-radar-spin {
  to { transform: rotate(360deg); }
}

.live-orbit {
  position: absolute;
  border-radius: 50%;
  border: 1px dashed rgba(84, 174, 68, 0.34);
  animation: live-orbit-turn 11s linear infinite;
}
.live-orbit-a { width: 214px; height: 214px; }
.live-orbit-b {
  width: 150px;
  height: 150px;
  border-color: rgba(230, 143, 62, 0.28);
  animation-duration: 8s;
  animation-direction: reverse;
}
.live-anim-wrap.go .live-orbit-a { animation-duration: 5.8s; }
.live-anim-wrap.go .live-orbit-b { animation-duration: 4.6s; }
.live-orbit-book,
.live-orbit-spark {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
}
.live-orbit-book {
  width: 26px;
  height: 20px;
  border: 1px solid rgba(84, 174, 68, 0.58);
  border-radius: 4px 2px 2px 4px;
  background: linear-gradient(90deg, rgba(84, 174, 68, 0.2) 0 25%, #fff 25%);
  box-shadow: 0 8px 15px rgba(43, 64, 48, 0.1);
}
.live-orbit-book::before {
  content: '';
  position: absolute;
  top: 5px;
  right: 4px;
  width: 12px;
  height: 2px;
  border-radius: 2px;
  background: rgba(84, 174, 68, 0.4);
  box-shadow: 0 5px 0 rgba(226, 143, 67, 0.28);
}
.live-orbit-spark {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #f0a94a;
  box-shadow: 0 0 0 6px rgba(240, 169, 74, 0.12);
}
@keyframes live-orbit-turn {
  to { transform: rotate(360deg); }
}

.live-orb {
  position: relative;
  z-index: 3;
  width: 92px;
  height: 92px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(145deg, #ffffff 0%, #e8f7e5 100%);
  border: 2px solid rgba(84, 174, 68, 0.34);
  color: #54ae44;
  box-shadow: inset 0 0 0 10px rgba(84, 174, 68, 0.05), 0 16px 28px rgba(43, 64, 48, 0.1);
  overflow: hidden;
  animation: live-orb-float 3.4s ease-in-out infinite;
  transition: background 300ms, border-color 300ms, box-shadow 300ms, color 300ms;
}
.live-orb::after {
  content: '';
  position: absolute;
  inset: 13px auto auto 15px;
  width: 52px;
  height: 18px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.58);
  transform: rotate(-18deg);
}
.live-orb.go {
  background: linear-gradient(145deg, #62bd51, #45a537);
  border-color: #3f9334;
  color: #fff;
  box-shadow: inset 0 0 0 10px rgba(255, 255, 255, 0.08), 0 0 0 8px rgba(84, 174, 68, 0.18), 0 18px 38px rgba(84, 174, 68, 0.26);
  animation: orb-pulse 1.4s ease-in-out infinite;
}
@keyframes live-orb-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}
@keyframes orb-pulse {
  0%,100% { transform: translateY(0) scale(1); box-shadow: inset 0 0 0 10px rgba(255, 255, 255, 0.08), 0 0 0 8px rgba(84, 174, 68, 0.18), 0 18px 38px rgba(84, 174, 68, 0.26); }
  50% { transform: translateY(-5px) scale(1.03); box-shadow: inset 0 0 0 10px rgba(255, 255, 255, 0.08), 0 0 0 18px rgba(84, 174, 68, 0.08), 0 22px 42px rgba(84, 174, 68, 0.2); }
}
.live-orb-svg {
  position: relative;
  z-index: 1;
  width: 39px;
  height: 39px;
}

.live-soundbars {
  position: absolute;
  bottom: 10px;
  display: flex;
  align-items: flex-end;
  gap: 5px;
  height: 34px;
  opacity: 0.62;
  transition: opacity 300ms, transform 300ms;
}
.live-soundbars.go { opacity: 1; transform: translateY(4px); }
.sb {
  width: 5px;
  border-radius: 999px;
  background: linear-gradient(180deg, #f0a94a, #54ae44);
  transform-origin: bottom;
  animation: sb-bounce 1.05s ease-in-out infinite;
}
.sb-1 { height: 10px; animation-delay: 0s; }
.sb-2 { height: 22px; animation-delay: 0.1s; }
.sb-3 { height: 32px; animation-delay: 0.2s; }
.sb-4 { height: 25px; animation-delay: 0.3s; }
.sb-5 { height: 32px; animation-delay: 0.4s; }
.sb-6 { height: 20px; animation-delay: 0.5s; }
.sb-7 { height: 12px; animation-delay: 0.6s; }
@keyframes sb-bounce {
  0%,100% { transform: scaleY(0.42); opacity: 0.48; }
  50% { transform: scaleY(1); opacity: 1; }
}

.live-card-body {
  position: relative;
  z-index: 2;
  text-align: center;
}
.live-card-body h2 {
  margin: 0 0 10px;
  color: #54ae44;
  font-size: clamp(29px, 4vw, 42px);
  font-weight: 650;
  line-height: 1.05;
}
.live-card-body p {
  margin: 0;
  color: #7f8f86;
  font-size: clamp(14px, 1.8vw, 18px);
  line-height: 1.55;
}

.live-viewers {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 18px;
  border: 1px solid #c8e8c2;
  border-radius: 20px;
  background: #f0faf0;
  color: #3a7a32;
  font-size: 12px;
  font-weight: 650;
  box-shadow: 0 8px 18px rgba(84, 174, 68, 0.09);
}
.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #dc2626;
  animation: blink-badge 1s ease-in-out infinite;
}

.live-btn {
  position: relative;
  z-index: 2;
  width: min(270px, 100%);
  height: 56px;
  margin: 0;
  overflow: hidden;
  border: 0;
  border-radius: 28px;
  background: #54ae44;
  color: #fff;
  font: 800 18px var(--dashboard-font);
  letter-spacing: 0.4px;
  box-shadow: 0 13px 28px rgba(84, 174, 68, 0.25);
  transition: background 200ms, box-shadow 200ms, transform 200ms;
}
.live-btn::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 -45%;
  width: 42%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.34), transparent);
  transform: skewX(-18deg);
  animation: live-button-shine 3.8s ease-in-out infinite;
}
@keyframes live-button-shine {
  0%, 38% { left: -45%; }
  64%, 100% { left: 112%; }
}
.live-btn:hover { background: #47973a; box-shadow: 0 14px 32px rgba(84,174,68,0.32); transform: translateY(-1px); }
.live-btn.stop { background: #dc2626; }
.live-btn.stop:hover { background: #b91c1c; box-shadow: 0 14px 32px rgba(220,38,38,0.24); }

@media (max-width: 700px) {
  .live-page {
    inset: 58px 0 0 55px;
    padding: 12px;
  }
  .live-card {
    min-height: calc(100svh - 82px);
    gap: 17px;
    padding: 24px 16px;
    border-radius: 16px;
  }
  .live-anim-wrap {
    width: 210px;
    height: 210px;
  }
  .live-arc-1 { width: 92px; height: 92px; }
  .live-arc-2 { width: 140px; height: 140px; }
  .live-arc-3 { width: 190px; height: 190px; }
  .live-scan-1 { width: 200px; height: 200px; }
  .live-scan-2 { width: 142px; height: 142px; }
  .live-orbit-a { width: 176px; height: 176px; }
  .live-orbit-b { width: 124px; height: 124px; }
  .live-orb {
    width: 78px;
    height: 78px;
  }
  .live-orb-svg {
    width: 33px;
    height: 33px;
  }
  .live-btn {
    height: 50px;
    font-size: 15px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .live-page *,
  .live-page *::before,
  .live-page *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
`

export default function LiveStreamingPage() {
  const [live, setLive] = useState(false)
  const particles = Array.from({ length: 9 }, (_, index) => index + 1)

  return (
    <section className={`live-page ${live ? 'is-live' : ''}`}>
      <style dangerouslySetInnerHTML={{ __html: LIVE_PAGE_CSS }} />
      {/* Animated background particles */}
      <div className="live-bg" aria-hidden="true">
        {particles.map((particle) => (
          <span key={particle} className={`live-particle live-particle-${particle}`} />
        ))}
      </div>

      <div className={`live-card ${live ? 'is-live' : ''}`}>
        <span className="live-card-sheen" aria-hidden="true" />

        {/* Top status */}
        <div className="live-card-top">
          {live
            ? <span className="live-status-badge">● LIVE NOW</span>
            : <span className="live-status-off">Ready to Stream</span>
          }
        </div>

        {/* Main animation area */}
        <div className={`live-anim-wrap ${live ? 'go' : ''}`} aria-hidden="true">
          <span className="live-scan live-scan-1" />
          <span className="live-scan live-scan-2" />
          <span className="live-orbit live-orbit-a"><span className="live-orbit-book" /></span>
          <span className="live-orbit live-orbit-b"><span className="live-orbit-spark" /></span>

          {/* Signal arcs */}
          <span className={`live-arc live-arc-1 ${live ? 'go' : ''}`} />
          <span className={`live-arc live-arc-2 ${live ? 'go' : ''}`} />
          <span className={`live-arc live-arc-3 ${live ? 'go' : ''}`} />

          {/* Center mic/book icon */}
          <div className={`live-orb ${live ? 'go' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" className="live-orb-svg">
              <path d="M5 4h13a1 1 0 0 1 1 1v14H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
              <path d="M7 4v15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
              <path d="M10 9h6M10 12h6M10 15h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
            </svg>
          </div>

          {/* Sound bars */}
          <div className={`live-soundbars ${live ? 'go' : ''}`}>
            {[1,2,3,4,5,6,7].map(i => (
              <span key={i} className={`sb sb-${i}`} />
            ))}
          </div>
        </div>

        {/* Title */}
        <div className="live-card-body">
          <h2>{live ? 'Book Bazar Live' : 'Coming Soon'}</h2>
          <p>{live
            ? 'Your live session is active. Readers can join now.'
            : 'Go live to connect with your readers in real time.'
          }</p>
        </div>

        {/* Viewer count — only when live */}
        {live && (
          <div className="live-viewers">
            <span className="live-dot" />
            <span>128 viewers watching</span>
          </div>
        )}

        {/* Button */}
        <button
          type="button"
          className={`live-btn ${live ? 'stop' : ''}`}
          onClick={() => setLive(l => !l)}
        >
          {live ? '⏹ Stop Streaming' : '▶ Go Live'}
        </button>
      </div>
    </section>
  )
}

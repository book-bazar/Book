import bookBazarPng from '../assets/BookBazar.png'

const SPLASH_CSS = `
/* ── Splash / Loading screen ── */
.splash-screen {
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 28px;
  background: #f5fff5;
  overflow: hidden;
}

/* Soft radial glow behind the card */
.splash-screen::before {
  content: '';
  position: absolute;
  width: 520px;
  height: 520px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(84,174,68,0.13) 0%, transparent 68%);
  pointer-events: none;
}

/* White card */
.splash-card {
  position: relative;
  z-index: 1;
  width: min(220px, 58vw);
  aspect-ratio: 1 / 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border-radius: 22px;
  box-shadow: 0 8px 40px rgba(84, 174, 68, 0.12), 0 2px 12px rgba(0,0,0,0.07);
  animation: splash-card-in 0.55s ease-out both;
}

.splash-card-logo {
  width: 78%;
  height: auto;
  object-fit: contain;
}

/* Progress bar container */
.splash-progress-wrap {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: min(220px, 58vw);
}

.splash-progress-bar {
  width: 100%;
  height: 5px;
  border-radius: 99px;
  background: rgba(84, 174, 68, 0.18);
  overflow: hidden;
}

.splash-progress-fill {
  height: 100%;
  border-radius: 99px;
  background: #54ae44;
  animation: splash-fill 2.1s ease-in-out forwards;
}

/* Dots + label row */
.splash-status {
  display: flex;
  align-items: center;
  gap: 6px;
}

.splash-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #54ae44;
  opacity: 0.5;
}
.splash-dot-1 { animation: splash-bounce 1.1s 0s   ease-in-out infinite; }
.splash-dot-2 { animation: splash-bounce 1.1s 0.18s ease-in-out infinite; }
.splash-dot-3 { animation: splash-bounce 1.1s 0.36s ease-in-out infinite; }

.splash-status-text {
  margin-left: 2px;
  font-size: 12px;
  font-weight: 500;
  color: #7a8a7c;
  font-family: var(--sans);
}

/* Animations */
@keyframes splash-card-in {
  from { opacity: 0; transform: translateY(14px) scale(0.95); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes splash-fill {
  0%   { width: 0%; }
  30%  { width: 42%; }
  65%  { width: 68%; }
  100% { width: 92%; }
}

@keyframes splash-bounce {
  0%, 80%, 100% { transform: scale(1);   opacity: 0.5; }
  40%            { transform: scale(1.5); opacity: 1;   }
}
`

export default function SplashScreen() {
  return (
    <main className="splash-screen" aria-label="Book Bazar loading">
      <style dangerouslySetInnerHTML={{ __html: SPLASH_CSS }} />
      <div className="splash-card">
        <img className="splash-card-logo" src={bookBazarPng} alt="Book Bazar" />
      </div>
      <div className="splash-progress-wrap">
        <div className="splash-progress-bar">
          <div className="splash-progress-fill" />
        </div>
        <div className="splash-status">
          <span className="splash-dot splash-dot-1" />
          <span className="splash-dot splash-dot-2" />
          <span className="splash-dot splash-dot-3" />
          <span className="splash-status-text">Loading admin panel...</span>
        </div>
      </div>
    </main>
  )
}

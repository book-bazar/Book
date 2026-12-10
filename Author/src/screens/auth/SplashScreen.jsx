import bookBazarPng from '../../assets/BookBazar.png'

export default function SplashScreen() {
  return (
    <main className="splash-screen" aria-label="Book Bazar loading">
      <div className="splash-card">
        <img className="splash-card-logo" src={bookBazarPng} alt="Book Bazar" />
      </div>
      <div className="splash-progress-wrap">
        <div className="splash-progress-bar"><div className="splash-progress-fill" /></div>
        <div className="splash-status">
          <span className="splash-dot splash-dot-1" />
          <span className="splash-dot splash-dot-2" />
          <span className="splash-dot splash-dot-3" />
          <span className="splash-status-text">Loading author portal…</span>
        </div>
      </div>
    </main>
  )
}

/* ── Login ── */

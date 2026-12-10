import bookBazarPng from '../../assets/BookBazar.png'

function SplashScreen() {
  const screenStyle = {
    minHeight: '100svh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '28px',
    background: '#f5fff5',
    overflow: 'hidden',
    position: 'relative',
  }
  const cardStyle = {
    position: 'relative',
    zIndex: 1,
    width: 'min(220px,58vw)',
    aspectRatio: '1 / 1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#fff',
    borderRadius: '22px',
    boxShadow: '0 8px 40px rgba(84,174,68,0.12), 0 2px 12px rgba(0,0,0,0.07)',
    animation: 'splash-card-in 0.55s ease-out both',
  }
  const progressWrapStyle = {
    position: 'relative',
    zIndex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    width: 'min(220px,58vw)',
  }
  const progressBarStyle = {
    width: '100%',
    height: '5px',
    borderRadius: '99px',
    background: 'rgba(84,174,68,0.18)',
    overflow: 'hidden',
  }
  const dotStyle = {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: '#54ae44',
    opacity: 0.5,
  }

  return (
    <main className="splash-screen" style={screenStyle} aria-label="Book Bazar loading">
      <div style={cardStyle}>
        <img src={bookBazarPng} alt="Book Bazar" style={{ width: '78%', height: 'auto', objectFit: 'contain' }} />
      </div>
      <div style={progressWrapStyle}>
        <div style={progressBarStyle}>
          <div style={{ height: '100%', borderRadius: '99px', background: '#54ae44', animation: 'splash-fill 2.1s ease-in-out forwards' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ ...dotStyle, animation: 'splash-bounce 1.1s 0s ease-in-out infinite' }} />
          <span style={{ ...dotStyle, animation: 'splash-bounce 1.1s 0.18s ease-in-out infinite' }} />
          <span style={{ ...dotStyle, animation: 'splash-bounce 1.1s 0.36s ease-in-out infinite' }} />
          <span style={{ marginLeft: '2px', fontSize: '12px', fontWeight: 500, color: '#7a8a7c' }}>Loading vendor portal…</span>
        </div>
      </div>
    </main>
  )
}

export default SplashScreen

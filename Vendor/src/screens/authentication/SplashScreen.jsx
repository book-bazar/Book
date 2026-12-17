import { useEffect, useRef } from 'react'
import introVideo from '../../assets/intro.mp4'

const BOOK_LOADER_CSS = `
.bb-book-loader-wrap {
  min-height: 100dvh;
  width: 100vw;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  background: #ffffff;
  overflow: hidden;
}
.bb-book {
  position: relative;
  width: 96px;
  height: 68px;
  perspective: 600px;
}
.bb-book-cover {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #54ae44 0%, #3b8d2d 100%);
  border-radius: 6px 10px 10px 6px;
  box-shadow: 0 14px 30px rgba(84, 174, 68, 0.28), inset 0 0 0 2px rgba(255,255,255,0.22);
}
.bb-book-spine {
  position: absolute;
  left: 50%;
  top: -2px;
  bottom: -2px;
  width: 6px;
  transform: translateX(-50%);
  background: #2e6924;
  border-radius: 3px;
  z-index: 5;
}
.bb-book-page {
  position: absolute;
  top: 4px;
  bottom: 4px;
  right: 4px;
  width: calc(50% - 4px);
  background: linear-gradient(90deg, #f3faf1 0%, #ffffff 35%, #f9fcf8 100%);
  border: 1px solid #d4ebd0;
  border-radius: 0 6px 6px 0;
  transform-origin: left center;
  animation: bb-flip 1.35s ease-in-out infinite;
  box-shadow: 0 2px 6px rgba(46, 105, 36, 0.12);
}
.bb-book-page::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  top: 12px;
  height: 3px;
  border-radius: 2px;
  background: #c7e6c1;
  box-shadow: 0 9px 0 #d9f0d4, 0 18px 0 #c7e6c1, 0 27px 0 #d9f0d4;
}
.bb-book-page:nth-child(3) { animation-delay: 0s; z-index: 4; }
.bb-book-page:nth-child(4) { animation-delay: 0.28s; z-index: 3; }
.bb-book-page:nth-child(5) { animation-delay: 0.56s; z-index: 2; }
.bb-book-base-left {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 4px;
  width: calc(50% - 4px);
  background: #ffffff;
  border: 1px solid #d4ebd0;
  border-radius: 6px 0 0 6px;
}
.bb-book-base-left::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  top: 12px;
  height: 3px;
  border-radius: 2px;
  background: #d9f0d4;
  box-shadow: 0 9px 0 #eaf7e7, 0 18px 0 #d9f0d4, 0 27px 0 #eaf7e7;
}
@keyframes bb-flip {
  0% { transform: rotateY(0deg); }
  50% { transform: rotateY(-172deg); }
  100% { transform: rotateY(-180deg); opacity: 0.25; }
}
.bb-loader-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
  color: #2e6924;
  letter-spacing: 0.3px;
}
.bb-loader-dots span {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-left: 3px;
  border-radius: 50%;
  background: #54ae44;
  animation: bb-bounce 1s infinite ease-in-out;
}
.bb-loader-dots span:nth-child(2) { animation-delay: 0.16s; }
.bb-loader-dots span:nth-child(3) { animation-delay: 0.32s; }
@keyframes bb-bounce {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.45; }
  40% { transform: scale(1.1); opacity: 1; }
}
`

function SplashScreen({ mode = 'video' }) {
  const videoRef = useRef(null)

  useEffect(() => {
    if (mode !== 'video') return
    const el = videoRef.current
    if (el) {
      el.play().catch(() => {})
    }
  }, [mode])

  if (mode === 'loader') {
    return (
      <main className="bb-book-loader-wrap" aria-label="Book Bazar loading">
        <style dangerouslySetInnerHTML={{ __html: BOOK_LOADER_CSS }} />
        <div className="bb-book" aria-hidden="true">
          <div className="bb-book-cover" />
          <div className="bb-book-base-left" />
          <div className="bb-book-page" />
          <div className="bb-book-page" />
          <div className="bb-book-page" />
          <div className="bb-book-spine" />
        </div>
        <div className="bb-loader-label">
          <span>Opening Vendor Portal</span>
          <span className="bb-loader-dots"><span /><span /><span /></span>
        </div>
      </main>
    )
  }

  return (
    <main
      className="bb-intro-splash"
      aria-label="Book Bazar loading"
      style={{
        minHeight: '100dvh',
        width: '100vw',
        height: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(180deg, #f1f1f1 0%, #ededed 55%, #e9e9e9 100%)',
        overflow: 'hidden',
      }}
    >
      <video
        ref={videoRef}
        src={introVideo}
        preload="auto"
        autoPlay
        muted
        playsInline
        style={{
          width: '100%',
          height: '100%',
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          objectPosition: 'center',
          display: 'block',
          WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)',
          maskImage: 'linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)',
        }}
      />
    </main>
  )
}

export default SplashScreen

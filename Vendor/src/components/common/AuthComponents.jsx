import bookBazarPng from '../../assets/BookBazar.png'
import bookBazarMark from '../../assets/BookBazar logo.svg'
import authBackground from '../../assets/bg.jpg'

function AuthHeader({ onLogin }) {
  return (
    <header className="auth-header">
      <button className="auth-header-logo" type="button" onClick={onLogin} aria-label="Book Bazar home">
        <img src={bookBazarPng} alt="Book Bazar" />
      </button>
    </header>
  )
}

function AuthLayout({ children, onLogin }) {
  return (
    <main className="auth-page" style={{ '--auth-background': `url(${authBackground})` }}>
      <div className="auth-overlay" />
      <AuthHeader onLogin={onLogin} />
      {children}
    </main>
  )
}

function CardLogo() { return <img className="auth-card-logo" src={bookBazarMark} alt="Book Bazar" /> }

function AuthCardTopbar({ mode, onSignIn, onSignUp }) {
  return (
    <div className="auth-card-topbar">
      <CardLogo />
      <AuthModeSwitch mode={mode} onSignIn={onSignIn} onSignUp={onSignUp} />
    </div>
  )
}

function AuthModeSwitch({ mode, onSignIn, onSignUp }) {
  return (
    <div className="auth-mode-switch" role="group" aria-label="Account access">
      <button
        type="button"
        className={mode === 'login' ? 'active' : ''}
        aria-pressed={mode === 'login'}
        onClick={onSignIn}
      >
        Sign In
      </button>
      <button
        type="button"
        className={mode === 'signup' ? 'active' : ''}
        aria-pressed={mode === 'signup'}
        onClick={onSignUp}
      >
        Sign Up
      </button>
    </div>
  )
}

export { AuthLayout, AuthCardTopbar, AuthModeSwitch, CardLogo }

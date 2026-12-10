import bookBazarPng from '../../assets/BookBazar.png'
import bookBazarMark from '../../assets/BookBazar logo.svg'
import authBackground from '../../assets/bg.jpg'

export const signupSteps = ['Store Details', 'Business Info', 'Documents']

export const initialSignup = {
  storeName: '',
  ownerName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  taxId: '',
  documents: {},
}

export function AuthHeader({ onLogin }) {
  return (
    <header className="auth-header">
      <button className="auth-header-logo" type="button" onClick={onLogin} aria-label="Book Bazar home">
        <img src={bookBazarPng} alt="Book Bazar" />
      </button>
    </header>
  )
}

const AUTH_CSS = `
.auth-page { min-height: 100svh; position: relative; display: flex; align-items: center; justify-content: center; overflow-x: hidden; isolation: isolate; padding: 112px 24px 48px; background: #18241e var(--auth-background) center / cover no-repeat; font-family: var(--sans); }
.auth-page::before { content: ''; position: absolute; inset: 0; z-index: -2; background: rgba(12, 13, 13, 0.58); }
.auth-overlay { position: absolute; inset: 0; z-index: -1; background: rgba(12, 13, 13, 0.1); backdrop-filter: blur(1.5px); }
.auth-header { position: absolute; z-index: 2; top: 0; right: 0; left: 0; display: flex; align-items: center; justify-content: space-between; padding: 24px clamp(22px, 6vw, 84px); }
.auth-header-logo { width: 158px; height: 48px; margin: 0; padding: 0; border: 0; background: transparent; box-shadow: none; }
.auth-header-logo:hover { background: transparent; box-shadow: none; transform: none; }
.auth-header-logo img { width: 100%; height: 100%; object-fit: contain; object-position: left center; filter: grayscale(1) brightness(0) invert(1); }
.auth-header nav { display: flex; align-items: center; gap: clamp(15px, 3vw, 42px); }
.auth-header nav button, .auth-header nav a { width: auto; height: auto; margin: 0; padding: 8px 0; border: 0; color: rgba(255, 255, 255, 0.88); background: transparent; box-shadow: none; font: 500 13px var(--sans); text-decoration: none; }
.auth-header nav button:hover, .auth-header nav a:hover { color: #fff; background: transparent; box-shadow: none; }
.auth-header nav .header-signup { padding: 11px 20px; border: 1px solid #ff623c; border-radius: 7px; color: #fff; background: #ff623c; }
.auth-header nav .header-signup:hover { border-color: #ec4f2e; background: #ec4f2e; }
.auth-card { position: relative; z-index: 1; width: min(100%, 462px); padding: 37px clamp(27px, 5vw, 52px) 30px; border: 1px solid rgba(229, 236, 230, 0.82); border-radius: 20px; background: rgba(255, 255, 255, 0.98); box-shadow: 0 28px 80px rgba(0, 0, 0, 0.34); color: #243028; }
.auth-card-logo { display: block; width: 145px; height: 39px; margin: 0 auto 18px; object-fit: contain; }
.auth-kicker { margin: 0 0 7px; color: #54ae44; font-size: 10px; font-weight: 800; letter-spacing: 1.45px; text-align: center; }
.auth-card h1 { margin: 0 0 28px; color: #343434; font-size: clamp(19px, 3vw, 24px); font-weight: 750; letter-spacing: 0; line-height: 1.18; text-align: center; }
.auth-card form { text-align: left; }
.auth-field { display: block; margin-bottom: 17px; }
.auth-field > span:first-child { display: block; margin: 0 0 7px 1px; color: #66716a; font-size: 11px; font-weight: 650; }
.auth-field em { color: #54ae44; font-style: normal; }
.auth-field input { width: 100%; height: 47px; padding: 0 14px; border: 1px solid #dce4dd; border-radius: 7px; outline: 0; color: #27332b; background: #fff; font: 13px var(--sans); transition: border-color 160ms, box-shadow 160ms; }
.auth-field input::placeholder { color: #a5ada7; }
.auth-field input:focus { border-color: #54ae44; box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.13); }
.auth-input-wrap { position: relative; display: block; }
.auth-input-wrap input { padding-right: 60px; }
.password-toggle-new { position: absolute; right: 8px; bottom: 6px; width: 47px; height: 35px; margin: 0; padding: 0; border: 0; border-radius: 5px; color: #54ae44; background: transparent; font-size: 11px; }
.password-toggle-new:hover { background: rgba(84, 174, 68, 0.08); box-shadow: none; }
.auth-actions { display: flex; justify-content: flex-end; margin: -3px 0 10px; }
.forgot-link { width: auto; height: auto; margin: 0; padding: 0; border: 0; color: #54ae44; background: transparent; box-shadow: none; font: 600 11px var(--sans); }
.forgot-link:hover { color: #398d2d; background: transparent; box-shadow: none; }
.auth-submit { display: block; width: 100%; height: 47px; margin: 10px 0 0; padding: 0 14px; border: 0; border-radius: 7px; color: #fff; background: #54AE44; box-shadow: none; font: 700 14px var(--sans); }
.auth-submit:hover { background: #47973a; }
.auth-submit:focus-visible { outline: 3px solid rgba(84, 174, 68, 0.35); outline-offset: 2px; }
.login-card-new .auth-card-logo { width: 36px; height: 42px; margin: 0 auto 8px; }
.auth-switch { margin: 20px 0 0; color: #87918a; font-size: 11px; text-align: center; }
.auth-switch button { width: auto; height: auto; margin: 0; padding: 0; border: 0; color: #54ae44; background: transparent; box-shadow: none; font: 700 11px var(--sans); }
.auth-switch button:hover { color: #398d2d; background: transparent; box-shadow: none; }
.form-message { margin: -2px 0 7px; font-size: 11px; line-height: 1.4; }
.form-message--error { color: #bd554b; }
.form-message--success { color: #398d2d; }
.forgot-subtext { margin: -14px 0 20px; color: #6a766c; font-size: 13px; line-height: 1.45; text-align: center; }
.otp-input-large { font-family: 'Courier New', monospace; font-size: 22px !important; font-weight: 700; letter-spacing: 6px; text-align: center; }
.resend-row { display: flex; justify-content: space-between; align-items: center; margin: 10px 0 16px; font-size: 12px; color: #6a766c; }
.resend-btn { background: none; border: none; color: #54ae44; font-weight: 600; cursor: pointer; padding: 0; font-size: 12px; }
.resend-btn:hover { text-decoration: underline; color: #398d2d; }
.resend-btn:disabled { color: #a0ada3; cursor: not-allowed; text-decoration: none; }
.forgot-hint-box { background: #f1f8ee; border: 1px solid #d4ebd0; border-radius: 8px; padding: 8px 12px; font-size: 12px; color: #2e6924; margin-bottom: 14px; text-align: center; font-weight: 500; }
.forgot-footer-actions { display: flex; justify-content: center; align-items: center; margin-top: 16px; }
.forgot-back-link { background: transparent; border: none; color: #6a766c; font-size: 12.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; transition: color 150ms; }
.forgot-back-link:hover { color: #243028; }
.pw-hint { font-size: 11px; color: #7d8b80; margin-top: 4px; display: block; }
.signup-card { width: min(100%, 850px); padding: 31px clamp(27px, 5vw, 57px) 35px; }
.signup-card .auth-card-logo { width: 128px; height: 48px; margin-bottom: 8px; }
.signup-card h1 { margin-bottom: 20px; font-size: clamp(22px, 3vw, 28px); }
.step-indicator { display: flex; align-items: flex-start; margin: 0 0 27px; }
.step-item { position: relative; display: flex; flex: 1; min-width: 0; align-items: center; gap: 8px; color: #a1aaa3; font-size: 10px; }
.step-item span { display: grid; width: 25px; height: 25px; flex: 0 0 auto; place-items: center; border: 1px solid #d4ddd6; border-radius: 50%; color: #9aa59c; background: #fff; font-size: 11px; }
.step-item strong { font-weight: 600; white-space: nowrap; }
.step-item i { height: 1px; flex: 1; margin: 0 12px 0 5px; background: #dce4dd; }
.step-item.active { color: #54ae44; }
.step-item.active span { border-color: #54ae44; color: #fff; background: #54ae44; }
.step-item.active i { background: #a7d79d; }
.signup-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 22px; }
.signup-grid .auth-field { margin-bottom: 16px; }
.signup-buttons { display: flex; gap: 10px; margin-top: 7px; }
.signup-buttons button { width: auto; flex: 1; margin: 0; }
.signup-buttons .secondary-submit, .signup-buttons .back-submit { border: 1px solid #d5dfd7; color: #68746b; background: #fff; }
.signup-buttons .secondary-submit:hover, .signup-buttons .back-submit:hover { color: #54ae44; background: #f5fbf4; box-shadow: none; }
.signup-buttons .auth-submit { flex: 1.3; }
.document-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 13px; }
.file-input { display: flex; min-height: 135px; position: relative; align-items: center; justify-content: center; flex-direction: column; gap: 8px; padding: 15px; border: 1px dashed #b9ceb9; border-radius: 9px; color: #637065; background: #f8fbf8; text-align: center; }
.file-input > span { color: #536058; font-size: 11px; font-weight: 650; }
.file-input input { position: absolute; inset: 0; cursor: pointer; opacity: 0; }
.file-input strong { max-width: 100%; overflow: hidden; color: #54ae44; font-size: 11px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.file-input small { color: #97a29a; font-size: 9px; }
.success-card { text-align: center; }
.success-card h1 { margin-bottom: 13px; }
.success-card p { margin: 0; color: #718076; font-size: 13px; line-height: 1.65; }
.success-mark { width: 54px; height: 54px; display: grid; margin: 3px auto 16px; place-items: center; border-radius: 50%; color: #fff; background: #54ae44; font-size: 28px; }
.success-card .auth-submit { width: 100%; }
@media (max-width: 650px) {
  .auth-page { align-items: flex-start; padding: 96px 15px 30px; }
  .auth-header { padding: 17px 16px; }
  .auth-header-logo { width: 126px; height: 40px; }
  .auth-header nav { gap: 11px; }
  .auth-header nav a, .auth-header nav > button:not(.header-signup) { display: none; }
  .auth-header nav .header-signup { padding: 9px 13px; font-size: 11px; }
  .auth-card { padding: 28px 20px 25px; border-radius: 15px; }
  .auth-card-logo { width: 135px; height: 52px; }
  .signup-card { padding: 25px 20px 27px; }
  .signup-grid, .document-list { grid-template-columns: 1fr; }
  .step-item { gap: 5px; justify-content: center; flex-direction: column; text-align: center; }
  .step-item i { position: absolute; top: 12px; right: -14px; left: 55%; margin: 0; }
  .step-item strong { font-size: 9px; white-space: normal; }
  .step-indicator { margin-bottom: 22px; }
  .file-input { min-height: 90px; }
}
`

export function AuthLayout({ children, onLogin }) {
  return (
    <main className="auth-page" style={{ '--auth-background': `url(${authBackground})` }}>
      <style dangerouslySetInnerHTML={{ __html: AUTH_CSS }} />
      <div className="auth-overlay" />
      <AuthHeader onLogin={onLogin} />
      {children}
    </main>
  )
}

export function CardLogo({ icon = false }) {
  return <img className="auth-card-logo" src={icon ? bookBazarMark : bookBazarPng} alt="Book Bazar" />
}

export function StepIndicator({ step }) {
  return (
    <div className="step-indicator" aria-label={`Signup step ${step} of 3`}>
      {signupSteps.map((label, index) => (
        <div className={`step-item ${index + 1 <= step ? 'active' : ''}`} key={label}>
          <span>{index + 1}</span>
          <strong>{label}</strong>
          {index < signupSteps.length - 1 && <i />}
        </div>
      ))}
    </div>
  )
}

export function AuthInput({ label, type = 'text', value, onChange, required, placeholder }) {
  return (
    <label className="auth-field">
      <span>{label}{required && <em> *</em>}</span>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder} />
    </label>
  )
}

export function FileInput({ label, file, onChange }) {
  return (
    <label className="file-input">
      <span>{label}</span>
      <input type="file" onChange={onChange} accept=".pdf,.png,.jpg,.jpeg" />
      <strong>{file || 'Choose a file'}</strong>
      {file && <small>Selected locally</small>}
    </label>
  )
}

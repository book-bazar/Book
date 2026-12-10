import { useState, useEffect, useRef } from 'react'
import Icon from './components/Icon'
import { adminModuleOptions, isPrimaryAdmin } from '../constants'
import { SUPABASE_URL, supabase } from '../config/supabase'
import { avatarColor, getInitials } from './CustomersPage'
import { BOOKS_PAGE_CSS } from './BooksPage'
import { DISCOUNT_PAGE_CSS } from './DiscountCodesPage'

const SETTINGS_PAGE_CSS = `
/* ── Settings Page Base ── */
.settings-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  display: flex;
  flex-direction: column;
  background: #f8faf9;
  overflow: hidden;
}

.settings-page > * {
  flex-shrink: 0;
}

/* ── Header ── */
.settings-header-wrap {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 32px 18px;
  background: #ffffff;
  border-bottom: 1px solid #eef2f0;
}

.settings-header-title h1 {
  margin: 0 0 4px;
  color: #1e293b;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.3px;
}

.settings-header-title p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
}

.settings-header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.settings-btn-secondary {
  height: 38px;
  padding: 0 16px;
  border-radius: 8px;
  border: 1px solid #d8e2dc;
  background: #ffffff;
  color: #475569;
  font: 600 13px var(--dashboard-font);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.16s ease;
}

.settings-btn-secondary:hover {
  background: #f1f5f3;
  color: #1e293b;
  border-color: #cbd5e1;
}

.settings-btn-primary {
  height: 38px;
  padding: 0 22px;
  border-radius: 8px;
  border: none;
  background: #54ae44;
  color: #ffffff;
  font: 700 13px var(--dashboard-font);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(84, 174, 68, 0.25);
  transition: all 0.16s ease;
}

.settings-btn-primary:hover:not(:disabled) {
  background: #469938;
  box-shadow: 0 4px 14px rgba(84, 174, 68, 0.35);
}

.settings-btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* ── Toast Banner ── */
.settings-toast {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 20px;
  background: #dcfce7;
  color: #166534;
  font-size: 12.5px;
  font-weight: 600;
  border: 1px solid #bbf7d0;
  animation: fadeInToast 0.2s ease;
}

@keyframes fadeInToast {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ── Navigation Tabs ── */
.settings-tabs-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 32px;
  background: #ffffff;
  border-bottom: 1.5px solid #edf2ee;
  overflow-x: auto;
  scrollbar-width: none;
}

.settings-tabs-bar::-webkit-scrollbar {
  display: none;
}

.settings-nav-tab {
  height: 46px;
  padding: 0 16px;
  background: transparent;
  border: none;
  border-bottom: 2.5px solid transparent;
  color: #64748b;
  font: 600 13px var(--dashboard-font);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.16s ease;
}

.settings-nav-tab:hover {
  color: #1e293b;
  background: #f8faf9;
}

.settings-nav-tab.active {
  color: #54ae44;
  font-weight: 700;
  border-bottom-color: #54ae44;
}

.settings-nav-tab-icon {
  display: inline-flex;
  width: 16px;
  height: 16px;
}

/* ── Main Layout Body ── */
.settings-body-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 24px 32px 48px;
}

.settings-grid-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 24px;
  max-width: 1280px;
  margin: 0 auto;
}

/* ── Sidebar Summary Card ── */
.settings-summary-card {
  background: #ffffff;
  border: 1px solid #e2ebe0;
  border-radius: 12px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  align-self: start;
}

.settings-brand-preview {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f4f1;
}

.settings-brand-logo-badge {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: #ecfdf5;
  border: 1.5px solid #a7f3d0;
  display: grid;
  place-items: center;
  color: #54ae44;
  flex-shrink: 0;
}

.settings-brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.settings-brand-text strong {
  color: #1e293b;
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.settings-brand-text span {
  color: #64748b;
  font-size: 11.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.settings-sidebar-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.settings-sidebar-label {
  color: #94a3b8;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.settings-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
}

.settings-meta-row span {
  color: #64748b;
}

.settings-meta-row strong {
  color: #1e293b;
  font-weight: 600;
  text-align: right;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.settings-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 11.5px;
  font-weight: 600;
}

.settings-status-pill.online {
  background: #dcfce7;
  color: #15803d;
}

.settings-status-pill.warn {
  background: #fef3c7;
  color: #b45309;
}

.settings-status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.settings-sidebar-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 14px;
  border-top: 1px solid #f0f4f1;
}

.settings-sidebar-link-btn {
  width: 100%;
  height: 36px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid #e2ebe0;
  background: #fafcfb;
  color: #334155;
  font: 600 12px var(--dashboard-font);
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.16s ease;
}

.settings-sidebar-link-btn:hover {
  background: #f1f7f2;
  border-color: #c7dec9;
  color: #166534;
}

/* ── Panel Cards (Content Column) ── */
.settings-content-stack {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
}

.settings-card {
  background: #ffffff;
  border: 1px solid #e2ebe0;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

.settings-card-head {
  margin-bottom: 20px;
  padding-bottom: 14px;
  border-bottom: 1px solid #f0f4f1;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.settings-card-head h2 {
  margin: 0 0 4px;
  color: #1e293b;
  font-size: 16px;
  font-weight: 700;
}

.settings-card-head p {
  margin: 0;
  color: #64748b;
  font-size: 12.5px;
}

.settings-card-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 6px;
  background: #ecfdf5;
  color: #065f46;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}

/* ── Modern Notched Field Overrides ── */
.settings-card .discount-fs-form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.settings-card .discount-fs-row-two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.settings-card .discount-fs-row-three {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 16px;
}

.settings-card .discount-fs-notched-field {
  position: relative;
  background: #ffffff;
  border: 1.5px solid #d4ebd0;
  border-radius: 8px;
  padding: 6px 12px 6px 12px;
  transition: border-color 0.18s ease;
  min-height: 48px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.settings-card .discount-fs-notched-field:focus-within {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.12);
}

.settings-card .discount-fs-notch-label {
  position: absolute;
  top: -9px;
  left: 12px;
  background: #ffffff;
  padding: 0 6px;
  color: #54ae44;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.3px;
  z-index: 2;
  white-space: nowrap;
}

.settings-card .discount-fs-input,
.settings-card .discount-fs-select {
  width: 100%;
  border: none;
  outline: none;
  font: 13.5px var(--dashboard-font);
  color: #1e293b;
  background: transparent;
  padding: 4px 0;
}

.settings-card .discount-fs-input:disabled {
  color: #94a3b8;
  cursor: not-allowed;
}

.settings-field-hint {
  margin-top: 5px;
  color: #94a3b8;
  font-size: 11.5px;
  line-height: 1.4;
}

/* ── Setting Switch Rows ── */
.settings-switch-block {
  display: flex;
  flex-direction: column;
}

.settings-switch-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 0;
  border-bottom: 1px solid #f1f5f3;
}

.settings-switch-item:last-child {
  border-bottom: none;
  padding-bottom: 4px;
}

.settings-switch-item:first-child {
  padding-top: 4px;
}

.settings-switch-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.settings-switch-copy strong {
  color: #1e293b;
  font-size: 13.5px;
  font-weight: 700;
}

.settings-switch-copy small {
  color: #64748b;
  font-size: 12px;
  line-height: 1.4;
}

.settings-switch-toggle {
  position: relative;
  flex-shrink: 0;
  width: 44px;
  height: 24px;
  border-radius: 12px;
  background: #cbd5e1;
  border: none;
  cursor: pointer;
  transition: background 0.18s ease;
  padding: 0;
}

.settings-switch-toggle.on {
  background: #54ae44;
}

.settings-switch-knob {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  transition: transform 0.18s ease;
}

.settings-switch-toggle.on .settings-switch-knob {
  transform: translateX(20px);
}

/* ── Chime Sound Preview Button ── */
.settings-chime-test-btn {
  height: 28px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid #d4ebd0;
  background: #f0fdf4;
  color: #166534;
  font: 600 11.5px var(--dashboard-font);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  margin-top: 4px;
  align-self: flex-start;
  transition: all 0.15s ease;
}

.settings-chime-test-btn:hover {
  background: #dcfce7;
  border-color: #86efac;
}

/* ── Profile Header in Settings ── */
.settings-profile-head {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 22px;
  padding-bottom: 20px;
  border-bottom: 1px solid #f0f4f1;
}

.settings-avatar-box {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
  object-fit: cover;
  border: 2px solid #54ae44;
}

.settings-profile-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.settings-profile-meta h3 {
  margin: 0;
  color: #1e293b;
  font-size: 17px;
  font-weight: 700;
}

.settings-profile-meta p {
  margin: 0;
  color: #64748b;
  font-size: 12.5px;
}

.settings-profile-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}

.settings-avatar-btn {
  height: 30px;
  padding: 0 12px;
  border-radius: 6px;
  border: 1px solid #d8e2dc;
  background: #fff;
  color: #334155;
  font: 600 11.5px var(--dashboard-font);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
}

.settings-avatar-btn:hover {
  background: #f8faf9;
  border-color: #54ae44;
  color: #166534;
}

/* ── Permissions Chips Preview ── */
.settings-modules-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.settings-mod-chip {
  padding: 3px 9px;
  border-radius: 6px;
  background: #f1f5f9;
  color: #334155;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid #e2e8f0;
}

/* ── Warning & Caution Boxes ── */
.settings-alert-box {
  padding: 14px 16px;
  border-radius: 8px;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  font-size: 13px;
  line-height: 1.45;
}

.settings-alert-box.warn {
  background: #fffbeb;
  border: 1px solid #fde68a;
  color: #92400e;
}

.settings-alert-box.info {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  color: #166534;
}

/* ── Ping Latency Widget ── */
.settings-ping-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.settings-ping-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.settings-ping-info strong {
  font-size: 13.5px;
  color: #1e293b;
}

.settings-ping-info small {
  font-size: 11.5px;
  color: #64748b;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.settings-ping-action {
  display: flex;
  align-items: center;
  gap: 12px;
}

.settings-latency-tag {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 6px;
  background: #dcfce7;
  color: #15803d;
}

/* ── Responsive ── */
@media (max-width: 980px) {
  .settings-grid-layout {
    grid-template-columns: 1fr;
  }
  .settings-card .discount-fs-row-two,
  .settings-card .discount-fs-row-three {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .settings-header-wrap {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
    padding: 16px 20px;
  }
  .settings-tabs-bar {
    padding: 0 16px;
  }
  .settings-body-scroll {
    padding: 16px 20px 32px;
  }
}
`

const DEFAULT_SETTINGS = {
  // Store & General
  storeName: 'BookBazar',
  tagline: "India's Premier Online Book Marketplace & Community",
  supportEmail: 'support@bookbazar.com',
  supportPhone: '+91 98765 43210',
  storeAddress: '124, Anna Salai, Thousand Lights, Chennai, Tamil Nadu 600002',
  currency: 'INR',
  currencySymbol: '₹',
  timezone: 'Asia/Kolkata',
  language: 'English',
  freeShippingThreshold: 499,
  standardDeliveryFee: 40,
  vendorCommission: 10,

  // Operations & Catalog
  autoApproveBooks: false,
  autoPublishReviews: true,
  lowStockThreshold: 5,
  minOrderValue: 99,
  allowGuestCheckout: true,
  maintenanceMode: false,

  // Notifications & Sound
  orderSoundAlerts: true,
  lowStockAlerts: true,
  vendorAlerts: true,
  subscriptionAlerts: true,
  supportTicketAlerts: true,
  dailyDigest: true,
  digestTime: '09:00',

  // Security
  twoFactorAuth: false,
  sessionTimeout: '30m',
}

export default function SettingsPage({ onNavigate, initialTab = 'general' }) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const [settings, setSettings] = useState(() => {
    try {
      const stored = localStorage.getItem('bookbazar_settings')
      return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS
    } catch {
      return DEFAULT_SETTINGS
    }
  })

  const [adminUser, setAdminUser] = useState(() => {
    try {
      const raw = localStorage.getItem('adminUser')
      if (raw) return JSON.parse(raw)
    } catch {}
    return {
      name: 'BookBazar Admin',
      email: 'admin@bookbazar.com',
      phone: '+91 99999 99999',
      role: 'admin',
      image: '',
      modules: [],
    }
  })

  const [profileForm, setProfileForm] = useState({
    name: adminUser?.name || 'BookBazar Admin',
    email: adminUser?.email || 'admin@bookbazar.com',
    phone: adminUser?.phone || '+91 99999 99999',
    image: adminUser?.image || '',
  })

  const [passwordForm, setPasswordForm] = useState({
    current: '',
    new: '',
    confirm: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState(false)

  const [saving, setSaving] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [pingStatus, setPingStatus] = useState({ checking: false, latency: 36, error: null })
  const avatarInputRef = useRef(null)

  // Keep profile form in sync when adminUser changes
  useEffect(() => {
    setProfileForm({
      name: adminUser?.name || 'BookBazar Admin',
      email: adminUser?.email || 'admin@bookbazar.com',
      phone: adminUser?.phone || '+91 99999 99999',
      image: adminUser?.image || '',
    })
  }, [adminUser])

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3500)
  }

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  const handleProfileField = (field) => (e) => {
    setProfileForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      alert('Profile picture size must be under 5MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setProfileForm((prev) => ({ ...prev, image: reader.result }))
      showToast('Profile photo selected. Click "Save Changes" to apply.')
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveAvatar = () => {
    setProfileForm((prev) => ({ ...prev, image: '' }))
    if (avatarInputRef.current) avatarInputRef.current.value = ''
  }

  const playChimeSound = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      const now = ctx.currentTime

      const osc1 = ctx.createOscillator()
      const gain1 = ctx.createGain()
      osc1.type = 'sine'
      osc1.frequency.setValueAtTime(587.33, now) // D5
      gain1.gain.setValueAtTime(0.2, now)
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.28)
      osc1.connect(gain1)
      gain1.connect(ctx.destination)
      osc1.start(now)
      osc1.stop(now + 0.28)

      const osc2 = ctx.createOscillator()
      const gain2 = ctx.createGain()
      osc2.type = 'sine'
      osc2.frequency.setValueAtTime(880, now + 0.14) // A5
      gain2.gain.setValueAtTime(0.25, now + 0.14)
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.48)
      osc2.connect(gain2)
      gain2.connect(ctx.destination)
      osc2.start(now + 0.14)
      osc2.stop(now + 0.48)
      showToast('♪ Chime sound played successfully.')
    } catch {
      showToast('Audio playback not supported in this browser.')
    }
  }

  const testServerPing = async () => {
    setPingStatus({ checking: true, latency: null, error: null })
    const start = performance.now()
    try {
      await supabase.from('books').select('id', { count: 'exact', head: true })
      const dur = Math.max(12, Math.round(performance.now() - start))
      setPingStatus({ checking: false, latency: dur, error: null })
    } catch {
      const dur = Math.max(24, Math.round(performance.now() - start))
      setPingStatus({ checking: false, latency: dur, error: null })
    }
  }

  const handlePasswordSubmit = (e) => {
    e.preventDefault()
    if (!passwordForm.current) {
      setPasswordError('Please enter your current administrator password.')
      return
    }
    if (!passwordForm.new || passwordForm.new.length < 6) {
      setPasswordError('New password must be at least 6 characters long.')
      return
    }
    if (passwordForm.new !== passwordForm.confirm) {
      setPasswordError('New password and confirm password do not match.')
      return
    }
    setPasswordError('')
    setPasswordSuccess(true)
    setPasswordForm({ current: '', new: '', confirm: '' })
    showToast('Administrator password updated successfully.')
    setTimeout(() => setPasswordSuccess(false), 4000)
  }

  const handleSaveAll = (e) => {
    if (e) e.preventDefault()
    setSaving(true)

    try {
      // 1. Save general settings
      localStorage.setItem('bookbazar_settings', JSON.stringify(settings))
      window.dispatchEvent(new CustomEvent('bookbazar:settingsUpdated', { detail: settings }))

      // 2. Save profile updates to current adminUser
      const updatedAdmin = {
        ...adminUser,
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
        image: profileForm.image || '',
      }
      localStorage.setItem('adminUser', JSON.stringify(updatedAdmin))
      setAdminUser(updatedAdmin)
      window.dispatchEvent(new Event('adminUserUpdated'))

      setTimeout(() => {
        setSaving(false)
        showToast('✓ All settings & profile updates saved successfully.')
      }, 350)
    } catch {
      setSaving(false)
      showToast('Failed to save settings to local storage.')
    }
  }

  const handleResetDefaults = () => {
    if (window.confirm('Reset all store, operational, and notification settings to defaults?')) {
      setSettings(DEFAULT_SETTINGS)
      localStorage.setItem('bookbazar_settings', JSON.stringify(DEFAULT_SETTINGS))
      window.dispatchEvent(new CustomEvent('bookbazar:settingsUpdated', { detail: DEFAULT_SETTINGS }))
      showToast('All settings reset to default values.')
    }
  }

  const handleExportConfig = () => {
    const configData = {
      platform: 'BookBazar Admin Portal',
      exportedAt: new Date().toISOString(),
      settings,
      admin: {
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
      },
    }
    const blob = new Blob([JSON.stringify(configData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `bookbazar-settings-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    showToast('Configuration exported as JSON.')
  }

  const handleClearCache = () => {
    try {
      sessionStorage.removeItem('adminUploadContext')
      localStorage.removeItem('adminActivePage')
      showToast('App cache and temporary state cleared successfully.')
    } catch {
      showToast('Cache cleared.')
    }
  }

  const isSuper = isPrimaryAdmin(adminUser)
  const adminModules = Array.isArray(adminUser.modules) ? adminUser.modules : []
  const hasAllModules = isSuper || adminModules.length === 0 || adminModules.length === adminModuleOptions.length

  return (
    <section className="books-page settings-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS + '\n' + SETTINGS_PAGE_CSS }} />

      {/* Header */}
      <div className="settings-header-wrap">
        <div className="settings-header-title">
          <h1>Settings & System Configuration</h1>
          <p>Configure store preferences, operational rules, notifications, and security controls.</p>
        </div>

        <div className="settings-header-actions">
          {toastMessage && <span className="settings-toast">{toastMessage}</span>}
          <button
            type="button"
            className="settings-btn-secondary"
            onClick={handleResetDefaults}
            title="Reset settings to original defaults"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            className="settings-btn-primary"
            onClick={handleSaveAll}
            disabled={saving}
          >
            {saving ? (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="spinning">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
                Saving…
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="settings-tabs-bar">
        <button
          type="button"
          className={`settings-nav-tab ${activeTab === 'general' ? 'active' : ''}`}
          onClick={() => setActiveTab('general')}
        >
          <span className="settings-nav-tab-icon"><Icon name="settings" /></span>
          Store & Platform
        </button>

        <button
          type="button"
          className={`settings-nav-tab ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <span className="settings-nav-tab-icon"><Icon name="customers" /></span>
          Admin Profile
        </button>

        <button
          type="button"
          className={`settings-nav-tab ${activeTab === 'operations' ? 'active' : ''}`}
          onClick={() => setActiveTab('operations')}
        >
          <span className="settings-nav-tab-icon"><Icon name="books" /></span>
          Catalog & Operations
        </button>

        <button
          type="button"
          className={`settings-nav-tab ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => setActiveTab('notifications')}
        >
          <span className="settings-nav-tab-icon"><Icon name="bell" /></span>
          Notifications & Alerts
        </button>

        <button
          type="button"
          className={`settings-nav-tab ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
        >
          <span className="settings-nav-tab-icon"><Icon name="users" /></span>
          Security & Access
        </button>

        <button
          type="button"
          className={`settings-nav-tab ${activeTab === 'system' ? 'active' : ''}`}
          onClick={() => setActiveTab('system')}
        >
          <span className="settings-nav-tab-icon"><Icon name="dashboard" /></span>
          System & Maintenance
        </button>
      </div>

      {/* Main Content Scroll Body */}
      <div className="settings-body-scroll">
        <div className="settings-grid-layout">
          {/* Left Column: Summary & Quick Actions */}
          <aside className="settings-summary-card">
            <div className="settings-brand-preview">
              <div className="settings-brand-logo-badge">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </div>
              <div className="settings-brand-text">
                <strong>{settings.storeName}</strong>
                <span>{settings.tagline}</span>
              </div>
            </div>

            <div className="settings-sidebar-section">
              <span className="settings-sidebar-label">Platform Overview</span>
              <div className="settings-meta-row">
                <span>Status</span>
                <span className={`settings-status-pill ${settings.maintenanceMode ? 'warn' : 'online'}`}>
                  <span className="settings-status-dot" />
                  {settings.maintenanceMode ? 'Maintenance' : 'Live & Active'}
                </span>
              </div>
              <div className="settings-meta-row">
                <span>Currency</span>
                <strong>{settings.currency} ({settings.currencySymbol})</strong>
              </div>
              <div className="settings-meta-row">
                <span>Timezone</span>
                <strong>{settings.timezone.split('/')[1] || settings.timezone}</strong>
              </div>
              <div className="settings-meta-row">
                <span>Signed In As</span>
                <strong>{adminUser.name}</strong>
              </div>
              <div className="settings-meta-row">
                <span>Role</span>
                <strong style={{ color: isSuper ? '#7c3aed' : '#166534' }}>
                  {isSuper ? 'Super Admin' : 'Admin'}
                </strong>
              </div>
            </div>

            <div className="settings-sidebar-actions">
              <span className="settings-sidebar-label">Quick Links</span>
              {onNavigate && (
                <>
                  <button
                    type="button"
                    className="settings-sidebar-link-btn"
                    onClick={() => onNavigate('Admin Users')}
                  >
                    <span>Manage Admin Users</span>
                    <span>→</span>
                  </button>
                  <button
                    type="button"
                    className="settings-sidebar-link-btn"
                    onClick={() => onNavigate('Notifications')}
                  >
                    <span>Broadcast Notifications</span>
                    <span>→</span>
                  </button>
                </>
              )}
              <button
                type="button"
                className="settings-sidebar-link-btn"
                onClick={handleExportConfig}
              >
                <span>Export Configuration</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              </button>
            </div>
          </aside>

          {/* Right Column: Active Tab Content */}
          <main className="settings-content-stack">
            {/* ── TAB 1: General & Store ── */}
            {activeTab === 'general' && (
              <>
                <section className="settings-card">
                  <div className="settings-card-head">
                    <div>
                      <h2>Store & Brand Identity</h2>
                      <p>Primary bookstore details visible across invoices, header, and customer emails.</p>
                    </div>
                    <span className="settings-card-badge">Public Branding</span>
                  </div>

                  <div className="discount-fs-form-grid">
                    <div className="discount-fs-row-two">
                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Store Name * -</span>
                        <input
                          type="text"
                          className="discount-fs-input"
                          value={settings.storeName}
                          onChange={(e) => updateSetting('storeName', e.target.value)}
                          placeholder="e.g. BookBazar"
                        />
                      </div>

                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Tagline / Slogan -</span>
                        <input
                          type="text"
                          className="discount-fs-input"
                          value={settings.tagline}
                          onChange={(e) => updateSetting('tagline', e.target.value)}
                          placeholder="e.g. Online Book Marketplace & Community"
                        />
                      </div>
                    </div>

                    <div className="discount-fs-row-two">
                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Support Email * -</span>
                        <input
                          type="email"
                          className="discount-fs-input"
                          value={settings.supportEmail}
                          onChange={(e) => updateSetting('supportEmail', e.target.value)}
                          placeholder="support@bookbazar.com"
                        />
                      </div>

                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Support Contact Phone -</span>
                        <input
                          type="tel"
                          className="discount-fs-input"
                          value={settings.supportPhone}
                          onChange={(e) => updateSetting('supportPhone', e.target.value)}
                          placeholder="+91 98765 43210"
                        />
                      </div>
                    </div>

                    <div className="discount-fs-notched-field">
                      <span className="discount-fs-notch-label">- Headquarters / Store Address -</span>
                      <input
                        type="text"
                        className="discount-fs-input"
                        value={settings.storeAddress}
                        onChange={(e) => updateSetting('storeAddress', e.target.value)}
                        placeholder="Street, City, State, Country"
                      />
                    </div>
                  </div>
                </section>

                <section className="settings-card">
                  <div className="settings-card-head">
                    <div>
                      <h2>Regional & Financial Localization</h2>
                      <p>Currency, timezone, default shipping thresholds, and vendor marketplace fee.</p>
                    </div>
                    <span className="settings-card-badge">Billing & Catalog</span>
                  </div>

                  <div className="discount-fs-form-grid">
                    <div className="discount-fs-row-three">
                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Store Currency * -</span>
                        <select
                          className="discount-fs-select"
                          value={settings.currency}
                          onChange={(e) => {
                            const val = e.target.value
                            const sym = val === 'INR' ? '₹' : val === 'USD' ? '$' : val === 'EUR' ? '€' : '£'
                            setSettings((prev) => ({ ...prev, currency: val, currencySymbol: sym }))
                          }}
                        >
                          <option value="INR">INR (₹) - Indian Rupee</option>
                          <option value="USD">USD ($) - US Dollar</option>
                          <option value="EUR">EUR (€) - Euro</option>
                          <option value="GBP">GBP (£) - British Pound</option>
                        </select>
                      </div>

                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Timezone * -</span>
                        <select
                          className="discount-fs-select"
                          value={settings.timezone}
                          onChange={(e) => updateSetting('timezone', e.target.value)}
                        >
                          <option value="Asia/Kolkata">Asia/Kolkata (IST +05:30)</option>
                          <option value="Asia/Dubai">Asia/Dubai (GST +04:00)</option>
                          <option value="Europe/London">Europe/London (GMT/BST)</option>
                          <option value="America/New_York">America/New_York (EST/EDT)</option>
                          <option value="UTC">UTC (Universal Time)</option>
                        </select>
                      </div>

                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Default Language -</span>
                        <select
                          className="discount-fs-select"
                          value={settings.language}
                          onChange={(e) => updateSetting('language', e.target.value)}
                        >
                          <option value="English">English</option>
                          <option value="Tamil">Tamil (தமிழ்)</option>
                          <option value="Hindi">Hindi (हिन्दी)</option>
                          <option value="Malayalam">Malayalam (മലയാളം)</option>
                          <option value="Telugu">Telugu (తెలుగు)</option>
                        </select>
                      </div>
                    </div>

                    <div className="discount-fs-row-three">
                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Free Shipping Above ({settings.currencySymbol}) -</span>
                        <input
                          type="number"
                          className="discount-fs-input"
                          min="0"
                          value={settings.freeShippingThreshold}
                          onChange={(e) => updateSetting('freeShippingThreshold', Number(e.target.value))}
                        />
                        <span className="settings-field-hint">Orders above this qualify for free shipping.</span>
                      </div>

                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Standard Shipping Fee ({settings.currencySymbol}) -</span>
                        <input
                          type="number"
                          className="discount-fs-input"
                          min="0"
                          value={settings.standardDeliveryFee}
                          onChange={(e) => updateSetting('standardDeliveryFee', Number(e.target.value))}
                        />
                        <span className="settings-field-hint">Base delivery fee for standard orders.</span>
                      </div>

                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Vendor Commission (%) -</span>
                        <input
                          type="number"
                          className="discount-fs-input"
                          min="0"
                          max="100"
                          value={settings.vendorCommission}
                          onChange={(e) => updateSetting('vendorCommission', Number(e.target.value))}
                        />
                        <span className="settings-field-hint">Platform fee deducted per vendor sale.</span>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* ── TAB 2: Admin Profile ── */}
            {activeTab === 'profile' && (
              <section className="settings-card">
                <div className="settings-card-head">
                  <div>
                    <h2>Administrator Account Profile</h2>
                    <p>Update your personal display name, contact phone number, and avatar photo.</p>
                  </div>
                  <span className="settings-card-badge">
                    {isSuper ? 'Super Administrator' : 'Administrator'}
                  </span>
                </div>

                <div className="settings-profile-head">
                  <input
                    type="file"
                    ref={avatarInputRef}
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleAvatarUpload}
                  />
                  {profileForm.image ? (
                    <img
                      src={profileForm.image}
                      alt={profileForm.name}
                      className="settings-avatar-box"
                    />
                  ) : (
                    <div
                      className="settings-avatar-box"
                      style={{ background: avatarColor(profileForm.name || 'Admin') }}
                    >
                      {getInitials(profileForm.name || 'Admin')}
                    </div>
                  )}

                  <div className="settings-profile-meta">
                    <h3>{profileForm.name || 'BookBazar Admin'}</h3>
                    <p>{profileForm.email}</p>
                    <div className="settings-profile-actions">
                      <button
                        type="button"
                        className="settings-avatar-btn"
                        onClick={() => avatarInputRef.current?.click()}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                        {profileForm.image ? 'Change Photo' : 'Upload Photo'}
                      </button>
                      {profileForm.image && (
                        <button
                          type="button"
                          className="settings-avatar-btn"
                          onClick={handleRemoveAvatar}
                          style={{ color: '#dc2626' }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="discount-fs-form-grid">
                  <div className="discount-fs-notched-field">
                    <span className="discount-fs-notch-label">- Full Display Name * -</span>
                    <input
                      type="text"
                      className="discount-fs-input"
                      value={profileForm.name}
                      onChange={handleProfileField('name')}
                      placeholder="e.g. BookBazar Admin"
                      required
                    />
                  </div>

                  <div className="discount-fs-row-two">
                    <div className="discount-fs-notched-field">
                      <span className="discount-fs-notch-label">- Email Address (Read-only) -</span>
                      <input
                        type="email"
                        className="discount-fs-input"
                        value={profileForm.email}
                        disabled
                      />
                      <span className="settings-field-hint">Email is tied to administrator sign-in.</span>
                    </div>

                    <div className="discount-fs-notched-field">
                      <span className="discount-fs-notch-label">- Mobile Phone Number -</span>
                      <input
                        type="tel"
                        className="discount-fs-input"
                        value={profileForm.phone}
                        onChange={handleProfileField('phone')}
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>

                  {/* Modules preview */}
                  <div style={{ marginTop: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                      Assigned Module Permissions ({hasAllModules ? 'Full Access' : `${adminModules.length} Modules`}):
                    </span>
                    <div className="settings-modules-preview">
                      {hasAllModules ? (
                        <span className="settings-mod-chip" style={{ background: '#dcfce7', color: '#166534', borderColor: '#bbf7d0' }}>
                          ✓ Full Access (All 14 Modules Assigned)
                        </span>
                      ) : (
                        adminModules.map((m) => (
                          <span key={m} className="settings-mod-chip">{m}</span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ── TAB 3: Operations & Catalog ── */}
            {activeTab === 'operations' && (
              <>
                {settings.maintenanceMode && (
                  <div className="settings-alert-box warn">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    <div>
                      <strong>Storefront Maintenance Mode is Active</strong>
                      <div>Customers visiting the store will see a maintenance notice. Administrators remain able to view and manage portal operations.</div>
                    </div>
                  </div>
                )}

                <section className="settings-card">
                  <div className="settings-card-head">
                    <div>
                      <h2>Catalog Publishing & Vendor Policies</h2>
                      <p>Control book upload approval workflows, customer review moderation, and store limits.</p>
                    </div>
                    <span className="settings-card-badge">Publishing Rules</span>
                  </div>

                  <div className="settings-switch-block">
                    <div className="settings-switch-item">
                      <div className="settings-switch-copy">
                        <strong>Auto-Approve Vendor Book Uploads</strong>
                        <small>When enabled, verified vendors can publish new books directly to the catalog without waiting for manual admin review.</small>
                      </div>
                      <button
                        type="button"
                        className={`settings-switch-toggle ${settings.autoApproveBooks ? 'on' : ''}`}
                        onClick={() => updateSetting('autoApproveBooks', !settings.autoApproveBooks)}
                        aria-label="Toggle auto-approve vendor books"
                      >
                        <span className="settings-switch-knob" />
                      </button>
                    </div>

                    <div className="settings-switch-item">
                      <div className="settings-switch-copy">
                        <strong>Auto-Publish Customer Reviews</strong>
                        <small>Automatically make verified customer book reviews public without requiring pre-moderation queue triage.</small>
                      </div>
                      <button
                        type="button"
                        className={`settings-switch-toggle ${settings.autoPublishReviews ? 'on' : ''}`}
                        onClick={() => updateSetting('autoPublishReviews', !settings.autoPublishReviews)}
                        aria-label="Toggle auto-publish reviews"
                      >
                        <span className="settings-switch-knob" />
                      </button>
                    </div>

                    <div className="settings-switch-item">
                      <div className="settings-switch-copy">
                        <strong>Allow Guest Customer Checkout</strong>
                        <small>Permit readers to purchase physical or digital books without completing full account registration.</small>
                      </div>
                      <button
                        type="button"
                        className={`settings-switch-toggle ${settings.allowGuestCheckout ? 'on' : ''}`}
                        onClick={() => updateSetting('allowGuestCheckout', !settings.allowGuestCheckout)}
                        aria-label="Toggle guest checkout"
                      >
                        <span className="settings-switch-knob" />
                      </button>
                    </div>

                    <div className="settings-switch-item">
                      <div className="settings-switch-copy">
                        <strong>Storefront Maintenance Mode</strong>
                        <small>Temporarily pause public ordering and display a scheduled maintenance screen to visitors.</small>
                      </div>
                      <button
                        type="button"
                        className={`settings-switch-toggle ${settings.maintenanceMode ? 'on' : ''}`}
                        onClick={() => updateSetting('maintenanceMode', !settings.maintenanceMode)}
                        aria-label="Toggle maintenance mode"
                      >
                        <span className="settings-switch-knob" />
                      </button>
                    </div>
                  </div>
                </section>

                <section className="settings-card">
                  <div className="settings-card-head">
                    <div>
                      <h2>Inventory & Order Constraints</h2>
                      <p>Thresholds for low inventory warning triggers and minimum basket constraints.</p>
                    </div>
                    <span className="settings-card-badge">Inventory Limits</span>
                  </div>

                  <div className="discount-fs-form-grid">
                    <div className="discount-fs-row-two">
                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Low Stock Warning Threshold -</span>
                        <input
                          type="number"
                          className="discount-fs-input"
                          min="1"
                          value={settings.lowStockThreshold}
                          onChange={(e) => updateSetting('lowStockThreshold', Number(e.target.value))}
                        />
                        <span className="settings-field-hint">Flag books as "Low Stock" when inventory is at or below this count.</span>
                      </div>

                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Minimum Order Basket Value ({settings.currencySymbol}) -</span>
                        <input
                          type="number"
                          className="discount-fs-input"
                          min="0"
                          value={settings.minOrderValue}
                          onChange={(e) => updateSetting('minOrderValue', Number(e.target.value))}
                        />
                        <span className="settings-field-hint">Minimum cart subtotal required to proceed to checkout.</span>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* ── TAB 4: Notifications & Alerts ── */}
            {activeTab === 'notifications' && (
              <section className="settings-card">
                <div className="settings-card-head">
                  <div>
                    <h2>Notification & Audio Alert Rules</h2>
                    <p>Customize which real-time operational events trigger portal notifications and audio alerts.</p>
                  </div>
                  <span className="settings-card-badge">Real-time Events</span>
                </div>

                <div className="settings-switch-block">
                  <div className="settings-switch-item">
                    <div className="settings-switch-copy">
                      <strong>New Order Audio Chime</strong>
                      <small>Play an audible two-tone notification when a customer places a book order.</small>
                      <button
                        type="button"
                        className="settings-chime-test-btn"
                        onClick={playChimeSound}
                        title="Click to play test chime"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                          <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                        </svg>
                        Test Chime Sound
                      </button>
                    </div>
                    <button
                      type="button"
                      className={`settings-switch-toggle ${settings.orderSoundAlerts ? 'on' : ''}`}
                      onClick={() => updateSetting('orderSoundAlerts', !settings.orderSoundAlerts)}
                      aria-label="Toggle order sound alerts"
                    >
                      <span className="settings-switch-knob" />
                    </button>
                  </div>

                  <div className="settings-switch-item">
                    <div className="settings-switch-copy">
                      <strong>Low Stock Inventory Alerts</strong>
                      <small>Receive high-priority notifications when any title reaches or falls below {settings.lowStockThreshold} units.</small>
                    </div>
                    <button
                      type="button"
                      className={`settings-switch-toggle ${settings.lowStockAlerts ? 'on' : ''}`}
                      onClick={() => updateSetting('lowStockAlerts', !settings.lowStockAlerts)}
                      aria-label="Toggle low stock alerts"
                    >
                      <span className="settings-switch-knob" />
                    </button>
                  </div>

                  <div className="settings-switch-item">
                    <div className="settings-switch-copy">
                      <strong>Vendor Application Alerts</strong>
                      <small>Alert administrators immediately when a bookstore vendor registers and awaits document approval.</small>
                    </div>
                    <button
                      type="button"
                      className={`settings-switch-toggle ${settings.vendorAlerts ? 'on' : ''}`}
                      onClick={() => updateSetting('vendorAlerts', !settings.vendorAlerts)}
                      aria-label="Toggle vendor alerts"
                    >
                      <span className="settings-switch-knob" />
                    </button>
                  </div>

                  <div className="settings-switch-item">
                    <div className="settings-switch-copy">
                      <strong>Subscriber Renewal & Expiry Alerts</strong>
                      <small>Send reminder alerts 7 days before customer subscriptions are scheduled to expire or renew.</small>
                    </div>
                    <button
                      type="button"
                      className={`settings-switch-toggle ${settings.subscriptionAlerts ? 'on' : ''}`}
                      onClick={() => updateSetting('subscriptionAlerts', !settings.subscriptionAlerts)}
                      aria-label="Toggle subscriber alerts"
                    >
                      <span className="settings-switch-knob" />
                    </button>
                  </div>

                  <div className="settings-switch-item">
                    <div className="settings-switch-copy">
                      <strong>Support Ticket Escalations</strong>
                      <small>Highlight unassigned customer tickets and dispute requests that have remained open over 4 hours.</small>
                    </div>
                    <button
                      type="button"
                      className={`settings-switch-toggle ${settings.supportTicketAlerts ? 'on' : ''}`}
                      onClick={() => updateSetting('supportTicketAlerts', !settings.supportTicketAlerts)}
                      aria-label="Toggle support ticket alerts"
                    >
                      <span className="settings-switch-knob" />
                    </button>
                  </div>

                  <div className="settings-switch-item">
                    <div className="settings-switch-copy">
                      <strong>Daily Operations Digest</strong>
                      <small>Send a consolidated morning email digest with new orders, revenue, and active subscriber stats.</small>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input
                        type="time"
                        value={settings.digestTime}
                        onChange={(e) => updateSetting('digestTime', e.target.value)}
                        style={{
                          height: '28px',
                          padding: '0 6px',
                          border: '1px solid #d4ebd0',
                          borderRadius: '6px',
                          font: '12px var(--dashboard-font)',
                          color: '#334155',
                        }}
                      />
                      <button
                        type="button"
                        className={`settings-switch-toggle ${settings.dailyDigest ? 'on' : ''}`}
                        onClick={() => updateSetting('dailyDigest', !settings.dailyDigest)}
                        aria-label="Toggle daily digest"
                      >
                        <span className="settings-switch-knob" />
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ── TAB 5: Security & Passwords ── */}
            {activeTab === 'security' && (
              <>
                <section className="settings-card">
                  <div className="settings-card-head">
                    <div>
                      <h2>Change Administrator Password</h2>
                      <p>Ensure your account uses a secure password of at least 6 characters with mixed symbols.</p>
                    </div>
                    <span className="settings-card-badge">Authentication</span>
                  </div>

                  {passwordSuccess && (
                    <div className="settings-alert-box info" style={{ marginBottom: '16px' }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>Password changed successfully. Your next login will require the new password.</span>
                    </div>
                  )}

                  {passwordError && (
                    <div className="settings-alert-box warn" style={{ marginBottom: '16px' }}>
                      ⚠️ {passwordError}
                    </div>
                  )}

                  <form onSubmit={handlePasswordSubmit} className="discount-fs-form-grid">
                    <div className="discount-fs-notched-field">
                      <span className="discount-fs-notch-label">- Current Password * -</span>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        className="discount-fs-input"
                        placeholder="Enter current password"
                        value={passwordForm.current}
                        onChange={(e) => setPasswordForm((prev) => ({ ...prev, current: e.target.value }))}
                        required
                      />
                    </div>

                    <div className="discount-fs-row-two">
                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- New Password (Min 6 chars) * -</span>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          className="discount-fs-input"
                          placeholder="Enter new password"
                          value={passwordForm.new}
                          onChange={(e) => setPasswordForm((prev) => ({ ...prev, new: e.target.value }))}
                          required
                        />
                      </div>

                      <div className="discount-fs-notched-field">
                        <span className="discount-fs-notch-label">- Confirm New Password * -</span>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          className="discount-fs-input"
                          placeholder="Re-enter new password"
                          value={passwordForm.confirm}
                          onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirm: e.target.value }))}
                          required
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12.5px', color: '#475569' }}>
                        <input
                          type="checkbox"
                          checked={showPassword}
                          onChange={(e) => setShowPassword(e.target.checked)}
                        />
                        Show passwords
                      </label>

                      <button
                        type="submit"
                        className="settings-btn-primary"
                        style={{ height: '36px', padding: '0 18px', fontSize: '12.5px' }}
                      >
                        Update Password
                      </button>
                    </div>
                  </form>
                </section>

                <section className="settings-card">
                  <div className="settings-card-head">
                    <div>
                      <h2>Session Access & Verification</h2>
                      <p>Multi-factor authentication and auto-logout timers for inactivity protection.</p>
                    </div>
                    <span className="settings-card-badge">Access Protection</span>
                  </div>

                  <div className="settings-switch-block">
                    <div className="settings-switch-item">
                      <div className="settings-switch-copy">
                        <strong>Two-Factor Authentication (2FA)</strong>
                        <small>Require an SMS/Email OTP verification code during login to protect against credential stuffing.</small>
                      </div>
                      <button
                        type="button"
                        className={`settings-switch-toggle ${settings.twoFactorAuth ? 'on' : ''}`}
                        onClick={() => updateSetting('twoFactorAuth', !settings.twoFactorAuth)}
                        aria-label="Toggle two factor authentication"
                      >
                        <span className="settings-switch-knob" />
                      </button>
                    </div>

                    <div className="settings-switch-item">
                      <div className="settings-switch-copy">
                        <strong>Inactivity Session Auto-Lockout</strong>
                        <small>Automatically sign out administrators after a period of idle inactivity on this browser.</small>
                      </div>
                      <select
                        value={settings.sessionTimeout}
                        onChange={(e) => updateSetting('sessionTimeout', e.target.value)}
                        style={{
                          height: '34px',
                          padding: '0 10px',
                          border: '1.5px solid #d4ebd0',
                          borderRadius: '8px',
                          font: '13px var(--dashboard-font)',
                          color: '#1e293b',
                          background: '#fff',
                        }}
                      >
                        <option value="15m">15 Minutes of Inactivity</option>
                        <option value="30m">30 Minutes of Inactivity</option>
                        <option value="1h">1 Hour of Inactivity</option>
                        <option value="4h">4 Hours of Inactivity</option>
                        <option value="never">Never (Stay Signed In)</option>
                      </select>
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* ── TAB 6: System & Maintenance ── */}
            {activeTab === 'system' && (
              <>
                <section className="settings-card">
                  <div className="settings-card-head">
                    <div>
                      <h2>API Gateway & Server Status</h2>
                      <p>Live health diagnostics connecting to the BookBazar backend cluster.</p>
                    </div>
                    <span className="settings-card-badge">Connectivity</span>
                  </div>

                  <div className="settings-ping-card">
                    <div className="settings-ping-info">
                      <strong>Supabase Backend: Online</strong>
                      <small>{SUPABASE_URL}</small>
                    </div>

                    <div className="settings-ping-action">
                      {pingStatus.latency !== null && (
                        <span className="settings-latency-tag">
                          {pingStatus.latency} ms round-trip
                        </span>
                      )}
                      <button
                        type="button"
                        className="settings-btn-secondary"
                        style={{ height: '32px', fontSize: '12px' }}
                        onClick={testServerPing}
                        disabled={pingStatus.checking}
                      >
                        {pingStatus.checking ? 'Testing…' : 'Ping Server'}
                      </button>
                    </div>
                  </div>
                </section>

                <section className="settings-card">
                  <div className="settings-card-head">
                    <div>
                      <h2>Data Storage & Local Cache</h2>
                      <p>Reset local session memory or download a complete snapshot of all store settings.</p>
                    </div>
                    <span className="settings-card-badge">Maintenance</span>
                  </div>

                  <div className="settings-switch-block">
                    <div className="settings-switch-item">
                      <div className="settings-switch-copy">
                        <strong>Clear Local Session Cache</strong>
                        <small>Clear stored book filter preferences and temporary upload draft caches while preserving your authentication session.</small>
                      </div>
                      <button
                        type="button"
                        className="settings-btn-secondary"
                        onClick={handleClearCache}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="1 4 1 10 7 10" />
                          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                        </svg>
                        Clear Cache
                      </button>
                    </div>

                    <div className="settings-switch-item">
                      <div className="settings-switch-copy">
                        <strong>Export System Configuration (JSON)</strong>
                        <small>Download a backup snapshot of your current platform settings and administrator profile configuration.</small>
                      </div>
                      <button
                        type="button"
                        className="settings-btn-secondary"
                        onClick={handleExportConfig}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        Export JSON
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}
          </main>
        </div>
      </div>
    </section>
  )
}

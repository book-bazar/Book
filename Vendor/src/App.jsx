import { useEffect, useState } from 'react'

import SplashScreen from './screens/authentication/SplashScreen'
import LoginScreen from './screens/authentication/LoginScreen'
import SignupScreen from './screens/authentication/SignupScreen'
import ForgotPasswordScreen from './screens/authentication/ForgotPasswordScreen'
import DashboardLayout from './components/layout/DashboardLayout'
import { supabase } from './config/supabase'
import { fetchVendorProfileForUser } from './services/vendorService'

function App() {
  const [showSplash, setShowSplash] = useState(true)
  const [splashMode] = useState(() => (sessionStorage.getItem('bb_vendor_intro_seen') ? 'loader' : 'video'))
  const [view, setView] = useState('login')
  const [isRecoverySession, setIsRecoverySession] = useState(false)
  const [notice, setNotice] = useState('')
  const [vendor, setVendor] = useState(() => {
    try {
      const stored = localStorage.getItem('vendorUser')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    const duration = splashMode === 'video' ? 4000 : 1000
    const t = window.setTimeout(() => {
      sessionStorage.setItem('bb_vendor_intro_seen', '1')
      setShowSplash(false)
    }, duration)
    return () => window.clearTimeout(t)
  }, [splashMode])

  useEffect(() => {
    let active = true

    const restoreSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!active) return
        if (!session?.user) {
          localStorage.removeItem('vendorUser')
          setVendor(null)
          return
        }
        const profile = await fetchVendorProfileForUser(session.user)
        if (!active) return
        if (profile && profile.status === 'approved') {
          localStorage.setItem('vendorUser', JSON.stringify(profile))
          setVendor(profile)
        } else {
          localStorage.removeItem('vendorUser')
          setVendor(null)
        }
      } catch {
        // Keep existing cached state if network check fails transiently
      }
    }

    restoreSession()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoverySession(true)
        setView('forgot')
        return
      }
      if (event === 'SIGNED_OUT') {
        localStorage.removeItem('vendorUser')
        setVendor(null)
        return
      }
      if (event === 'SIGNED_IN' && session?.user) {
        try {
          const profile = await fetchVendorProfileForUser(session.user)
          if (!active) return
          if (profile && profile.status === 'approved') {
            localStorage.setItem('vendorUser', JSON.stringify(profile))
            setVendor(profile)
          }
        } catch {
          // Handled by LoginScreen if signing in interactively
        }
      }
    })

    const channel = supabase
      .channel('vendor-db-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vendors' }, restoreSession)
      .subscribe()

    window.addEventListener('focus', restoreSession)

    return () => {
      active = false
      subscription.unsubscribe()
      window.removeEventListener('focus', restoreSession)
      supabase.removeChannel(channel)
    }
  }, [])

  if (showSplash) return <SplashScreen mode={splashMode} />

  if (vendor) return (
    <DashboardLayout
      vendor={vendor}
      onVendorUpdated={(updated) => {
        localStorage.setItem('vendorUser', JSON.stringify(updated))
        setVendor(updated)
      }}
      onLogout={async () => {
        await supabase.auth.signOut()
        localStorage.removeItem('vendorToken')
        localStorage.removeItem('vendorUser')
        setVendor(null)
        setNotice('Logged out successfully.')
      }}
    />
  )

  if (view === 'signup') return (
    <SignupScreen onLogin={() => setView('login')} />
  )

  if (view === 'forgot') return (
    <ForgotPasswordScreen
      isRecoverySession={isRecoverySession}
      onLogin={async (msg) => {
        if (isRecoverySession) {
          await supabase.auth.signOut()
          setIsRecoverySession(false)
        }
        if (typeof msg === 'string') setNotice(msg)
        setView('login')
      }}
    />
  )

  return (
    <LoginScreen
      notice={notice}
      onSignedIn={(signedInVendor) => {
        if (signedInVendor) {
          setVendor(signedInVendor)
        } else {
          const stored = localStorage.getItem('vendorUser')
          setVendor(stored ? JSON.parse(stored) : null)
        }
        setNotice('')
      }}
      onSignup={() => { setNotice(''); setView('signup') }}
      onForgotPassword={() => { setNotice(''); setIsRecoverySession(false); setView('forgot') }}
    />
  )
}

export default App

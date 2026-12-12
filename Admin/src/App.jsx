import { useEffect, useState } from 'react'
import './App.css'
import { supabase } from './config/supabase'
import { adminModuleOptions, isPrimaryAdmin } from './constants'
import SplashScreen from './screens/SplashScreen'
import Dashboard from './screens/Dashboard'
import Login from './screens/Login'
import Signup from './screens/Signup'
import ForgotPassword from './screens/ForgotPassword'

function App() {
  const [signedIn, setSignedIn] = useState(false)
  const [showSplash, setShowSplash] = useState(true)
  const [splashMode] = useState(() => (sessionStorage.getItem('bb_admin_intro_seen') ? 'loader' : 'video'))
  const [view, setView] = useState('login')
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true

    const syncAdminSession = async (session) => {
      if (!session?.user) {
        if (active) setSignedIn(false)
        return
      }
      try {
        const email = session.user.email || ''
        const { data: adminRow } = await supabase
          .from('admins')
          .select('*')
          .or(`auth_user_id.eq.${session.user.id},email.ilike.${email}`)
          .maybeSingle()

        if (!adminRow) {
          await supabase.auth.signOut()
          localStorage.removeItem('token')
          localStorage.removeItem('adminUser')
          localStorage.removeItem('adminModules')
          if (active) setSignedIn(false)
          return
        }

        const loginUser = {
          id: adminRow.id,
          auth_user_id: session.user.id,
          name: adminRow.name,
          email: adminRow.email,
          role: adminRow.role || 'admin',
          phone: adminRow.phone || '',
          modules: Array.isArray(adminRow.modules) ? adminRow.modules : [],
        }
        const modulesToStore =
          isPrimaryAdmin(loginUser) && loginUser.modules.length === 0
            ? adminModuleOptions
            : loginUser.modules

        localStorage.setItem('token', session.access_token)
        localStorage.setItem('adminUser', JSON.stringify({ ...loginUser, modules: modulesToStore }))
        localStorage.setItem('adminModules', JSON.stringify(modulesToStore))
        window.dispatchEvent(new Event('adminUserUpdated'))
        if (active) setSignedIn(true)
      } catch {
        if (active) setSignedIn(false)
      }
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      syncAdminSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        if (active) {
          setRecoveryMode(true)
          setView('forgot')
          setSignedIn(false)
        }
        return
      }
      if (event === 'SIGNED_OUT') {
        localStorage.removeItem('token')
        localStorage.removeItem('adminUser')
        localStorage.removeItem('adminModules')
        if (active) setSignedIn(false)
        return
      }
      if (session) {
        syncAdminSession(session)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (showSplash) {
      const duration = splashMode === 'video' ? 4000 : 1000
      const splashTimer = window.setTimeout(() => {
        sessionStorage.setItem('bb_admin_intro_seen', '1')
        setShowSplash(false)
      }, duration)
      return () => window.clearTimeout(splashTimer)
    }
  }, [showSplash, splashMode])

  if (showSplash) return <SplashScreen mode={splashMode} />
  if (signedIn) return (
    <Dashboard
      onLogout={async () => {
        await supabase.auth.signOut()
        localStorage.removeItem('token')
        localStorage.removeItem('adminUser')
        localStorage.removeItem('adminModules')
        localStorage.removeItem('adminActivePage')
        setSignedIn(false)
        setNotice('Logged out successfully')
      }}
    />
  )
  if (view === 'signup') return <Signup onLogin={() => setView('login')} onComplete={() => {}} />
  if (view === 'forgot') return <ForgotPassword role="admin" initialStep={recoveryMode ? 3 : 1} onLogin={(msg) => { setRecoveryMode(false); if (typeof msg === 'string') setNotice(msg); setView('login') }} />
  return (
    <Login
      notice={notice}
      onSignedIn={() => {
        setNotice('Login successful')
        setSignedIn(true)
      }}
      onForgotPassword={() => {
        setNotice('')
        setView('forgot')
      }}
    />
  )
}

export default App

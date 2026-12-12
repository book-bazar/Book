import { useEffect, useState } from 'react'
import { supabase, fetchAuthorProfile } from './config/supabase'
import DashboardScreen from './screens/dashboard/DashboardScreen'
import SplashScreen from './screens/auth/SplashScreen'
import LoginScreen from './screens/auth/LoginScreen'
import SignupScreen from './screens/auth/SignupScreen'
import ForgotPasswordScreen from './screens/auth/ForgotPasswordScreen'

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  const [splashMode] = useState(() => (sessionStorage.getItem('bb_author_intro_seen') ? 'loader' : 'video'))
  const [view, setView] = useState('login')
  const [notice, setNotice] = useState('')
  const [author, setAuthor] = useState(null)

  useEffect(() => {
    const duration = splashMode === 'video' ? 4000 : 1000
    const timer = window.setTimeout(() => {
      sessionStorage.setItem('bb_author_intro_seen', '1')
      setShowSplash(false)
    }, duration)
    return () => window.clearTimeout(timer)
  }, [splashMode])

  useEffect(() => {
    let active = true

    const syncSession = async (session) => {
      if (!session?.user) {
        if (active) setAuthor(null)
        return
      }
      try {
        const profile = await fetchAuthorProfile(session.user)
        if (!active) return
        if (profile && profile.status === 'approved') {
          localStorage.setItem('authorUser', JSON.stringify(profile))
          setAuthor(profile)
        } else {
          localStorage.removeItem('authorToken')
          localStorage.removeItem('authorUser')
          setAuthor(null)
        }
      } catch {
        if (active) setAuthor(null)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      syncSession(data?.session || null)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        localStorage.removeItem('authorToken')
        localStorage.removeItem('authorUser')
        if (active) setAuthor(null)
        return
      }
      if (session?.user) {
        syncSession(session)
      }
    })

    const recheckSession = () => {
      supabase.auth.getSession().then(({ data }) => {
        syncSession(data?.session || null)
      })
    }

    const channel = supabase
      .channel('author-db-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'authors' }, recheckSession)
      .subscribe()

    window.addEventListener('focus', recheckSession)

    return () => {
      active = false
      subscription.unsubscribe()
      window.removeEventListener('focus', recheckSession)
      supabase.removeChannel(channel)
    }
  }, [])

  if (showSplash) return <SplashScreen mode={splashMode} />
  if (author) return <DashboardScreen author={author} onAuthorUpdated={setAuthor} onLogout={async () => {
    await supabase.auth.signOut()
    localStorage.removeItem('authorToken')
    localStorage.removeItem('authorUser')
    setAuthor(null)
    setNotice('Logged out successfully.')
  }} />
  if (view === 'signup') return <SignupScreen onLogin={() => setView('login')} onComplete={() => setView('login')} />
  if (view === 'forgot') return <ForgotPasswordScreen role="author" onLogin={(message) => {
    if (typeof message === 'string') setNotice(message)
    setView('login')
  }} />

  return <LoginScreen notice={notice}
    onSignedIn={(loggedInAuthor) => {
      if (loggedInAuthor) setAuthor(loggedInAuthor)
      setNotice('')
    }}
    onSignup={() => { setNotice(''); setView('signup') }}
    onForgotPassword={() => { setNotice(''); setView('forgot') }}
  />
}

import { useEffect, useState } from 'react'
import { supabase, fetchAuthorProfile } from './config/supabase'
import DashboardScreen from './screens/dashboard/DashboardScreen'
import SplashScreen from './screens/auth/SplashScreen'
import LoginScreen from './screens/auth/LoginScreen'
import SignupScreen from './screens/auth/SignupScreen'
import ForgotPasswordScreen from './screens/auth/ForgotPasswordScreen'

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  const [view, setView] = useState('login')
  const [notice, setNotice] = useState('')
  const [author, setAuthor] = useState(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 2200)
    return () => window.clearTimeout(timer)
  }, [])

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
          setAuthor(profile)
        } else {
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
        if (active) setAuthor(null)
        return
      }
      if (session?.user) {
        syncSession(session)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  if (showSplash) return <SplashScreen />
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

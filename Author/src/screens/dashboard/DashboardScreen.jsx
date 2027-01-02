import { useEffect, useState } from 'react'
import TopNavbar from '../../components/common/TopNavbar'
import { authorNavigation } from '../../navigation/authorNavigation'
import DashboardHomeScreen from './DashboardHomeScreen'
import UploadPage from './UploadPage'
import BooksScreen from './BooksScreen'
import EarningsScreen from './EarningsScreen'
import ReviewsScreen from './ReviewsScreen'
import LiveStreamingScreen from './LiveStreamingScreen'
import AuthorProfileScreen from './AuthorProfileScreen'

export default function DashboardScreen({ author, onAuthorUpdated, onLogout }) {
  const [page, setPage] = useState('Dashboard')
  const [bookContext, setBookContext] = useState(null)
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 1024 : false))
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      if (mobile) setSidebarOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const handleSelectPage = (nextPage) => {
    setBookContext(null)
    setPage(nextPage)
    if (isMobile) setSidebarOpen(false)
  }

  return (
    <div className="ad-shell top-nav-layout" style={{ minHeight: '100vh', overflowX: 'hidden' }}>
      <TopNavbar
        navigation={authorNavigation}
        activePage={page}
        onSelectPage={handleSelectPage}
        onLogout={onLogout}
        author={author}
        sidebarOpen={sidebarOpen}
        isMobile={isMobile}
        onToggleSidebar={() => setSidebarOpen(prev => !prev)}
      />
      <main
        className="ad-content"
        style={{
          marginTop: 0,
          paddingTop: 'var(--top-nav-height, 64px)',
          marginLeft: !isMobile ? (sidebarOpen ? '240px' : '72px') : '0',
          width: !isMobile ? (sidebarOpen ? 'calc(100% - 240px)' : 'calc(100% - 72px)') : '100%',
          boxSizing: 'border-box',
          overflowX: 'hidden',
          transition: 'margin-left 0.22s ease, width 0.22s ease',
        }}
      >
        {page === 'Dashboard' && <DashboardHomeScreen author={author} onNavigate={handleSelectPage} />}
        {page === 'Uploads' && (
          <UploadPage
            author={author}
            context={bookContext}
            onNavigateBack={() => {
              const fromBooks = Boolean(bookContext)
              setBookContext(null)
              setPage(fromBooks ? 'My Books' : 'Dashboard')
            }}
            onNavigateToBooks={() => {
              setBookContext(null)
              setPage('My Books')
            }}
          />
        )}
        {page === 'My Books' && (
          <BooksScreen
            author={author}
            onOpenBook={(book, mode) => {
              setBookContext({ book, mode })
              setPage('Uploads')
            }}
          />
        )}
        {page === 'Earnings' && <EarningsScreen />}
        {page === 'Reviews' && <ReviewsScreen author={author} />}
        {page === 'Live Stream' && <LiveStreamingScreen />}
        {page === 'Profile' && <AuthorProfileScreen author={author} onAuthorUpdated={onAuthorUpdated} />}
      </main>
    </div>
  )
}

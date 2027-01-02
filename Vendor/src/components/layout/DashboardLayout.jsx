import { useEffect, useState } from 'react'
import TopNavbar from './TopNavbar'
import { navItems } from '../../navigation/dashboardNavigation'
import DashboardScreen from '../../screens/dashboard/DashboardScreen'
import UploadPage from '../../screens/books/UploadPage'
import BooksScreen from '../../screens/books/BooksScreen'
import EarningsScreen from '../../screens/earnings/EarningsScreen'
import ReviewsScreen from '../../screens/reviews/ReviewsScreen'
import LiveStreamingScreen from '../../screens/streaming/LiveStreamingScreen'
import AuthorsScreen from '../../screens/authors/AuthorsScreen'
import ProfileScreen from '../../screens/profile/ProfileScreen'

function DashboardLayout({ vendor, onVendorUpdated, onLogout }) {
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
    <div className="vd-shell top-nav-layout" style={{ minHeight: '100vh', overflowX: 'hidden' }}>
      <TopNavbar
        navigation={navItems}
        activePage={page}
        onSelectPage={handleSelectPage}
        onLogout={onLogout}
        vendor={vendor}
        sidebarOpen={sidebarOpen}
        isMobile={isMobile}
        onToggleSidebar={() => setSidebarOpen(prev => !prev)}
      />

      {/* Content */}
      <main
        className="vd-content"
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
        {page === 'Dashboard'   && <DashboardScreen vendor={vendor} onNavigate={handleSelectPage} />}
        {page === 'Uploads'     && (
          <UploadPage
            vendor={vendor}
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
        {page === 'My Books'    && (
          <BooksScreen
            vendor={vendor}
            onOpenBook={(book, mode) => {
              setBookContext({ book, mode })
              setPage('Uploads')
            }}
          />
        )}
        {page === 'Reviews'     && <ReviewsScreen vendor={vendor} />}
        {page === 'Earnings'    && <EarningsScreen vendor={vendor} />}
        {page === 'Live Stream' && <LiveStreamingScreen />}
        {page === 'Authors'     && <AuthorsScreen vendor={vendor} />}
        {page === 'Profile'     && <ProfileScreen vendor={vendor} onVendorUpdated={onVendorUpdated} />}
      </main>
    </div>
  )
}

export default DashboardLayout

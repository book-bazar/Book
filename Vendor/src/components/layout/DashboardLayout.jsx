import { useState } from 'react'
import TopNavbar from './TopNavbar'
import Icon from '../common/Icon'
import { navItems } from '../../navigation/dashboardNavigation'
import DashboardScreen from '../../screens/dashboard/DashboardScreen'
import UploadPage from '../../screens/books/UploadPage'
import BooksScreen from '../../screens/books/BooksScreen'
import EarningsScreen from '../../screens/earnings/EarningsScreen'
import LiveStreamingScreen from '../../screens/streaming/LiveStreamingScreen'
import AuthorsScreen from '../../screens/authors/AuthorsScreen'
import SupportScreen from '../../screens/support/SupportScreen'
import ProfileScreen from '../../screens/profile/ProfileScreen'

function DashboardLayout({ vendor, onVendorUpdated, onLogout }) {
  const [page, setPage] = useState('Dashboard')

  return (
    <div className="vd-shell top-nav-layout" style={{ minHeight: '100vh' }}>
      <TopNavbar
        navigation={navItems}
        activePage={page}
        onSelectPage={setPage}
        onLogout={onLogout}
        vendor={vendor}
      />

      {/* Content */}
      <main className="vd-content" style={{ marginTop: 0, paddingTop: 'var(--top-nav-height, 64px)' }}>
        {page === 'Dashboard'   && <DashboardScreen vendor={vendor} onNavigate={setPage} />}
        {page === 'Uploads'     && <UploadPage vendor={vendor} onNavigateBack={() => setPage('Dashboard')} />}
        {page === 'My Books'    && <BooksScreen vendor={vendor} onNavigate={setPage} />}
        {page === 'Earnings'    && <EarningsScreen vendor={vendor} />}
        {page === 'Live Stream' && <LiveStreamingScreen />}
        {page === 'Authors'     && <AuthorsScreen vendor={vendor} />}
        {page === 'Chat & Support' && <SupportScreen partnerType="vendor" partnerData={vendor} onNavigate={setPage} />}
        {page === 'Profile'     && <ProfileScreen vendor={vendor} onVendorUpdated={onVendorUpdated} />}
      </main>

      {/* Floating Quick Support Launcher */}
      <button
        type="button"
        className={`bb-floating-help-btn ${page === 'Chat & Support' ? 'active' : ''}`}
        onClick={() => setPage('Chat & Support')}
        aria-label="Open Chat and Support"
        title="Need help? Click for live chat and support"
      >
        <span className="bb-floating-pulse" />
        <Icon name="support" />
        <span>Support</span>
      </button>
    </div>
  )
}

export default DashboardLayout

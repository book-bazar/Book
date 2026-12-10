import { useState } from 'react'
import TopNavbar from '../../components/common/TopNavbar'
import Icon from '../../components/common/Icon'
import { authorNavigation } from '../../navigation/authorNavigation'
import DashboardHomeScreen from './DashboardHomeScreen'
import UploadPage from './UploadPage'
import BooksScreen from './BooksScreen'
import EarningsScreen from './EarningsScreen'
import ReviewsScreen from './ReviewsScreen'
import LiveStreamingScreen from './LiveStreamingScreen'
import SupportScreen from '../support/SupportScreen'
import AuthorProfileScreen from './AuthorProfileScreen'

export default function DashboardScreen({ author, onAuthorUpdated, onLogout }) {
  const [page, setPage] = useState('Dashboard')

  return (
    <div className="ad-shell top-nav-layout" style={{ minHeight: '100vh' }}>
      <TopNavbar
        navigation={authorNavigation}
        activePage={page}
        onSelectPage={setPage}
        onLogout={onLogout}
        author={author}
      />
      <main className="ad-content" style={{ marginTop: 0, paddingTop: 'var(--top-nav-height, 64px)' }}>
        {page === 'Dashboard' && <DashboardHomeScreen author={author} onNavigate={setPage} />}
        {page === 'Uploads' && <UploadPage author={author} onNavigateBack={() => setPage('Dashboard')} />}
        {page === 'My Books' && <BooksScreen author={author} onNavigate={setPage} />}
        {page === 'Earnings' && <EarningsScreen />}
        {page === 'Reviews' && <ReviewsScreen author={author} />}
        {page === 'Live Stream' && <LiveStreamingScreen />}
        {page === 'Chat & Support' && <SupportScreen partnerType="author" partnerData={author} onNavigate={setPage} />}
        {page === 'Profile' && <AuthorProfileScreen author={author} onAuthorUpdated={onAuthorUpdated} />}
      </main>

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

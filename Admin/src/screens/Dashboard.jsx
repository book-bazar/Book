import { useState, useEffect } from 'react'
import { adminNavigationItems, adminModuleOptions, isPrimaryAdmin } from '../constants'
import TopNavbar from './components/TopNavbar'
import DashboardHome from './DashboardHome'
import UploadPage from './UploadPage'
import BooksPage from './BooksPage'
import SubscribersPage from './SubscribersPage'
import CustomersPage from './CustomersPage'
import DiscountCodesPage from './DiscountCodesPage'
import LiveStreamingPage from './LiveStreamingPage'
import NotificationPage from './NotificationPage'
import SettingsPage from './SettingsPage'
import AdminUsersPage from './AdminUsersPage'
import VendorsPage from './VendorsPage'
import AuthorsPage from './AuthorsPage'
import CommunityPage from './CommunityPage'
import HelpSupportPage from './HelpSupportPage'
import RatingsReviewsPage from './RatingsReviewsPage'

export default function Dashboard({ onLogout }) {
  const [page, setPage] = useState(() => {
    return localStorage.getItem('adminActivePage') || 'Dashboard'
  })
  const [settingsInitialTab, setSettingsInitialTab] = useState('general')

  const [uploadContext, setUploadContext] = useState(() => {
    try {
      const stored = sessionStorage.getItem('adminUploadContext')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })

  const handleSelectPage = (nextPage) => {
    setPage(nextPage)
    localStorage.setItem('adminActivePage', nextPage)
  }

  const handleNavigateToUpload = (book, mode) => {
    const ctx = book ? { book, mode } : null
    setUploadContext(ctx)
    if (ctx) {
      sessionStorage.setItem('adminUploadContext', JSON.stringify(ctx))
    } else {
      sessionStorage.removeItem('adminUploadContext')
    }
    handleSelectPage('Uploads')
  }

  const handleTopNavSelect = (nextPage, settingsTab = 'general') => {
    if (nextPage === 'Settings') setSettingsInitialTab(settingsTab)
    if (nextPage === 'Uploads' && page !== 'Uploads') {
      setUploadContext(null)
      sessionStorage.removeItem('adminUploadContext')
    }
    handleSelectPage(nextPage)
  }

  const [adminUserVersion, setAdminUserVersion] = useState(0)

  useEffect(() => {
    const handleUpdate = () => setAdminUserVersion((v) => v + 1)
    window.addEventListener('adminUserUpdated', handleUpdate)
    window.addEventListener('storage', handleUpdate)
    return () => {
      window.removeEventListener('adminUserUpdated', handleUpdate)
      window.removeEventListener('storage', handleUpdate)
    }
  }, [])

  const adminModulesStr = localStorage.getItem('adminModules')
  const adminUserStr = localStorage.getItem('adminUser')
  let signedInAdmin = null
  let allowedModules = null
  if (adminUserStr) {
    try { signedInAdmin = JSON.parse(adminUserStr) } catch { signedInAdmin = null }
  }
  if (adminModulesStr) {
    try { allowedModules = JSON.parse(adminModulesStr) } catch { allowedModules = null }
  }
  if (isPrimaryAdmin(signedInAdmin) || !allowedModules || (Array.isArray(allowedModules) && allowedModules.length <= 1)) {
    allowedModules = adminModuleOptions
  }

  const navigation = adminNavigationItems.filter(([, label]) => {
    if (!allowedModules) return true // Show all if no modules defined
    if (label === 'Books') return allowedModules.includes('Products') || allowedModules.includes('Books')
    if (label === 'Settings') return allowedModules.includes('Configurations') || allowedModules.includes('Settings')
    if (label === 'Vendors') return allowedModules.includes('Vendors') || allowedModules.includes('Vendor') || isPrimaryAdmin(signedInAdmin)
    if (label === 'Authors') return allowedModules.includes('Authors') || allowedModules.includes('Author') || isPrimaryAdmin(signedInAdmin)
    if (label === 'Help & Support') return allowedModules.includes('Help & Support') || isPrimaryAdmin(signedInAdmin)
    if (label === 'Ratings & Reviews') return allowedModules.includes('Ratings & Reviews') || isPrimaryAdmin(signedInAdmin)
    if (label === 'Discounts') return allowedModules.includes('Discounts') || allowedModules.includes('Discount Codes') || isPrimaryAdmin(signedInAdmin)
    if (label === 'Notifications' || label === 'Notification') return allowedModules.includes('Notifications') || allowedModules.includes('Notification') || isPrimaryAdmin(signedInAdmin)
    return allowedModules.includes(label)
  })
  const activePage = navigation.some(([, label]) => label === page) ? page : navigation[0]?.[1]

  return (
    <div className="dashboard-page top-nav-layout">
      <TopNavbar
        navigation={navigation}
        activePage={activePage}
        onSelectPage={handleTopNavSelect}
        onLogout={onLogout}
        signedInAdmin={signedInAdmin}
      />
      <div className="dashboard-main-container">
        {!activePage ? (
          <section className="dashboard-content">
            <div className="admin-form-section">No modules assigned for this admin.</div>
          </section>
        ) : activePage === 'Uploads' ? (
          <UploadPage
            context={uploadContext}
            onClearContext={() => {
              setUploadContext(null)
              sessionStorage.removeItem('adminUploadContext')
            }}
            onNavigateBack={() => {
              setUploadContext(null)
              sessionStorage.removeItem('adminUploadContext')
              handleSelectPage('Books')
            }}
          />
        ) : activePage === 'Books' ? (
          <BooksPage
            onNavigateToUpload={handleNavigateToUpload}
          />
        ) : activePage === 'Subscribers' ? (
          <CustomersPage initialTab="Subscribers" />
        ) : activePage === 'Customers' ? (
          <CustomersPage />
        ) : activePage === 'Discounts' || activePage === 'Discount Codes' ? (
          <DiscountCodesPage />
        ) : activePage === 'Live Streaming' ? (
          <LiveStreamingPage />
        ) : activePage === 'Help & Support' ? (
          <HelpSupportPage />
        ) : activePage === 'Ratings & Reviews' ? (
          <RatingsReviewsPage />
        ) : activePage === 'Notification' || activePage === 'Notifications' ? (
          <NotificationPage />
        ) : activePage === 'Settings' ? (
          <SettingsPage key={settingsInitialTab} initialTab={settingsInitialTab} onNavigate={handleTopNavSelect} />
        ) : activePage === 'Admin Users' ? (
          <AdminUsersPage />
        ) : activePage === 'Vendors' ? (
          <VendorsPage />
        ) : activePage === 'Authors' ? (
          <AuthorsPage />
        ) : activePage === 'Community' ? (
          <CommunityPage />
        ) : (
          <DashboardHome />
        )}
      </div>
    </div>
  )
}

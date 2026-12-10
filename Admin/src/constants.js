export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://book-7cbb.onrender.com/api'

export const adminNavigationItems = [
  ['dashboard', 'Dashboard'],
  ['upload', 'Uploads'],
  ['books', 'Books'],
  ['community', 'Community'],
  ['vendor', 'Vendors'],
  ['author', 'Authors'],
  ['discount', 'Discounts'],
  ['bell', 'Notifications'],
  ['customers', 'Customers'],
  ['streaming', 'Live Streaming'],
  ['help', 'Help & Support'],
  ['reviews', 'Ratings & Reviews'],
  ['users', 'Admin Users'],
  ['settings', 'Settings'],
]

export const adminModuleOptions = adminNavigationItems.map(([, label]) => label)

export const primaryAdminEmail = 'admin@bookbazar.com'
export const isPrimaryAdmin = (user) =>
  user?.role === 'admin' &&
  String(user.email || '').toLowerCase() === primaryAdminEmail

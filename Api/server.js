const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const { connectDB } = require('./config/db');
const { getSupabaseAdmin } = require('./config/supabase');
const { errorHandler } = require('./middleware/errorMiddleware');
const authRoutes = require('./routes/authRoutes');
const bookRoutes = require('./routes/bookRoutes');
const authorRoutes = require('./routes/authorRoutes');
const customerRoutes = require('./routes/customerRoutes');
const adminRoutes = require('./routes/adminRoutes');
const cartRoutes = require('./routes/cartRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const communityRoutes = require('./routes/communityRoutes');
const personalChatRoutes = require('./routes/personalChatRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const vendorRoutes = require('./routes/vendorRoutes');
const bannerRoutes = require('./routes/bannerRoutes');
const { startDiscountScheduler } = require('./controllers/discountCodeController');
const { seedBanners } = require('./controllers/bannerController');
const { startNotificationScheduler } = require('./controllers/notificationController');

const app = express();
app.set('trust proxy', 1);

const uploadDir = path.join(__dirname, 'uploads', 'books');
fs.mkdirSync(uploadDir, { recursive: true });

const DEFAULT_PORT = Number(process.env.PORT || 5004);

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
    exposedHeaders: ['Retry-After'],
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
  })
);
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Book Bazar API is running (Supabase)',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/authors', authorRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/communities', communityRoutes);
app.use('/api/chats/personal', personalChatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/banners', bannerRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use(errorHandler);

const ensureAuthUser = async (supabase, { email, password, name, role, phone }) => {
  const { data: listData } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existingAuth = listData?.users?.find(
    (u) => (u.email || '').toLowerCase() === email.toLowerCase()
  );
  if (existingAuth) {
    return existingAuth.id;
  }
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, role, phone },
  });
  if (error) {
    throw error;
  }
  return data.user.id;
};

const seedAdmin = async () => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: existing, error } = await supabase
      .from('admins')
      .select('id')
      .eq('email', 'admin@bookbazar.com')
      .maybeSingle();

    if (error) {
      console.warn('Skipping admin seed (schema may not be pushed yet):', error.message);
      return;
    }

    if (!existing) {
      const authUserId = await ensureAuthUser(supabase, {
        email: 'admin@bookbazar.com',
        password: 'admin123',
        name: 'BookBazar Admin',
        role: 'admin',
        phone: '+919999999999',
      });
      await supabase.from('admins').insert({
        auth_user_id: authUserId,
        name: 'BookBazar Admin',
        email: 'admin@bookbazar.com',
        role: 'admin',
        phone: '+919999999999',
      });
      console.log('Admin seeded to Supabase (admin@bookbazar.com / admin123)');
    }
  } catch (err) {
    console.error('Failed to seed admin:', err.message);
  }
};

const seedDemoUsers = async () => {
  try {
    const supabase = getSupabaseAdmin();
    const demoUsers = [
      {
        name: 'Demo Author',
        email: 'author@bookbazar.com',
        password: 'author123',
        role: 'author',
        phone: '+919999999998',
      },
      {
        name: 'Demo Customer',
        email: 'customer@bookbazar.com',
        password: 'customer123',
        role: 'customer',
        phone: '+919999999997',
      },
    ];

    for (const user of demoUsers) {
      const { data: existing, error } = await supabase
        .from('users')
        .select('id')
        .eq('email', user.email)
        .maybeSingle();

      if (error) {
        console.warn('Skipping demo user seed:', error.message);
        return;
      }

      if (!existing) {
        const authUserId = await ensureAuthUser(supabase, user);
        await supabase.from('users').insert({
          auth_user_id: authUserId,
          name: user.name,
          email: user.email,
          email_verified: true,
          role: user.role,
          phone: user.phone,
          phone_verified: true,
        });
        console.log(`Demo ${user.role} user seeded to Supabase (${user.email})`);
      }
    }
  } catch (err) {
    console.error('Failed to seed demo users:', err.message);
  }
};

const startServer = async () => {
  await connectDB();
  await seedAdmin();
  await seedDemoUsers();
  await seedBanners().catch(() => {});
  startDiscountScheduler();
  startNotificationScheduler();

  app.listen(DEFAULT_PORT, '0.0.0.0', () => {
    console.log(`Book Bazar API running on port ${DEFAULT_PORT}`);
  }).on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.warn(`Port ${DEFAULT_PORT} is busy. Please stop the conflicting process and restart the API.`);
      process.exit(1);
    }
    throw error;
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;

const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { getActiveDbMode } = require('./models/modelFactory');
const { seedDefaultsIfEmpty } = require('./services/seedService');
const { sanitizeRequest } = require('./middleware/validate');
const { apiLimiter } = require('./middleware/rateLimit');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const medicineRoutes = require('./routes/medicineRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const orderRoutes = require('./routes/orderRoutes');
const cartRoutes = require('./routes/cartRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const prescriptionRoutes = require('./routes/prescriptionRoutes');
const customerRoutes = require('./routes/customerRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const addressRoutes = require('./routes/addressRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reportRoutes = require('./routes/reportRoutes');
const adminRoutes = require('./routes/adminRoutes');

function createApp({ beforeRequest } = {}) {
  const app = express();

  if (beforeRequest) app.use(beforeRequest);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin: [env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5000'],
      credentials: true,
    })
  );

  app.use(
    express.json({
      limit: '10mb',
      verify: (req, _res, buf) => {
        if (req.originalUrl && req.originalUrl.includes('/api/payments/webhook')) {
          req.rawBody = buf.toString('utf8');
        }
      },
    })
  );
  app.use(express.urlencoded({ extended: true }));
  app.use(sanitizeRequest);
  app.use('/api', apiLimiter);

  // Static uploads
  app.use('/uploads', express.static(env.UPLOADS_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'MedCare Pharmacy API',
      dbMode: getActiveDbMode(),
      timestamp: new Date().toISOString(),
    });
  });

  // Core REST APIs
  app.use('/api/auth', authRoutes);
  app.use('/api/medicines', medicineRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/prescriptions', prescriptionRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api/suppliers', supplierRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/addresses', addressRoutes);
  app.use('/api/complaints', complaintRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/admin', adminRoutes);

  // Optional built frontend serving in production
  const distPath = path.resolve(__dirname, '../frontend/dist');
  if (process.env.VERCEL !== '1' && fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get(/^(?!\/api|\/uploads).*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}

async function startServer() {
  await connectDB();
  await seedDefaultsIfEmpty();
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[MedCare] API Server running on http://localhost:${env.PORT} (${getActiveDbMode()} mode)`);
  });
  return { app, server };
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[MedCare] Fatal startup error:', err);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { limiter } = require('./middleware/rateLimiter');
const motivationalMiddleware = require('./middleware/motivationalMiddleware');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const redirectRoutes = require('./routes/redirectRoutes');
const motivationalRoutes = require('./routes/motivazionalRoute');

const app = express();

// 1. Security Headers (Permissive for external scripts like Tailwind/React)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// 2. Global Rate Limiting
app.use(limiter);

// 3. Standard Middleware
app.use(morgan('dev'));
app.use(express.json());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));

// 4. Redirect Routes (Shortlinks /r/ and /k/)
app.use('/', redirectRoutes);

// 5. Motivational App Logic (Domain based)
app.use(motivationalMiddleware);

// 6. API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', motivationalRoutes); // Sync phrases, etc.

// 7. Static Files (Only public folder is exposed)
app.use(express.static(path.join(__dirname, '../public')));

// 8. Frontend Fallback (SPA Support)
// Serve index.html per qualsiasi rotta non API (per React Router)
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// 9. Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

module.exports = app;
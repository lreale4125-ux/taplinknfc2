
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { limiter } = require('./middleware/rateLimiter');
const apiRoutes = require('./routes/api');
const redirectRoutes = require('./routes/redirectRoutes'); // Redirect di primo livello
const motivationalMiddleware = require('./middleware/motivationalMiddleware');

const app = express();

// 1. Security Headers
app.use(helmet({ contentSecurityPolicy: false }));

// 2. Rate Limiting
app.use(limiter);

// 3. Logging & Parsing
app.use(morgan('dev'));
app.use(express.json());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));

// 4. Redirect Routes (Devono essere prima dei middleware statici/motivational per funzionare come shortlink)
app.use('/', redirectRoutes);

// 5. Motivational App Legacy
app.use(motivationalMiddleware);

// 6. API Routes
app.use('/api', apiRoutes);

// 7. Static Files
app.use(express.static(path.join(__dirname, '../public')));

// 8. SPA Fallback
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// 9. Error Handling
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

module.exports = app;

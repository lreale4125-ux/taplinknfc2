const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { limiter } = require('./middleware/rateLimiter');
const motivationalMiddleware = require('./middleware/motivationalMiddleware');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const redirectRoutes = require('./routes/redirectRoutes');
const motivationalRoutes = require('./routes/motivazionalRoute');

const app = express();

// Sicurezza: Permetti caricamento script/img per React e Iubenda
app.use(helmet({ 
    contentSecurityPolicy: false, 
    crossOriginEmbedderPolicy: false 
}));

app.use(limiter);
app.use(morgan('dev'));
app.use(express.json());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));

// 1. Gestione Redirect e Motivazionale (Priorità Alta)
app.use('/', redirectRoutes);
app.use(motivationalMiddleware);

// 2. API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', motivationalRoutes);

// 3. Servire file statici generati dal Backend (es. QR Codes)
// I QR code vengono salvati in /public/qrcodes, quindi serviamo quella cartella specifica
app.use('/qrcodes', express.static(path.join(__dirname, '../public/qrcodes')));

// 4. Servire il Frontend React Compilato (cartella 'dist')
// Express servirà i file JS/CSS compilati da Vite
app.use(express.static(path.join(__dirname, '../dist')));

// 5. Fallback per React Router (SPA)
// Se nessuna rotta API o file statico corrisponde, restituisci index.html
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

module.exports = app;
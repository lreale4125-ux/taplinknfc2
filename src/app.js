const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { limiter } = require('./middleware/rateLimiter');
const apiRoutes = require('./routes/api');
const motivationalMiddleware = require('./middleware/motivationalMiddleware');

const app = express();

// 1. Security Headers (Helmet)
app.use(helmet({
  contentSecurityPolicy: false, // Disabilita CSP per permettere script esterni (da configurare meglio in prod)
}));

// 2. Rate Limiting (Protezione DoS/Brute Force)
app.use(limiter);

// 3. Logging & Parsing
app.use(morgan('dev'));
app.use(express.json());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*', // Restringi in produzione
  credentials: true
}));

// 4. Gestione App Motivazionale (Logica Legacy/Specifica)
app.use(motivationalMiddleware);

// 5. API Routes (Prefisso /api)
app.use('/api', apiRoutes);

// 6. Static Files (SOLO cartella public, non root!)
app.use(express.static(path.join(__dirname, '../public')));

// 7. React Frontend Fallback (SPA)
// Qualsiasi richiesta non API viene gestita ritornando l'index.html (che caricherà React)
// Nota: In un setup reale creeremmo una build separata, qui simuliamo servendo l'index base.
app.get('*', (req, res) => {
  // Se è una richiesta API che non ha matchato, restituisci 404 JSON
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  // Altrimenti servi il frontend
  res.sendFile(path.join(__dirname, '../public/index.html')); // Assumiamo che il file base si trovi qui o venga generato
});

// 8. Global Error Handler (Non esporre stack trace)
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err);
  res.status(500).json({ 
    error: 'Internal Server Error',
    id: Date.now() // Reference ID per debug lato server
  });
});

module.exports = app;
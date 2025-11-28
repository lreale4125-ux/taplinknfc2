const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const adminRoutes = require('./adminRoutes');
// const redirectRoutes = require('./redirectRoutes'); // Gestiti a livello app o qui

router.use('/auth', authRoutes);
// Aggiungi middleware di autenticazione per user e admin qui se necessario, 
// o dentro i file di route specifici
router.use('/user', userRoutes);
router.use('/admin', adminRoutes);

// Health Check
router.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

module.exports = router;
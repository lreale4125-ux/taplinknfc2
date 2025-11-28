const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authLimiter } = require('../middleware/rateLimiter');

// Applica rate limiting specifico per auth
router.post('/login', authLimiter, authController.login);
router.post('/register', authLimiter, authController.register);
router.get('/verify', authController.verifyToken);

// Google OAuth
router.get('/google', authController.googleAuth);
router.get('/google/callback', authController.googleAuthCallback);

module.exports = router;
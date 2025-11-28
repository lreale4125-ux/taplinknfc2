const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minuti
	limit: 100, // Limite di 100 richieste per IP per finestra
	standardHeaders: 'draft-7',
	legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' }
});

const authLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 ora
    limit: 10, // Max 10 tentativi di login/register falliti
    message: { error: 'Too many login attempts, please try again later.' }
});

module.exports = { limiter, authLimiter };
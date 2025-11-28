const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minuti
	limit: 300, // Aumentato per supportare navigazione normale
	standardHeaders: 'draft-7',
	legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' }
});

const authLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 ora
    limit: 20, // Max tentativi di login
    message: { error: 'Too many login attempts, please try again later.' }
});

module.exports = { limiter, authLimiter };
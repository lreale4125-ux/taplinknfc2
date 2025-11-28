const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Richiede permessi di Amministratore' });
    next();
};

const requireAnalytics = (req, res, next) => {
    if (req.user.role === 'admin' || req.user.can_access_analytics == 1) return next();
    res.status(403).json({ error: 'Accesso Analytics non autorizzato' });
};

const requireWallet = (req, res, next) => {
    if (req.user.role === 'admin' || req.user.can_access_wallet == 1) return next();
    res.status(403).json({ error: 'Accesso Wallet non autorizzato' });
};

const requirePos = (req, res, next) => {
    if (req.user.role === 'admin' || req.user.can_access_pos == 1) return next();
    res.status(403).json({ error: 'Accesso POS non autorizzato' });
};

module.exports = {
    authenticateToken,
    requireAdmin,
    requireAnalytics,
    requireWallet,
    requirePos
};
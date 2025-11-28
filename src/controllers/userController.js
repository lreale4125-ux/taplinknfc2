
const db = require('../db/connection');

exports.getWallet = (req, res) => {
    const user = db.prepare('SELECT balance_tap FROM users WHERE id = ?').get(req.user.id);
    const transactions = db.prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY timestamp DESC LIMIT 10').all(req.user.id);
    res.json({ profile: user, transactions });
};

exports.getAnalytics = (req, res) => {
    const { linkId } = req.params;
    // Verifica ownership
    const link = db.prepare('SELECT id FROM links WHERE id = ?').get(linkId); // Aggiungere check company_id se necessario
    if (!link) return res.status(404).json({ error: 'Link non trovato' });

    const stats = db.prepare('SELECT count(*) as total FROM analytics WHERE link_id = ?').get(linkId);
    res.json({ total_clicks: stats.total });
};

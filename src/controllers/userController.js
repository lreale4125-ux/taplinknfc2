const db = require('../db/connection');

exports.getWallet = (req, res) => {
    try {
        const user = db.prepare('SELECT id, username, email, balance_tap FROM users WHERE id = ?').get(req.user.id);
        const tx = db.prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY timestamp DESC LIMIT 20').all(req.user.id);
        res.json({ profile: user, transactions: tx });
    } catch(e) { res.status(500).json({ error: e.message }); }
};

exports.getLinks = (req, res) => {
    if(!req.user.company_id) return res.status(403).json({error: "Nessuna azienda"});
    const links = db.prepare(`
        SELECT l.id, l.name, l.url, 
        SUM(COALESCE(a.click_count, 0)) as total_clicks,
        SUM(CASE WHEN a.source = 'qr' THEN COALESCE(a.click_count, 0) ELSE 0 END) as qr_clicks,
        SUM(CASE WHEN a.source = 'nfc' THEN COALESCE(a.click_count, 0) ELSE 0 END) as nfc_clicks
        FROM links l LEFT JOIN analytics a ON l.id = a.link_id 
        WHERE l.company_id = ? GROUP BY l.id ORDER BY total_clicks DESC
    `).all(req.user.company_id);
    res.json({ links });
};

exports.getAnalytics = (req, res) => {
    const { linkId } = req.params;
    // Verifica accesso
    const link = db.prepare('SELECT id FROM links WHERE id = ? AND company_id = ?').get(linkId, req.user.company_id);
    if(!link) return res.status(403).json({error: "Accesso negato"});

    // Dati mock per evitare crash se tabelle vuote, implementare query reali
    const stats = db.prepare('SELECT COUNT(*) as total FROM analytics WHERE link_id = ?').get(linkId);
    const recent = db.prepare('SELECT city, country, last_seen, device_type FROM analytics WHERE link_id = ? ORDER BY last_seen DESC LIMIT 10').all(linkId);
    
    res.json({ 
        total_clicks: stats.total, 
        recent_activity: recent, 
        clicks_over_time: [], 
        geo_distribution: [] 
    });
};

exports.getHeatmap = (req, res) => { res.json([]); };
exports.getGeostats = (req, res) => { res.json([]); };

exports.processPayment = (req, res) => {
    const { customer_id, amount, description } = req.body;
    const vendor_id = req.user.id;
    
    const txn = db.transaction(() => {
        const customer = db.prepare('SELECT balance_tap FROM users WHERE id=?').get(customer_id);
        if(customer.balance_tap < amount) throw new Error('Fondi insufficienti');
        
        db.prepare('UPDATE users SET balance_tap = balance_tap - ? WHERE id = ?').run(amount, customer_id);
        db.prepare('UPDATE users SET balance_tap = balance_tap + ? WHERE id = ?').run(amount, vendor_id);
        
        db.prepare('INSERT INTO transactions (user_id, tap_change, type, description) VALUES (?, ?, ?, ?)').run(customer_id, -amount, 'PAYMENT_SENT', description);
        db.prepare('INSERT INTO transactions (user_id, tap_change, type, description) VALUES (?, ?, ?, ?)').run(vendor_id, amount, 'PAYMENT_RECEIVED', description);
    });
    
    try {
        txn();
        res.json({ success: true, message: 'Pagamento avvenuto' });
    } catch(e) {
        res.status(400).json({ error: e.message });
    }
};
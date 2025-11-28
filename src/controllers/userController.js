
const db = require('../db/connection');

exports.getWallet = (req, res) => {
    try {
        const user = db.prepare('SELECT id, username, email, balance_tap, loyalty_points FROM users WHERE id = ?').get(req.user.id);
        if (!user) return res.status(404).json({ error: 'Utente non trovato' });
        
        const transactions = db.prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY timestamp DESC LIMIT 20').all(req.user.id);
        res.json({ profile: user, transactions });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Errore server' });
    }
};

exports.getLinks = (req, res) => {
    try {
        if (!req.user.company_id) return res.status(403).json({ error: 'Nessuna azienda associata' });
        
        const links = db.prepare(`
            SELECT 
                l.id, l.name, l.url, 
                SUM(COALESCE(a.click_count, 0)) as total_clicks,
                COUNT(DISTINCT a.ip_address) as unique_visitors,
                SUM(CASE WHEN a.source = 'qr' THEN COALESCE(a.click_count, 0) ELSE 0 END) as qr_clicks,
                SUM(CASE WHEN a.source = 'nfc' THEN COALESCE(a.click_count, 0) ELSE 0 END) as nfc_clicks
            FROM links l 
            LEFT JOIN analytics a ON l.id = a.link_id 
            WHERE l.company_id = ? 
            GROUP BY l.id
            ORDER BY total_clicks DESC
        `).all(req.user.company_id);
        
        res.json({ links });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Errore server' });
    }
};

exports.getAnalytics = (req, res) => {
    try {
        const { linkId } = req.params;
        // Verifica ownership tramite company_id
        const link = db.prepare('SELECT id FROM links WHERE id = ? AND company_id = ?').get(linkId, req.user.company_id);
        if (!link) return res.status(404).json({ error: 'Link non trovato o accesso negato' });

        // Semplici statistiche aggregate
        const stats = db.prepare(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN source='qr' THEN 1 ELSE 0 END) as qr,
                SUM(CASE WHEN source='nfc' THEN 1 ELSE 0 END) as nfc
            FROM analytics WHERE link_id = ?
        `).get(linkId);

        // Attività recenti
        const recent = db.prepare(`
            SELECT city, country, last_seen, device_type, source 
            FROM analytics 
            WHERE link_id = ? 
            ORDER BY last_seen DESC LIMIT 10
        `).all(linkId);

        // Click nel tempo (ultimi 7 giorni)
        const clicksOverTime = db.prepare(`
            SELECT date(last_seen) as time_group, COUNT(*) as clicks
            FROM analytics
            WHERE link_id = ? AND last_seen >= date('now', '-7 days')
            GROUP BY time_group
            ORDER BY time_group ASC
        `).all(linkId);

        res.json({ 
            total_clicks: stats.total,
            qr_clicks: stats.qr,
            nfc_clicks: stats.nfc,
            recent_activity: recent,
            clicks_over_time: clicksOverTime,
            geo_distribution: [] // Placeholder per evitare errori frontend
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Errore server' });
    }
};

exports.getHeatmap = (req, res) => {
    try {
        const { linkId } = req.params;
        const heatmap = db.prepare(`
            SELECT strftime('%w', last_seen) as day_of_week, strftime('%H', last_seen) as hour_of_day, COUNT(*) as clicks
            FROM analytics WHERE link_id = ?
            GROUP BY day_of_week, hour_of_day
        `).all(linkId);
        res.json(heatmap);
    } catch (error) {
        res.status(500).json({ error: 'Errore heatmap' });
    }
};

exports.processPayment = (req, res) => {
    const { customer_id, amount, description } = req.body;
    const vendor_id = req.user.id;
    
    if (customer_id == vendor_id) return res.status(400).json({ error: 'Non puoi pagarti da solo' });
    if (amount <= 0) return res.status(400).json({ error: 'Importo non valido' });

    try {
        const txn = db.transaction(() => {
            const customer = db.prepare('SELECT balance_tap FROM users WHERE id = ?').get(customer_id);
            if (!customer || customer.balance_tap < amount) throw new Error('Fondi insufficienti');
            
            db.prepare('UPDATE users SET balance_tap = balance_tap - ? WHERE id = ?').run(amount, customer_id);
            db.prepare('UPDATE users SET balance_tap = balance_tap + ? WHERE id = ?').run(amount, vendor_id);
            
            db.prepare('INSERT INTO transactions (user_id, tap_change, type, description) VALUES (?, ?, ?, ?)').run(customer_id, -amount, 'PAYMENT_SENT', description);
            db.prepare('INSERT INTO transactions (user_id, tap_change, type, description) VALUES (?, ?, ?, ?)').run(vendor_id, amount, 'PAYMENT_RECEIVED', description);
        });
        
        txn();
        res.json({ success: true, message: 'Pagamento completato' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

exports.getGeostats = (req, res) => {
     res.json([]); // Placeholder
};

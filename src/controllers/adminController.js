const db = require('../db/connection');
const bcrypt = require('bcryptjs');
const { generateAndSaveQR } = require('../utils/qrGenerator');

exports.getStats = (req, res) => { res.json({ status: "active" }) };

exports.getLinks = (req, res) => {
    const links = db.prepare(`SELECT l.*, c.name as company_name FROM links l LEFT JOIN companies c ON l.company_id = c.id ORDER BY l.id DESC`).all();
    res.json(links);
};

exports.getLinksWithQr = (req, res) => {
    const links = db.prepare(`
        SELECT l.id, l.name, l.url, l.selector_id, c.name as company_name, s.name as selector_name,
        (CASE WHEN k.link_id IS NOT NULL THEN 1 ELSE 0 END) as has_qr_code, k.keychain_number AS keychain_id 
        FROM links l 
        LEFT JOIN companies c ON l.company_id = c.id 
        LEFT JOIN selectors s ON l.selector_id = s.id
        LEFT JOIN keychains k ON l.id = k.link_id 
        GROUP BY l.id ORDER BY l.id DESC
    `).all();
    res.json(links);
};

exports.createLink = (req, res) => {
    const { name, url, description, company_id, selector_id } = req.body;
    if (!name || !company_id) return res.status(400).json({ error: 'Dati mancanti' });
    try {
        const stmt = db.prepare(`INSERT INTO links (name, url, description, company_id, created_by, selector_id) VALUES (?, ?, ?, ?, ?, ?)`);
        const info = stmt.run(name, url || null, description, company_id, req.user.id, selector_id || null);
        res.status(201).json({ id: info.lastInsertRowid, message: 'Link creato' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getUsers = (req, res) => {
    const users = db.prepare(`SELECT u.id, u.username, u.email, u.role, u.balance_tap, c.name as company_name, u.can_access_wallet, u.can_access_analytics, u.can_access_pos FROM users u LEFT JOIN companies c ON u.company_id = c.id`).all();
    res.json(users);
};

exports.createUser = async (req, res) => {
    try {
        const { username, email, password, company_id, role, can_access_wallet, can_access_analytics, can_access_pos } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        db.prepare(`INSERT INTO users (username, email, password, company_id, role, can_access_wallet, can_access_analytics, can_access_pos) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(username, email, hashedPassword, company_id, role, can_access_wallet?1:0, can_access_analytics?1:0, can_access_pos?1:0);
        res.status(201).json({ message: 'Utente creato' });
    } catch(e) { res.status(400).json({ error: e.message }); }
};

exports.deleteUser = (req, res) => {
    if(req.params.id == req.user.id) return res.status(400).json({error: "No suicide allowed"});
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    res.sendStatus(204);
};

exports.getCompanies = (req, res) => {
    res.json(db.prepare('SELECT * FROM companies').all());
};

exports.createCompany = (req, res) => {
    db.prepare('INSERT INTO companies (name, description) VALUES (?, ?)').run(req.body.name, req.body.description);
    res.status(201).json({ message: 'Azienda creata' });
};

exports.getSelectors = (req, res) => {
    res.json(db.prepare('SELECT * FROM selectors').all());
};

exports.createSelector = (req, res) => {
    db.prepare('INSERT INTO selectors (name, redirect_url, description, created_by) VALUES (?, ?, ?, ?)').run(req.body.name, req.body.redirect_url, req.body.description, req.user.id);
    res.json({ message: 'Selettore creato' });
};

exports.updateSelector = (req, res) => {
    db.prepare('UPDATE selectors SET name=?, redirect_url=?, description=? WHERE id=?').run(req.body.name, req.body.redirect_url, req.body.description, req.params.id);
    res.json({ message: 'Selettore aggiornato' });
};

exports.deleteSelector = (req, res) => {
    db.prepare('DELETE FROM selectors WHERE id=?').run(req.params.id);
    res.sendStatus(204);
};

exports.createKeychainQr = async (req, res) => {
    const { link_id, keychain_id, user_id } = req.body;
    try {
        db.prepare('INSERT INTO keychains (user_id, link_id, keychain_number, data) VALUES (?, ?, ?, ?)').run(user_id, link_id, keychain_id, '{}');
        await generateAndSaveQR(keychain_id);
        res.json({ message: 'QR Creato e associato' });
    } catch(e) { res.status(500).json({ error: e.message }); }
};

exports.adjustBalance = (req, res) => {
    const { user_id, operation, amount } = req.body;
    const user = db.prepare('SELECT balance_tap FROM users WHERE id=?').get(user_id);
    if(!user) return res.status(404).json({error: "User not found"});
    
    let newBal = user.balance_tap;
    if(operation === 'add') newBal += amount;
    if(operation === 'subtract') newBal -= amount;
    if(operation === 'set_zero') newBal = 0;

    db.prepare('UPDATE users SET balance_tap = ? WHERE id = ?').run(newBal, user_id);
    res.json({ message: 'Saldo aggiornato' });
};

exports.getAnalyticsSummary = (req, res) => { res.json([]); };
exports.getAnalyticsDetail = (req, res) => { res.json([]); };
exports.generateQrCode = async (req, res) => {
    await generateAndSaveQR(req.params.keychainId);
    res.json({message: "QR generated"});
};
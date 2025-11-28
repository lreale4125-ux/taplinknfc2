
const db = require('../db/connection');
const { z } = require('zod');
const bcrypt = require('bcryptjs');
const { generateAndSaveQR } = require('../utils/qrGenerator');

// Schemas
const linkSchema = z.object({
    name: z.string().min(1),
    url: z.string().url().optional().nullable(),
    description: z.string().optional(),
    company_id: z.coerce.number(),
    selector_id: z.coerce.number().optional().nullable()
});

exports.getStats = (req, res) => {
    res.json({ message: "Stats endpoint active" });
};

// --- LINK MANAGEMENT ---
exports.getLinks = (req, res) => {
    const links = db.prepare(`
        SELECT l.*, c.name as company_name 
        FROM links l 
        LEFT JOIN companies c ON l.company_id = c.id
    `).all();
    res.json(links);
};

exports.getLinksWithQr = (req, res) => {
    const links = db.prepare(`
        SELECT 
            l.id, l.name, l.url, l.selector_id,
            c.name as company_name, 
            (CASE WHEN k.link_id IS NOT NULL THEN 1 ELSE 0 END) as has_qr_code,
            k.keychain_number AS keychain_id 
        FROM links l 
        LEFT JOIN companies c ON l.company_id = c.id 
        LEFT JOIN keychains k ON l.id = k.link_id 
        GROUP BY l.id
    `).all();
    res.json(links);
};

exports.createLink = (req, res) => {
    try {
        const data = linkSchema.parse(req.body);
        if (!data.url && !data.selector_id) {
            return res.status(400).json({ error: 'Devi specificare URL o Selettore' });
        }
        
        const stmt = db.prepare(`
            INSERT INTO links (name, url, description, company_id, created_by, selector_id)
            VALUES (@name, @url, @description, @company_id, @created_by, @selector_id)
        `);
        
        const result = stmt.run({ ...data, created_by: req.user.id });
        res.status(201).json({ id: result.lastInsertRowid, message: 'Link creato' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

// --- USER MANAGEMENT ---
exports.getUsers = (req, res) => {
    const users = db.prepare(`
        SELECT u.id, u.username, u.email, u.role, u.balance_tap, c.name as company_name,
               u.can_access_wallet, u.can_access_analytics, u.can_access_pos
        FROM users u
        LEFT JOIN companies c ON u.company_id = c.id
    `).all();
    res.json(users);
};

exports.createUser = async (req, res) => {
    try {
        const { username, email, password, company_id, role, can_access_wallet, can_access_analytics, can_access_pos } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        
        db.prepare(`
            INSERT INTO users (username, email, password, company_id, role, can_access_wallet, can_access_analytics, can_access_pos)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(username, email, hashedPassword, company_id, role, can_access_wallet?1:0, can_access_analytics?1:0, can_access_pos?1:0);
        
        res.status(201).json({ message: 'Utente creato' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

exports.deleteUser = (req, res) => {
    if (req.params.id == req.user.id) return res.status(400).json({ error: 'Non puoi eliminarti da solo' });
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    res.sendStatus(204);
};

// --- COMPANY MANAGEMENT ---
exports.getCompanies = (req, res) => {
    const companies = db.prepare('SELECT * FROM companies').all();
    res.json(companies);
};

exports.createCompany = (req, res) => {
    try {
        db.prepare('INSERT INTO companies (name, description) VALUES (?, ?)').run(req.body.name, req.body.description);
        res.status(201).json({ message: 'Azienda creata' });
    } catch (e) {
        res.status(400).json({ error: 'Errore creazione azienda' });
    }
};

// --- QR & SELECTORS ---
exports.createKeychainQr = async (req, res) => {
    const { link_id, keychain_id, user_id } = req.body;
    try {
        db.prepare('INSERT INTO keychains (user_id, link_id, keychain_number, data) VALUES (?, ?, ?, ?)').run(user_id, link_id, keychain_id, '{}');
        await generateAndSaveQR(keychain_id);
        res.json({ message: 'QR creato' });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};

exports.generateQrCode = async (req, res) => {
     await generateAndSaveQR(req.params.keychainId);
     res.json({ message: 'QR Rigenerato' });
};

exports.getSelectors = (req, res) => {
    const selectors = db.prepare('SELECT * FROM selectors').all();
    res.json(selectors);
};

exports.createSelector = (req, res) => {
    const { name, redirect_url, description } = req.body;
    db.prepare('INSERT INTO selectors (name, redirect_url, description, created_by) VALUES (?, ?, ?, ?)').run(name, redirect_url, description, req.user.id);
    res.json({ message: 'Selettore creato' });
};

exports.updateSelector = (req, res) => {
     const { name, redirect_url, description } = req.body;
     db.prepare('UPDATE selectors SET name=?, redirect_url=?, description=? WHERE id=?').run(name, redirect_url, description, req.params.id);
     res.json({ message: 'Selettore aggiornato' });
};

exports.deleteSelector = (req, res) => {
    db.prepare('DELETE FROM selectors WHERE id=?').run(req.params.id);
    res.sendStatus(204);
};

exports.adjustBalance = (req, res) => {
    const { user_id, operation, amount, description } = req.body;
    // Logica semplificata, in produzione usare transazioni robuste come in userController
    const user = db.prepare('SELECT balance_tap FROM users WHERE id=?').get(user_id);
    let newBalance = user.balance_tap;
    if (operation === 'add') newBalance += amount;
    if (operation === 'subtract') newBalance -= amount;
    if (operation === 'set_zero') newBalance = 0;
    
    db.prepare('UPDATE users SET balance_tap=? WHERE id=?').run(newBalance, user_id);
    res.json({ message: 'Saldo aggiornato' });
};

exports.getAnalyticsSummary = (req, res) => { res.json([]) };
exports.getAnalyticsDetail = (req, res) => { res.json([]) };

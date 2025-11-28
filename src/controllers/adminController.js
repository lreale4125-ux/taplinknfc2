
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
    // Placeholder per dashboard stats
    res.json({ message: "Stats endpoint" });
};

exports.createLink = (req, res) => {
    try {
        const data = linkSchema.parse(req.body);
        if (!data.url && !data.selector_id) {
            return res.status(400).json({ error: 'URL o Selettore richiesti' });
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

exports.createKeychainQr = async (req, res) => {
    const { link_id, keychain_id, user_id } = req.body;
    if (!link_id || !keychain_id) return res.status(400).json({ error: 'Dati mancanti' });

    try {
        db.prepare(`
            INSERT INTO keychains (user_id, link_id, keychain_number, data)
            VALUES (?, ?, ?, ?)
        `).run(user_id || req.user.id, link_id, keychain_id, JSON.stringify({ created_by: 'admin' }));

        await generateAndSaveQR(keychain_id);
        res.json({ success: true, message: 'QR Generato' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Errore creazione QR' });
    }
};

// Implementazione semplificata altri metodi per brevità, seguire pattern sopra
exports.getUsers = (req, res) => {
    const users = db.prepare('SELECT id, username, email, role, balance_tap FROM users').all();
    res.json(users);
};

exports.getCompanies = (req, res) => {
    const companies = db.prepare('SELECT * FROM companies').all();
    res.json(companies);
};

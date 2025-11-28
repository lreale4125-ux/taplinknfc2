const db = require('../db/connection');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

class AuthService {
    generateToken(user) {
        const payload = {
            id: user.id,
            username: user.username,
            role: user.role,
            company_id: user.company_id,
            can_access_wallet: user.can_access_wallet || 0,
            can_access_analytics: user.can_access_analytics || 0,
            can_access_pos: user.can_access_pos || 0
        };
        return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' });
    }

    async login(email, password) {
        const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
        if (!user) throw new Error('Credenziali non valide');

        const passwordField = user.password_hash || user.password;
        if (!passwordField) throw new Error('Usa il login social');

        const isValid = await bcrypt.compare(password, passwordField);
        if (!isValid) throw new Error('Credenziali non valide');

        return {
            token: this.generateToken(user),
            user: { ...user, password: undefined, password_hash: undefined }
        };
    }

    async register(data) {
        const { email, username, password } = data;
        const existing = db.prepare("SELECT id FROM users WHERE email = ? OR username = ?").get(email, username);
        if (existing) throw new Error('Utente già registrato');

        const hashed = await bcrypt.hash(password, 10);
        const stmt = db.prepare(`
            INSERT INTO users (email, password, username, role, created_at)
            VALUES (?, ?, ?, 'motivazional', datetime('now'))
        `);
        const info = stmt.run(email, hashed, username);
        
        const user = { id: info.lastInsertRowid, email, username, role: 'motivazional' };
        return { token: this.generateToken(user), user };
    }
}

module.exports = new AuthService();
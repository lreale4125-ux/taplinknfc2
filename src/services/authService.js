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
        
        if (!user) {
            throw new Error('Credenziali non valide');
        }

        const passwordField = user.password_hash || user.password;
        // Se la password è vuota (es. utente Google), impedisci login password
        if (!passwordField) {
             throw new Error('Usa il login social per questo account');
        }

        const isValid = await bcrypt.compare(password, passwordField);
        if (!isValid) {
            throw new Error('Credenziali non valide');
        }

        return {
            token: this.generateToken(user),
            user: { ...user, password: undefined, password_hash: undefined }
        };
    }

    async register(userData) {
        const { email, username, password } = userData;

        const existingUser = db.prepare("SELECT id FROM users WHERE email = ? OR username = ?").get(email, username);
        if (existingUser) {
            throw new Error('Email o Username già registrati');
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        
        const stmt = db.prepare(`
            INSERT INTO users (email, password, username, role, created_at)
            VALUES (?, ?, ?, 'motivazional', datetime('now'))
        `);

        const info = stmt.run(email, hashedPassword, username);
        
        const newUser = {
            id: info.lastInsertRowid,
            email,
            username,
            role: 'motivazional'
        };

        return {
            token: this.generateToken(newUser),
            user: newUser
        };
    }
}

module.exports = new AuthService();
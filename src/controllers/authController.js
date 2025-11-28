const authService = require('../services/authService');
const { z } = require('zod');
const fetch = require('node-fetch');
const db = require('../db/connection');
const jwt = require('jsonwebtoken');

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1)
});

exports.login = async (req, res) => {
    try {
        const { email, password } = loginSchema.parse(req.body);
        const result = await authService.login(email, password);
        
        let redirectUrl = null;
        if (result.user.role === 'motivazional') {
            redirectUrl = `${process.env.MOTIVATIONAL_URL}?token=${result.token}&id=${result.user.id}&topic=motivazione`;
        }

        res.json({ success: true, token: result.token, user: result.user, redirect: redirectUrl });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

exports.register = async (req, res) => {
    try {
        const result = await authService.register(req.body);
        const redirectUrl = `${process.env.MOTIVATIONAL_URL}?token=${result.token}&id=${result.user.id}&topic=motivazione`;
        res.json({ success: true, ...result, redirect: redirectUrl });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

exports.verifyToken = (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if(!token) return res.status(401).json({error: "Token mancante"});
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        res.json({ valid: true, user: decoded });
    } catch(e) {
        res.status(401).json({ valid: false });
    }
};

exports.googleAuth = (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const redirectUri = `${process.env.CORS_ORIGIN}/api/auth/google/callback`;
    const scope = 'email profile';
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=offline&prompt=consent`;
    res.redirect(authUrl);
};

exports.googleAuthCallback = async (req, res) => {
    // Implementazione semplificata del callback
    try {
        const { code } = req.query;
        if (!code) return res.redirect('/?error=no_code');

        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: process.env.GOOGLE_CLIENT_ID,
                client_secret: process.env.GOOGLE_CLIENT_SECRET,
                redirect_uri: `${process.env.CORS_ORIGIN}/api/auth/google/callback`,
                grant_type: 'authorization_code',
            }),
        });
        const tokenData = await tokenRes.json();
        if(!tokenData.access_token) throw new Error('Token exchange failed');

        const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { Authorization: `Bearer ${tokenData.access_token}` }
        });
        const gUser = await userRes.json();

        // Login or Create logic (simplificata inline per brevità, idealmente nel service)
        let user = db.prepare("SELECT * FROM users WHERE email = ?").get(gUser.email);
        if (!user) {
             const info = db.prepare(`INSERT INTO users (email, username, password, role, created_at) VALUES (?, ?, '', 'motivazional', datetime('now'))`)
                .run(gUser.email, gUser.name || gUser.email);
             user = { id: info.lastInsertRowid, role: 'motivazional', email: gUser.email, username: gUser.name };
        }

        const token = jwt.sign({ id: user.id, role: user.role, username: user.username }, process.env.JWT_SECRET, { expiresIn: '24h' });
        
        if (user.role === 'motivazional') {
            res.redirect(`${process.env.MOTIVATIONAL_URL}?token=${token}&id=${user.id}`);
        } else {
            res.redirect(`${process.env.CORS_ORIGIN}/dashboard?token=${token}`);
        }

    } catch (error) {
        console.error(error);
        res.redirect('/?error=auth_failed');
    }
};
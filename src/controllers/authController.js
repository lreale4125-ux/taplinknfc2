const authService = require('../services/authService');
const { z } = require('zod');

// Schema di validazione
const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1)
});

const registerSchema = z.object({
    email: z.string().email(),
    username: z.string().min(3),
    password: z.string().min(6)
});

exports.login = async (req, res) => {
    try {
        const { email, password } = loginSchema.parse(req.body);
        const result = await authService.login(email, password);
        
        // Logica specifica per redirect legacy
        let redirectUrl = null;
        if (result.user.role === 'motivazional') {
            redirectUrl = `${process.env.MOTIVATIONAL_URL}?token=${result.token}&id=${result.user.id}&topic=motivazione`;
        }

        res.json({
            success: true,
            token: result.token,
            user: result.user,
            redirect: redirectUrl
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Dati non validi', details: error.errors });
        }
        // Non loggare dettagli di sicurezza specifici all'utente
        res.status(401).json({ error: error.message });
    }
};

exports.register = async (req, res) => {
    try {
        const data = registerSchema.parse(req.body);
        const result = await authService.register(data);
        
        const redirectUrl = `${process.env.MOTIVATIONAL_URL}?token=${result.token}&id=${result.user.id}&topic=motivazione`;

        res.json({
            success: true,
            message: 'Registrazione completata',
            token: result.token,
            user: result.user,
            redirect: redirectUrl
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Dati non validi', details: error.errors });
        }
        res.status(400).json({ error: error.message });
    }
};

exports.verifyToken = (req, res) => {
    // Logica esistente spostata qui
    // ...
    res.json({ valid: true }); // Placeholder
};

// ... Mantenere googleAuth e callback ma spostare logica DB nel service
exports.googleAuth = (req, res) => {
    // ... implementazione esistente ...
    // Placeholder redirect
    res.redirect('https://accounts.google.com/...');
};

exports.googleAuthCallback = async (req, res) => {
    // ... implementazione esistente ...
    res.send("Google Auth Callback Not Implemented in Refactor yet");
};
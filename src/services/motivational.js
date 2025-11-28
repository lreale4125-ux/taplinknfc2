const db = require('../db/connection');
const jwt = require('jsonwebtoken');

async function getQuoteOnly(req, res) {
    let username = 'Ospite';
    if (req.headers.authorization) {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const user = jwt.verify(token, process.env.JWT_SECRET);
            username = user.username || 'Utente';
        } catch (e) {}
    }
    const topic = req.query.topic || 'motivazione';
    
    const quote = db.prepare(`SELECT phrase_text as quote, author FROM motivational_phrases WHERE category LIKE ? ORDER BY RANDOM() LIMIT 1`).get(`%${topic}%`);
    
    if(quote) {
        quote.quote = quote.quote.replace(/\[nome\]/gi, username);
        return res.json(quote);
    }
    res.json({ quote: "La motivazione è dentro di te.", author: "System" });
}

async function updateUserNickname(req, res) {
    try {
        const token = req.headers.authorization.split(' ')[1];
        const user = jwt.verify(token, process.env.JWT_SECRET);
        db.prepare('UPDATE users SET username = ? WHERE id = ?').run(req.body.nickname, user.id);
        res.json({ success: true });
    } catch(e) { res.status(401).json({ error: 'Unauthorized' }); }
}

module.exports = { getQuoteOnly, updateUserNickname };

const db = require('../db/connection');

async function getMotivationalQuoteFromDB(topic = 'motivazione', userName = '') {
    try {
        // Mappa topic legacy se necessario
        const map = { 'motivazione_personale': 'motivazione', 'studio_apprendimento': 'studio', 'successo_resilienza': 'successo' };
        const mappedTopic = map[topic] || topic;
        
        const phrases = db.prepare(`
            SELECT phrase_text, author
            FROM motivational_phrases 
            WHERE category = ? 
            ORDER BY RANDOM() 
            LIMIT 1
        `).all(mappedTopic);

        if (phrases.length > 0) {
            let phrase = phrases[0].phrase_text;
            if (userName && userName !== 'Ospite') {
                phrase = phrase.replace(/\[nome\]/gi, userName).replace(/l'utente/gi, userName);
            }
            return { quote: phrase, author: phrases[0].author || 'Anonimo' };
        }
        return { quote: "La motivazione è dentro di te.", author: "Anonimo" };
    } catch (error) {
        console.error("DB Quote Error:", error);
        return { quote: "Errore nel recupero della frase.", author: "System" };
    }
}

async function getQuoteOnly(req, res) {
    const jwt = require('jsonwebtoken');
    let username = 'Ospite';
    
    if (req.headers.authorization) {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const user = jwt.verify(token, process.env.JWT_SECRET);
            username = user.username || 'Utente';
        } catch (e) {}
    }

    const result = await getMotivationalQuoteFromDB(req.query.topic, username);
    res.json(result);
}

async function updateUserNickname(req, res) {
    const jwt = require('jsonwebtoken');
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ error: 'Token mancante' });
        
        const user = jwt.verify(token, process.env.JWT_SECRET);
        const { nickname } = req.body;
        
        db.prepare(`UPDATE users SET username = ? WHERE id = ?`).run(nickname, user.id);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Errore aggiornamento' });
    }
}

module.exports = { getQuoteOnly, updateUserNickname };

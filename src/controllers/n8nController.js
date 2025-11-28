const db = require('../db/connection');

exports.syncPhrases = async (req, res) => {
    try {
        const phrases = req.body;
        if (!Array.isArray(phrases)) return res.status(400).json({ error: 'Array richiesto' });
        
        function mapCategory(cat) {
            const map = { 'motivazione_personale': 'motivazione', 'studio_apprendimento': 'studio', 'successo_resilienza': 'successo' };
            return map[cat] || 'motivazione';
        }
        
        const txn = db.transaction((data) => {
            const stmt = db.prepare('INSERT INTO motivational_phrases (phrase_text, category, author) VALUES (?, ?, ?)');
            let c = 0;
            for (const p of data) {
                try { 
                    stmt.run(p.Frase, mapCategory(p.Categoria), p.Autori); 
                    c++; 
                } catch (e) {
                    // Ignore duplicates
                }
            }
            return c;
        });

        const count = txn(phrases);
        res.json({ success: true, count });
    } catch (error) {
        console.error("Sync error:", error);
        res.status(500).json({ error: 'Sync error: ' + error.message });
    }
};
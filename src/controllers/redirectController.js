
const db = require('../db/connection');
const { recordClick } = require('../utils/analytics');

exports.handleLinkRedirect = async (req, res) => {
    try {
        const { linkId } = req.params;
        const linkData = db.prepare(`
            SELECT l.url AS link_url, s.redirect_url AS selector_url, l.selector_id
            FROM links l
            LEFT JOIN selectors s ON l.selector_id = s.id
            WHERE l.id = ?
        `).get(linkId);

        if (!linkData) return res.status(404).send('Link non trovato.');

        const finalUrl = linkData.selector_id ? linkData.selector_url : linkData.link_url;
        if (!finalUrl) return res.status(404).send('Destinazione non trovata.');

        recordClick(linkId, null, req, 'direct');
        res.redirect(finalUrl);
    } catch (error) {
        console.error('Redirect Error:', error);
        res.status(500).send('Errore interno.');
    }
};

exports.handleKeychainRedirect = async (req, res) => {
    try {
        const { identifier } = req.params;
        let source = req.query.source === 'qr' ? 'qr' : 'nfc';
        let lookupId = identifier;

        // Logica legacy per compatibilità QA
        if (source === 'qr' && !identifier.toUpperCase().startsWith('QA')) {
            lookupId = 'QA' + identifier;
        }

        let keychain = db.prepare('SELECT id, link_id FROM keychains WHERE keychain_number = ?').get(identifier);
        
        // Fallback lookup
        if (!keychain && identifier !== lookupId) {
            keychain = db.prepare('SELECT id, link_id FROM keychains WHERE keychain_number = ?').get(lookupId);
        }

        if (!keychain) return res.status(404).send('Keychain non trovato.');

        const linkData = db.prepare(`
            SELECT l.url AS link_url, s.redirect_url AS selector_url
            FROM links l
            LEFT JOIN selectors s ON l.selector_id = s.id
            WHERE l.id = ?
        `).get(keychain.link_id);

        if (!linkData) return res.status(404).send('Link associato non trovato.');

        const finalUrl = linkData.selector_url || linkData.link_url;
        
        recordClick(keychain.link_id, keychain.id, req, source);
        res.redirect(finalUrl);

    } catch (error) {
        console.error('Keychain Redirect Error:', error);
        res.status(500).send('Errore interno.');
    }
};

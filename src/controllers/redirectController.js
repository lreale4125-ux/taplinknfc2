const db = require('../db/connection');
const { recordClick } = require('../utils/analytics');

exports.handleLinkRedirect = (req, res) => {
    const { linkId } = req.params;
    const link = db.prepare(`
        SELECT l.url, s.redirect_url as selector_url, l.selector_id 
        FROM links l LEFT JOIN selectors s ON l.selector_id = s.id WHERE l.id = ?
    `).get(linkId);

    if(!link) return res.status(404).send('Link non trovato');
    const finalUrl = link.selector_id ? link.selector_url : link.url;
    
    recordClick(linkId, null, req, 'direct');
    res.redirect(finalUrl);
};

exports.handleKeychainRedirect = (req, res) => {
    const { identifier } = req.params;
    const source = req.query.source === 'qr' ? 'qr' : 'nfc';
    
    let keychain = db.prepare('SELECT * FROM keychains WHERE keychain_number = ?').get(identifier);
    // Fallback QA
    if(!keychain) keychain = db.prepare('SELECT * FROM keychains WHERE keychain_number = ?').get('QA' + identifier);

    if(!keychain) return res.status(404).send('Keychain non trovato');

    const link = db.prepare(`
        SELECT l.url, s.redirect_url as selector_url, l.selector_id 
        FROM links l LEFT JOIN selectors s ON l.selector_id = s.id WHERE l.id = ?
    `).get(keychain.link_id);

    if(!link) return res.status(404).send('Link non associato');
    
    const finalUrl = link.selector_id ? link.selector_url : link.url;
    recordClick(keychain.link_id, keychain.id, req, source);
    res.redirect(finalUrl);
};
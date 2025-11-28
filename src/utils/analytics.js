const db = require('../db/connection');
const geoip = require('geoip-lite');
const UAParser = require('ua-parser-js');

function recordClick(linkId, keychainId, req, source = 'nfc') {
    try {
        const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
        const geo = geoip.lookup(ip) || {};
        const userAgent = req.get('User-Agent');
        const parser = new UAParser(userAgent);
        const result = parser.getResult();

        db.prepare(`
            INSERT INTO analytics (link_id, keychain_id, ip_address, user_agent, country, city, lat, lon, os_name, browser_name, device_type, source)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(link_id, ip_address, keychain_id, source) DO UPDATE SET click_count = click_count + 1, last_seen = CURRENT_TIMESTAMP
        `).run(
            linkId, keychainId, ip, userAgent, 
            geo.country, geo.city, geo.ll?.[0], geo.ll?.[1],
            result.os.name, result.browser.name, result.device.type || 'desktop', source
        );
    } catch (e) { console.error('Analytics error', e.message); }
}

module.exports = { recordClick };
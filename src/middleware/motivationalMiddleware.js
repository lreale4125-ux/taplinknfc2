const path = require('path');
const express = require('express');
const { getQuoteOnly, updateUserNickname } = require('../services/motivational');

const motivationalAppHandler = async (req, res, next) => {
    const motiDomains = ['motivazional.taplinknfc.it', 'www.motivazional.taplinknfc.it'];

    // Se non è il dominio motivazionale, passa oltre
    if (!motiDomains.includes(req.hostname)) return next();

    // Intercetta API specifiche del motivazionale
    if (req.path === '/api/quote') return await getQuoteOnly(req, res);
    if (req.path === '/api/update-nickname' && req.method === 'POST') return await updateUserNickname(req, res);

    const motivationalPath = path.join(__dirname, '../../public/motivazional');
    
    // Servi assets statici del motivazionale
    if (req.path === '/' || req.path.startsWith('/assets/') || req.path.match(/\.(json|ico|png|jpg|jpeg|svg|css|js)$/)) {
        return express.static(motivationalPath)(req, res, next);
    }

    // Fallback all'index.html del motivazionale (SPA behavior)
    res.sendFile(path.join(motivationalPath, 'index.html'), (err) => {
        if (err) next();
    });
};

module.exports = motivationalAppHandler;
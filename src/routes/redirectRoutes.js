
const express = require('express');
const router = express.Router();
const redirectController = require('../controllers/redirectController');

router.get('/r/:linkId', redirectController.handleLinkRedirect);
router.get('/k/:identifier', redirectController.handleKeychainRedirect);

module.exports = router;

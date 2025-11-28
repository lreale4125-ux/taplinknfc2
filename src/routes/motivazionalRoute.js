const express = require('express');
const router = express.Router();
const n8nController = require('../controllers/n8nController');

router.post('/sync-phrases', n8nController.syncPhrases);

module.exports = router;
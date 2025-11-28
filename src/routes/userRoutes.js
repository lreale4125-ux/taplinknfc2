
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/wallet', userController.getWallet);
router.get('/analytics/:linkId', userController.getAnalytics);

module.exports = router;

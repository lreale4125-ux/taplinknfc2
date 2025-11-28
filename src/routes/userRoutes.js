const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateToken, requireWallet, requireAnalytics, requirePos } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/wallet', requireWallet, userController.getWallet);
router.get('/links', requireAnalytics, userController.getLinks);
router.get('/analytics/:linkId', requireAnalytics, userController.getAnalytics);
router.get('/heatmap/:linkId', requireAnalytics, userController.getHeatmap);
router.get('/geostats/:linkId', requireAnalytics, userController.getGeostats);
router.post('/transactions/payment', requirePos, userController.processPayment);

module.exports = router;
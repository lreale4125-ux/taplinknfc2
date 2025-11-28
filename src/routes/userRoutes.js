
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateToken, requireAnalytics, requireWallet, requirePos } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/wallet', requireWallet, userController.getWallet);
router.get('/links', requireAnalytics, userController.getLinks);
router.get('/analytics/:linkId', requireAnalytics, userController.getAnalytics);
router.get('/heatmap/:linkId', requireAnalytics, userController.getHeatmap);
router.post('/transactions/payment', requirePos, userController.processPayment);
router.get('/geostats/:linkId', requireAnalytics, userController.getGeostats);

module.exports = router;

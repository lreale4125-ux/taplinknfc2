
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.use(authenticateToken, requireAdmin);

router.get('/stats', adminController.getStats);
router.get('/users', adminController.getUsers);
router.get('/companies', adminController.getCompanies);
router.post('/links', adminController.createLink);
router.post('/create-keychain-qr', adminController.createKeychainQr);

module.exports = router;

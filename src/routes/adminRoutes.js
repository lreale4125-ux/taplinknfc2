const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.use(authenticateToken, requireAdmin);

router.get('/stats', adminController.getStats);
router.get('/users', adminController.getUsers);
router.post('/users', adminController.createUser);
router.delete('/users/:id', adminController.deleteUser);

router.get('/companies', adminController.getCompanies);
router.post('/companies', adminController.createCompany);

router.get('/links', adminController.getLinks);
router.get('/links-with-qr', adminController.getLinksWithQr);
router.post('/links', adminController.createLink);

router.get('/selectors', adminController.getSelectors);
router.post('/selectors', adminController.createSelector);
router.put('/selectors/:id', adminController.updateSelector);
router.delete('/selectors/:id', adminController.deleteSelector);

router.post('/create-keychain-qr', adminController.createKeychainQr);
router.post('/generate-qr/:keychainId', adminController.generateQrCode);
router.post('/adjust-balance', adminController.adjustBalance);

module.exports = router;
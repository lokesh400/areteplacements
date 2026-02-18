const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { isAuthenticated, isNotAuthenticated } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes
router.get('/register', isNotAuthenticated, authController.getRegister);
router.post('/register', isNotAuthenticated, authController.postRegister);
router.get('/login', isNotAuthenticated, authController.getLogin);
router.post('/login', isNotAuthenticated, authController.postLogin);

// Protected routes
router.get('/logout', isAuthenticated, authController.logout);
router.get('/profile', isAuthenticated, authController.getProfile);
router.post('/profile', isAuthenticated, upload.single('resume'), authController.updateProfile);

module.exports = router;

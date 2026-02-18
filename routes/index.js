const express = require('express');
const router = express.Router();
const indexController = require('../controllers/indexController');
const { isAuthenticated } = require('../middleware/auth');

// Home page
router.get('/', indexController.getHome);

// Dashboard
router.get('/dashboard', isAuthenticated, indexController.getDashboard);

// Sitemap
router.get('/sitemap.xml', indexController.getSitemap);

module.exports = router;

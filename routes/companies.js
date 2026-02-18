const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const { isAuthenticated, isAgency } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes
router.get('/', companyController.getAllCompanies);
router.get('/:id', companyController.getCompany);

// Owner/Recruiter only routes
router.get('/new/create', isAuthenticated, isAgency, companyController.getCreateCompany);
router.post('/new/create', isAuthenticated, isAgency, upload.single('logo'), companyController.postCreateCompany);
router.get('/:id/edit', isAuthenticated, isAgency, companyController.getEditCompany);
router.post('/:id/edit', isAuthenticated, isAgency, upload.single('logo'), companyController.updateCompany);
router.post('/:id/delete', isAuthenticated, isAgency, companyController.deleteCompany);

module.exports = router;

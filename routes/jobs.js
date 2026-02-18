const express = require('express');
const router = express.Router();
const jobController = require('../controllers/jobController');
const { isAuthenticated, isAgency } = require('../middleware/auth');

// Public routes
router.get('/', jobController.getAllJobs);
router.get('/:id', jobController.getJob);

// Owner/Recruiter only routes
router.get('/new/create', isAuthenticated, isAgency, jobController.getCreateJob);
router.post('/new/create', isAuthenticated, isAgency, jobController.postCreateJob);
router.get('/:id/edit', isAuthenticated, isAgency, jobController.getEditJob);
router.post('/:id/edit', isAuthenticated, isAgency, jobController.updateJob);
router.post('/:id/delete', isAuthenticated, isAgency, jobController.deleteJob);

module.exports = router;

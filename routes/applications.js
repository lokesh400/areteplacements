const express = require('express');
const router = express.Router();
const applicationController = require('../controllers/applicationController');
const { isAuthenticated, isCandidate, isAgency } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Candidate routes
router.get('/my-applications', isAuthenticated, isCandidate, applicationController.getMyApplications);
router.get('/apply/:jobId', isAuthenticated, isCandidate, applicationController.getApply);
router.post('/apply/:jobId', isAuthenticated, isCandidate, upload.single('resume'), applicationController.postApply);

// Owner/Recruiter routes
router.get('/job/:jobId', isAuthenticated, isAgency, applicationController.getJobApplications);
router.get('/:id', isAuthenticated, isAgency, applicationController.getApplication);
router.post('/:id/update-status', isAuthenticated, isAgency, applicationController.updateApplicationStatus);

module.exports = router;

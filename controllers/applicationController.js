const Application = require('../models/Application');
const Job = require('../models/Job');

// Show application form
exports.getApply = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId).populate('company');
    
    if (!job) {
      req.flash('error', 'Job not found');
      return res.redirect('/jobs');
    }

    // Check if already applied
    const existingApplication = await Application.findOne({
      job: job._id,
      candidate: req.user._id
    });

    if (existingApplication) {
      req.flash('error', 'You have already applied for this job');
      return res.redirect('/jobs/' + job._id);
    }

    res.render('applications/apply', { job, user: req.user });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading application form');
    res.redirect('/jobs');
  }
};

// Submit application
exports.postApply = async (req, res) => {
  try {
    const { coverLetter } = req.body;
    const jobId = req.params.jobId;

    const job = await Job.findById(jobId);
    if (!job) {
      req.flash('error', 'Job not found');
      return res.redirect('/jobs');
    }

    // Check if already applied
    const existingApplication = await Application.findOne({
      job: jobId,
      candidate: req.user._id
    });

    if (existingApplication) {
      req.flash('error', 'You have already applied for this job');
      return res.redirect('/jobs/' + jobId);
    }

    // Get resume path
    let resumePath = req.user.resume;
    if (req.file) {
      resumePath = '/uploads/resumes/' + req.file.filename;
    }

    if (!resumePath) {
      req.flash('error', 'Please upload a resume');
      return res.redirect('/jobs/' + jobId + '/apply');
    }

    const application = new Application({
      job: jobId,
      candidate: req.user._id,
      coverLetter,
      resume: resumePath
    });

    await application.save();

    // Increment applications count
    job.applicationsCount += 1;
    await job.save();

    req.flash('success', 'Application submitted successfully');
    res.redirect('/applications/my-applications');
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error submitting application');
    res.redirect('/jobs');
  }
};

// View candidate's applications
exports.getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({ candidate: req.user._id })
      .populate({
        path: 'job',
        populate: {
          path: 'company'
        }
      })
      .sort({ createdAt: -1 });

    res.render('applications/my-applications', { applications });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading applications');
    res.redirect('/dashboard');
  }
};

// View applications for a job (owner/recruiter only)
exports.getJobApplications = async (req, res) => {
  try {
    // Build query based on role - admins see all, workers see only their jobs
    const jobQuery = { _id: req.params.jobId };
    if (req.user.role === 'worker') {
      jobQuery.postedBy = req.user._id;
    }

    const job = await Job.findOne(jobQuery).populate('company');

    if (!job) {
      req.flash('error', 'Job not found or access denied');
      return res.redirect('/dashboard');
    }

    const applications = await Application.find({ job: job._id })
      .populate('candidate')
      .sort({ createdAt: -1 });

    res.render('applications/job-applications', { job, applications });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading applications');
    res.redirect('/dashboard');
  }
};

// View single application (owner/recruiter only)
exports.getApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('candidate')
      .populate({
        path: 'job',
        populate: {
          path: 'company'
        }
      });

    if (!application) {
      req.flash('error', 'Application not found');
      return res.redirect('/dashboard');
    }

    // Workers can only view applications for their jobs, admins can view all
    if (req.user.role === 'worker' && application.job.postedBy.toString() !== req.user._id.toString()) {
      req.flash('error', 'Access denied. You can only view applications for your own jobs.');
      return res.redirect('/dashboard');
    }

    res.render('applications/show', { application });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading application');
    res.redirect('/dashboard');
  }
};

// Update application status (owner/recruiter only)
exports.updateApplicationStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;

    const application = await Application.findById(req.params.id)
      .populate('job');

    if (!application) {
      req.flash('error', 'Application not found');
      return res.redirect('/dashboard');
    }

    // Workers can only update applications for their jobs, admins can update all
    if (req.user.role === 'worker' && application.job.postedBy.toString() !== req.user._id.toString()) {
      req.flash('error', 'Access denied. You can only manage applications for your own jobs.');
      return res.redirect('/dashboard');
    }

    application.status = status;
    application.notes = notes;
    application.updatedBy = req.user._id;
    await application.save();

    req.flash('success', 'Application status updated');
    res.redirect('/applications/' + application._id);
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error updating application');
    res.redirect('/dashboard');
  }
};

const Job = require('../models/Job');
const Company = require('../models/Company');
const Application = require('../models/Application');

// Show all jobs (public)
exports.getAllJobs = async (req, res) => {
  try {
    const { search, jobType, experienceLevel, location, page = 1 } = req.query;
    const limit = 12;
    const skip = (page - 1) * limit;

    let query = { status: 'active' };

    if (search) {
      query.$text = { $search: search };
    }
    if (jobType) {
      query.jobType = jobType;
    }
    if (experienceLevel) {
      query.experienceLevel = experienceLevel;
    }
    if (location) {
      query.location = new RegExp(location, 'i');
    }

    const jobs = await Job.find(query)
      .populate('company')
      .populate('postedBy', 'fullName companyName')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Job.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    res.render('jobs/index', {
      jobs,
      currentPage: parseInt(page),
      totalPages,
      search: search || '',
      jobType: jobType || '',
      experienceLevel: experienceLevel || '',
      location: location || ''
    });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading jobs');
    res.redirect('/');
  }
};

// Show single job
exports.getJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('company')
      .populate('postedBy', 'fullName companyName email phone');

    if (!job) {
      req.flash('error', 'Job not found');
      return res.redirect('/jobs');
    }

    // Increment views
    job.views += 1;
    await job.save();

    // Check if user has already applied
    let hasApplied = false;
    if (req.user && req.user.role === 'candidate') {
      const application = await Application.findOne({
        job: job._id,
        candidate: req.user._id
      });
      hasApplied = !!application;
    }

    res.render('jobs/show', { job, hasApplied });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading job details');
    res.redirect('/jobs');
  }
};

// Show create job form (owner/recruiter only)
exports.getCreateJob = async (req, res) => {
  try {
    // Workers see only their companies, admins see all
    const query = req.user.role === 'admin' 
      ? { isActive: true } 
      : { isActive: true, postedBy: req.user._id };
    const companies = await Company.find(query);
    res.render('jobs/create', { companies });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading form');
    res.redirect('/dashboard');
  }
};

// Create new job (owner/recruiter only)
exports.postCreateJob = async (req, res) => {
  try {
    const {
      title, company, description, requirements, responsibilities,
      jobType, experienceLevel, salaryMin, salaryMax, location,
      remoteAvailable, skills, benefits, positions, deadline
    } = req.body;

    const job = new Job({
      title,
      company,
      description,
      requirements: requirements ? requirements.split('\n').filter(r => r.trim()) : [],
      responsibilities: responsibilities ? responsibilities.split('\n').filter(r => r.trim()) : [],
      jobType,
      experienceLevel,
      salary: {
        min: salaryMin,
        max: salaryMax
      },
      location,
      remoteAvailable: remoteAvailable === 'on',
      skills: skills ? skills.split(',').map(s => s.trim()) : [],
      benefits: benefits ? benefits.split('\n').filter(b => b.trim()) : [],
      positions,
      deadline,
      postedBy: req.user._id
    });

    await job.save();
    req.flash('success', 'Job posted successfully');
    res.redirect('/jobs/' + job._id);
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error creating job');
    res.redirect('/jobs/create');
  }
};

// Show edit job form (owner/recruiter only)
exports.getEditJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate('company');

    if (!job) {
      req.flash('error', 'Job not found');
      return res.redirect('/dashboard');
    }

    // Workers can only edit their own jobs, admins can edit all
    if (req.user.role === 'worker' && job.postedBy.toString() !== req.user._id.toString()) {
      req.flash('error', 'Access denied. You can only edit your own jobs.');
      return res.redirect('/dashboard');
    }

    // Show all companies for selection
    const companies = await Company.find({ isActive: true });
    res.render('jobs/edit', { job, companies });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading job');
    res.redirect('/dashboard');
  }
};

// Update job (owner/recruiter only)
exports.updateJob = async (req, res) => {
  try {
    const {
      title, company, description, requirements, responsibilities,
      jobType, experienceLevel, salaryMin, salaryMax, location,
      remoteAvailable, skills, benefits, positions, deadline, status
    } = req.body;

    const job = await Job.findById(req.params.id);

    if (!job) {
      req.flash('error', 'Job not found');
      return res.redirect('/dashboard');
    }

    // Workers can only update their own jobs, admins can update all
    if (req.user.role === 'worker' && job.postedBy.toString() !== req.user._id.toString()) {
      req.flash('error', 'Access denied. You can only update your own jobs.');
      return res.redirect('/dashboard');
    }

    job.title = title;
    job.company = company;
    job.description = description;
    job.requirements = requirements ? requirements.split('\n').filter(r => r.trim()) : [];
    job.responsibilities = responsibilities ? responsibilities.split('\n').filter(r => r.trim()) : [];
    job.jobType = jobType;
    job.experienceLevel = experienceLevel;
    job.salary.min = salaryMin;
    job.salary.max = salaryMax;
    job.location = location;
    job.remoteAvailable = remoteAvailable === 'on';
    job.skills = skills ? skills.split(',').map(s => s.trim()) : [];
    job.benefits = benefits ? benefits.split('\n').filter(b => b.trim()) : [];
    job.positions = positions;
    job.deadline = deadline;
    job.status = status;

    await job.save();
    req.flash('success', 'Job updated successfully');
    res.redirect('/jobs/' + job._id);
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error updating job');
    res.redirect('/jobs/' + req.params.id + '/edit');
  }
};

// Delete job (owner/recruiter only)
exports.deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      req.flash('error', 'Job not found');
      return res.redirect('/dashboard');
    }

    // Workers can only delete their own jobs, admins can delete all
    if (req.user.role === 'worker' && job.postedBy.toString() !== req.user._id.toString()) {
      req.flash('error', 'Access denied. You can only delete your own jobs.');
      return res.redirect('/dashboard');
    }

    await Job.findByIdAndDelete(req.params.id);

    req.flash('success', 'Job deleted successfully');
    res.redirect('/dashboard');
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error deleting job');
    res.redirect('/dashboard');
  }
};

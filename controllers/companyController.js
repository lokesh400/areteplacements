const Company = require('../models/Company');

// Show all companies (public)
exports.getAllCompanies = async (req, res) => {
  try {
    const { search, industry, page = 1 } = req.query;
    const limit = 12;
    const skip = (page - 1) * limit;

    let query = { isActive: true };

    if (search) {
      query.name = new RegExp(search, 'i');
    }
    if (industry) {
      query.industry = industry;
    }

    const companies = await Company.find(query)
      .populate('postedBy', 'fullName')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Company.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    res.render('companies/index', {
      companies,
      currentPage: parseInt(page),
      totalPages,
      search: search || '',
      industry: industry || ''
    });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading companies');
    res.redirect('/');
  }
};

// Show single company
exports.getCompany = async (req, res) => {
  try {
    const company = await Company.findById(req.params.id)
      .populate('postedBy', 'fullName email phone');

    if (!company) {
      req.flash('error', 'Company not found');
      return res.redirect('/companies');
    }

    // Get jobs for this company
    const Job = require('../models/Job');
    const jobs = await Job.find({ company: company._id, status: 'active' })
      .sort({ createdAt: -1 })
      .limit(10);

    res.render('companies/show', { company, jobs });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading company details');
    res.redirect('/companies');
  }
};

// Show create company form (owner/recruiter only)
exports.getCreateCompany = (req, res) => {
  res.render('companies/create');
};

// Create new company (owner/recruiter only)
exports.postCreateCompany = async (req, res) => {
  try {
    const {
      name, description, industry, website,
      location, size, foundedYear
    } = req.body;

    const companyData = {
      name,
      description,
      industry,
      website,
      location,
      size,
      foundedYear,
      postedBy: req.user._id
    };

    if (req.file) {
      companyData.logo = '/uploads/logos/' + req.file.filename;
    }

    const company = new Company(companyData);
    await company.save();

    req.flash('success', 'Company created successfully');
    res.redirect('/companies/' + company._id);
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error creating company');
    res.redirect('/companies/create');
  }
};

// Show edit company form (owner/recruiter only)
exports.getEditCompany = async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);

    if (!company) {
      req.flash('error', 'Company not found');
      return res.redirect('/dashboard');
    }

    // Workers can only edit their own companies, admins can edit all
    if (req.user.role === 'worker' && company.postedBy.toString() !== req.user._id.toString()) {
      req.flash('error', 'Access denied. You can only edit your own companies.');
      return res.redirect('/dashboard');
    }

    res.render('companies/edit', { company });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading company');
    res.redirect('/dashboard');
  }
};

// Update company (owner/recruiter only)
exports.updateCompany = async (req, res) => {
  try {
    const {
      name, description, industry, website,
      location, size, foundedYear, isActive
    } = req.body;

    const company = await Company.findById(req.params.id);

    if (!company) {
      req.flash('error', 'Company not found');
      return res.redirect('/dashboard');
    }

    // Workers can only update their own companies, admins can update all
    if (req.user.role === 'worker' && company.postedBy.toString() !== req.user._id.toString()) {
      req.flash('error', 'Access denied. You can only update your own companies.');
      return res.redirect('/dashboard');
    }

    company.name = name;
    company.description = description;
    company.industry = industry;
    company.website = website;
    company.location = location;
    company.size = size;
    company.foundedYear = foundedYear;
    company.isActive = isActive === 'on';

    if (req.file) {
      company.logo = '/uploads/logos/' + req.file.filename;
    }

    await company.save();

    req.flash('success', 'Company updated successfully');
    res.redirect('/companies/' + company._id);
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error updating company');
    res.redirect('/companies/' + req.params.id + '/edit');
  }
};

// Delete company (owner/recruiter only)
exports.deleteCompany = async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);

    if (!company) {
      req.flash('error', 'Company not found');
      return res.redirect('/dashboard');
    }

    // Workers can only delete their own companies, admins can delete all
    if (req.user.role === 'worker' && company.postedBy.toString() !== req.user._id.toString()) {
      req.flash('error', 'Access denied. You can only delete your own companies.');
      return res.redirect('/dashboard');
    }

    await Company.findByIdAndDelete(req.params.id);

    req.flash('success', 'Company deleted successfully');
    res.redirect('/dashboard');
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error deleting company');
    res.redirect('/dashboard');
  }
};

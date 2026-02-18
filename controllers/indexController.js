const Job = require('../models/Job');
const Company = require('../models/Company');
const Application = require('../models/Application');

// Home page
exports.getHome = async (req, res) => {
  try {
    const recentJobs = await Job.find({ status: 'active' })
      .populate('company')
      .sort({ createdAt: -1 })
      .limit(6);

    const featuredCompanies = await Company.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(8);

    const stats = {
      totalJobs: await Job.countDocuments({ status: 'active' }),
      totalCompanies: await Company.countDocuments({ isActive: true }),
      totalApplications: await Application.countDocuments()
    };

    res.render('index', { recentJobs, featuredCompanies, stats });
  } catch (error) {
    console.error(error);
    res.render('index', { recentJobs: [], featuredCompanies: [], stats: {} });
  }
};

// Dashboard
exports.getDashboard = async (req, res) => {
  try {
    if (req.user.role === 'admin' || req.user.role === 'worker') {
      // Admin sees everything, workers see only their own
      const jobQuery = req.user.role === 'admin' ? {} : { postedBy: req.user._id };
      const companyQuery = req.user.role === 'admin' ? {} : { postedBy: req.user._id };

      const myJobs = await Job.find(jobQuery)
        .populate('company')
        .populate('postedBy', 'fullName')
        .sort({ createdAt: -1 })
        .limit(10);

      const myCompanies = await Company.find(companyQuery)
        .populate('postedBy', 'fullName')
        .sort({ createdAt: -1 })
        .limit(10);

      // Get applications for user's jobs
      const jobIds = myJobs.map(job => job._id);
      const recentApplications = await Application.find({ job: { $in: jobIds } })
        .populate('candidate')
        .populate('job')
        .sort({ createdAt: -1 })
        .limit(10);

      const stats = {
        totalJobs: await Job.countDocuments(jobQuery),
        activeJobs: await Job.countDocuments({ ...jobQuery, status: 'active' }),
        totalCompanies: await Company.countDocuments(companyQuery),
        totalApplications: await Application.countDocuments({ job: { $in: jobIds } }),
        pendingApplications: await Application.countDocuments({ 
          job: { $in: jobIds }, 
          status: 'submitted' 
        })
      };

      res.render('dashboard/agency', { 
        myJobs, 
        myCompanies, 
        recentApplications, 
        stats 
      });
    } else {
      // Candidate dashboard
      const myApplications = await Application.find({ candidate: req.user._id })
        .populate({
          path: 'job',
          populate: {
            path: 'company'
          }
        })
        .sort({ createdAt: -1 })
        .limit(10);

      const recommendedJobs = await Job.find({ status: 'active' })
        .populate('company')
        .sort({ createdAt: -1 })
        .limit(6);

      const stats = {
        totalApplications: await Application.countDocuments({ candidate: req.user._id }),
        submitted: await Application.countDocuments({ candidate: req.user._id, status: 'submitted' }),
        reviewing: await Application.countDocuments({ candidate: req.user._id, status: 'reviewing' }),
        shortlisted: await Application.countDocuments({ candidate: req.user._id, status: 'shortlisted' }),
        interview: await Application.countDocuments({ candidate: req.user._id, status: 'interview' })
      };

      res.render('dashboard/candidate', { 
        myApplications, 
        recommendedJobs, 
        stats 
      });
    }
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading dashboard');
    res.redirect('/');
  }
};

// Sitemap XML
exports.getSitemap = async (req, res) => {
  try {
    const jobs = await Job.find({ status: 'active' }).select('_id updatedAt').lean();
    const companies = await Company.find({ isActive: true }).select('_id updatedAt').lean();
    
    const baseUrl = req.protocol + '://' + req.get('host');
    
    let sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n';
    sitemap += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
    
    // Homepage
    sitemap += '  <url>\n';
    sitemap += `    <loc>${baseUrl}/</loc>\n`;
    sitemap += '    <changefreq>daily</changefreq>\n';
    sitemap += '    <priority>1.0</priority>\n';
    sitemap += '  </url>\n';
    
    // Jobs index
    sitemap += '  <url>\n';
    sitemap += `    <loc>${baseUrl}/jobs</loc>\n`;
    sitemap += '    <changefreq>hourly</changefreq>\n';
    sitemap += '    <priority>0.9</priority>\n';
    sitemap += '  </url>\n';
    
    // Companies index
    sitemap += '  <url>\n';
    sitemap += `    <loc>${baseUrl}/companies</loc>\n`;
    sitemap += '    <changefreq>daily</changefreq>\n';
    sitemap += '    <priority>0.8</priority>\n';
    sitemap += '  </url>\n';
    
    // Individual jobs
    jobs.forEach(job => {
      sitemap += '  <url>\n';
      sitemap += `    <loc>${baseUrl}/jobs/${job._id}</loc>\n`;
      sitemap += `    <lastmod>${job.updatedAt.toISOString()}</lastmod>\n`;
      sitemap += '    <changefreq>weekly</changefreq>\n';
      sitemap += '    <priority>0.7</priority>\n';
      sitemap += '  </url>\n';
    });
    
    // Individual companies
    companies.forEach(company => {
      sitemap += '  <url>\n';
      sitemap += `    <loc>${baseUrl}/companies/${company._id}</loc>\n`;
      sitemap += `    <lastmod>${company.updatedAt.toISOString()}</lastmod>\n`;
      sitemap += '    <changefreq>monthly</changefreq>\n';
      sitemap += '    <priority>0.6</priority>\n';
      sitemap += '  </url>\n';
    });
    
    // Auth pages
    sitemap += '  <url>\n';
    sitemap += `    <loc>${baseUrl}/auth/login</loc>\n`;
    sitemap += '    <changefreq>monthly</changefreq>\n';
    sitemap += '    <priority>0.5</priority>\n';
    sitemap += '  </url>\n';
    
    sitemap += '  <url>\n';
    sitemap += `    <loc>${baseUrl}/auth/register</loc>\n`;
    sitemap += '    <changefreq>monthly</changefreq>\n';
    sitemap += '    <priority>0.5</priority>\n';
    sitemap += '  </url>\n';
    
    sitemap += '</urlset>';
    
    res.header('Content-Type', 'application/xml');
    res.send(sitemap);
  } catch (error) {
    console.error(error);
    res.status(500).send('Error generating sitemap');
  }
};

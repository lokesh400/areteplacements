// Check if user is authenticated
exports.isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  req.flash('error', 'Please login to access this page');
  res.redirect('/auth/login');
};

// Check if user is business staff (owner or recruiter)
exports.isAgency = (req, res, next) => {
  if (req.isAuthenticated() && (req.user.role === 'admin' || req.user.role === 'worker')) {
    return next();
  }
  req.flash('error', 'Access denied. Owner or recruiter privileges required.');
  res.redirect('/');
};

// Check if user is business owner/admin only
exports.isAdmin = (req, res, next) => {
  if (req.isAuthenticated() && req.user.role === 'admin') {
    return next();
  }
  req.flash('error', 'Access denied. Owner privileges required.');
  res.redirect('/');
};

// Check if user is a candidate
exports.isCandidate = (req, res, next) => {
  if (req.isAuthenticated() && req.user.role === 'candidate') {
    return next();
  }
  req.flash('error', 'Access denied. Candidate privileges required.');
  res.redirect('/');
};

// Check if user is not authenticated
exports.isNotAuthenticated = (req, res, next) => {
  if (!req.isAuthenticated()) {
    return next();
  }
  res.redirect('/dashboard');
};

// Set locals middleware for views
exports.setLocals = (req, res, next) => {
  res.locals.currentUser = req.user || null;
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.isAuthenticated = req.isAuthenticated();
  next();
};

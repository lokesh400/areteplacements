const User = require('../models/User');
const passport = require('passport');

// Show register page
exports.getRegister = (req, res) => {
  res.render('auth/register');
};

// Handle registration
exports.postRegister = async (req, res) => {
  try {
    const { email, password, fullName, role, phone, companyName } = req.body;

    // Basic validation
    if (!email || !password || !fullName || !role) {
      req.flash('error', 'Please fill in all required fields');
      return res.redirect('/auth/register');
    }

    // Create user object
    const userData = {
      email,
      fullName,
      role,
      phone
    };

    if ((role === 'admin' || role === 'worker') && companyName) {
      userData.companyName = companyName;
    }

    const user = new User(userData);

    // Register user with passport-local-mongoose
    await User.register(user, password);

    req.flash('success', 'Registration successful! Please login.');
    res.redirect('/auth/login');
  } catch (error) {
    console.error(error);
    req.flash('error', error.message || 'Registration failed');
    res.redirect('/auth/register');
  }
};

// Show login page
exports.getLogin = (req, res) => {
  res.render('auth/login');
};

// Handle login
exports.postLogin = (req, res, next) => {
  passport.authenticate('local', {
    successRedirect: '/dashboard',
    failureRedirect: '/auth/login',
    failureFlash: 'Invalid email or password',
    successFlash: 'Welcome back!'
  })(req, res, next);
};

// Handle logout
exports.logout = (req, res) => {
  req.logout(function(err) {
    if (err) {
      return next(err);
    }
    req.flash('success', 'You have been logged out');
    res.redirect('/');
  });
};

// Show profile
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.render('auth/profile', { user });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error loading profile');
    res.redirect('/dashboard');
  }
};

// Update profile
exports.updateProfile = async (req, res) => {
  try {
    const { fullName, phone, skills, experience, education, location, bio, companyWebsite } = req.body;
    
    const updateData = {
      fullName,
      phone
    };

    if (req.user.role === 'candidate') {
      updateData.skills = skills ? skills.split(',').map(s => s.trim()) : [];
      updateData.experience = experience;
      updateData.education = education;
      updateData.location = location;
      updateData.bio = bio;
    } else if (req.user.role === 'admin' || req.user.role === 'worker') {
      updateData.companyWebsite = companyWebsite;
    }

    if (req.file) {
      updateData.resume = '/uploads/resumes/' + req.file.filename;
    }

    await User.findByIdAndUpdate(req.user._id, updateData);
    
    req.flash('success', 'Profile updated successfully');
    res.redirect('/auth/profile');
  } catch (error) {
    console.error(error);
    req.flash('error', 'Error updating profile');
    res.redirect('/auth/profile');
  }
};

const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const User = require('../models/User');

module.exports = function(passport) {
  // Use passport-local-mongoose's createStrategy
  passport.use(new LocalStrategy({
    usernameField: 'email',
    passwordField: 'password'
  }, User.authenticate()));

  // Serialize and deserialize user
  passport.serializeUser(User.serializeUser());
  passport.deserializeUser(User.deserializeUser());
};

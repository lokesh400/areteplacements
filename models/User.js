const mongoose = require('mongoose');
const passportLocalMongoose = require('passport-local-mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['admin', 'worker', 'candidate'],
    required: true,
    default: 'candidate'
  },
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  // Candidate specific fields
  resume: {
    type: String, // File path
  },
  skills: [{
    type: String
  }],
  experience: {
    type: Number, // Years
    default: 0
  },
  education: {
    type: String
  },
  location: {
    type: String
  },
  bio: {
    type: String
  },
  // Agency specific fields
  companyName: {
    type: String
  },
  companyWebsite: {
    type: String
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Add passport-local-mongoose plugin
userSchema.plugin(passportLocalMongoose, {
  usernameField: 'email'
});

module.exports = mongoose.model('User', userSchema);

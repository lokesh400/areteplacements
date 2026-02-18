const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // TLS configuration for MongoDB Atlas with Node.js compatibility
    const options = {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    };

    // For MongoDB Atlas, explicitly handle TLS to avoid OpenSSL errors
    if (process.env.MONGODB_URI.includes('mongodb+srv')) {
      options.ssl = true;
      options.sslValidate = false; // Disable strict validation for development
      options.tlsAllowInvalidCertificates = true;
      options.tlsAllowInvalidHostnames = true;
    }

    const conn = await mongoose.connect(process.env.MONGODB_URI, options);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    console.error('\n💡 Quick Fix Options:');
    console.error('1. Use local MongoDB: Change MONGODB_URI to mongodb://localhost:27017/arete-placements');
    console.error('2. Check MongoDB Atlas IP whitelist includes your IP');
    console.error('3. Verify MongoDB Atlas credentials are correct');
    process.exit(1);
  }
};

module.exports = connectDB;

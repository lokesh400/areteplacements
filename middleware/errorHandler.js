// Error handler middleware
exports.errorHandler = (err, req, res, next) => {
  console.error(err.stack);
  
  res.status(err.status || 500);
  res.render('error', {
    message: err.message,
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
};

// 404 handler
exports.notFound = (req, res, next) => {
  res.status(404).render('404', {
    url: req.originalUrl
  });
};

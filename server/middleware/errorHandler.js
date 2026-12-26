const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error for developers
  console.error(`[Error Handler] ${err.name || 'Error'}: ${err.message}`);

  // Firestore NOT_FOUND error (gRPC code 5)
  if (err.code === 5 || err.code === 'not-found') {
    return res.status(404).json({
      success: false,
      message: err.message || 'Requested resource was not found.',
    });
  }

  // Firestore ALREADY_EXISTS error (gRPC code 6)
  if (err.code === 6 || err.code === 'already-exists' || err.code === 'DUPLICATE_EMAIL') {
    return res.status(400).json({
      success: false,
      message: err.message || 'A record with this unique value already exists.',
    });
  }

  // JsonWebTokenError
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid token, authorization denied' });
  }

  // TokenExpiredError
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Your session has expired. Please log in again.' });
  }

  // Default server error
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Server Error. Please try again later.',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;

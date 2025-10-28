const jwt = require('jsonwebtoken');

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      error: 'Access denied',
      message: 'No token provided'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
    req.user = decoded;
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token expired',
        message: 'Your session has expired. Please log in again.'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(403).json({
        error: 'Invalid token',
        message: 'The provided token is invalid'
      });
    }

    return res.status(403).json({
      error: 'Token verification failed',
      message: 'Unable to verify token'
    });
  }
};

// Optional authentication middleware (doesn't fail if no token)
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
    req.user = decoded;
  } catch (error) {
    req.user = null;
  }

  next();
};

// Admin authorization middleware (use after authenticateToken)
const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({
      error: 'Access forbidden',
      message: 'Admin privileges required'
    });
  }
  next();
};

// Owner or admin authorization (user can access their own resources or admin can access any)
const requireOwnerOrAdmin = (req, res, next) => {
  const resourceUserId = req.params.id || req.params.userId;
  
  if (!req.user) {
    return res.status(401).json({
      error: 'Access denied',
      message: 'Authentication required'
    });
  }

  if (req.user.userId === resourceUserId || req.user.isAdmin) {
    return next();
  }

  return res.status(403).json({
    error: 'Access forbidden',
    message: 'You can only access your own resources'
  });
};

module.exports = {
  authenticateToken,
  optionalAuth,
  requireAdmin,
  requireOwnerOrAdmin
};
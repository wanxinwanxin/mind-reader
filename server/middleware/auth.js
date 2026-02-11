const { verifyToken } = require('../utils/jwt');

/**
 * Authentication middleware - verifies JWT token from cookie
 * Attaches user object to req.user if token is valid
 * Returns 401 if token is missing or invalid
 */
function requireAuth(req, res, next) {
  try {
    // Get token from cookie
    const token = req.cookies.session;

    if (!token) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'No session token found. Please log in.',
      });
    }

    // Verify and decode token
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        error: 'Invalid token',
        message: 'Your session has expired. Please log in again.',
      });
    }

    // Attach user info to request
    req.user = {
      id: decoded.userId,
      twitterId: decoded.twitterId,
      username: decoded.username,
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({
      error: 'Authentication failed',
      message: 'Invalid or expired session. Please log in again.',
    });
  }
}

/**
 * Optional authentication middleware - attaches user if token exists
 * Does not block request if no token, just sets req.user = null
 */
function optionalAuth(req, res, next) {
  try {
    const token = req.cookies.session;

    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = verifyToken(token);

    if (decoded) {
      req.user = {
        id: decoded.userId,
        twitterId: decoded.twitterId,
        username: decoded.username,
      };
    } else {
      req.user = null;
    }

    next();
  } catch (error) {
    // Don't fail the request, just continue without user
    req.user = null;
    next();
  }
}

module.exports = {
  requireAuth,
  optionalAuth,
};

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRATION = '30d'; // Token valid for 30 days

if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is not set!');
  process.exit(1);
}

/**
 * Generate a JWT token for a user
 */
function generateToken(user) {
  const payload = {
    userId: user.id,
    twitterId: user.twitter_id || user.twitterId,
    username: user.username,
    iat: Math.floor(Date.now() / 1000), // Issued at
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRATION,
  });
}

/**
 * Verify and decode a JWT token
 * Returns decoded payload if valid, null if invalid
 */
function verifyToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      console.log('Token expired');
    } else if (error.name === 'JsonWebTokenError') {
      console.log('Invalid token');
    } else {
      console.error('Token verification error:', error);
    }
    return null;
  }
}

/**
 * Get cookie options for setting JWT
 */
function getCookieOptions() {
  return {
    httpOnly: true, // Prevent XSS attacks
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'lax', // CSRF protection
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days in milliseconds
    path: '/', // Available for all routes
  };
}

module.exports = {
  generateToken,
  verifyToken,
  getCookieOptions,
};

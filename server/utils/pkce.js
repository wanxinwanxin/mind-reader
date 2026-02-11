const crypto = require('crypto');

/**
 * Generate PKCE code verifier (random string)
 * Used in OAuth 2.0 with PKCE flow
 */
function generateCodeVerifier() {
  return base64URLEncode(crypto.randomBytes(32));
}

/**
 * Generate PKCE code challenge from verifier
 * Using S256 method (SHA-256 hash)
 */
function generateCodeChallenge(verifier) {
  return base64URLEncode(
    crypto.createHash('sha256').update(verifier).digest()
  );
}

/**
 * Generate random state token for CSRF protection
 */
function generateState() {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Base64 URL encode (RFC 4648 § 5)
 * Used for PKCE parameters
 */
function base64URLEncode(buffer) {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

module.exports = {
  generateCodeVerifier,
  generateCodeChallenge,
  generateState,
};

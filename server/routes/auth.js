const express = require('express');
const router = express.Router();
const { generateCodeVerifier, generateCodeChallenge, generateState } = require('../utils/pkce');
const { getAuthorizationUrl, exchangeCodeForToken, getUserProfile } = require('../services/twitter');
const { upsertUser, findUserById } = require('../services/user');
const { generateToken, getCookieOptions, verifyToken } = require('../utils/jwt');

// In-memory store for OAuth state (in production, use Redis or database)
// Maps state -> { codeVerifier, timestamp }
const oauthStates = new Map();

// Clean up old states every 10 minutes
setInterval(() => {
  const TEN_MINUTES_AGO = Date.now() - 10 * 60 * 1000;
  for (const [state, data] of oauthStates.entries()) {
    if (data.timestamp < TEN_MINUTES_AGO) {
      oauthStates.delete(state);
    }
  }
}, 10 * 60 * 1000);

/**
 * POST /auth/twitter
 * Initiate Twitter OAuth flow
 */
router.post('/twitter', async (req, res, next) => {
  try {
    // Generate PKCE parameters
    const codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);
    const state = generateState();

    // Store state and verifier for callback validation
    oauthStates.set(state, {
      codeVerifier,
      timestamp: Date.now(),
    });

    // Generate authorization URL
    const authUrl = getAuthorizationUrl(codeChallenge, state);

    res.json({ authUrl });
  } catch (error) {
    console.error('Twitter OAuth init error:', error);
    next(error);
  }
});

/**
 * GET /auth/twitter/callback
 * Handle Twitter OAuth callback
 */
router.get('/twitter/callback', async (req, res, next) => {
  try {
    const { code, state } = req.query;

    // Validate required parameters
    if (!code || !state) {
      return res.redirect('/?error=oauth_missing_params');
    }

    // Validate state (CSRF protection)
    const storedData = oauthStates.get(state);
    if (!storedData) {
      return res.redirect('/?error=oauth_invalid_state');
    }

    // Remove state after use (one-time use)
    oauthStates.delete(state);

    // Exchange code for access token
    const tokenData = await exchangeCodeForToken(code, storedData.codeVerifier);

    // Fetch user profile
    const twitterProfile = await getUserProfile(tokenData.access_token);

    // Create or update user in database
    const user = await upsertUser(twitterProfile);

    // Generate JWT session token
    const sessionToken = generateToken(user);

    // Set session cookie
    res.cookie('session', sessionToken, getCookieOptions());

    // Redirect to homepage
    res.redirect('/');
  } catch (error) {
    console.error('Twitter OAuth callback error:', error);
    res.redirect('/?error=oauth_failed');
  }
});

/**
 * GET /auth/me
 * Get current authenticated user
 */
router.get('/me', async (req, res, next) => {
  try {
    const token = req.cookies.session;

    if (!token) {
      return res.json({ user: null });
    }

    // Verify token
    const decoded = verifyToken(token);

    if (!decoded) {
      // Invalid token - clear cookie
      res.clearCookie('session', { path: '/' });
      return res.json({ user: null });
    }

    // Fetch full user data from database
    const user = await findUserById(decoded.userId);

    if (!user) {
      // User no longer exists - clear cookie
      res.clearCookie('session', { path: '/' });
      return res.json({ user: null });
    }

    // Return user profile
    res.json({
      user: {
        id: user.id,
        twitterId: user.twitter_id,
        username: user.username,
        displayName: user.display_name,
        avatarUrl: user.avatar_url,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    console.error('Auth check error:', error);
    next(error);
  }
});

/**
 * POST /auth/logout
 * Clear user session
 */
router.post('/logout', async (req, res, next) => {
  try {
    // Clear session cookie
    res.clearCookie('session', { path: '/' });

    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

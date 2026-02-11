const axios = require('axios');

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const GITHUB_CALLBACK_URL = process.env.GITHUB_CALLBACK_URL;

if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !GITHUB_CALLBACK_URL) {
  console.warn('⚠️  GitHub OAuth credentials not configured. Set GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, and GITHUB_CALLBACK_URL in .env');
}

/**
 * Generate GitHub OAuth 2.0 authorization URL
 */
function getAuthorizationUrl(codeChallenge, state) {
  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    redirect_uri: GITHUB_CALLBACK_URL,
    scope: 'read:user',
    state: state,
    // GitHub doesn't support PKCE yet, but keeping parameter structure for consistency
    // We'll still use state for CSRF protection
  });

  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

/**
 * Exchange authorization code for access token
 */
async function exchangeCodeForToken(code, codeVerifier) {
  try {
    const response = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code: code,
        redirect_uri: GITHUB_CALLBACK_URL,
      },
      {
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error('Token exchange error:', error.response?.data || error.message);
    throw new Error('Failed to exchange code for token');
  }
}

/**
 * Fetch user profile from GitHub API
 */
async function getUserProfile(accessToken) {
  try {
    const response = await axios.get('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });

    const userData = response.data;

    return {
      githubId: String(userData.id), // GitHub ID is numeric, convert to string
      username: userData.login,
      displayName: userData.name || userData.login, // Use login as fallback if name not set
      avatarUrl: userData.avatar_url,
    };
  } catch (error) {
    console.error('Profile fetch error:', error.response?.data || error.message);
    throw new Error('Failed to fetch user profile');
  }
}

module.exports = {
  getAuthorizationUrl,
  exchangeCodeForToken,
  getUserProfile,
};

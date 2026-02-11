const axios = require('axios');

const TWITTER_CLIENT_ID = process.env.TWITTER_CLIENT_ID;
const TWITTER_CLIENT_SECRET = process.env.TWITTER_CLIENT_SECRET;
const TWITTER_CALLBACK_URL = process.env.TWITTER_CALLBACK_URL;

if (!TWITTER_CLIENT_ID || !TWITTER_CLIENT_SECRET || !TWITTER_CALLBACK_URL) {
  console.warn('⚠️  Twitter OAuth credentials not configured. Set TWITTER_CLIENT_ID, TWITTER_CLIENT_SECRET, and TWITTER_CALLBACK_URL in .env');
}

/**
 * Generate Twitter OAuth 2.0 authorization URL
 */
function getAuthorizationUrl(codeChallenge, state) {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: TWITTER_CLIENT_ID,
    redirect_uri: TWITTER_CALLBACK_URL,
    scope: 'tweet.read users.read',
    state: state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  return `https://twitter.com/i/oauth2/authorize?${params.toString()}`;
}

/**
 * Exchange authorization code for access token
 */
async function exchangeCodeForToken(code, codeVerifier) {
  try {
    const response = await axios.post(
      'https://api.twitter.com/2/oauth2/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: TWITTER_CALLBACK_URL,
        code_verifier: codeVerifier,
        client_id: TWITTER_CLIENT_ID,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        auth: {
          username: TWITTER_CLIENT_ID,
          password: TWITTER_CLIENT_SECRET,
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
 * Fetch user profile from Twitter API
 */
async function getUserProfile(accessToken) {
  try {
    const response = await axios.get('https://api.twitter.com/2/users/me', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      params: {
        'user.fields': 'id,name,username,profile_image_url',
      },
    });

    const userData = response.data.data;

    return {
      twitterId: userData.id,
      username: userData.username,
      displayName: userData.name,
      avatarUrl: userData.profile_image_url,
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

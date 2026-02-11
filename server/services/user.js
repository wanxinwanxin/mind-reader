const { query } = require('../../db/connection');

/**
 * Find user by OAuth provider ID (GitHub ID stored in twitter_id column)
 */
async function findUserByProviderId(providerId) {
  const result = await query(
    'SELECT * FROM users WHERE twitter_id = $1',
    [providerId]
  );

  return result.rows[0] || null;
}

/**
 * Find user by database ID
 */
async function findUserById(userId) {
  const result = await query(
    'SELECT * FROM users WHERE id = $1',
    [userId]
  );

  return result.rows[0] || null;
}

/**
 * Create new user from OAuth profile (GitHub)
 */
async function createUser(oauthProfile) {
  const result = await query(
    `INSERT INTO users (twitter_id, username, display_name, avatar_url)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [
      oauthProfile.githubId,
      oauthProfile.username,
      oauthProfile.displayName,
      oauthProfile.avatarUrl,
    ]
  );

  return result.rows[0];
}

/**
 * Update existing user's profile data
 */
async function updateUser(userId, oauthProfile) {
  const result = await query(
    `UPDATE users
     SET username = $2,
         display_name = $3,
         avatar_url = $4,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      userId,
      oauthProfile.username,
      oauthProfile.displayName,
      oauthProfile.avatarUrl,
    ]
  );

  return result.rows[0];
}

/**
 * Upsert user (create if new, update if exists)
 * This is the main function called during OAuth
 */
async function upsertUser(oauthProfile) {
  // Check if user exists
  const existingUser = await findUserByProviderId(oauthProfile.githubId);

  if (existingUser) {
    // Update existing user's profile data (in case username/avatar changed)
    return await updateUser(existingUser.id, oauthProfile);
  } else {
    // Create new user
    return await createUser(oauthProfile);
  }
}

module.exports = {
  findUserByProviderId,
  findUserById,
  createUser,
  updateUser,
  upsertUser,
};

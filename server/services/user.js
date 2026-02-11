const { query } = require('../../db/connection');

/**
 * Find user by Twitter ID
 */
async function findUserByTwitterId(twitterId) {
  const result = await query(
    'SELECT * FROM users WHERE twitter_id = $1',
    [twitterId]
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
 * Create new user from Twitter profile
 */
async function createUser(twitterProfile) {
  const result = await query(
    `INSERT INTO users (twitter_id, username, display_name, avatar_url)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [
      twitterProfile.twitterId,
      twitterProfile.username,
      twitterProfile.displayName,
      twitterProfile.avatarUrl,
    ]
  );

  return result.rows[0];
}

/**
 * Update existing user's profile data
 */
async function updateUser(userId, twitterProfile) {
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
      twitterProfile.username,
      twitterProfile.displayName,
      twitterProfile.avatarUrl,
    ]
  );

  return result.rows[0];
}

/**
 * Upsert user (create if new, update if exists)
 * This is the main function called during OAuth
 */
async function upsertUser(twitterProfile) {
  // Check if user exists
  const existingUser = await findUserByTwitterId(twitterProfile.twitterId);

  if (existingUser) {
    // Update existing user's profile data (in case username/avatar changed)
    return await updateUser(existingUser.id, twitterProfile);
  } else {
    // Create new user
    return await createUser(twitterProfile);
  }
}

module.exports = {
  findUserByTwitterId,
  findUserById,
  createUser,
  updateUser,
  upsertUser,
};

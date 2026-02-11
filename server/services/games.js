const { query, pool } = require('../../db/connection');

/**
 * Create a new game record
 * Returns the created game with ID
 */
async function createGame(userId, gameData) {
  const result = await query(
    `INSERT INTO games (user_id, total_moves, correct_predictions, accuracy, longest_streak, time_spent)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      userId,
      gameData.totalMoves,
      gameData.correctPredictions,
      gameData.accuracy,
      gameData.longestStreak,
      gameData.timeSpent,
    ]
  );

  return result.rows[0];
}

/**
 * Get user's rank for all games (not filtered by algorithm in MVP)
 * Returns rank and total player count
 */
async function getUserRank(userId) {
  // Calculate ranks using window function
  const rankResult = await query(
    `WITH ranked_users AS (
      SELECT
        user_id,
        AVG(accuracy) as avg_accuracy,
        ROW_NUMBER() OVER (ORDER BY AVG(accuracy) DESC, COUNT(id) DESC) as rank
      FROM games
      GROUP BY user_id
    )
    SELECT rank FROM ranked_users WHERE user_id = $1`,
    [userId]
  );

  // Get total number of unique players
  const countResult = await query(
    'SELECT COUNT(DISTINCT user_id) as total FROM games'
  );

  return {
    rank: rankResult.rows[0]?.rank || null,
    totalPlayers: parseInt(countResult.rows[0]?.total || '0'),
  };
}

/**
 * Get user's game statistics
 */
async function getUserStats(userId) {
  const result = await query(
    `SELECT
      COUNT(*) as total_games,
      AVG(accuracy) as avg_accuracy,
      MAX(accuracy) as best_accuracy,
      MAX(longest_streak) as longest_streak
     FROM games
     WHERE user_id = $1`,
    [userId]
  );

  return result.rows[0] || {
    total_games: 0,
    avg_accuracy: 0,
    best_accuracy: 0,
    longest_streak: 0,
  };
}

/**
 * Submit a game and return game ID + rank
 */
async function submitGame(userId, gameData) {
  // Create game record
  const game = await createGame(userId, gameData);

  // Calculate user's new rank
  const rankData = await getUserRank(userId);

  return {
    gameId: game.id,
    rank: rankData.rank,
    totalPlayers: rankData.totalPlayers,
  };
}

module.exports = {
  createGame,
  getUserRank,
  getUserStats,
  submitGame,
};

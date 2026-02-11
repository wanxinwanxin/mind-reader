const { query } = require('../../db/connection');

/**
 * Get time range filter SQL condition
 */
function getTimeRangeFilter(timeRange) {
  switch (timeRange) {
    case '7d':
      return "AND g.created_at >= NOW() - INTERVAL '7 days'";
    case '30d':
      return "AND g.created_at >= NOW() - INTERVAL '30 days'";
    case 'all':
    default:
      return '';
  }
}

/**
 * Get player leaderboard with aggregated statistics
 */
async function getPlayerLeaderboard(options = {}) {
  const {
    timeRange = 'all',
    page = 1,
    limit = 50,
    currentUserId = null,
  } = options;

  // Validate pagination parameters
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
  const offset = (pageNum - 1) * limitNum;

  // Build time range filter
  const timeFilter = getTimeRangeFilter(timeRange);

  // Main leaderboard query with aggregation
  const leaderboardQuery = `
    SELECT
      u.id,
      u.username,
      u.display_name,
      u.avatar_url,
      COUNT(g.id) as total_games,
      AVG(g.accuracy) as avg_accuracy,
      MAX(g.accuracy) as best_accuracy,
      MAX(g.longest_streak) as longest_streak,
      MAX(g.created_at) as last_played_at,
      ROW_NUMBER() OVER (ORDER BY AVG(g.accuracy) DESC, COUNT(g.id) DESC) as rank
    FROM users u
    INNER JOIN games g ON g.user_id = u.id
    WHERE 1=1 ${timeFilter}
    GROUP BY u.id
    ORDER BY avg_accuracy DESC, total_games DESC
    LIMIT $1 OFFSET $2
  `;

  const leaderboardResult = await query(leaderboardQuery, [limitNum, offset]);

  // Get total count for pagination
  const countQuery = `
    SELECT COUNT(DISTINCT u.id) as total
    FROM users u
    INNER JOIN games g ON g.user_id = u.id
    WHERE 1=1 ${timeFilter}
  `;

  const countResult = await query(countQuery);
  const totalEntries = parseInt(countResult.rows[0]?.total || '0');
  const totalPages = Math.ceil(totalEntries / limitNum);

  // Format leaderboard entries
  const leaderboard = leaderboardResult.rows.map(row => ({
    rank: parseInt(row.rank),
    userId: row.id,
    username: row.username,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    totalGames: parseInt(row.total_games),
    avgAccuracy: parseFloat(row.avg_accuracy),
    bestAccuracy: parseFloat(row.best_accuracy),
    longestStreak: parseInt(row.longest_streak),
    lastPlayedAt: row.last_played_at,
  }));

  // Get current user's rank if authenticated
  let currentUser = null;
  if (currentUserId) {
    const userRankQuery = `
      WITH ranked_users AS (
        SELECT
          u.id,
          u.username,
          u.display_name,
          u.avatar_url,
          COUNT(g.id) as total_games,
          AVG(g.accuracy) as avg_accuracy,
          MAX(g.accuracy) as best_accuracy,
          MAX(g.longest_streak) as longest_streak,
          MAX(g.created_at) as last_played_at,
          ROW_NUMBER() OVER (ORDER BY AVG(g.accuracy) DESC, COUNT(g.id) DESC) as rank
        FROM users u
        INNER JOIN games g ON g.user_id = u.id
        WHERE 1=1 ${timeFilter}
        GROUP BY u.id
      )
      SELECT * FROM ranked_users WHERE id = $1
    `;

    const userRankResult = await query(userRankQuery, [currentUserId]);

    if (userRankResult.rows.length > 0) {
      const row = userRankResult.rows[0];
      currentUser = {
        rank: parseInt(row.rank),
        entry: {
          rank: parseInt(row.rank),
          userId: row.id,
          username: row.username,
          displayName: row.display_name,
          avatarUrl: row.avatar_url,
          totalGames: parseInt(row.total_games),
          avgAccuracy: parseFloat(row.avg_accuracy),
          bestAccuracy: parseFloat(row.best_accuracy),
          longestStreak: parseInt(row.longest_streak),
          lastPlayedAt: row.last_played_at,
        },
      };
    }
  }

  return {
    leaderboard,
    pagination: {
      page: pageNum,
      limit: limitNum,
      totalPages,
      totalEntries,
    },
    currentUser,
  };
}

module.exports = {
  getPlayerLeaderboard,
};

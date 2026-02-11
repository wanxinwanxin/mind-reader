const express = require('express');
const router = express.Router();
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { validateGameData } = require('../validators/gameValidator');
const { submitGame } = require('../services/games');
const { getPlayerLeaderboard } = require('../services/leaderboard');

/**
 * POST /api/games
 * Submit a completed game result (requires authentication)
 */
router.post('/games', requireAuth, async (req, res, next) => {
  try {
    const gameData = req.body;

    // Validate game data
    const validation = validateGameData(gameData);

    if (!validation.valid) {
      return res.status(400).json({
        error: 'Invalid game data',
        details: validation.errors,
      });
    }

    // Submit game
    const result = await submitGame(req.user.id, gameData);

    res.status(201).json({
      gameId: result.gameId,
      rank: result.rank,
      totalPlayers: result.totalPlayers,
      message: 'Game submitted successfully',
    });
  } catch (error) {
    console.error('Game submission error:', error);
    next(error);
  }
});

/**
 * GET /api/leaderboard
 * Get player leaderboard with filters and pagination
 */
router.get('/leaderboard', optionalAuth, async (req, res, next) => {
  try {
    const { timeRange, page, limit } = req.query;

    // Get leaderboard data
    const result = await getPlayerLeaderboard({
      timeRange: timeRange || 'all',
      page: page || 1,
      limit: limit || 50,
      currentUserId: req.user?.id || null,
    });

    res.json(result);
  } catch (error) {
    console.error('Leaderboard fetch error:', error);
    next(error);
  }
});

module.exports = router;

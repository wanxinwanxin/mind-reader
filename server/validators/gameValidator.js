/**
 * Validate game submission data
 * Returns { valid: boolean, errors: array }
 */
function validateGameData(data) {
  const errors = [];

  // Validate totalMoves
  if (!data.totalMoves || typeof data.totalMoves !== 'number') {
    errors.push('totalMoves is required and must be a number');
  } else if (data.totalMoves < 1 || data.totalMoves > 60) {
    errors.push('totalMoves must be between 1 and 60');
  } else if (!Number.isInteger(data.totalMoves)) {
    errors.push('totalMoves must be an integer');
  }

  // Validate correctPredictions
  if (data.correctPredictions === undefined || typeof data.correctPredictions !== 'number') {
    errors.push('correctPredictions is required and must be a number');
  } else if (data.correctPredictions < 0) {
    errors.push('correctPredictions must be non-negative');
  } else if (!Number.isInteger(data.correctPredictions)) {
    errors.push('correctPredictions must be an integer');
  } else if (data.totalMoves && data.correctPredictions > data.totalMoves) {
    errors.push('correctPredictions cannot exceed totalMoves');
  }

  // Validate accuracy
  if (data.accuracy === undefined || typeof data.accuracy !== 'number') {
    errors.push('accuracy is required and must be a number');
  } else if (data.accuracy < 0 || data.accuracy > 1) {
    errors.push('accuracy must be between 0 and 1');
  } else if (data.totalMoves && data.correctPredictions !== undefined) {
    // Check if accuracy matches calculated value (with tolerance for floating point)
    const calculatedAccuracy = data.correctPredictions / data.totalMoves;
    const difference = Math.abs(data.accuracy - calculatedAccuracy);
    if (difference > 0.01) {
      errors.push(`accuracy (${data.accuracy}) does not match calculated value (${calculatedAccuracy.toFixed(4)})`);
    }
  }

  // Validate longestStreak
  if (data.longestStreak === undefined || typeof data.longestStreak !== 'number') {
    errors.push('longestStreak is required and must be a number');
  } else if (data.longestStreak < 0) {
    errors.push('longestStreak must be non-negative');
  } else if (!Number.isInteger(data.longestStreak)) {
    errors.push('longestStreak must be an integer');
  } else if (data.totalMoves && data.longestStreak > data.totalMoves) {
    errors.push('longestStreak cannot exceed totalMoves');
  }

  // Validate timeSpent
  if (data.timeSpent === undefined || typeof data.timeSpent !== 'number') {
    errors.push('timeSpent is required and must be a number');
  } else if (data.timeSpent < 0) {
    errors.push('timeSpent must be non-negative');
  } else if (data.timeSpent > 35) {
    // Allow 5 seconds tolerance beyond 30 second limit
    errors.push('timeSpent exceeds maximum allowed (35 seconds with tolerance)');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

module.exports = {
  validateGameData,
};

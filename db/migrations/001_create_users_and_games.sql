-- Migration 001: Create users and games tables

-- Users table (stores Twitter OAuth profile data)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  twitter_id VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(255) NOT NULL,
  display_name VARCHAR(255),
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index for fast Twitter ID lookup during OAuth
CREATE INDEX idx_users_twitter_id ON users(twitter_id);

-- Index for username searches/display
CREATE INDEX idx_users_username ON users(username);

-- Games table (stores game results)
CREATE TABLE games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_moves INTEGER NOT NULL CHECK (total_moves BETWEEN 1 AND 60),
  correct_predictions INTEGER NOT NULL CHECK (correct_predictions >= 0),
  accuracy DECIMAL(5, 4) NOT NULL CHECK (accuracy BETWEEN 0 AND 1),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  time_spent DECIMAL(5, 2) NOT NULL CHECK (time_spent >= 0),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index for user's game history queries
CREATE INDEX idx_games_user_id ON games(user_id);

-- Index for leaderboard queries (most important - sort by accuracy)
CREATE INDEX idx_games_accuracy ON games(accuracy DESC);

-- Index for time-based filtering (last 7 days, last 30 days)
CREATE INDEX idx_games_created_at ON games(created_at DESC);

-- Composite index for user + time range queries
CREATE INDEX idx_games_user_created ON games(user_id, created_at DESC);

-- Comment on accuracy constraint
COMMENT ON COLUMN games.accuracy IS 'Calculated as correct_predictions / total_moves, stored with 4 decimal precision';

-- Comment on time_spent
COMMENT ON COLUMN games.time_spent IS 'Time spent in seconds (max 30s for game, but allowing tolerance)';

# Implementation Plan: Twitter OAuth, Dual Leaderboards, and Modular RL Strategy Architecture

**Generated:** 2026-02-10
**Task:** Add Twitter OAuth authentication, dual leaderboard system (player & creator rankings), and modular RL strategy architecture to the mind-reader game
**Context Used:** Yes (codebase analysis complete)

## Overview

This implementation plan transforms the mind-reader game from a stateless, single-page vanilla JS application into a full-stack authenticated application with competitive leaderboards and extensible AI strategies. The transformation maintains the current game experience (60 moves, 30 seconds, educational flow) while adding three major features:

1. **Twitter OAuth Login** - User authentication via Twitter OAuth 2.0 with session management
2. **Dual Leaderboard System** - Separate rankings for players (who play best) and creators (whose algorithms perform best)
3. **Modular RL Strategy Architecture** - Pluggable pattern-matching algorithms replacing hardcoded PatternTracker

The architecture evolution maintains vanilla JS on the frontend while building out a proper Express.js REST API backend with PostgreSQL persistence. The key design challenge is retrofitting authentication and database persistence without disrupting the existing game mechanics, prediction timing, or educational visualization features.

**Key Innovation:** The modular strategy system allows algorithm creators to contribute new AI opponents by editing a single registry file and implementing a simple interface - no touching of core game logic required.

## Scope

### Included

**Authentication & Sessions:**
- Twitter OAuth 2.0 authentication flow (authorization code grant with PKCE)
- Session management using JWT tokens in httpOnly cookies
- Protected API middleware requiring authentication
- User profile storage (Twitter username, display name, avatar URL)
- Logout functionality clearing session tokens
- OAuth error handling (denied access, token expiration, revoked access)

**Database Infrastructure:**
- PostgreSQL database with proper schema design
- Database migrations for version control
- Connection pooling for performance
- Tables: users, strategies, games, game_results
- Indexes for leaderboard query optimization
- Railway PostgreSQL addon integration

**Player Leaderboard:**
- Rankings of players by accuracy percentage
- Filterable by specific algorithm/strategy
- Sortable by accuracy, total games played, best streak
- Time period filters (all-time, last 7 days, last 30 days)
- Pagination support (50 entries per page)
- Player's own ranking always visible
- Display: rank, username, accuracy%, games played, best streak

**Creator Leaderboard:**
- Rankings of algorithms by overall performance
- Metrics: average accuracy against all players, total games played, win rate (>50% accuracy)
- Sortable by avg accuracy, total plays, win rate
- Time period filters (all-time, last 7 days, last 30 days)
- Display: rank, algorithm name, creator username, avg accuracy, games count, win rate

**Modular RL Strategy System:**
- Abstract Strategy interface with standard methods
- Strategy registration system in single file (strategies/index.js)
- Factory pattern for dynamic strategy instantiation
- Strategy metadata (id, name, description, creator, difficulty, created_at)
- Refactor existing PatternTracker as "4-gram Pattern Matcher" strategy
- Example additional strategies: random baseline, frequency counter, Markov chain predictor
- Strategy selection UI before game starts
- Storage of which strategy was used for each game result

**API Endpoints:**
- POST /auth/twitter - Initiate OAuth flow
- GET /auth/twitter/callback - OAuth callback handler
- POST /auth/logout - Logout and clear session
- GET /auth/me - Get current user session
- GET /api/strategies - List available strategies
- POST /api/games - Submit completed game result
- GET /api/leaderboards/players - Player leaderboard with filters
- GET /api/leaderboards/creators - Creator leaderboard with filters
- GET /api/leaderboards/me - Current user's stats

**Frontend Enhancements:**
- Login modal with Twitter OAuth button
- Strategy selection dropdown (after login, before game start)
- Leaderboard modal with dual tabs (Players / Creators)
- User profile header (avatar, username, logout button)
- Protected features requiring login (game submission, leaderboard viewing)
- Loading states for async operations
- Error messaging for auth failures and API errors

**Deployment:**
- Environment variable configuration (.env for local, Railway secrets for production)
- Railway PostgreSQL provisioning
- Database migration runner on deployment
- Updated package.json with all dependencies
- Railway.json or Procfile for deployment configuration
- CORS configuration for API security

**Documentation:**
- Algorithm creator guide with interface specification
- Example strategy implementation
- API endpoint documentation
- Environment setup instructions
- Database schema documentation

### Excluded

**Out of Scope for This Implementation:**
- Other OAuth providers (Google, GitHub, Facebook) - Twitter only
- Email/password authentication - OAuth only
- User profile editing (bio, settings) - read-only Twitter profile
- Social features (following, comments, likes, sharing)
- Real-time multiplayer or head-to-head competition
- Advanced algorithm analytics dashboard
- Algorithm versioning or A/B testing framework
- Anonymous gameplay - authentication required for all features
- Mobile native apps - web only
- Rate limiting or anti-cheat systems (future consideration)
- Automated bot detection
- Algorithm performance visualizations (beyond basic leaderboard)
- User game history browsing UI (data stored but not surfaced)
- Algorithm marketplace or discovery features
- Notifications or email updates
- Admin panel for content moderation
- Backward compatibility layers for old data formats

## Current State

**Architecture:**
- Single HTML file (index.html): 1,262 lines containing HTML, CSS, and JavaScript
- Minimal Express server (server.js): 17 lines serving static files
- Zero database, zero authentication, zero persistence
- Client-side only game logic and state management

**Key Files:**
- `index.html` - Entire application (markup, styles, scripts)
- `server.js` - Static file server with Express
- `package.json` - Single dependency (Express ^4.18.2)

**Game Flow:**
1. Setup Modal → User clicks "OK, Let's Go!"
2. Game Active → 30 second timer, 60 move target
3. Game Over Modal → Summary stats, accuracy percentage
4. Educational View → Pattern analysis and visualization

**PatternTracker Algorithm (Current Implementation):**
```
Algorithm: N-gram pattern matching (max n=4)

Data Structures:
- history: Array<'A' | 'B'> - sequence of all moves
- patterns: Map<string, {A: number, B: number}> - sequence counts

addMove(move):
  1. For each n from 1 to maxN:
     - Extract last n moves from history as sequence
     - Increment patterns[sequence][move]
  2. Append move to history
  3. Trim history to last 200 moves

getPrediction():
  1. Try longest sequences first (n=4 down to n=1)
  2. For each n:
     - Get last n moves from history
     - Lookup pattern counts
     - If total observations >= 2:
       - Return most frequent next move
       - Calculate confidence = max_count / total
  3. Fallback: random guess with 50% confidence

Timing: Prediction generated BEFORE user move, updated AFTER user move
```

**MindReaderGame Class Structure:**
```typescript
class MindReaderGame {
  tracker: PatternTracker
  totalMoves: number
  correctPredictions: number
  currentStreak: number
  longestStreak: number
  results: Array<{choice: string, prediction: string, correct: boolean}>
  currentPrediction: {move: string, confidence: number, reasoning: string}
  gameActive: boolean
  timeRemaining: number
  targetMoves: number = 60

  // Methods
  startGame()
  play(choice)
  render(lastChoice, lastPrediction, wasCorrect)
  endGame()
  restart()
  showEducation()
}
```

**Data Available for Leaderboards:**
- `totalMoves` - Number of moves completed (may be < 60 if time runs out)
- `correctPredictions` - Number of correct AI predictions
- `results` - Full move-by-move history with choices and outcomes
- `longestStreak` - Best consecutive correct predictions
- `accuracy` - correctPredictions / totalMoves (percentage)

**Critical Patterns to Preserve:**
1. Global `game` instance for onclick handlers in HTML
2. Prediction timing: generate prediction, wait for user input, check correctness, update patterns
3. Modal state management via CSS class toggles
4. Educational view with pattern visualization (data must be preserved for post-game analysis)
5. 30 second timer with 0.1s granularity
6. 60 move target with early completion on time expiration

## API Design

### Authentication Endpoints

#### POST /auth/twitter
**Purpose:** Initiate Twitter OAuth 2.0 flow

**Request:**
```typescript
POST /auth/twitter
Content-Type: application/json

{} // No body required
```

**Response:**
```typescript
{
  authUrl: string // Twitter authorization URL with state and PKCE challenge
}
```

**Implementation Flow:**
1. Generate random state token (CSRF protection)
2. Generate PKCE code verifier and challenge
3. Store state and verifier in session
4. Construct Twitter OAuth URL with parameters:
   - client_id (from env)
   - redirect_uri (callback URL)
   - scope: "tweet.read users.read"
   - state
   - code_challenge
   - code_challenge_method: "S256"
5. Return URL to client for redirect

#### GET /auth/twitter/callback
**Purpose:** Handle OAuth callback from Twitter

**Query Parameters:**
```typescript
{
  code: string      // Authorization code
  state: string     // State token for CSRF validation
}
```

**Implementation Flow:**
1. Validate state matches session state
2. Exchange authorization code for access token using PKCE verifier
3. Fetch user profile from Twitter API
4. Create or update user in database
5. Generate JWT session token
6. Set httpOnly cookie with JWT
7. Redirect to app homepage

**Response:**
```
HTTP 302 Redirect to /
Set-Cookie: session=<jwt_token>; HttpOnly; Secure; SameSite=Strict
```

#### POST /auth/logout
**Purpose:** Clear user session

**Request:**
```typescript
POST /auth/logout
Cookie: session=<jwt_token>
```

**Response:**
```typescript
{
  success: boolean
}
```

**Implementation:**
1. Clear session cookie
2. Optionally blacklist JWT token

#### GET /auth/me
**Purpose:** Get current authenticated user

**Request:**
```typescript
GET /auth/me
Cookie: session=<jwt_token>
```

**Response:**
```typescript
{
  user: {
    id: string
    twitterId: string
    username: string
    displayName: string
    avatarUrl: string
    createdAt: string
  }
} | { user: null }
```

### Strategy Endpoints

#### GET /api/strategies
**Purpose:** List all available AI strategies

**Request:**
```typescript
GET /api/strategies
Cookie: session=<jwt_token>
```

**Response:**
```typescript
{
  strategies: Array<{
    id: string
    name: string
    description: string
    difficulty: 'easy' | 'medium' | 'hard' | 'expert'
    creatorId: string
    creatorUsername: string
    totalGames: number
    avgAccuracy: number
    createdAt: string
  }>
}
```

### Game Endpoints

#### POST /api/games
**Purpose:** Submit completed game result

**Request:**
```typescript
POST /api/games
Cookie: session=<jwt_token>
Content-Type: application/json

{
  strategyId: string
  totalMoves: number
  correctPredictions: number
  accuracy: number           // correctPredictions / totalMoves
  longestStreak: number
  timeSpent: number          // Seconds
  results: Array<{           // Move-by-move history
    move: number             // Move index (1-60)
    choice: 'A' | 'B'
    prediction: 'A' | 'B'
    correct: boolean
    confidence: number       // 0-1
  }>
}
```

**Response:**
```typescript
{
  gameId: string
  playerRank: number         // Player's new rank for this algorithm
  totalPlayers: number       // Total players for this algorithm
}
```

**Implementation Flow:**
1. Validate user authentication
2. Validate strategy exists
3. Insert game record
4. Insert game_results records (bulk insert)
5. Calculate player's new rank for this strategy
6. Return confirmation with rank

**Validation:**
- totalMoves: 1-60
- correctPredictions: 0-totalMoves
- accuracy: correctPredictions / totalMoves (with tolerance)
- timeSpent: 0-30 seconds (with tolerance)
- results.length === totalMoves

### Leaderboard Endpoints

#### GET /api/leaderboards/players
**Purpose:** Get player leaderboard

**Query Parameters:**
```typescript
{
  strategyId?: string        // Filter by strategy (optional)
  timeRange?: 'all' | '7d' | '30d'  // Default: 'all'
  sortBy?: 'accuracy' | 'games' | 'streak'  // Default: 'accuracy'
  page?: number              // Default: 1
  limit?: number             // Default: 50, max: 100
}
```

**Response:**
```typescript
{
  leaderboard: Array<{
    rank: number
    userId: string
    username: string
    displayName: string
    avatarUrl: string
    totalGames: number
    avgAccuracy: number      // Average accuracy across all games
    bestAccuracy: number     // Best single game accuracy
    longestStreak: number    // Best streak across all games
    lastPlayedAt: string
  }>,
  pagination: {
    page: number
    limit: number
    totalPages: number
    totalEntries: number
  },
  currentUser?: {            // Current user's rank (if authenticated)
    rank: number
    entry: { /* same fields as leaderboard entry */ }
  }
}
```

**Implementation Approach:**
```sql
-- High-level aggregation query
SELECT
  u.id, u.username, u.display_name, u.avatar_url,
  COUNT(g.id) as total_games,
  AVG(g.accuracy) as avg_accuracy,
  MAX(g.accuracy) as best_accuracy,
  MAX(g.longest_streak) as longest_streak,
  MAX(g.created_at) as last_played_at,
  ROW_NUMBER() OVER (ORDER BY AVG(g.accuracy) DESC, COUNT(g.id) DESC) as rank
FROM users u
JOIN games g ON g.user_id = u.id
WHERE
  (strategyId IS NULL OR g.strategy_id = strategyId)
  AND (timeRange filter logic)
GROUP BY u.id
ORDER BY avg_accuracy DESC, total_games DESC
LIMIT limit OFFSET (page - 1) * limit
```

#### GET /api/leaderboards/creators
**Purpose:** Get creator leaderboard (algorithm performance)

**Query Parameters:**
```typescript
{
  timeRange?: 'all' | '7d' | '30d'  // Default: 'all'
  sortBy?: 'accuracy' | 'games' | 'winrate'  // Default: 'accuracy'
  page?: number              // Default: 1
  limit?: number             // Default: 50
}
```

**Response:**
```typescript
{
  leaderboard: Array<{
    rank: number
    strategyId: string
    strategyName: string
    creatorId: string
    creatorUsername: string
    totalGames: number
    avgAccuracy: number      // Average accuracy across all games with this strategy
    winRate: number          // Percentage of games with >50% accuracy
    bestGameAccuracy: number
    createdAt: string
  }>,
  pagination: {
    page: number
    limit: number
    totalPages: number
    totalEntries: number
  }
}
```

**Implementation Approach:**
```sql
-- Aggregate by strategy
SELECT
  s.id, s.name, s.creator_id, u.username as creator_username,
  COUNT(g.id) as total_games,
  AVG(g.accuracy) as avg_accuracy,
  SUM(CASE WHEN g.accuracy > 0.5 THEN 1 ELSE 0 END) / COUNT(g.id) as win_rate,
  MAX(g.accuracy) as best_game_accuracy,
  s.created_at,
  ROW_NUMBER() OVER (ORDER BY AVG(g.accuracy) DESC) as rank
FROM strategies s
JOIN users u ON u.id = s.creator_id
LEFT JOIN games g ON g.strategy_id = s.id
WHERE (timeRange filter logic)
GROUP BY s.id, u.username
ORDER BY avg_accuracy DESC
LIMIT limit OFFSET (page - 1) * limit
```

#### GET /api/leaderboards/me
**Purpose:** Get current user's statistics

**Request:**
```typescript
GET /api/leaderboards/me
Cookie: session=<jwt_token>
```

**Response:**
```typescript
{
  stats: {
    totalGames: number
    avgAccuracy: number
    bestAccuracy: number
    longestStreak: number
    strategiesPlayed: Array<{
      strategyId: string
      strategyName: string
      games: number
      avgAccuracy: number
    }>
  },
  ranks: Array<{
    strategyId: string
    strategyName: string
    rank: number
    totalPlayers: number
  }>
}
```

### Data Structures

#### Database Schema

**users table:**
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  twitter_id VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(255) NOT NULL,
  display_name VARCHAR(255),
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_users_twitter_id ON users(twitter_id);
CREATE INDEX idx_users_username ON users(username);
```

**strategies table:**
```sql
CREATE TABLE strategies (
  id VARCHAR(50) PRIMARY KEY,  -- e.g., 'ngram-4', 'markov-chain'
  name VARCHAR(255) NOT NULL,
  description TEXT,
  difficulty VARCHAR(20) CHECK (difficulty IN ('easy', 'medium', 'hard', 'expert')),
  creator_id UUID REFERENCES users(id),
  implementation_class VARCHAR(255) NOT NULL,  -- Class name for factory
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_strategies_creator ON strategies(creator_id);
```

**games table:**
```sql
CREATE TABLE games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  strategy_id VARCHAR(50) NOT NULL REFERENCES strategies(id),
  total_moves INTEGER NOT NULL CHECK (total_moves BETWEEN 1 AND 60),
  correct_predictions INTEGER NOT NULL CHECK (correct_predictions >= 0),
  accuracy DECIMAL(5, 4) NOT NULL CHECK (accuracy BETWEEN 0 AND 1),
  longest_streak INTEGER NOT NULL DEFAULT 0,
  time_spent DECIMAL(5, 2) NOT NULL CHECK (time_spent >= 0),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_games_user_id ON games(user_id);
CREATE INDEX idx_games_strategy_id ON games(strategy_id);
CREATE INDEX idx_games_accuracy ON games(accuracy DESC);
CREATE INDEX idx_games_created_at ON games(created_at DESC);
CREATE INDEX idx_games_composite ON games(strategy_id, accuracy DESC, created_at DESC);
```

**game_results table:**
```sql
CREATE TABLE game_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  move_number INTEGER NOT NULL CHECK (move_number BETWEEN 1 AND 60),
  choice CHAR(1) NOT NULL CHECK (choice IN ('A', 'B')),
  prediction CHAR(1) NOT NULL CHECK (prediction IN ('A', 'B')),
  correct BOOLEAN NOT NULL,
  confidence DECIMAL(5, 4) NOT NULL CHECK (confidence BETWEEN 0 AND 1),
  UNIQUE(game_id, move_number)
);

CREATE INDEX idx_game_results_game_id ON game_results(game_id);
```

#### Strategy Interface

**Base Strategy Class:**
```typescript
// File: strategies/Strategy.js

abstract class Strategy {
  /**
   * Add a move to the pattern history
   * @param move - 'A' or 'B'
   */
  abstract addMove(move: 'A' | 'B'): void;

  /**
   * Get next prediction before user makes a move
   * @returns Prediction object with move, confidence, and reasoning
   */
  abstract getPrediction(): {
    move: 'A' | 'B';
    confidence: number;  // 0 to 1
    reasoning: string;   // Human-readable explanation
  };

  /**
   * Clear all history and reset to initial state
   */
  abstract clear(): void;

  /**
   * Get metadata about this strategy
   */
  abstract getMetadata(): {
    id: string;
    name: string;
    description: string;
    difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  };
}

export default Strategy;
```

**Concrete Strategy Implementation Example:**
```typescript
// File: strategies/NgramStrategy.js

import Strategy from './Strategy.js';

class NgramStrategy extends Strategy {
  constructor(maxN = 4) {
    super();
    this.maxN = maxN;
    this.history = [];
    this.patterns = new Map();
  }

  addMove(move) {
    // Update pattern counts before adding move
    for (let n = 1; n <= this.maxN; n++) {
      if (this.history.length >= n) {
        const seq = this.history.slice(-n).join('');
        if (!this.patterns.has(seq)) {
          this.patterns.set(seq, { A: 0, B: 0 });
        }
        this.patterns.get(seq)[move]++;
      }
    }

    this.history.push(move);

    // Cap history at 200 to bound memory
    if (this.history.length > 200) {
      this.history = this.history.slice(-200);
    }
  }

  getPrediction() {
    // Try longest sequence first, fall back to shorter
    for (let n = this.maxN; n >= 1; n--) {
      if (this.history.length < n) continue;

      const seq = this.history.slice(-n).join('');
      const counts = this.patterns.get(seq);

      if (!counts) continue;

      const total = counts.A + counts.B;
      if (total < 2) continue; // Need minimum observations

      const bestMove = counts.A >= counts.B ? 'A' : 'B';
      const bestCount = Math.max(counts.A, counts.B);
      const confidence = bestCount / total;

      return {
        move: bestMove,
        confidence,
        reasoning: `${n}-gram "${seq}" → ${bestMove} (${bestCount}/${total})`
      };
    }

    // Cold start: random guess
    const move = Math.random() < 0.5 ? 'A' : 'B';
    return {
      move,
      confidence: 0.5,
      reasoning: 'Random guess (learning...)'
    };
  }

  clear() {
    this.history = [];
    this.patterns.clear();
  }

  getMetadata() {
    return {
      id: 'ngram-4',
      name: '4-gram Pattern Matcher',
      description: 'Learns sequences up to 4 moves long and predicts based on historical patterns.',
      difficulty: 'medium'
    };
  }
}

export default NgramStrategy;
```

**Strategy Registry:**
```typescript
// File: strategies/index.js

import NgramStrategy from './NgramStrategy.js';
import RandomStrategy from './RandomStrategy.js';
import FrequencyStrategy from './FrequencyStrategy.js';
import MarkovStrategy from './MarkovStrategy.js';

/**
 * Strategy Registry
 *
 * To add a new strategy:
 * 1. Create a new file in strategies/ implementing the Strategy interface
 * 2. Import it above
 * 3. Add an entry to the STRATEGIES map below
 * 4. Run database migration to insert strategy metadata
 */

const STRATEGIES = new Map([
  ['ngram-4', NgramStrategy],
  ['random', RandomStrategy],
  ['frequency', FrequencyStrategy],
  ['markov-chain', MarkovStrategy],
]);

/**
 * Factory function to create strategy instances
 */
function createStrategy(strategyId, ...args) {
  const StrategyClass = STRATEGIES.get(strategyId);

  if (!StrategyClass) {
    throw new Error(`Unknown strategy: ${strategyId}`);
  }

  return new StrategyClass(...args);
}

/**
 * Get list of all registered strategies
 */
function listStrategies() {
  return Array.from(STRATEGIES.keys());
}

export { createStrategy, listStrategies, STRATEGIES };
```

### Implementation Approach

**High-Level Algorithm for Game Submission:**

```
Function: submitGame(userId, strategyId, gameData)

  1. Validate inputs:
     - User is authenticated
     - Strategy exists in database
     - Game data is complete and valid

  2. Begin database transaction

  3. Insert game record:
     INSERT INTO games (user_id, strategy_id, total_moves, ...)
     VALUES (userId, strategyId, gameData.totalMoves, ...)
     RETURNING id

  4. Bulk insert game results:
     INSERT INTO game_results (game_id, move_number, choice, ...)
     VALUES
       (gameId, 1, 'A', ...),
       (gameId, 2, 'B', ...),
       ...

  5. Calculate player's rank:
     WITH ranked AS (
       SELECT user_id, accuracy,
              ROW_NUMBER() OVER (ORDER BY accuracy DESC) as rank
       FROM games
       WHERE strategy_id = strategyId
     )
     SELECT rank FROM ranked WHERE user_id = userId

  6. Commit transaction

  7. Return gameId and rank
```

**High-Level Algorithm for Player Leaderboard Query:**

```
Function: getPlayerLeaderboard(filters, pagination)

  1. Build WHERE clause from filters:
     - strategy_id filter (if specified)
     - created_at time range filter

  2. Aggregate games by user:
     SELECT
       u.id, u.username, u.avatar_url,
       COUNT(g.id) as total_games,
       AVG(g.accuracy) as avg_accuracy,
       MAX(g.longest_streak) as longest_streak,
       ROW_NUMBER() OVER (ORDER BY AVG(g.accuracy) DESC) as rank
     FROM users u
     JOIN games g ON g.user_id = u.id
     WHERE <filters>
     GROUP BY u.id

  3. Apply pagination:
     LIMIT pagination.limit
     OFFSET (pagination.page - 1) * pagination.limit

  4. If current user authenticated:
     - Run same query to find their rank
     - Include in response

  5. Return leaderboard entries with pagination metadata
```

**Key Implementation Considerations:**

1. **OAuth State Management:**
   - Store state and PKCE verifier in server session (memory or Redis)
   - Validate state on callback to prevent CSRF
   - Handle token refresh if Twitter access tokens expire

2. **JWT Token Strategy:**
   - Payload: { userId, twitterId, username, issued_at, expires_at }
   - Secret: Strong random key stored in environment variable
   - Expiration: 30 days (refresh on activity)
   - httpOnly cookie to prevent XSS

3. **Database Performance:**
   - Composite index on (strategy_id, accuracy DESC, created_at DESC) for filtered leaderboards
   - Materialized view for creator leaderboard (refresh periodically)
   - Connection pooling with pg.Pool (max 20 connections)
   - Prepared statements for repeated queries

4. **Strategy Loading:**
   - Strategies loaded on server startup
   - Factory pattern creates new instance per game
   - Strategy metadata cached in memory
   - Database stores strategy reference, not instance

5. **Error Handling:**
   - OAuth errors: Display user-friendly message, log details
   - Database errors: Rollback transaction, return 500
   - Validation errors: Return 400 with specific error message
   - Strategy not found: Return 404

6. **Security Considerations:**
   - CORS: Restrict to app domain only
   - Rate limiting: 100 requests/minute per IP (future)
   - Input validation: Joi or Zod schemas
   - SQL injection: Use parameterized queries only
   - XSS: Sanitize user inputs (username, display name)

## Implementation Steps

### Step 1: Database Setup and Migrations

**Goal:** Set up PostgreSQL database with complete schema

**Tasks:**
1. Install database dependencies: `pg`, `pg-pool`, `dotenv`
2. Create database connection module (db/connection.js)
3. Create migration system (db/migrations/ directory)
4. Write initial migration: create users, strategies, games, game_results tables
5. Write seed migration: insert default strategies (ngram-4, random, frequency)
6. Create migration runner script (npm run migrate)
7. Test migrations locally with PostgreSQL

**Files to Create:**
- `db/connection.js` - Database connection pool
- `db/migrations/001_initial_schema.sql` - Table definitions
- `db/migrations/002_seed_strategies.sql` - Default strategies
- `db/migrate.js` - Migration runner
- `.env.example` - Environment variable template

**Files to Modify:**
- `package.json` - Add database dependencies, migration script

**Success Criteria:**
- Can run migrations successfully
- Tables created with correct schema
- Indexes applied
- Seed data inserted

### Step 2: Backend API Foundation

**Goal:** Expand server.js into full Express API with middleware

**Tasks:**
1. Restructure server.js into proper Express app with routes
2. Install dependencies: `express`, `cookie-parser`, `cors`, `body-parser`, `helmet`
3. Create middleware for authentication (verify JWT)
4. Create error handling middleware
5. Create route handlers structure (routes/ directory)
6. Set up logging (morgan or winston)
7. Configure CORS for production

**Files to Create:**
- `server/app.js` - Express app configuration
- `server/middleware/auth.js` - JWT verification middleware
- `server/middleware/errorHandler.js` - Centralized error handling
- `server/routes/auth.js` - Auth route stubs
- `server/routes/api.js` - API route stubs
- `server/utils/jwt.js` - JWT sign/verify utilities

**Files to Modify:**
- `server.js` - Import and start app from server/app.js
- `package.json` - Add Express middleware dependencies

**Success Criteria:**
- Server starts without errors
- Protected routes return 401 without token
- Error handling catches and formats errors
- Logging shows all requests

### Step 3: Twitter OAuth Implementation

**Goal:** Complete Twitter OAuth 2.0 authentication flow

**Tasks:**
1. Register Twitter OAuth app, get client ID and secret
2. Install dependencies: `axios` for Twitter API calls
3. Implement POST /auth/twitter endpoint (generate auth URL)
4. Implement GET /auth/twitter/callback endpoint (exchange code for token)
5. Implement Twitter API profile fetch
6. Implement user upsert logic (create or update user in database)
7. Implement JWT generation and cookie setting
8. Implement POST /auth/logout endpoint
9. Implement GET /auth/me endpoint
10. Test full OAuth flow with Twitter

**Files to Create:**
- `server/services/twitter.js` - Twitter API client
- `server/services/user.js` - User database operations
- `server/utils/pkce.js` - PKCE challenge generation

**Files to Modify:**
- `server/routes/auth.js` - Implement auth endpoints
- `.env.example` - Add Twitter OAuth credentials

**Environment Variables:**
- `TWITTER_CLIENT_ID`
- `TWITTER_CLIENT_SECRET`
- `TWITTER_CALLBACK_URL`
- `JWT_SECRET`
- `COOKIE_SECRET`

**Success Criteria:**
- OAuth flow completes successfully
- User created/updated in database
- JWT token set in cookie
- /auth/me returns user profile
- Logout clears session

### Step 4: Strategy System Refactoring

**Goal:** Refactor PatternTracker into modular strategy architecture

**Tasks:**
1. Create strategies/ directory structure
2. Define abstract Strategy base class
3. Extract PatternTracker into NgramStrategy
4. Implement additional example strategies:
   - RandomStrategy (baseline)
   - FrequencyStrategy (simple frequency counter)
   - MarkovStrategy (first-order Markov chain)
5. Create strategy registry (strategies/index.js)
6. Create strategy factory function
7. Write strategy creation guide for contributors
8. Test each strategy independently

**Files to Create:**
- `strategies/Strategy.js` - Base class interface
- `strategies/NgramStrategy.js` - Refactored PatternTracker
- `strategies/RandomStrategy.js` - Random baseline
- `strategies/FrequencyStrategy.js` - Simple frequency counter
- `strategies/MarkovStrategy.js` - Markov chain predictor
- `strategies/index.js` - Registry and factory
- `docs/STRATEGY_GUIDE.md` - Contributor documentation

**Files to Modify:**
- None yet (frontend integration comes later)

**Success Criteria:**
- All strategies implement Strategy interface
- Factory creates instances correctly
- Each strategy can play a full game
- Strategies produce predictions with confidence scores

### Step 5: Game Submission Endpoint

**Goal:** Implement POST /api/games for persisting game results

**Tasks:**
1. Create games service module (server/services/games.js)
2. Implement game validation logic
3. Implement game insert with transaction
4. Implement bulk game_results insert
5. Implement rank calculation after game submission
6. Create POST /api/games route handler
7. Test endpoint with mock data

**Files to Create:**
- `server/services/games.js` - Game database operations
- `server/validators/gameValidator.js` - Input validation schemas

**Files to Modify:**
- `server/routes/api.js` - Add POST /api/games route

**Request Validation:**
- strategyId exists in database
- totalMoves between 1 and 60
- correctPredictions between 0 and totalMoves
- accuracy matches calculated value (tolerance 0.01)
- results array length equals totalMoves
- Each result has valid move number, choice, prediction, correct, confidence

**Success Criteria:**
- Valid game submissions succeed
- Game and game_results records inserted
- Player rank calculated and returned
- Invalid submissions return 400 with error details
- Database transaction rolls back on error

### Step 6: Strategy Listing Endpoint

**Goal:** Implement GET /api/strategies for frontend strategy selection

**Tasks:**
1. Create strategies service module (server/services/strategies.js)
2. Implement query to fetch strategies with metadata
3. Calculate aggregate stats (total games, avg accuracy) per strategy
4. Create GET /api/strategies route handler
5. Test endpoint returns all strategies

**Files to Create:**
- `server/services/strategies.js` - Strategy database operations

**Files to Modify:**
- `server/routes/api.js` - Add GET /api/strategies route

**Success Criteria:**
- Endpoint returns all registered strategies
- Each strategy includes metadata and aggregate stats
- Response format matches API design specification
- Strategies without games show 0 for stats

### Step 7: Player Leaderboard Endpoint

**Goal:** Implement GET /api/leaderboards/players with filtering and pagination

**Tasks:**
1. Create leaderboards service module (server/services/leaderboards.js)
2. Implement player leaderboard aggregation query
3. Implement filtering by strategy, time range
4. Implement sorting by accuracy, games, streak
5. Implement pagination logic
6. Implement current user rank lookup
7. Create GET /api/leaderboards/players route handler
8. Test with various filter combinations

**Files to Create:**
- `server/services/leaderboards.js` - Leaderboard queries

**Files to Modify:**
- `server/routes/api.js` - Add GET /api/leaderboards/players route

**Query Optimization:**
- Use window function ROW_NUMBER() for ranking
- Apply filters before aggregation
- Use LIMIT/OFFSET for pagination
- Separate query for current user rank (avoid full table scan)

**Success Criteria:**
- Leaderboard returns top players by accuracy
- Filters work correctly (strategy, time range)
- Pagination works correctly
- Current user rank included when authenticated
- Performance acceptable with 10,000+ games

### Step 8: Creator Leaderboard Endpoint

**Goal:** Implement GET /api/leaderboards/creators for algorithm rankings

**Tasks:**
1. Implement creator leaderboard aggregation query
2. Implement filtering by time range
3. Implement sorting by avg accuracy, games, win rate
4. Implement pagination logic
5. Create GET /api/leaderboards/creators route handler
6. Test with various strategies

**Files to Modify:**
- `server/services/leaderboards.js` - Add creator leaderboard query
- `server/routes/api.js` - Add GET /api/leaderboards/creators route

**Success Criteria:**
- Leaderboard returns strategies ranked by performance
- Win rate calculated correctly (>50% accuracy)
- Time range filters work
- Pagination works correctly

### Step 9: User Stats Endpoint

**Goal:** Implement GET /api/leaderboards/me for personal statistics

**Tasks:**
1. Implement user stats aggregation query
2. Implement per-strategy breakdown
3. Implement rank lookup for each strategy played
4. Create GET /api/leaderboards/me route handler
5. Test with user having multiple games

**Files to Modify:**
- `server/services/leaderboards.js` - Add user stats query
- `server/routes/api.js` - Add GET /api/leaderboards/me route

**Success Criteria:**
- Returns user's overall statistics
- Includes per-strategy breakdown
- Includes ranks for each strategy
- Requires authentication

### Step 10: Frontend Authentication UI

**Goal:** Add login modal and user profile UI

**Tasks:**
1. Create login modal HTML/CSS (reuse existing modal styles)
2. Add Twitter OAuth button with onclick handler
3. Implement OAuth flow client-side (redirect to auth URL)
4. Add user profile header (avatar, username, logout button)
5. Add logout functionality
6. Show/hide UI elements based on auth state
7. Persist auth state check on page load

**Files to Modify:**
- `index.html` - Add login modal, profile header UI

**New Functions:**
```javascript
async function checkAuth()
async function handleLogin()
async function handleLogout()
function showLoginModal()
function hideLoginModal()
function updateUIForAuth(user)
```

**UI Flow:**
1. Page loads → check /auth/me
2. If authenticated → show profile header, hide login button
3. If not authenticated → show login button, hide protected features
4. Click login → call /auth/twitter → redirect to Twitter
5. Return from Twitter → callback → redirect to app → checkAuth
6. Click logout → call /auth/logout → updateUIForAuth(null)

**Success Criteria:**
- Login modal displays correctly
- OAuth flow completes successfully
- User profile displays after login
- Logout clears session and updates UI
- Auth state persists across page refreshes

### Step 11: Frontend Strategy Selection UI

**Goal:** Add strategy selection before game starts

**Tasks:**
1. Fetch strategies from GET /api/strategies on page load
2. Add strategy selection dropdown to setup modal
3. Store selected strategy in game instance
4. Update game initialization to use selected strategy on backend
5. Display selected strategy name during game

**Files to Modify:**
- `index.html` - Add strategy dropdown to setup modal

**New/Modified Functions:**
```javascript
async function loadStrategies()
function populateStrategyDropdown(strategies)
function MindReaderGame(strategyId) // Add parameter
async function endGame() // Submit game to backend
```

**UI Flow:**
1. Setup modal opens → populate strategy dropdown
2. User selects strategy → store in game.strategyId
3. Game plays → use frontend strategy logic (temporary)
4. Game ends → submit to POST /api/games with strategyId

**Note:** Frontend still uses client-side prediction logic during gameplay for responsiveness. Backend strategy is for record-keeping and leaderboard purposes.

**Success Criteria:**
- Strategy dropdown populates with all strategies
- Selected strategy stored correctly
- Game submission includes correct strategyId
- Strategy name displayed in game UI

### Step 12: Frontend Leaderboard UI

**Goal:** Add leaderboard modal with player and creator tabs

**Tasks:**
1. Create leaderboard modal HTML/CSS
2. Add tabs for Players and Creators
3. Add filter controls (strategy, time range, sort)
4. Implement player leaderboard fetch and render
5. Implement creator leaderboard fetch and render
6. Add pagination controls
7. Highlight current user in player leaderboard
8. Add "View Leaderboard" button to game over modal

**Files to Modify:**
- `index.html` - Add leaderboard modal UI

**New Functions:**
```javascript
async function showLeaderboard(tab = 'players')
async function fetchPlayerLeaderboard(filters, page)
async function fetchCreatorLeaderboard(filters, page)
function renderPlayerLeaderboard(data)
function renderCreatorLeaderboard(data)
function handleLeaderboardFilters()
function handleLeaderboardPagination(page)
```

**UI Elements:**
- Modal with tabs (Players | Creators)
- Filter bar: strategy dropdown, time range dropdown, sort dropdown
- Leaderboard table: rank, username/algorithm, stats
- Pagination: Previous | Page 1 of X | Next
- Current user highlight (different background color)

**Success Criteria:**
- Leaderboard modal displays correctly
- Both tabs (players/creators) load data
- Filters update leaderboard correctly
- Pagination works
- Current user highlighted in player leaderboard
- Empty state shows when no data

### Step 13: Backend Strategy Integration

**Goal:** Move strategy execution to backend for consistency

**Note:** This is optional - can keep frontend prediction for responsiveness and only use backend for validation/record-keeping.

**Decision:** Keep frontend prediction during gameplay for zero latency. Backend strategy used only for:
1. Validation (ensure submitted game results are plausible)
2. Leaderboard calculation (standardized execution environment)
3. Algorithm creator testing (run backend strategy to verify behavior)

**Tasks:**
1. Create strategy validation endpoint: POST /api/strategies/validate
2. Run backend strategy on submitted game history
3. Compare backend predictions vs submitted predictions
4. Flag suspicious results (too many correct predictions for strategy)
5. Add validation to game submission endpoint

**Files to Create:**
- `server/services/strategyValidator.js` - Validation logic

**Files to Modify:**
- `server/routes/api.js` - Add POST /api/strategies/validate
- `server/services/games.js` - Add validation to game submission

**Validation Logic:**
```
Function: validateGameResults(strategyId, results)

  1. Create strategy instance
  2. Replay game move-by-move
  3. For each move:
     - Get backend prediction
     - Compare to submitted prediction
     - Track discrepancies
  4. Calculate expected accuracy range
  5. If submitted accuracy >> expected accuracy:
     - Flag as suspicious
     - Log for review
     - Optionally reject submission
  6. Return validation result
```

**Success Criteria:**
- Validation catches obviously fake results
- Legitimate games pass validation
- Validation adds <100ms latency to submission

### Step 14: Railway Deployment Configuration

**Goal:** Configure project for Railway deployment with PostgreSQL

**Tasks:**
1. Add Railway PostgreSQL service to project
2. Configure environment variables in Railway dashboard
3. Create railway.json or use Procfile
4. Add migration runner to deployment process
5. Test deployment on Railway staging environment
6. Verify database connection and migrations
7. Test OAuth flow with production callback URL
8. Configure custom domain (if applicable)

**Files to Create:**
- `railway.json` - Railway deployment configuration
- OR `Procfile` - Alternative deployment configuration
- `scripts/deploy.sh` - Post-deployment script (run migrations)

**Files to Modify:**
- `package.json` - Add build and start scripts

**package.json scripts:**
```json
{
  "scripts": {
    "start": "node server.js",
    "migrate": "node db/migrate.js",
    "deploy": "npm run migrate && npm start"
  }
}
```

**Railway Environment Variables:**
- `DATABASE_URL` (auto-provided by Railway PostgreSQL)
- `TWITTER_CLIENT_ID`
- `TWITTER_CLIENT_SECRET`
- `TWITTER_CALLBACK_URL` (production URL)
- `JWT_SECRET` (generate strong secret)
- `NODE_ENV=production`
- `PORT` (auto-provided by Railway)

**Success Criteria:**
- App deploys successfully on Railway
- Database migrations run on deployment
- Can connect to PostgreSQL database
- OAuth flow works with production URL
- All API endpoints accessible

### Step 15: Documentation

**Goal:** Document API, strategy creation, and deployment

**Tasks:**
1. Write API endpoint documentation
2. Write strategy creator guide
3. Write deployment guide
4. Write contributing guide
5. Update README with new features
6. Add inline code comments
7. Create example .env file

**Files to Create:**
- `docs/API.md` - API endpoint documentation
- `docs/STRATEGY_GUIDE.md` - Algorithm creator guide
- `docs/DEPLOYMENT.md` - Deployment instructions
- `CONTRIBUTING.md` - Contribution guidelines

**Files to Modify:**
- `README.md` - Update with new features and setup instructions

**Documentation Sections:**

**API.md:**
- Authentication flow
- Endpoint reference with request/response examples
- Error codes and meanings
- Rate limiting (if implemented)

**STRATEGY_GUIDE.md:**
- Strategy interface specification
- Implementation example
- Testing your strategy locally
- Submitting your strategy (PR process)
- Best practices and tips

**DEPLOYMENT.md:**
- Local development setup
- Environment variable configuration
- Database setup and migrations
- Railway deployment steps
- Troubleshooting common issues

**Success Criteria:**
- Documentation is clear and complete
- New contributors can create strategies from guide
- Deployment can be replicated from docs
- API documentation matches implementation

### Step 16: Testing and Bug Fixes

**Goal:** Test all features end-to-end and fix issues

**Tasks:**
1. Manual testing of OAuth flow (happy path and error cases)
2. Manual testing of game submission
3. Manual testing of leaderboards with filters
4. Manual testing of strategy selection
5. Test edge cases:
   - User denies OAuth access
   - Network errors during API calls
   - Invalid game data submission
   - Empty leaderboards
   - Pagination edge cases (first page, last page)
6. Cross-browser testing (Chrome, Firefox, Safari)
7. Mobile responsive testing
8. Performance testing with large datasets
9. Fix identified bugs
10. Code review and refactoring

**Test Scenarios:**

**Auth Testing:**
- [ ] User can log in with Twitter
- [ ] User denies OAuth → error message shown
- [ ] User profile displays after login
- [ ] Logout clears session
- [ ] Session persists across page refreshes
- [ ] Expired tokens handled gracefully

**Game Testing:**
- [ ] Can select strategy before game
- [ ] Game plays correctly with selected strategy
- [ ] Game over triggers after 30 seconds
- [ ] Game over triggers after 60 moves
- [ ] Game submission succeeds with valid data
- [ ] Game submission fails with invalid data
- [ ] Rank calculated and displayed after submission

**Leaderboard Testing:**
- [ ] Player leaderboard loads correctly
- [ ] Creator leaderboard loads correctly
- [ ] Strategy filter works
- [ ] Time range filter works
- [ ] Sorting works (accuracy, games, streak)
- [ ] Pagination works
- [ ] Current user highlighted in leaderboard
- [ ] Empty state displays when no data
- [ ] Leaderboard updates after game submission

**Performance Testing:**
- [ ] Leaderboard query < 1 second with 10,000 games
- [ ] Game submission < 500ms
- [ ] Page load < 2 seconds
- [ ] No memory leaks during extended gameplay

**Success Criteria:**
- All features work as expected
- No critical bugs
- Performance acceptable
- UI responsive on mobile
- Code quality high

### Step 17: Initial Strategies and Seed Data

**Goal:** Create initial strategies and seed database for launch

**Tasks:**
1. Finalize implementation of 4 initial strategies:
   - NgramStrategy (existing 4-gram matcher)
   - RandomStrategy (baseline for comparison)
   - FrequencyStrategy (simple frequency counter)
   - MarkovStrategy (first-order Markov chain)
2. Test each strategy thoroughly
3. Create admin user for strategy creation
4. Seed strategies into database
5. Optionally: Play test games to populate initial leaderboards

**Files to Modify:**
- `db/migrations/002_seed_strategies.sql` - Add all initial strategies

**Seed Data:**
```sql
-- Insert admin user (you)
INSERT INTO users (twitter_id, username, display_name, avatar_url)
VALUES ('ADMIN_TWITTER_ID', 'admin', 'Admin User', 'avatar_url');

-- Insert initial strategies
INSERT INTO strategies (id, name, description, difficulty, creator_id, implementation_class)
VALUES
  ('ngram-4', '4-gram Pattern Matcher', 'Learns sequences up to 4 moves and predicts based on patterns.', 'medium', (SELECT id FROM users WHERE username='admin'), 'NgramStrategy'),
  ('random', 'Random Baseline', 'Makes completely random predictions (50% accuracy baseline).', 'easy', (SELECT id FROM users WHERE username='admin'), 'RandomStrategy'),
  ('frequency', 'Frequency Counter', 'Predicts the button you press more often overall.', 'easy', (SELECT id FROM users WHERE username='admin'), 'FrequencyStrategy'),
  ('markov-chain', 'Markov Chain Predictor', 'Uses first-order Markov chains to predict next move.', 'hard', (SELECT id FROM users WHERE username='admin'), 'MarkovStrategy');
```

**Success Criteria:**
- 4 strategies available in production
- Each strategy tested and working
- Seed data in production database
- Strategies appear in frontend dropdown

## Files to Modify

| File Path | Changes |
|-----------|---------|
| `server.js` | Expand from static server to full Express API with routes, middleware, database connection |
| `index.html` | Add login modal, strategy selection dropdown, leaderboard modal, user profile header, API integration |
| `package.json` | Add dependencies (pg, jsonwebtoken, axios, cookie-parser, etc.), add scripts (migrate, deploy) |
| `.gitignore` | Add .env, node_modules, .DS_Store |

## New Files

| File Path | Purpose |
|-----------|---------|
| `db/connection.js` | PostgreSQL connection pool configuration |
| `db/migrate.js` | Database migration runner |
| `db/migrations/001_initial_schema.sql` | Create tables (users, strategies, games, game_results) |
| `db/migrations/002_seed_strategies.sql` | Insert default strategies |
| `server/app.js` | Express app configuration and middleware setup |
| `server/routes/auth.js` | Authentication endpoints (Twitter OAuth flow) |
| `server/routes/api.js` | API endpoints (strategies, games, leaderboards) |
| `server/middleware/auth.js` | JWT verification middleware |
| `server/middleware/errorHandler.js` | Centralized error handling |
| `server/services/twitter.js` | Twitter API client for OAuth |
| `server/services/user.js` | User database operations (CRUD) |
| `server/services/strategies.js` | Strategy database operations |
| `server/services/games.js` | Game database operations (insert, query) |
| `server/services/leaderboards.js` | Leaderboard queries (player, creator, user stats) |
| `server/validators/gameValidator.js` | Input validation schemas for game submission |
| `server/utils/jwt.js` | JWT sign and verify utilities |
| `server/utils/pkce.js` | PKCE challenge generation for OAuth |
| `strategies/Strategy.js` | Abstract base class for all strategies |
| `strategies/NgramStrategy.js` | Refactored 4-gram pattern matcher |
| `strategies/RandomStrategy.js` | Random baseline strategy |
| `strategies/FrequencyStrategy.js` | Simple frequency counter strategy |
| `strategies/MarkovStrategy.js` | First-order Markov chain strategy |
| `strategies/index.js` | Strategy registry and factory |
| `docs/API.md` | API endpoint documentation |
| `docs/STRATEGY_GUIDE.md` | Guide for algorithm creators |
| `docs/DEPLOYMENT.md` | Deployment instructions for Railway |
| `CONTRIBUTING.md` | Contribution guidelines |
| `.env.example` | Environment variable template |
| `railway.json` | Railway deployment configuration |

## Challenges

| Issue | Mitigation |
|-------|-----------|
| **Twitter OAuth Complexity** | Use well-tested OAuth libraries (passport.js or manual with axios), test thoroughly in development, handle all error cases (denied access, network errors, token expiration), provide clear error messages to users |
| **Database Performance with Large Leaderboards** | Use composite indexes on frequently queried columns (strategy_id, accuracy, created_at), use window functions for ranking instead of subqueries, implement pagination, consider materialized views for creator leaderboard if needed, use connection pooling |
| **Maintaining Existing Game Experience** | Preserve all existing game logic, keep frontend prediction for zero latency, avoid breaking changes to UI/UX flow, test thoroughly after each change, maintain educational view with all visualizations |
| **Strategy Abstraction Correctness** | Carefully extract PatternTracker logic without changing behavior, write unit tests for each strategy, verify predictions match between old and new implementations, test with real gameplay |
| **Frontend/Backend State Synchronization** | Keep game logic stateless on frontend, only persist final results to backend, validate game results server-side to prevent cheating, handle network errors gracefully (retry logic, user feedback) |
| **Session Management Across Requests** | Use secure httpOnly cookies with JWT tokens, implement token refresh mechanism for long sessions, handle expired tokens with re-authentication flow, store minimal data in JWT payload |
| **Railway Deployment Configuration** | Test migrations thoroughly before deployment, use environment variables for all secrets, implement health check endpoint for Railway monitoring, handle database connection errors gracefully, use Railway PostgreSQL addon for automatic provisioning |
| **Algorithm Creator Onboarding** | Write clear documentation with examples, provide strategy template, make registry system simple (edit single file), validate strategy implementations before accepting PRs, provide local testing instructions |
| **Leaderboard Gaming/Cheating** | Validate game results server-side (replay with backend strategy to verify plausibility), flag suspicious results (accuracy too high for strategy), implement rate limiting to prevent spam submissions, review flagged submissions manually |
| **Mobile Responsiveness** | Test on multiple screen sizes, ensure modals are mobile-friendly, make leaderboard tables scrollable on small screens, ensure touch interactions work for all buttons |

## Testing Strategy

### Unit Tests

**Not included in scope but recommended for production:**
- Strategy implementations (each strategy's prediction logic)
- JWT utilities (sign, verify, expiration handling)
- PKCE generation (challenge correctness)
- Validation functions (game data validation)
- Database query functions (mock database responses)

**Testing Framework:** Jest or Mocha with Chai

### Integration Tests

**Test Auth Flow:**
```javascript
// Test: Full OAuth flow
1. Request /auth/twitter → get auth URL
2. Mock Twitter callback with code
3. Verify user created in database
4. Verify JWT token set in cookie
5. Request /auth/me → verify user profile returned
6. Request /auth/logout → verify session cleared
```

**Test Game Submission:**
```javascript
// Test: Submit valid game
1. Authenticate user
2. Submit game data to POST /api/games
3. Verify game record created in database
4. Verify game_results records created
5. Verify rank returned in response

// Test: Submit invalid game
1. Authenticate user
2. Submit invalid game data (e.g., accuracy doesn't match)
3. Verify 400 error returned
4. Verify no database records created
```

**Test Leaderboards:**
```javascript
// Test: Player leaderboard
1. Seed database with test games
2. Request GET /api/leaderboards/players
3. Verify correct ranking by accuracy
4. Test filters (strategy, time range)
5. Test pagination
6. Verify current user rank included

// Test: Creator leaderboard
1. Seed database with test games using different strategies
2. Request GET /api/leaderboards/creators
3. Verify correct ranking by avg accuracy
4. Test time range filters
5. Test pagination
```

### Manual Testing

**Core Workflows:**
1. First-time user flow: login → select strategy → play game → view results → view leaderboard
2. Returning user flow: page load (auto-auth) → play game → submit → check rank
3. Algorithm creator flow: implement new strategy → register in index.js → test locally → submit PR
4. Leaderboard browsing: apply filters → change sort → paginate → view different tabs
5. Mobile experience: login on mobile → play game → view leaderboard

**Edge Cases:**
- OAuth denial or error
- Network timeout during game submission
- Empty leaderboard (no games yet)
- User with 0 games viewing personal stats
- Multiple users submitting games simultaneously
- Very long streak or perfect accuracy game
- Strategy not found error
- Expired JWT token during gameplay

### Performance Testing

**Load Testing Scenarios:**
1. 100 concurrent users submitting games
2. Leaderboard queries with 10,000+ games
3. Strategy listing with 20+ strategies
4. Database connection pool under load
5. JWT verification for 1000 requests/second

**Tools:** Apache Bench (ab), Artillery, or k6

**Acceptance Criteria:**
- Game submission: < 500ms (p95)
- Leaderboard query: < 1s (p95)
- Auth endpoints: < 2s (p95)
- Page load: < 3s (p95)
- No memory leaks over 1 hour of gameplay

## Success Criteria

### Functional Success

**Authentication:**
- [x] Users can log in with Twitter OAuth
- [x] User profile displays after login (username, avatar)
- [x] Logout clears session correctly
- [x] Protected routes require authentication
- [x] OAuth errors handled with user-friendly messages

**Strategy System:**
- [x] At least 4 strategies available at launch
- [x] Strategy selection UI before game starts
- [x] All strategies implement correct interface
- [x] Strategies produce predictions with confidence scores
- [x] Strategy creators can add new strategies by editing single file

**Game Submission:**
- [x] Completed games submitted to backend
- [x] Game results persisted to database
- [x] Player's rank calculated and displayed after submission
- [x] Invalid submissions rejected with error messages

**Leaderboards:**
- [x] Player leaderboard displays top players by accuracy
- [x] Creator leaderboard displays top algorithms by performance
- [x] Filters work (strategy, time range, sort)
- [x] Pagination works correctly
- [x] Current user highlighted in player leaderboard
- [x] Personal stats accessible to logged-in users

**User Experience:**
- [x] Game experience unchanged (60 moves, 30 seconds, prediction timing)
- [x] Educational view still works with pattern visualization
- [x] UI responsive on desktop and mobile
- [x] Loading states for async operations
- [x] Error messages clear and helpful

**Deployment:**
- [x] App deployed on Railway
- [x] Database migrations run on deployment
- [x] Environment variables configured
- [x] OAuth flow works with production URL
- [x] All features working in production

### Non-Functional Success

**Performance:**
- Leaderboard queries complete in < 1 second
- Game submission completes in < 500ms
- Page load time < 3 seconds
- No memory leaks during extended gameplay

**Security:**
- JWT tokens stored in httpOnly cookies (XSS protection)
- All API endpoints use parameterized queries (SQL injection protection)
- CORS restricted to app domain only
- OAuth state validation (CSRF protection)
- Sensitive data (tokens, secrets) in environment variables only

**Code Quality:**
- Clear separation of concerns (routes, services, models)
- Consistent code style
- Meaningful variable and function names
- Comments for complex logic
- No hardcoded credentials or secrets

**Documentation:**
- API endpoints documented with examples
- Strategy creator guide clear and complete
- Deployment instructions accurate
- README updated with new features

**Maintainability:**
- Database schema versioned with migrations
- Environment variables documented in .env.example
- Strategy registry easy to extend
- Code modular and testable

## Risk Assessment

### Technical Risks

**High Risk:**
1. **Twitter OAuth API Changes**
   - Risk: Twitter changes OAuth API, breaking authentication
   - Impact: Users cannot log in, app unusable
   - Mitigation: Monitor Twitter API announcements, implement error handling for API failures, have fallback authentication method in backlog

2. **Database Performance Degradation**
   - Risk: Leaderboard queries slow down with large datasets
   - Impact: Poor user experience, timeout errors
   - Mitigation: Proper indexing, query optimization, pagination, consider materialized views or caching layer if needed

3. **Strategy Correctness Issues**
   - Risk: Bug in strategy refactoring changes prediction behavior
   - Impact: Users notice different game behavior, complaints
   - Mitigation: Careful testing, compare predictions between old and new implementations, monitor accuracy distributions

**Medium Risk:**
4. **JWT Token Security Vulnerabilities**
   - Risk: Token theft or improper validation
   - Impact: Unauthorized access to user accounts
   - Mitigation: Use httpOnly cookies, secure JWT secret, implement token expiration, validate tokens properly

5. **Railway Deployment Failures**
   - Risk: Deployment fails or app crashes in production
   - Impact: Downtime, users cannot access app
   - Mitigation: Test deployment in staging, implement health checks, monitor error logs, have rollback plan

6. **Game Result Validation Bypass**
   - Risk: Users submit fake results to cheat leaderboards
   - Impact: Leaderboard integrity compromised
   - Mitigation: Server-side validation, replay strategy to verify plausibility, flag suspicious results, rate limiting

**Low Risk:**
7. **Algorithm Creator Adoption**
   - Risk: No external contributors create strategies
   - Impact: Limited strategy variety, less engagement
   - Mitigation: Clear documentation, simple contribution process, promote in community, create example strategies

8. **Mobile UI Issues**
   - Risk: UI not fully responsive on mobile devices
   - Impact: Poor mobile experience
   - Mitigation: Test on multiple devices, use responsive CSS, prioritize mobile testing

### Operational Risks

**Medium Risk:**
9. **Database Migration Errors**
   - Risk: Migration fails in production, leaving schema inconsistent
   - Impact: App cannot read/write data correctly
   - Mitigation: Test migrations thoroughly in development, use transactions, keep backups, have rollback migrations ready

10. **Environment Variable Misconfiguration**
    - Risk: Missing or incorrect environment variables in production
    - Impact: App crashes or behaves incorrectly
    - Mitigation: Document all required variables, validate on startup, use .env.example as reference

### Security Risks

**High Risk:**
11. **SQL Injection**
    - Risk: User input not properly sanitized in database queries
    - Impact: Database breach, data theft or corruption
    - Mitigation: Use parameterized queries exclusively, never concatenate user input into SQL, code review all database queries

12. **XSS Attacks**
    - Risk: User-generated content (usernames) not sanitized in UI
    - Impact: Malicious scripts executed in other users' browsers
    - Mitigation: Sanitize all user inputs, use textContent instead of innerHTML for user data, implement CSP headers

**Medium Risk:**
13. **CSRF Attacks**
    - Risk: Malicious sites submit requests on behalf of logged-in users
    - Impact: Unauthorized game submissions or actions
    - Mitigation: OAuth state validation, CORS configuration, consider CSRF tokens for state-changing operations

14. **Rate Limiting Absence**
    - Risk: Users spam API endpoints (game submissions, leaderboard queries)
    - Impact: Database overload, inflated leaderboards
    - Mitigation: Implement rate limiting (future), monitor request patterns, add captcha for suspicious activity

## Implementation Priority

### Phase 1: Foundation (Week 1)
**Goal:** Backend infrastructure and authentication working

**Priority Tasks:**
1. Database setup and migrations (Step 1)
2. Backend API foundation (Step 2)
3. Twitter OAuth implementation (Step 3)
4. Strategy system refactoring (Step 4)

**Deliverable:** Users can log in with Twitter, database persists users

### Phase 2: Core Features (Week 2)
**Goal:** Game submission and strategy selection working

**Priority Tasks:**
5. Game submission endpoint (Step 5)
6. Strategy listing endpoint (Step 6)
7. Frontend authentication UI (Step 10)
8. Frontend strategy selection UI (Step 11)

**Deliverable:** Users can select strategy, play game, submit results

### Phase 3: Leaderboards (Week 3)
**Goal:** Both leaderboards functional

**Priority Tasks:**
9. Player leaderboard endpoint (Step 7)
10. Creator leaderboard endpoint (Step 8)
11. User stats endpoint (Step 9)
12. Frontend leaderboard UI (Step 12)

**Deliverable:** Users can view player and creator leaderboards with filters

### Phase 4: Polish and Deploy (Week 4)
**Goal:** Production-ready application

**Priority Tasks:**
13. Backend strategy integration (Step 13) - optional validation
14. Railway deployment configuration (Step 14)
15. Documentation (Step 15)
16. Testing and bug fixes (Step 16)
17. Initial strategies and seed data (Step 17)

**Deliverable:** Fully functional app deployed on Railway with documentation

## Dependencies Between Tasks

```
Step 1 (Database)
  ├─→ Step 2 (Backend API)
  │     ├─→ Step 3 (OAuth)
  │     │     └─→ Step 10 (Frontend Auth)
  │     ├─→ Step 4 (Strategy System)
  │     │     ├─→ Step 6 (Strategy Listing)
  │     │     │     └─→ Step 11 (Frontend Strategy Selection)
  │     │     └─→ Step 5 (Game Submission)
  │     │           └─→ Step 11 (Frontend Strategy Selection)
  │     └─→ Step 7 (Player Leaderboard)
  │           ├─→ Step 8 (Creator Leaderboard)
  │           │     └─→ Step 12 (Frontend Leaderboard)
  │           └─→ Step 9 (User Stats)
  │                 └─→ Step 12 (Frontend Leaderboard)
  └─→ Step 14 (Railway Deploy)
        └─→ Step 16 (Testing)
              └─→ Step 17 (Seed Data)

Step 15 (Documentation) can be done in parallel throughout

Step 13 (Backend Strategy Integration) is optional and can be done after Phase 3
```

**Critical Path:** 1 → 2 → 3 → 10 → 5 → 11 → 7 → 12 → 14 → 16 → 17

**Parallelizable Tasks:**
- Step 4 (Strategy System) can be done in parallel with Step 3 (OAuth)
- Step 6 (Strategy Listing) can be done in parallel with Step 7 (Player Leaderboard)
- Step 15 (Documentation) can be done throughout all phases

## Conclusion

This implementation plan transforms the mind-reader game from a simple client-side application into a full-stack competitive platform with authentication, persistence, and extensibility. The modular strategy architecture enables community contributions while maintaining code quality and game integrity.

**Key Success Factors:**
1. **Incremental Implementation** - Build and test one feature at a time
2. **Preserve Game Experience** - Don't break what's already working
3. **Simple Contribution Model** - Algorithm creators edit single registry file
4. **Performance Focus** - Optimize leaderboard queries from the start
5. **Security First** - Proper auth, validation, and input sanitization throughout

**Estimated Timeline:** 4 weeks for full implementation (1 senior full-stack developer)

**Technology Stack:**
- **Frontend:** Vanilla JavaScript (no framework change)
- **Backend:** Node.js + Express.js
- **Database:** PostgreSQL (Railway addon)
- **Authentication:** Twitter OAuth 2.0 + JWT
- **Deployment:** Railway
- **Strategy System:** ES6 Classes + Factory Pattern

The plan balances ambition with pragmatism - adding significant features while maintaining the simplicity and charm of the original game. The modular strategy system is the most innovative aspect, enabling community participation without compromising code quality or game fairness.

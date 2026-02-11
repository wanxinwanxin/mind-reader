# MVP Implementation Plan: Twitter Login + Player Leaderboard

**Generated:** 2026-02-10
**Branch:** leaderboard
**Scope:** Minimum viable product - authentication and basic leaderboard only
**Timeline:** 1-2 weeks

## Overview

This MVP focuses on the **essential features only**: Twitter OAuth login and a single player leaderboard. We're explicitly excluding modular strategies, creator leaderboards, and strategy selection to get a working authenticated game with rankings as quickly as possible.

**What we're building:**
1. Twitter OAuth 2.0 authentication
2. User database with Twitter profile data
3. Game results persistence linked to users
4. Single player leaderboard (all games, ranked by accuracy)
5. Basic frontend UI for login and leaderboard display

**What we're NOT building (saved for later):**
- ❌ Modular strategy system (keep current PatternTracker as-is)
- ❌ Strategy selection UI (everyone uses the same 4-gram algorithm)
- ❌ Creator leaderboard (no algorithm comparison)
- ❌ User-contributed strategies

## Simplified Architecture

### Database Schema (PostgreSQL)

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
```

**games table:**
```sql
CREATE TABLE games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  total_moves INTEGER NOT NULL CHECK (total_moves BETWEEN 1 AND 60),
  correct_predictions INTEGER NOT NULL CHECK (correct_predictions >= 0),
  accuracy DECIMAL(5, 4) NOT NULL CHECK (accuracy BETWEEN 0 AND 1),
  longest_streak INTEGER NOT NULL DEFAULT 0,
  time_spent DECIMAL(5, 2) NOT NULL CHECK (time_spent >= 0),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_games_user_id ON games(user_id);
CREATE INDEX idx_games_accuracy ON games(accuracy DESC);
CREATE INDEX idx_games_created_at ON games(created_at DESC);
```

**Notes:**
- No `strategies` table (not needed for MVP)
- No `game_results` table (move-by-move data can be added later)
- Simple schema focused on what's needed for player leaderboard

### API Endpoints

**Authentication:**
- `POST /auth/twitter` - Initiate OAuth flow, return auth URL
- `GET /auth/twitter/callback` - Handle OAuth callback, create session
- `GET /auth/me` - Get current user session
- `POST /auth/logout` - Clear session

**Game Submission:**
- `POST /api/games` - Submit completed game
  ```json
  Request:
  {
    "totalMoves": 60,
    "correctPredictions": 38,
    "accuracy": 0.6333,
    "longestStreak": 7,
    "timeSpent": 29.4
  }

  Response:
  {
    "gameId": "uuid",
    "rank": 42,
    "totalPlayers": 150
  }
  ```

**Leaderboard:**
- `GET /api/leaderboard` - Get top players
  ```json
  Query params:
  - page: number (default: 1)
  - limit: number (default: 50, max: 100)
  - timeRange: 'all' | '7d' | '30d' (default: 'all')

  Response:
  {
    "leaderboard": [
      {
        "rank": 1,
        "userId": "uuid",
        "username": "player123",
        "displayName": "Player Name",
        "avatarUrl": "https://...",
        "totalGames": 25,
        "avgAccuracy": 0.6892,
        "bestAccuracy": 0.7833,
        "longestStreak": 12
      },
      ...
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "totalPages": 3,
      "totalEntries": 150
    },
    "currentUser": {
      "rank": 42,
      "entry": { /* same structure as leaderboard entry */ }
    }
  }
  ```

### Frontend Changes

**New UI Components:**
1. **Login Modal** (shown on first visit if not authenticated)
   - Twitter OAuth button
   - "Why login?" explanation

2. **User Header** (top right corner)
   - Avatar + username
   - Logout button

3. **Leaderboard Modal** (accessible after game or from menu)
   - Table: Rank | Player | Games | Avg Accuracy | Best | Streak
   - Pagination controls
   - Highlight current user row
   - Time range filter (All Time, Last 7 Days, Last 30 Days)

**Modified Flow:**
```
1. Page loads → check authentication
2. If not logged in → show login modal
3. User clicks login → redirect to Twitter OAuth
4. After OAuth → return to game, show user header
5. User plays game normally (unchanged mechanics)
6. Game ends → submit to backend, show rank
7. User clicks "View Leaderboard" → show leaderboard modal
```

**No changes to:**
- Game mechanics (60 moves, 30 seconds, PatternTracker)
- Educational view
- Existing modals (setup, game over)

## Implementation Steps

### Phase 1: Backend Foundation (Days 1-3)

#### Step 1: Database Setup
**Tasks:**
1. Install dependencies: `pg`, `pg-pool`, `dotenv`
2. Create `db/connection.js` with PostgreSQL pool
3. Create migration system (`db/migrate.js`)
4. Write migration `001_create_users_and_games.sql`
5. Test migrations locally with PostgreSQL

**Files to create:**
- `db/connection.js`
- `db/migrate.js`
- `db/migrations/001_create_users_and_games.sql`
- `.env.example`

**Success criteria:**
- Can run migrations successfully
- Tables created with indexes
- Can connect to database from Node

#### Step 2: Express API Structure
**Tasks:**
1. Expand `server.js` with proper Express setup
2. Install middleware: `cookie-parser`, `cors`, `helmet`, `express-session`
3. Create route structure (`server/routes/`)
4. Create authentication middleware (`server/middleware/auth.js`)
5. Create error handler middleware

**Files to create:**
- `server/app.js` - Main Express app
- `server/middleware/auth.js` - JWT verification
- `server/middleware/errorHandler.js`
- `server/routes/auth.js` - Auth routes (stubs)
- `server/routes/api.js` - API routes (stubs)
- `server/utils/jwt.js` - JWT helpers

**Files to modify:**
- `server.js` - Import and start app from `server/app.js`
- `package.json` - Add dependencies

**Success criteria:**
- Server starts without errors
- Protected routes return 401 without auth
- Error handling catches errors

#### Step 3: Twitter OAuth Implementation
**Tasks:**
1. Register app on Twitter Developer Portal
2. Install `axios` for Twitter API calls
3. Implement `POST /auth/twitter` (generate auth URL with PKCE)
4. Implement `GET /auth/twitter/callback` (exchange code, fetch profile)
5. Implement user upsert logic (`server/services/user.js`)
6. Implement JWT generation and cookie setting
7. Implement `GET /auth/me` and `POST /auth/logout`

**Files to create:**
- `server/services/twitter.js` - Twitter API client
- `server/services/user.js` - User DB operations
- `server/utils/pkce.js` - PKCE generation

**Files to modify:**
- `server/routes/auth.js` - Implement endpoints
- `.env.example` - Add Twitter credentials

**Environment variables needed:**
```
TWITTER_CLIENT_ID=
TWITTER_CLIENT_SECRET=
TWITTER_CALLBACK_URL=http://localhost:3000/auth/twitter/callback
JWT_SECRET=
DATABASE_URL=
```

**Success criteria:**
- OAuth flow completes successfully
- User created/updated in database
- JWT set in httpOnly cookie
- `/auth/me` returns user profile
- Logout clears session

### Phase 2: Game Persistence (Days 4-5)

#### Step 4: Game Submission Endpoint
**Tasks:**
1. Create `server/services/games.js` for game DB operations
2. Implement game validation (input schema)
3. Implement `POST /api/games` handler
4. Calculate player rank after submission
5. Test with mock game data

**Files to create:**
- `server/services/games.js`
- `server/validators/gameValidator.js`

**Files to modify:**
- `server/routes/api.js` - Add POST /api/games

**Validation rules:**
- User authenticated
- totalMoves: 1-60
- correctPredictions: 0-totalMoves
- accuracy matches calculated value (±0.01 tolerance)
- timeSpent: 0-35 seconds (with 5s tolerance)

**Success criteria:**
- Valid games inserted successfully
- Rank calculated correctly
- Invalid submissions return 400 with details
- Transaction rolls back on error

#### Step 5: Leaderboard Endpoint
**Tasks:**
1. Create `server/services/leaderboard.js`
2. Implement aggregation query for top players
3. Implement time range filtering (all, 7d, 30d)
4. Implement pagination
5. Implement current user rank lookup
6. Create `GET /api/leaderboard` handler

**Files to create:**
- `server/services/leaderboard.js`

**Files to modify:**
- `server/routes/api.js` - Add GET /api/leaderboard

**Leaderboard query (high-level):**
```sql
SELECT
  u.id, u.username, u.display_name, u.avatar_url,
  COUNT(g.id) as total_games,
  AVG(g.accuracy) as avg_accuracy,
  MAX(g.accuracy) as best_accuracy,
  MAX(g.longest_streak) as longest_streak,
  ROW_NUMBER() OVER (ORDER BY AVG(g.accuracy) DESC) as rank
FROM users u
JOIN games g ON g.user_id = u.id
WHERE
  -- time range filter
  g.created_at >= NOW() - INTERVAL '7 days'  -- if timeRange = '7d'
GROUP BY u.id
ORDER BY avg_accuracy DESC, total_games DESC
LIMIT ? OFFSET ?
```

**Success criteria:**
- Leaderboard returns top players by avg accuracy
- Time range filters work
- Pagination works
- Current user rank included when authenticated
- Query completes in <1 second

### Phase 3: Frontend Integration (Days 6-8)

#### Step 6: Authentication UI
**Tasks:**
1. Create login modal HTML/CSS
2. Add Twitter OAuth button
3. Implement `checkAuth()` function (call `/auth/me` on page load)
4. Implement `handleLogin()` - redirect to Twitter
5. Add user profile header (avatar, username, logout)
6. Implement `handleLogout()`
7. Show/hide UI based on auth state

**Files to modify:**
- `index.html` - Add login modal, user header

**New JavaScript functions:**
```javascript
async function checkAuth()
async function handleLogin()
async function handleLogout()
function updateUIForAuth(user)
```

**UI flow:**
1. Page load → `checkAuth()`
2. If not authenticated → show login modal
3. Click login → redirect to `/auth/twitter`
4. After callback → redirect to `/` → `checkAuth()` → show user header
5. Click logout → call `/auth/logout` → show login modal

**Success criteria:**
- Login modal displays on first visit
- OAuth flow completes successfully
- User header shows after login
- Logout clears session and shows login modal
- Auth state persists across refreshes

#### Step 7: Game Submission Integration
**Tasks:**
1. Modify `MindReaderGame.endGame()` to submit to backend
2. Add loading state during submission
3. Display rank after successful submission
4. Handle submission errors gracefully
5. Add "Submit Score" button to game over modal

**Files to modify:**
- `index.html` - Modify `endGame()`, add submit button

**Modified flow:**
```javascript
async endGame() {
  // Calculate stats (existing logic)
  this.gameActive = false;

  // Show game over modal with stats
  this.showGameOverModal();

  // If authenticated, auto-submit game
  if (currentUser) {
    await this.submitGame();
  }
}

async submitGame() {
  const gameData = {
    totalMoves: this.totalMoves,
    correctPredictions: this.correctPredictions,
    accuracy: this.correctPredictions / this.totalMoves,
    longestStreak: this.longestStreak,
    timeSpent: 30 - this.timeRemaining
  };

  try {
    const response = await fetch('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(gameData)
    });

    const result = await response.json();

    // Show rank in UI
    document.getElementById('player-rank').textContent =
      `Your rank: #${result.rank} out of ${result.totalPlayers}`;
  } catch (error) {
    console.error('Failed to submit game:', error);
    // Show error message but don't block game
  }
}
```

**Success criteria:**
- Games submitted automatically after completion
- Rank displayed in game over modal
- Errors handled gracefully (game continues even if submission fails)
- Loading indicator during submission

#### Step 8: Leaderboard UI
**Tasks:**
1. Create leaderboard modal HTML/CSS
2. Add "View Leaderboard" button to game over modal
3. Implement `fetchLeaderboard(filters, page)` function
4. Implement `renderLeaderboard(data)` function
5. Add time range filter dropdown
6. Add pagination controls
7. Highlight current user row

**Files to modify:**
- `index.html` - Add leaderboard modal

**New JavaScript functions:**
```javascript
async function showLeaderboard()
async function fetchLeaderboard(timeRange = 'all', page = 1)
function renderLeaderboard(data)
function handleLeaderboardFilter(timeRange)
function handleLeaderboardPagination(page)
```

**Leaderboard modal structure:**
```html
<div id="leaderboard-modal" class="modal hidden">
  <div class="modal-content">
    <h2>Leaderboard</h2>

    <div class="filters">
      <select id="time-range-filter">
        <option value="all">All Time</option>
        <option value="7d">Last 7 Days</option>
        <option value="30d">Last 30 Days</option>
      </select>
    </div>

    <table id="leaderboard-table">
      <thead>
        <tr>
          <th>Rank</th>
          <th>Player</th>
          <th>Games</th>
          <th>Avg Accuracy</th>
          <th>Best</th>
          <th>Streak</th>
        </tr>
      </thead>
      <tbody>
        <!-- Populated dynamically -->
      </tbody>
    </table>

    <div class="pagination">
      <button id="prev-page">← Previous</button>
      <span id="page-info">Page 1 of 3</span>
      <button id="next-page">Next →</button>
    </div>

    <button onclick="hideLeaderboard()">Close</button>
  </div>
</div>
```

**Success criteria:**
- Leaderboard modal displays correctly
- Data loads from API
- Time range filter updates leaderboard
- Pagination works
- Current user row highlighted
- Empty state shows when no data

### Phase 4: Deployment (Days 9-10)

#### Step 9: Railway Configuration
**Tasks:**
1. Add Railway PostgreSQL addon to project
2. Set environment variables in Railway dashboard
3. Create `railway.json` or use `Procfile`
4. Add migration runner to start script
5. Test deployment on Railway
6. Update Twitter OAuth callback URL to production domain

**Files to create:**
- `railway.json` (or `Procfile`)

**Files to modify:**
- `package.json` - Update scripts

**package.json scripts:**
```json
{
  "scripts": {
    "start": "node server.js",
    "migrate": "node db/migrate.js",
    "deploy": "npm run migrate && npm start",
    "dev": "nodemon server.js"
  }
}
```

**Railway environment variables:**
```
DATABASE_URL (auto-provided by Railway PostgreSQL)
TWITTER_CLIENT_ID
TWITTER_CLIENT_SECRET
TWITTER_CALLBACK_URL=https://your-app.railway.app/auth/twitter/callback
JWT_SECRET (generate strong random string)
NODE_ENV=production
PORT (auto-provided by Railway)
```

**Success criteria:**
- App deploys successfully to Railway
- Database migrations run on deploy
- Can connect to PostgreSQL
- OAuth flow works with production URL
- All endpoints accessible

#### Step 10: Testing & Bug Fixes
**Tasks:**
1. Manual test complete user flow (login → play → submit → view leaderboard)
2. Test edge cases (OAuth denial, network errors, invalid data)
3. Test on multiple browsers (Chrome, Firefox, Safari)
4. Test on mobile devices
5. Performance test leaderboard with seed data (100+ games)
6. Fix identified bugs
7. Code review and cleanup

**Test scenarios:**
- [ ] User can log in with Twitter
- [ ] OAuth denial shows error message
- [ ] User profile displays after login
- [ ] Logout clears session
- [ ] Game plays normally after login
- [ ] Game submission succeeds
- [ ] Rank displayed after submission
- [ ] Leaderboard loads correctly
- [ ] Time range filter works
- [ ] Pagination works
- [ ] Current user highlighted in leaderboard
- [ ] Mobile responsive
- [ ] No console errors

**Success criteria:**
- All features work end-to-end
- No critical bugs
- UI responsive on mobile
- Performance acceptable

## Files to Create

| File Path | Purpose |
|-----------|---------|
| `db/connection.js` | PostgreSQL connection pool |
| `db/migrate.js` | Migration runner script |
| `db/migrations/001_create_users_and_games.sql` | Database schema |
| `server/app.js` | Express app configuration |
| `server/routes/auth.js` | Authentication endpoints |
| `server/routes/api.js` | Game and leaderboard endpoints |
| `server/middleware/auth.js` | JWT verification middleware |
| `server/middleware/errorHandler.js` | Error handling |
| `server/services/twitter.js` | Twitter OAuth client |
| `server/services/user.js` | User database operations |
| `server/services/games.js` | Game database operations |
| `server/services/leaderboard.js` | Leaderboard queries |
| `server/validators/gameValidator.js` | Input validation |
| `server/utils/jwt.js` | JWT sign/verify utilities |
| `server/utils/pkce.js` | PKCE generation for OAuth |
| `.env.example` | Environment variable template |
| `railway.json` | Railway deployment config |

## Files to Modify

| File Path | Changes |
|-----------|---------|
| `server.js` | Import and start app from `server/app.js` |
| `index.html` | Add login modal, user header, leaderboard modal, game submission logic |
| `package.json` | Add dependencies (pg, jsonwebtoken, axios, etc.), update scripts |
| `.gitignore` | Add .env, node_modules |

## Dependencies to Add

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "pg": "^8.11.3",
    "pg-pool": "^3.6.1",
    "dotenv": "^16.3.1",
    "jsonwebtoken": "^9.0.2",
    "axios": "^1.6.2",
    "cookie-parser": "^1.4.6",
    "cors": "^2.8.5",
    "helmet": "^7.1.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.2"
  }
}
```

## Success Criteria

### Functional Requirements
- [x] Users can log in with Twitter OAuth
- [x] User profile displays after login (username, avatar)
- [x] Logout clears session
- [x] Games submitted automatically after completion
- [x] Rank displayed after game submission
- [x] Leaderboard shows top players by accuracy
- [x] Time range filter works (all-time, 7d, 30d)
- [x] Pagination works
- [x] Current user highlighted in leaderboard
- [x] Game mechanics unchanged (60 moves, 30 seconds)

### Non-Functional Requirements
- Performance: Leaderboard query < 1 second
- Performance: Game submission < 500ms
- Security: JWT in httpOnly cookies
- Security: Parameterized queries (no SQL injection)
- Security: OAuth state validation
- Deployment: Successfully deployed to Railway
- Mobile: Responsive on mobile devices

## What's Excluded (Phase 2 Features)

These features are explicitly saved for later:

1. **Modular Strategy System**
   - Strategy interface and factory pattern
   - Multiple algorithm implementations
   - Strategy selection UI
   - Algorithm registration system

2. **Creator Leaderboard**
   - Algorithm performance rankings
   - Creator attribution
   - Win rate and average accuracy per algorithm

3. **User-Created Strategies**
   - Strategy contribution workflow
   - Strategy testing and validation
   - Algorithm marketplace

4. **Advanced Features**
   - Move-by-move game replay
   - User game history browsing
   - Social features (following, sharing)
   - Advanced analytics dashboard
   - Rate limiting and anti-cheat

## Timeline

**Total: 10 days (1 developer)**

- Days 1-3: Backend foundation (database, API, OAuth)
- Days 4-5: Game persistence (submission, leaderboard)
- Days 6-8: Frontend integration (auth UI, leaderboard UI)
- Days 9-10: Deployment and testing

## Next Steps

1. **Start with Step 1**: Set up database and migrations
2. **Test incrementally**: Each step should have working code before moving on
3. **Keep main branch clean**: All work on `leaderboard` branch
4. **Commit frequently**: Small, focused commits with clear messages

Once MVP is complete and tested, we can plan Phase 2:
- Modular strategy system
- Creator leaderboard
- User-contributed algorithms

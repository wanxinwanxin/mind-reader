# Implementation Plan

**Generated:** 2026-02-11
**Task:** Replace Twitter OAuth with GitHub OAuth and enable anonymous/guest play
**Context Used:** No

## Overview

This plan outlines the migration from Twitter OAuth 2.0 to GitHub OAuth 2.0, while simultaneously implementing anonymous guest play functionality. The implementation will maintain the existing authentication architecture (PKCE, JWT, httpOnly cookies) while making login optional for gameplay.

The primary architectural change is separating game access (no authentication required) from leaderboard submission (authentication required). Users can play the full game anonymously, but must authenticate to save their scores and compete on the leaderboard.

GitHub OAuth is chosen because it has a free tier with no OAuth API limits, unlike Twitter's recently imposed restrictions. The OAuth flow remains OAuth 2.0 with PKCE, ensuring security is maintained.

## Scope

### Included

- Replace Twitter OAuth service with GitHub OAuth service
- Update all OAuth endpoints to use GitHub API
- Update environment variables for GitHub credentials
- Make game playable without authentication
- Add conditional authentication prompts after game ends
- Display appropriate messages for guest users
- Keep leaderboard viewable without authentication
- Maintain all existing features (game logic, leaderboard, rankings)
- Update frontend UI text and branding for GitHub

### Excluded

- Database schema changes (existing schema is provider-agnostic)
- Changes to game logic or prediction algorithm
- Modifications to leaderboard calculation
- New features beyond OAuth swap and guest play
- Social features (sharing, following, etc.)
- Multiple OAuth provider support
- Email/password authentication

## Current State

- **Architecture:** Express backend with OAuth 2.0 + PKCE flow, JWT session tokens in httpOnly cookies
- **Relevant Files:**
  - Backend: `server/services/twitter.js`, `server/routes/auth.js`, `server/middleware/auth.js`
  - Frontend: `index.html` (login modal, user header, game submission logic)
  - Database: PostgreSQL with `users` and `games` tables
- **Patterns:**
  - OAuth flow: POST /auth/twitter → redirect to provider → GET /auth/twitter/callback → set cookie
  - Session management: JWT stored in httpOnly cookie
  - Protected endpoints use `requireAuth` middleware
  - Public endpoints use `optionalAuth` middleware

## API Design

### OAuth Service Interface

```javascript
// server/services/github.js

/**
 * Generate GitHub OAuth 2.0 authorization URL with PKCE
 * @param {string} codeChallenge - SHA-256 hash of code verifier
 * @param {string} state - Random CSRF token
 * @returns {string} Full authorization URL
 */
function getAuthorizationUrl(codeChallenge, state): string

/**
 * Exchange authorization code for access token
 * @param {string} code - Authorization code from callback
 * @param {string} codeVerifier - Original PKCE verifier
 * @returns {Promise<object>} Token response with access_token
 */
async function exchangeCodeForToken(code, codeVerifier): Promise<{
  access_token: string,
  token_type: string,
  scope: string
}>

/**
 * Fetch user profile from GitHub API
 * @param {string} accessToken - GitHub access token
 * @returns {Promise<object>} Normalized user profile
 */
async function getUserProfile(accessToken): Promise<{
  githubId: string,      // GitHub user ID (numeric as string)
  username: string,      // GitHub login username
  displayName: string,   // GitHub name field
  avatarUrl: string      // GitHub avatar URL
}>
```

### Authentication Route Updates

```javascript
// server/routes/auth.js

// POST /auth/github
// Initiate GitHub OAuth flow
Request: {} (empty body)
Response: {
  authUrl: string  // GitHub authorization URL
}

// GET /auth/github/callback
// Handle OAuth callback
Query params: { code: string, state: string }
Response: Redirect to "/"
Side effect: Sets session cookie

// GET /auth/me (no changes to interface)
// Check authentication status
Response: {
  user: {
    id: string,
    githubId: string,  // Changed from twitterId
    username: string,
    displayName: string,
    avatarUrl: string,
    createdAt: timestamp
  } | null
}
```

### Frontend Authentication Interface

```javascript
// index.html - Authentication functions

/**
 * Initiate GitHub OAuth login flow
 * Fetches OAuth URL from backend and redirects
 */
async function handleLogin(): Promise<void>

/**
 * Check current authentication state
 * Updates UI if user is logged in
 */
async function checkAuth(): Promise<void>

/**
 * Update UI elements based on authentication
 * @param {object|null} user - User object or null for logged out
 */
function updateUIForAuth(user): void
```

### Implementation Approach

**High-level OAuth flow algorithm:**
```
1. User clicks "Login with GitHub"
2. Frontend calls POST /auth/github
3. Backend generates PKCE challenge and state token
4. Backend stores state → codeVerifier mapping
5. Backend returns GitHub authorization URL
6. Frontend redirects to GitHub
7. User authorizes on GitHub
8. GitHub redirects to callback with code and state
9. Backend validates state (CSRF protection)
10. Backend exchanges code for access token using PKCE verifier
11. Backend fetches user profile from GitHub API
12. Backend upserts user in database
13. Backend generates JWT session token
14. Backend sets httpOnly cookie with JWT
15. Backend redirects to homepage
16. Frontend detects authentication and updates UI
```

**Guest play implementation strategy:**
```
1. Remove authentication checks from game initialization
2. Allow game to start without user session
3. Track game state locally without user context
4. On game completion:
   - If logged in: Submit to backend → show rank
   - If guest: Show "Login to save score" message
5. Leaderboard remains publicly viewable
6. Only /api/games (POST) requires authentication
7. Keep /api/leaderboard (GET) with optionalAuth
```

**Key implementation considerations:**
- GitHub OAuth uses different endpoints than Twitter
- GitHub API returns JSON by default (no URL encoding needed for profile)
- GitHub uses numeric user IDs (store as string in twitter_id column)
- PKCE implementation remains identical
- JWT token structure remains the same
- Database queries remain unchanged (just different provider ID values)
- Frontend must not block gameplay for unauthenticated users

## Implementation Steps

### Step 1: Create GitHub OAuth Service

Replace Twitter OAuth service with GitHub OAuth implementation.

**Files to modify:**
- Create: `server/services/github.js` (replace `twitter.js`)

**Details:**
- Implement `getAuthorizationUrl()` using GitHub's `/login/oauth/authorize` endpoint
- Scope: `read:user` (minimal scope for profile access)
- PKCE parameters: code_challenge, code_challenge_method=S256
- Implement `exchangeCodeForToken()` using GitHub's `/login/oauth/access_token` endpoint
- GitHub requires client credentials in request body (not Basic Auth like Twitter)
- Set `Accept: application/json` header for JSON responses
- Implement `getUserProfile()` using GitHub's `/user` API endpoint
- Map GitHub fields: `id` → githubId, `login` → username, `name` → displayName, `avatar_url` → avatarUrl
- Preserve error handling patterns from existing Twitter service

### Step 2: Update Authentication Routes

Update auth routes to use GitHub OAuth service instead of Twitter.

**Files to modify:**
- `server/routes/auth.js`

**Details:**
- Change import: `require('../services/twitter')` → `require('../services/github')`
- Rename route: `POST /auth/twitter` → `POST /auth/github`
- Rename route: `GET /auth/twitter/callback` → `GET /auth/github/callback`
- Update function calls to use GitHub service
- Update variable names: `twitterProfile` → `githubProfile`
- Keep all PKCE and state management logic unchanged
- Keep JWT generation and cookie setting unchanged
- Keep `/auth/me` and `/auth/logout` routes unchanged
- Update redirect URLs in error cases to reference GitHub

### Step 3: Update User Service

Update user service to handle GitHub ID instead of Twitter ID (semantic change only).

**Files to modify:**
- `server/services/user.js`

**Details:**
- Rename function: `findUserByTwitterId()` → `findUserByGithubId()` (or keep generic name)
- Update function parameters: `twitterProfile` → `githubProfile` or `oauthProfile`
- Keep database column name as `twitter_id` (avoid schema migration)
- Update JSDoc comments to reference GitHub instead of Twitter
- Logic remains identical, just semantic naming updates

### Step 4: Update Authentication Middleware for Guest Play

Ensure middleware properly supports guest users.

**Files to modify:**
- `server/middleware/auth.js`

**Details:**
- Verify `requireAuth` middleware rejects unauthenticated requests (no changes needed)
- Verify `optionalAuth` middleware sets `req.user = null` for guests (no changes needed)
- Update error messages to be provider-agnostic (remove Twitter references)
- Confirm JWT token field names remain compatible (userId, username)

### Step 5: Update Environment Variables

Update environment configuration for GitHub OAuth.

**Files to modify:**
- `.env.example`
- Documentation/README

**Details:**
- Remove: `TWITTER_CLIENT_ID`, `TWITTER_CLIENT_SECRET`, `TWITTER_CALLBACK_URL`
- Add: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`
- Keep: `JWT_SECRET`, `DATABASE_URL`, `PORT`, `NODE_ENV`
- Update callback URL pattern: `http://localhost:3000/auth/github/callback`
- Update comments/documentation to reference GitHub Developer Settings
- Note: GitHub OAuth app creation steps differ from Twitter

### Step 6: Update Frontend Login UI

Update frontend to use GitHub OAuth and support guest play.

**Files to modify:**
- `index.html`

**Details:**
- Update login button text: "🐦 Login with Twitter" → "🔗 Login with GitHub"
- Update button icon/emoji (consider GitHub logo or generic icon)
- Update `handleLogin()` function: `fetch('/auth/twitter')` → `fetch('/auth/github')`
- Update login modal copy to reference GitHub instead of Twitter
- Keep authentication checking logic unchanged
- Keep user header display logic unchanged
- Update any Twitter-specific terminology to be provider-agnostic

### Step 7: Implement Guest Play Frontend Logic

Make game playable without authentication and show conditional prompts.

**Files to modify:**
- `index.html`

**Details:**
- Remove forced authentication checks before game starts
- Allow `game.startGame()` to execute without `currentUser` check
- Update `endGame()` function to handle guest users:
  - If `currentUser` exists: Call `submitGame()` as normal
  - If `currentUser` is null: Show "Login to save your score!" message
- Update game over modal rank display:
  - Authenticated: Show rank and total players
  - Guest: Show call-to-action with login button
- Keep leaderboard accessible to guests (already uses `optionalAuth`)
- Do NOT show forced login prompts during gameplay
- Consider adding subtle login suggestion in UI (non-intrusive)

### Step 8: Update API Routes for Guest Play

Ensure API routes properly enforce authentication where needed.

**Files to modify:**
- `server/routes/api.js`

**Details:**
- Verify `POST /api/games` uses `requireAuth` middleware (no changes needed)
- Verify `GET /api/leaderboard` uses `optionalAuth` middleware (no changes needed)
- Confirm error messages for 401 responses are clear for guests
- Consider adding helpful error messages for unauthenticated game submissions

### Step 9: Update JWT Token Generation

Update JWT payload to use GitHub ID field name.

**Files to modify:**
- `server/utils/jwt.js`

**Details:**
- Update `generateToken()` function payload:
  - Change: `twitterId: user.twitter_id` → `githubId: user.twitter_id`
  - Or keep generic: `providerId: user.twitter_id`
- Keep all other JWT fields unchanged
- Update middleware expectations if field name changes
- Consider keeping `twitterId` field name for backward compatibility
- Update JWT verification to handle new field name

### Step 10: Testing and Validation

Comprehensive testing of OAuth flow and guest play.

**Files to modify:**
- None (testing only)

**Details:**
- Test GitHub OAuth flow end-to-end
- Verify PKCE parameters are correctly generated and validated
- Test guest play: Start game → play → see guest message
- Test authenticated play: Login → play → submit → see rank
- Test leaderboard access for guests and authenticated users
- Verify session persistence across page reloads
- Test logout flow
- Verify error handling for OAuth failures
- Test with expired/invalid tokens
- Verify database writes with GitHub IDs

## Files to Modify

| File Path | Changes |
|-----------|---------|
| `server/services/twitter.js` | Delete file (replaced by github.js) |
| `server/services/github.js` | Create new file with GitHub OAuth implementation |
| `server/routes/auth.js` | Update route paths and service imports for GitHub |
| `server/services/user.js` | Update parameter names and comments (semantic changes) |
| `server/middleware/auth.js` | Update error messages to be provider-agnostic |
| `server/utils/jwt.js` | Update JWT payload field name (twitterId → githubId) |
| `.env.example` | Replace Twitter env vars with GitHub env vars |
| `index.html` | Update login UI, implement guest play logic |

## New Files

| File Path | Purpose |
|-----------|---------|
| `server/services/github.js` | GitHub OAuth 2.0 service with PKCE support |

## Challenges

| Issue | Mitigation |
|-------|-----------|
| GitHub API uses different response formats | Carefully map GitHub user fields to expected format |
| Database column is named `twitter_id` but stores GitHub ID | Keep column name, update comments/documentation only |
| JWT tokens contain `twitterId` field | Consider backward compatibility or graceful migration |
| Guest users might not understand why they can't submit | Clear messaging: "Login to save your score!" |
| Existing users with Twitter IDs in database | This is a breaking change; existing users must re-authenticate with GitHub |
| GitHub OAuth callback URL must be registered | Document OAuth app setup steps clearly |
| Different OAuth scopes and permissions | Use minimal scope: `read:user` |
| State management for OAuth flow (in-memory Map) | Same pattern works for GitHub; consider Redis for production |

## Testing Strategy

- **Unit Tests:**
  - Test GitHub OAuth service functions with mocked axios
  - Test PKCE code generation and validation
  - Test JWT token generation with new field names
  - Test user service with GitHub profile data
- **Integration Tests:**
  - Test complete OAuth flow from initiation to callback
  - Test guest game play without authentication
  - Test authenticated game submission
  - Test leaderboard access for both guest and authenticated users
  - Test session persistence and JWT validation
  - Test logout and re-authentication
- **Manual Testing:**
  1. Clear cookies and local storage
  2. Visit homepage as guest
  3. Play game without logging in
  4. Verify "Login to save score" message appears
  5. Click login button
  6. Complete GitHub OAuth flow
  7. Verify user header shows GitHub username
  8. Play another game
  9. Verify score submission and rank display
  10. View leaderboard
  11. Logout
  12. Play as guest again
  13. Verify consistent behavior

## Success Criteria

- Guest users can play the full game without authentication
- Guest users see "Login to save your score!" after game ends
- Login button says "Login with GitHub" with appropriate styling
- GitHub OAuth flow works end-to-end with PKCE
- Authenticated users can submit scores and see their rank
- Leaderboard is viewable by anyone (no login required)
- Only logged-in users can submit scores to leaderboard
- All existing features work (game logic, rankings, leaderboard)
- No database schema changes required
- Environment variables updated to GitHub
- Session management remains secure (httpOnly cookies, JWT)
- Error messages are clear and helpful for guest users
- User experience is smooth for both guests and authenticated users

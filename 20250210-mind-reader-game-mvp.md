# Implementation Plan: Mind Reader Game MVP

**Generated:** 2025-02-10
**Task:** Build a classic mind reader game where a player presses 2 buttons at random, and the computer predicts the next button press by learning from patterns.
**Context Used:** No (starting from scratch)

## Overview

This plan outlines the implementation of a web-based mind reader game MVP. The game will track player button presses, identify patterns using n-gram sequence analysis, and predict future choices with increasing accuracy. The implementation uses vanilla JavaScript for simplicity and rapid development.

The core challenge is balancing prediction accuracy with responsive feedback. We'll use a Markov chain-inspired approach that tracks sequences of varying lengths (1-4 button presses) and predicts based on frequency analysis of historical patterns.

The MVP will be a single HTML file with embedded CSS and JavaScript, making it easy to deploy and share. No build process or dependencies required.

## Scope

### Included
- Two-button game interface (Button A and Button B)
- Pattern tracking engine using n-gram sequences (lengths 1-4)
- Real-time prediction algorithm
- Visual feedback for correct/incorrect predictions
- Statistics dashboard (total plays, correct predictions, success rate, current streak)
- Game history display (last 10-20 moves)
- Reset/new game functionality

### Excluded
- Multi-player functionality
- Backend/server integration
- Data persistence across sessions (optional localStorage only)
- Advanced ML algorithms (neural networks, etc.)
- Mobile app versions
- Sound effects or animations (beyond basic CSS transitions)
- User accounts or authentication
- Different difficulty levels
- More than 2 buttons

## Current State

**Architecture:** Empty project directory
**Relevant Files:** None yet (starting from scratch)
**Patterns:** Will establish new patterns following web best practices

## API Design

### Core Game Engine

```typescript
interface GameEngine {
  // Initialize new game
  initialize(): void;

  // Process player's button press
  processMove(button: 'A' | 'B'): GameResult;

  // Get current game statistics
  getStatistics(): GameStats;

  // Reset game state
  reset(): void;
}

interface GameResult {
  playerChoice: 'A' | 'B';
  prediction: 'A' | 'B';
  wasCorrect: boolean;
  confidence: number; // 0-1 scale
}

interface GameStats {
  totalMoves: number;
  correctPredictions: number;
  successRate: number; // percentage
  currentStreak: number;
  longestStreak: number;
}
```

### Pattern Tracker

```typescript
interface PatternTracker {
  // Add new move to history
  addMove(move: 'A' | 'B'): void;

  // Get prediction based on current patterns
  getPrediction(): Prediction;

  // Get pattern statistics
  getPatternStats(): PatternStats;

  // Clear all pattern data
  clear(): void;
}

interface Prediction {
  nextMove: 'A' | 'B';
  confidence: number;
  reasoning: string; // which pattern was used
}

interface PatternStats {
  sequenceCounts: Map<string, Map<string, number>>;
  totalSequences: number;
  historyLength: number;
}
```

### Data Structures

```typescript
// Move history
type MoveHistory = ('A' | 'B')[];

// Pattern frequency map: sequence -> next move -> count
type PatternMap = Map<string, Map<'A' | 'B', number>>;

// Game state
interface GameState {
  history: MoveHistory;
  patterns: PatternMap;
  stats: GameStats;
  currentPrediction: Prediction | null;
  initialized: boolean;
}
```

### Implementation Approach

**Pattern Tracking Algorithm:**
```
1. Maintain sliding window of last N moves (N = 100-200)
2. For each new move, extract sequences of length 1-4
3. Update frequency maps: sequence -> next move -> count
4. Weight recent patterns more heavily (exponential decay)
5. Store in nested maps for O(1) lookup
```

**Prediction Algorithm:**
```
1. Extract current sequence (last 1-4 moves)
2. Check longest sequence first (4 moves)
   - If pattern exists with high confidence (>70%), use it
3. Fall back to shorter sequences (3, 2, 1 moves)
4. If no patterns exist, predict randomly
5. Return prediction with confidence score

Confidence calculation:
- confidence = (most_frequent_count / total_occurrences)
- Apply minimum threshold (at least 3 occurrences needed)
- Adjust for sample size (more data = higher confidence)
```

**Key Implementation Considerations:**
- Use Map objects for efficient pattern storage and lookup
- Implement circular buffer for move history to prevent memory growth
- Calculate predictions before player makes move (display "Computer is thinking...")
- Update patterns after player's choice to maintain causality
- Handle edge cases: first few moves (no patterns yet), alternating patterns, random play

## Implementation Steps

### Step 1: Project Structure Setup

Create basic file structure and HTML boilerplate with semantic structure for the game interface.

**Files to create:**
- `/Users/xinwan/Github/mind-reader/index.html` - Main game file
- `/Users/xinwan/Github/mind-reader/README.md` - Project documentation

**Actions:**
- Create HTML structure with game container, button area, stats panel, history display
- Add viewport meta tags for responsive design
- Set up basic CSS reset and layout framework

### Step 2: UI Layout and Styling

Implement the visual design with responsive layout and clear visual hierarchy.

**Files to modify:**
- `/Users/xinwan/Github/mind-reader/index.html` (embedded CSS)

**Actions:**
- Create CSS grid/flexbox layout for game sections
- Style two prominent buttons (A and B) with hover effects
- Design statistics panel with clear typography
- Style feedback messages (correct/incorrect predictions)
- Add visual indicators for prediction confidence
- Implement responsive design (mobile-friendly)

### Step 3: Core Game State Management

Build the foundational game state management system.

**Files to modify:**
- `/Users/xinwan/Github/mind-reader/index.html` (embedded JS)

**Actions:**
- Implement GameState class with initialization
- Create move history array with circular buffer logic
- Build statistics tracking (totalMoves, correctPredictions, etc.)
- Add reset functionality
- Implement state getter methods

### Step 4: Pattern Tracking Engine

Develop the pattern detection and storage system.

**Files to modify:**
- `/Users/xinwan/Github/mind-reader/index.html` (embedded JS)

**Actions:**
- Implement PatternTracker class
- Create n-gram extraction function (sequences length 1-4)
- Build nested Map structure for pattern storage
- Implement pattern update logic on each move
- Add pattern frequency counting
- Implement pattern decay/forgetting for recent bias

### Step 5: Prediction Algorithm

Build the core prediction logic that analyzes patterns.

**Files to modify:**
- `/Users/xinwan/Github/mind-reader/index.html` (embedded JS)

**Actions:**
- Implement getPrediction() method
- Create sequence matching logic (longest to shortest)
- Calculate confidence scores based on frequency
- Implement fallback to shorter patterns
- Add random prediction for cold start (first few moves)
- Return prediction with confidence and reasoning

### Step 6: Game Flow Integration

Connect all components into cohesive game loop.

**Files to modify:**
- `/Users/xinwan/Github/mind-reader/index.html` (embedded JS)

**Actions:**
- Implement button click handlers
- Create game flow: predict -> wait for user -> compare -> update
- Handle prediction before user input
- Update patterns after user choice
- Calculate and store result (correct/incorrect)
- Update statistics
- Trigger UI updates

### Step 7: UI Updates and Feedback

Implement dynamic UI updates based on game state.

**Files to modify:**
- `/Users/xinwan/Github/mind-reader/index.html` (embedded JS)

**Actions:**
- Display current prediction ("Computer predicts: A")
- Show feedback after user choice (correct/incorrect with color coding)
- Update statistics display in real-time
- Render move history with prediction markers
- Show confidence level visually (progress bar or percentage)
- Display current streak with visual emphasis
- Add subtle animations for feedback

### Step 8: History Display and Analytics

Create visual representation of game history and patterns.

**Files to modify:**
- `/Users/xinwan/Github/mind-reader/index.html` (embedded JS)

**Actions:**
- Render last 15-20 moves in chronological order
- Show prediction vs actual for each move
- Mark correct predictions with checkmarks
- Display pattern insights ("Detected alternating pattern")
- Show confidence trend over time (optional)

### Step 9: Polish and Edge Cases

Handle edge cases and add final polish.

**Files to modify:**
- `/Users/xinwan/Github/mind-reader/index.html` (all sections)

**Actions:**
- Handle first 1-4 moves gracefully (insufficient data)
- Add loading/thinking state before prediction
- Implement smooth transitions for UI updates
- Add keyboard shortcuts (A and B keys)
- Ensure responsive design works on mobile
- Add reset confirmation if game has progress
- Handle rapid clicking gracefully (debounce)
- Add helpful tooltips or instructions

### Step 10: Documentation and Testing

Finalize documentation and verify functionality.

**Files to modify:**
- `/Users/xinwan/Github/mind-reader/README.md`
- `/Users/xinwan/Github/mind-reader/index.html` (comments)

**Actions:**
- Write README with game rules and algorithm explanation
- Add inline code comments for complex logic
- Document the pattern tracking algorithm
- Include usage instructions
- Add section on algorithm limitations
- Create simple deployment instructions

## Files Summary

| File Path | Changes |
|-----------|---------|
| `/Users/xinwan/Github/mind-reader/index.html` | Create main game file with HTML structure, embedded CSS styling, and complete JavaScript game engine (pattern tracking, prediction algorithm, UI updates) |
| `/Users/xinwan/Github/mind-reader/README.md` | Create project documentation with game rules, algorithm explanation, and usage instructions |

## Critical Challenges

| Challenge | Mitigation |
|-----------|-----------|
| **Cold start problem**: No patterns exist for first few moves | Start with random predictions and display clear messaging ("Learning your patterns..."). Only make confident predictions after 5+ moves with detected patterns. |
| **Pattern detection accuracy**: User plays truly randomly | Accept this limitation. Display confidence level and explain that random play cannot be predicted. Focus on detecting non-random patterns when they exist. |
| **Circular buffer implementation**: Managing history size efficiently | Use modulo arithmetic with fixed-size array. Set reasonable limit (200 moves) to balance pattern detection with performance. |
| **Prediction timing**: When to calculate prediction vs when to display | Calculate prediction immediately after previous move is processed (async from user perspective). Display "thinking" state briefly for better UX. Show prediction before user clicks next button. |

## Algorithm Notes

**Why N-Gram Approach:**
- Simple to implement and understand
- Effective for detecting short-term patterns (most humans have patterns of length 2-4)
- Fast lookup and update (O(1) for fixed max sequence length)
- No training phase needed (online learning)

**Pattern Sequence Priority:**
1. Length 4: Most specific, highest confidence when available
2. Length 3: Good balance of specificity and availability
3. Length 2: Common patterns like alternating (AB, BA)
4. Length 1: Simple frequency (player presses A more than B)

**Confidence Thresholds:**
- High confidence (>75%): Strong pattern detected
- Medium confidence (50-75%): Weak pattern detected
- Low confidence (<50%): Essentially random, don't trust prediction

**Example Pattern Matching:**
```
History: [A, B, A, B, A, B, A]
Current sequence: [B, A, B, A]

Pattern map lookup:
- "BABA" -> A: 2 times, B: 0 times (100% confidence for A)
- Prediction: A (high confidence)
- Reasoning: "Detected alternating pattern (BABA -> A)"
```

## Success Metrics

- **Against Random Player**: ~50% accuracy (cannot beat randomness)
- **Against Human with Patterns**: 60-70% accuracy after 20+ moves
- **Cold Start**: <5 moves to start detecting simple patterns
- **Performance**: <16ms per move processing (60 FPS)
- **Code Size**: <500 lines total (HTML + CSS + JS)

## Development Time Estimate

- Steps 1-3 (Setup + UI): 1-2 hours
- Steps 4-6 (Core Engine): 2-3 hours
- Steps 7-9 (UI Integration + Polish): 1-2 hours
- Step 10 (Documentation): 30 minutes

**Total: 5-8 hours for complete MVP**

## Future Enhancements (Out of Scope)

- Visual pattern visualization (heatmaps)
- Difficulty levels (weighted randomness)
- More than 2 buttons
- Advanced ML algorithms
- Sound effects and animations
- Multiplayer mode
- Historical statistics across sessions
- Tutorial/onboarding flow

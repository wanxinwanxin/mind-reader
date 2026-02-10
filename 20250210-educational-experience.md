# Implementation Plan: Educational Experience for Mind Reader Game

**Generated:** 2026-02-10
**Task:** Add educational experience explaining n-gram pattern tracking algorithm with interactive visualizations
**Context Used:** yes

## Overview

Add an immersive educational section to the mind reader game that reveals the algorithm behind the predictions. After game completion, users can click "How did I do it?" to transition into a full-screen educational experience. This section uses progressive disclosure to build understanding from simple concepts to complex pattern analysis, featuring interactive visualizations built with the player's actual game data.

The educational flow follows a narrative arc: mystery → explanation → data reveal → technical insight → takeaway. All visualizations render using vanilla JavaScript with Canvas/SVG, maintaining the single-file architecture. The experience is mobile-responsive and designed for engagement, making machine learning concepts accessible to beginners.

## Scope

### Included

- "How did I do it?" button in game over modal
- Full-screen educational view with smooth transitions
- Progressive disclosure system (section-by-section reveal)
- Five educational sections with text and visualizations
- Pattern extraction diagram showing sequence building
- Bar chart of top 10 detected patterns from player's data
- Line graph showing confidence scores over time
- Pattern frequency heatmap/table showing sequence → next move
- Highlighted examples from actual game moves
- Back navigation to return to game over modal
- Mobile-responsive layout and touch interactions
- CSS animations for progressive reveal

### Excluded

- External charting libraries (Chart.js, D3.js)
- Backend data persistence
- Social sharing features
- Multiple language support
- Audio explanations
- Comparison with other players' data
- Advanced ML terminology beyond n-grams
- Downloadable reports or certificates

## Current State

**Architecture:**
- Single HTML file with embedded CSS and JavaScript
- Dark theme (#0f0f1a background, purple/blue gradient accents)
- Modal-based overlay system for game states
- No external dependencies

**Relevant Files:**
- `/Users/xinwan/Github/mind-reader/index.html` (only file in project)

**Patterns:**
- PatternTracker class manages n-gram detection (1-4 length sequences)
- Results array stores: `{ choice, prediction, correct }` for each move
- Patterns Map structure: `Map<sequence, { A: count, B: count }>`
- Confidence calculation: `bestCount / total`
- CSS class toggling for state changes
- Inline onclick handlers for actions

## API Design

### New Classes

```typescript
class EducationalView {
  constructor(gameData: {
    results: Array<{choice: string, prediction: string, correct: boolean}>,
    patterns: Map<string, {A: number, B: number}>,
    totalMoves: number,
    correctPredictions: number
  })

  // Lifecycle
  show(): void
  hide(): void

  // Progressive disclosure
  revealSection(sectionIndex: number): void
  nextSection(): void

  // Visualizations
  renderSequenceExtraction(): void
  renderPatternBarChart(): void
  renderConfidenceTimeline(): void
  renderPatternHeatmap(): void
  renderExampleHighlights(): void
}

class CanvasChart {
  constructor(canvasElement: HTMLCanvasElement)

  // Chart types
  drawBarChart(data: Array<{label: string, value: number, color: string}>): void
  drawLineChart(points: Array<{x: number, y: number}>, config: {
    xLabel: string,
    yLabel: string,
    showGrid: boolean
  }): void
  drawHeatmap(data: Array<Array<number>>, labels: {rows: string[], cols: string[]}): void

  // Utilities
  clear(): void
  resize(): void
}
```

### Data Processing Functions

```typescript
// Extract top N patterns from patterns Map
function getTopPatterns(
  patterns: Map<string, {A: number, B: number}>,
  n: number
): Array<{sequence: string, total: number, aCount: number, bCount: number}>

// Calculate confidence at each move
function calculateConfidenceOverTime(
  results: Array<{choice: string, prediction: string, correct: boolean}>
): Array<{moveIndex: number, confidence: number}>

// Find interesting examples from game history
function findInterestingExamples(
  results: Array<{choice: string, prediction: string, correct: boolean}>,
  patterns: Map<string, {A: number, B: number}>,
  maxExamples: number
): Array<{
  moveIndex: number,
  sequence: string,
  prediction: string,
  actual: string,
  reasoning: string
}>

// Generate heatmap matrix for pattern → next move frequencies
function generatePatternMatrix(
  patterns: Map<string, {A: number, B: number}>,
  topN: number
): {
  sequences: string[],
  matrix: number[][] // [sequenceIndex][0=A, 1=B] = percentage
}
```

## Implementation Steps

### Step 1: Add Educational Modal Structure

Add the educational view HTML structure to the DOM, positioned after the game over modal. Create the container with 5 sections for progressive disclosure and navigation controls.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html`

**Actions:**
- Add `<div id="educationalView" class="educational-view hidden">` after gameOverModal
- Create header with back button and progress indicator
- Add 5 content sections (intro, sequence-extraction, patterns-data, confidence-timeline, examples-takeaway)
- Each section contains title, text content, and visualization container
- Add "Continue" button at bottom of each section
- Include canvas elements for charts in appropriate sections

### Step 2: Style Educational View

Create CSS styles for the educational view with full-screen overlay, dark theme consistency, and progressive reveal animations.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html` (style section)

**Actions:**
- `.educational-view`: Fixed full-screen overlay, scrollable, dark background
- `.edu-header`: Fixed top header with back button and progress dots
- `.edu-section`: Initially hidden, fade-in animation when revealed
- `.edu-section.revealed`: Opacity 1, transform none
- `.edu-content`: Max-width 800px, centered, padding for mobile
- `.edu-viz-container`: Canvas wrapper with aspect ratio preservation
- `.continue-btn`: Gradient button matching game theme
- Responsive breakpoints for mobile (< 768px)
- Animation keyframes for smooth transitions

### Step 3: Implement EducationalView Class

Create the EducationalView class to manage the educational experience lifecycle, section progression, and orchestrate visualizations.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html` (script section)

**Actions:**
- Constructor accepts gameData object (results, patterns, totalMoves, correctPredictions)
- `show()`: Display educational view, reveal first section
- `hide()`: Hide view, return to game over modal
- `revealSection(index)`: Show section by index with fade-in animation
- `nextSection()`: Progress to next section, scroll to top
- Track currentSection index
- Bind navigation events (back button, continue buttons)
- Call appropriate render functions when sections are revealed

### Step 4: Build CanvasChart Utility Class

Create a reusable CanvasChart class for rendering bar charts, line graphs, and heatmaps using Canvas 2D API.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html` (script section)

**Actions:**
- Constructor stores canvas element and gets 2D context
- Set device pixel ratio for sharp rendering on retina displays
- `drawBarChart()`: Render vertical bars with labels, values, and colors
  - Calculate bar width and spacing based on data length
  - Draw axes, grid lines, and value labels
  - Animate bars growing from bottom (optional)
- `drawLineChart()`: Plot points connected by lines with axes
  - Calculate min/max for axis scaling
  - Draw grid, axes with labels
  - Draw line path connecting points
  - Add point markers
- `drawHeatmap()`: Draw colored grid based on value intensity
  - Map values to color scale (red-yellow-green)
  - Draw cells with row/column labels
  - Add value text inside cells
- `clear()`: Clear entire canvas
- `resize()`: Handle window resize, redraw

### Step 5: Implement Data Processing Functions

Create utility functions to transform game data into visualization-ready formats.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html` (script section)

**Actions:**
- `getTopPatterns()`:
  - Iterate through patterns Map
  - Calculate total (A + B) for each sequence
  - Sort by total descending
  - Return top N with sequence, total, aCount, bCount
- `calculateConfidenceOverTime()`:
  - Iterate through results array
  - For each move, calculate local confidence (rolling window or cumulative)
  - Return array of {moveIndex, confidence} points
- `findInterestingExamples()`:
  - Find high-confidence correct predictions
  - Find surprising failures (high confidence but wrong)
  - Extract surrounding context from results
  - Generate reasoning text
  - Return array of example objects
- `generatePatternMatrix()`:
  - Get top N patterns
  - For each pattern, calculate percentage split (A vs B)
  - Return sequences array and 2D matrix

### Step 6: Render Section 1 - Introduction

Implement the introduction section explaining what n-gram pattern tracking is, with animated text reveal.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html` (script section)

**Content structure:**
- Title: "How Did I Read Your Mind?"
- Paragraph 1: "I watched every button you pressed and looked for patterns."
- Paragraph 2: "Humans think they're random, but under time pressure, we fall into predictable sequences."
- Paragraph 3: "Let me show you exactly what I found in YOUR game..."
- No visualization in this section
- Continue button to progress

**Actions:**
- Pre-populate HTML content in section 1
- Apply fade-in animation when revealed
- No rendering logic needed for this section

### Step 7: Render Section 2 - Sequence Extraction Diagram

Visualize how sequences are extracted from the move history using SVG animation.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html` (script section)

**Actions:**
- `renderSequenceExtraction()`:
  - Use SVG for clarity (create SVG element dynamically)
  - Show example history: "A B A B A B"
  - Highlight sliding window extracting sequences
  - Draw 1-gram: "A", "B", "A", "B"...
  - Draw 2-gram: "AB", "BA", "AB", "BA"...
  - Draw 3-gram: "ABA", "BAB", "ABA"...
  - Draw 4-gram: "ABAB", "BABA", "ABAB"...
  - Animate window sliding across history
  - Use arrows to show "predicts next move"
- Add explanatory text: "I broke your moves into sequences of 1-4 buttons"
- Mobile: Scale SVG down, simplify for clarity

### Step 8: Render Section 3 - Pattern Bar Chart

Display the top 10 most frequent patterns detected in the player's game as a bar chart.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html` (script section)

**Actions:**
- `renderPatternBarChart()`:
  - Call `getTopPatterns(game.tracker.patterns, 10)`
  - Prepare data for CanvasChart.drawBarChart()
  - Format: `[{label: "ABAB", value: 12, color: "#a78bfa"}, ...]`
  - Create canvas element if not exists
  - Initialize CanvasChart with canvas
  - Call drawBarChart with prepared data
- Add text: "These were the sequences I saw most often in your game"
- Show split (A vs B) for each pattern with stacked bars
- Label bars with sequence and count

### Step 9: Render Section 4 - Confidence Timeline

Plot a line graph showing how prediction confidence evolved over the 30-second game.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html` (script section)

**Actions:**
- `renderConfidenceTimeline()`:
  - Call `calculateConfidenceOverTime(game.results)`
  - Map results to points: `[{x: moveIndex, y: confidence}, ...]`
  - Create canvas element
  - Initialize CanvasChart
  - Call drawLineChart with config:
    - xLabel: "Move Number"
    - yLabel: "Confidence (%)"
    - showGrid: true
  - Add horizontal line at 50% (random chance baseline)
- Add text: "My confidence grew as I learned your patterns"
- Highlight significant jumps (when big patterns emerged)
- Show average confidence line

### Step 10: Render Section 5 - Pattern Heatmap and Examples

Display pattern frequency heatmap and highlight specific interesting examples from the game.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html` (script section)

**Actions:**
- `renderPatternHeatmap()`:
  - Call `generatePatternMatrix(game.tracker.patterns, 8)`
  - Create canvas element
  - Initialize CanvasChart
  - Call drawHeatmap with sequences and matrix
  - Row labels: pattern sequences
  - Column labels: "Next: A", "Next: B"
  - Color intensity: higher percentage = greener
- `renderExampleHighlights()`:
  - Call `findInterestingExamples(game.results, game.tracker.patterns, 3)`
  - Render as cards below heatmap
  - Each card shows: move sequence, prediction, actual, reasoning
  - Format: "When you pressed A-B-A-B, I predicted A because you had done that 8 times before"
- Add concluding text: "This is n-gram analysis - a simple but powerful ML technique"
- Final takeaway: "Under pressure, humans are more predictable than they think!"

### Step 11: Update Game Over Modal

Add "How did I do it?" button to the game over modal to trigger educational view.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html`

**Actions:**
- Add button after "Play Again" button in gameOverModal
- Style as secondary button (outline style)
- onclick handler: `educationalView.show()`
- Button text: "🧠 How did I do it?"
- Ensure button is visible and accessible on mobile

### Step 12: Initialize Educational View on Game End

Wire up the educational view initialization when the game ends.

**Files to modify:** `/Users/xinwan/Github/mind-reader/index.html` (script section)

**Actions:**
- In `MindReaderGame.endGame()`:
  - After showing game over modal
  - Create educational view instance: `window.educationalView = new EducationalView({ results: this.results, patterns: this.tracker.patterns, totalMoves: this.totalMoves, correctPredictions: this.correctPredictions })`
  - Store as global for access from onclick handlers
- Ensure game data is passed correctly
- Handle edge case where totalMoves < 10 (insufficient data warning)

## Files Summary

| File Path | Changes |
|-----------|---------|
| `/Users/xinwan/Github/mind-reader/index.html` | Add educational view HTML structure with 5 sections, back button, canvas containers |
| `/Users/xinwan/Github/mind-reader/index.html` | Add CSS styles for educational view (full-screen overlay, sections, animations, mobile responsive) |
| `/Users/xinwan/Github/mind-reader/index.html` | Implement EducationalView class for managing lifecycle and progression |
| `/Users/xinwan/Github/mind-reader/index.html` | Implement CanvasChart utility class for bar charts, line graphs, and heatmaps |
| `/Users/xinwan/Github/mind-reader/index.html` | Add data processing functions (getTopPatterns, calculateConfidenceOverTime, findInterestingExamples, generatePatternMatrix) |
| `/Users/xinwan/Github/mind-reader/index.html` | Implement section 1 rendering (introduction text) |
| `/Users/xinwan/Github/mind-reader/index.html` | Implement section 2 rendering (sequence extraction SVG diagram) |
| `/Users/xinwan/Github/mind-reader/index.html` | Implement section 3 rendering (pattern bar chart) |
| `/Users/xinwan/Github/mind-reader/index.html` | Implement section 4 rendering (confidence timeline) |
| `/Users/xinwan/Github/mind-reader/index.html` | Implement section 5 rendering (heatmap and examples) |
| `/Users/xinwan/Github/mind-reader/index.html` | Add "How did I do it?" button to game over modal |
| `/Users/xinwan/Github/mind-reader/index.html` | Initialize educational view in MindReaderGame.endGame() |

## Critical Challenges

| Challenge | Mitigation |
|-----------|-----------|
| Canvas rendering performance on mobile | Use requestAnimationFrame for animations, limit redraw frequency, pre-calculate layouts |
| Insufficient game data for visualizations | Check totalMoves threshold (min 10), show friendly message if insufficient data, use sample data for demo |
| Text overflow on small screens | Use responsive font sizes (clamp), test on 320px width, truncate long pattern sequences with ellipsis |
| Progressive disclosure timing | Use intersection observer to trigger animations, respect prefers-reduced-motion |
| Chart scaling for different data ranges | Implement adaptive axis scaling, normalize heatmap values, handle edge cases (all patterns equal) |

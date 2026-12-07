# MAGNET MAZE – Seven-Level Development & Audit Plan

## 1. Existing Architecture
- **Frontend Stack**: Vanilla HTML5, CSS3, JavaScript (ES6+ IIFE modules under `window.MagnetMaze`), local [vendor/matter.min.js](vendor/matter.min.js) 2D rigid-body physics engine, and HTML5 Canvas 2D rendering.
- **Module Breakdown**:
  - [index.html](index.html) & [styles.css](styles.css): Five full-viewport screens (`#screen-home`, `#screen-levels`, `#screen-howto`, `#screen-settings`, `#screen-game`), HUD status pills, pause/win/lose overlays, and responsive mobile touch controls.
  - [js/audio.js](js/audio.js) (`SoundManager`): Web Audio API procedural synth background music and SFX (mode changes, wall collisions, target locks, switch activation, energy depletion, victory chimes).
  - [js/storage.js](js/storage.js) (`SaveManager`): `localStorage` persistence (`magnetMazeSave_v4`), sequential level unlocking, score & 3-star rating calculation, and campaign rank progression.
  - [js/levels.js](js/levels.js) (`LEVELS`): Array of level configuration objects containing arena dimensions, spawns, blocks, target zones, walls, moving/rotating obstacles, switches, locked gates, and magnetic barriers.
  - [js/renderer.js](js/renderer.js) (`MazeRenderer`, `AmbientBackground`): Dedicated Canvas 2D renderer for maze geometry, magnetic flux lines, barriers, switches, gates, rotating turbines, particles, shockwaves, and banners.
  - [js/game.js](js/game.js) (`MagnetMazeGame`): Screen router, fixed-timestep (`60 Hz`) Matter.js simulation loop, keyboard (`Arrow Keys`, `W/S/D`, `A`, `R`, `Space`, `ESC`) & touch input, directional distance-dependent magnetic force calculation, target/switch/gate validation, and HUD synchronization.

## 2. Existing Working Features
- **Physics & Collisions**: Zero-gravity Matter.js simulation with collision categories (`CATEGORY_WALL`, `CATEGORY_PLAYER`, `CATEGORY_BLOCK`, `CATEGORY_BARRIER`), velocity clamping to prevent tunneling, chamfered blocks, and moving/rotating kinematic obstacles.
- **Controls & Feedback**: `Arrow Keys` / `W·S·D` player steering; `A` (Attract), `R` (Repel, no reset conflict), `Space` (Stop & recharge), `ESC` (Pause/Back); live HUD indicators for Mode, Energy, Force, Targets, Score, Timer, and Exit Gate.
- **Game Loop & Progression**: Home page, Level Selection cards with stars/best time/high score, sequential level unlocking, Win/Lose overlays, Restart, Pause, and procedural audio controls.

## 3. Current Level Implementation
Currently [js/levels.js](js/levels.js) defines 5 levels (`Level 1: Magnetic Basics`, `Level 2: Magnetic Challenges` [3 blocks], `Level 3: Magnetic Mastermind` [4 blocks], `Level 4: Polarity Reactor`, `Level 5: Omega Singularity`).
- **Identified Gaps & Limitations**:
  1. **No centralized 7-level registry/schema**: Levels lack explicit `id`, `magneticSettings`, `completionConditions`, and validation helpers, and `game.js` still contains hardcoded checks such as `this.level.number === 1` and `state.level.number >= 5`.
  2. **Level 1 (`Magnetic Basics`)**: Lacks a dedicated narrow passage, interactive step-by-step tutorial prompts (`Attract -> Pull -> Repel -> Enter Exit`), and exit-entry completion (`requireExitEntry`).
  3. **Level 2 (`Twin Blocks`)**: Currently implements 3 blocks rather than a dedicated 2-block Twin Blocks puzzle with distinct dual visual markings and `0/2`–`2/2` validation.
  4. **Level 3 (`Magnetic Corridors`)**: Lacks magnetic field obstruction zones (`obstructionZones`) and dedicated corridor/dead-end navigation design.
  5. **Physics Edge Cases**: Blocks scraped into tight wall corners can experience sticky friction or low-angle sliding stall without gentle corner separation / unstuck clamping and smooth velocity-ramped impulse bounds.
  6. **Duplicated Logic**: Level-specific UI labels, tutorial hints, and banner text are scattered across `levels.js`, `renderer.js`, and `game.js`.

## 4. Required Changes for Seven Levels
1. Introduce a centralized seven-level configuration & registry (`id`, `number`, `name`, `difficulty`, `mazeLayout`, `playerSpawn`, `blocks`, `targetZones`, `obstacles`, `magneticSettings`, `completionConditions`) with reusable level-loading and validation.
2. Enhance directional magnetic attraction/repulsion physics with smooth acceleration bounds, max velocity clamping, anti-stuck safety, and clear active-mode visual indicators.
3. Upgrade **Level 1** (narrow passage, interactive tutorial, exit-entry victory), redesign **Level 2** (**Twin Blocks** with 2 distinct blocks/targets & `0/2`–`2/2` validation), redesign **Level 3** (**Magnetic Corridors** with interconnected corridors, dead ends, moving/rotating obstacles, and magnetic field obstruction zones), and build **Level 4** (**Polarity Switch**).
4. Prepare architectural slots for **Level 5: Heavy Metal**, **Level 6: Chain Reaction**, and **Level 7: Magnetic Mastermind**.

## 5. Planned Seven-Level Structure
1. **Level 1: Magnetic Basics** — 1 block, 1 target, narrow passage, interactive tutorial, exit entry.
2. **Level 2: Twin Blocks** — 2 distinct blocks, 2 matching targets (`0/2 -> 1/2 -> 2/2`), narrow passages, obstacles.
3. **Level 3: Magnetic Corridors** — 3 blocks, interconnected corridors, dead ends, moving barriers, rotating obstacles, magnetic field obstruction zones.
4. **Level 4: Polarity Switch** — 3 blocks, magnetic switches, locked doors/gates, magnetic barriers, multi-section maze.
5. **Level 5: Heavy Metal** *(architecture stub; implemented in later commits)* — Heavy-mass blocks & force scaling.
6. **Level 6: Chain Reaction** *(architecture stub; implemented in later commits)* — Multi-block momentum transfer puzzles.
7. **Level 7: Magnetic Mastermind** *(architecture stub; implemented in later commits)* — Final boss combining all mechanics.

## 6. Technical Risks & Testing Requirements
- **Risks**: Block tunneling at high impulses, blocks snagging in narrow corridors or behind moving/rotating obstacles, target locks accidentally pulling already-seated blocks, and localStorage schema mismatch from the 5-level save state.
- **Testing Requirements**:
  - Syntax validation (`node --check`) on every JS module after each milestone.
  - Automated Matter.js physics tests for spawn clearance, wall collision, block-to-block collision, attraction/repulsion distance falloff, moving/rotating obstacles, obstruction zones, and switch/gate unlocking.
  - End-to-end integration tests verifying level loading, reset, pause, target counters, sequential unlocking, and victory screens.

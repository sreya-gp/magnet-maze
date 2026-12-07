# MAGNET MAZE — Seven-Level Expansion Audit & Development Plan

## 1. Existing Project Structure & Architecture
The project is a browser-native 2D physics puzzle game built on **HTML5**, **CSS3**, **JavaScript**, **Matter.js** (`vendor/matter.min.js`), and **HTML5 Canvas** without a build step:

- [index.html](index.html) — Multi-screen layout (`#screen-home`, `#screen-levels`, `#screen-howto`, `#screen-settings`, `#screen-game`), top HUD bar, canvas stage, side panel, pause/win/lose overlays, and mobile touch controls.
- [styles.css](styles.css) — Dark futuristic neon-blue/purple theme, responsive grid rules, and touch D-pad/polarity styling.
- [js/audio.js](js/audio.js) — `SoundManager` using Web Audio API for procedural ambient synth BGM and SFX.
- [js/storage.js](js/storage.js) — `SaveManager` managing `localStorage` (`magnetMazeSave_v4`), sequential level unlocking, star ratings, best scores/times, rank badges, and audio/touch preferences.
- [js/levels.js](js/levels.js) — Array `LEVELS` containing stage geometry, spawns, target zones, moving/rotating obstacles, magnetic barriers, switches, and locked gates.
- [js/renderer.js](js/renderer.js) — `MazeRenderer` (2D Canvas rendering for grid, walls, switches, gates, barriers, flux lines, particles, shockwaves, HUD banners) and `AmbientBackground` (menu particle network).
- [js/game.js](js/game.js) — `MagnetMazeGame` coordinating screen navigation, fixed-timestep Matter.js simulation (`FIXED_DT = 1000/60`), distance-dependent magnetic forces, collision filtering (`CATEGORY_WALL`, `CATEGORY_PLAYER`, `CATEGORY_BLOCK`, `CATEGORY_BARRIER`), target/switch validation, and win/lose flows.

## 2. Existing Working Features
- **Controls**: `Arrow Keys` / `W`/`S`/`D` movement, `A` Attraction, `R` Repulsion (no reset conflict), `Space` Stop & Recharge, `ESC` Pause/Back, plus mobile touch D-pad & polarity buttons.
- **Physics Engine**: Zero-gravity Matter.js world with collision categories, velocity clamping (`BLOCK_MAX_SPEED`), chamfered blocks (`chamfer: { radius: 7 }`), moving walls/obstacles, rotating cross turbines, magnetic barriers (blocking player only), and locked gates.
- **Progression & UI**: Home screen, Level Selection with 3-star ratings, How to Play, Settings, Energy Meter, Timer/Countdown + Lose overlay, and Level Complete / Victory overlays.

## 3. Current Level Implementation (Pre-Expansion Audit)
Currently `js/levels.js` defines 5 levels (`Magnetic Basics`, `Magnetic Challenges`, `Magnetic Mastermind`, `Polarity Reactor`, `Omega Singularity`). To cleanly deliver the structured **7-level campaign**, we will refactor the level registry into a formal 7-level configuration schema and iteratively build/upgrade Levels 1–4 across Commits 2–10 (and Levels 5–7 in subsequent commits).

## 4. Identified Bugs, Duplications & Architectural Limitations
1. **Hardcoded Level-Number Branches**: `js/game.js` (`renderChecklistUI`) and `js/renderer.js` (`drawBackground`) contain `if (level.number === ...)` branches instead of reading declarative level config fields (`floorLabels`, `tutorialSteps`, `completionConditions`).
2. **Level Registry Metadata**: `js/levels.js` lacks a centralized lookup/registry wrapper (`LEVEL_CONFIG`, `getLevelById`, `getRegisteredLevels`) and explicit `id`, `magneticSettings`, and `completionConditions` blocks per level.
3. **Physics Corner Friction & Anti-Stuck**: Blocks pushed hard into acute wall corners or pinched by moving obstacles lack an automatic gentle corner-unstuck / containment safeguard, and magnetic mode visual indicators on the player/canvas can be clearer (blue attraction / red repulsion cues).
4. **Target Validation & Exit Mechanics**: Level 1 currently auto-completes on target lock (`requireExitEntry` unset) rather than unlocking the exit and letting the player enter it. Level 2 lacks twin-block independent identity markings and `0/2 → 1/2 → 2/2` validation messaging.
5. **Magnetic Field Obstruction Zones**: Level 3 needs dedicated field-obstruction / dampening zones in addition to moving and rotating obstacles.
6. **Progression Coupling**: `SaveManager` currently couples `unlockedLevel` to `LEVELS.length` without separating `implemented` vs `registered` stages during multi-commit expansion.

## 5. Planned Seven-Level Structure
| Level | ID | Name | Core Mechanics & Progression |
|---|---|---|---|
| 1 | `level-1` | **Magnetic Basics** | 1 block, 1 target, narrow passage, interactive attraction/repulsion tutorial, exit entry |
| 2 | `level-2` | **Twin Blocks** | 2 distinct blocks (`B1`/`B2`), 2 independent targets, `0/2 → 1/2 → 2/2` validation |
| 3 | `level-3` | **Magnetic Corridors** | 3 blocks, narrow interconnected corridors, moving barriers, rotating obstacles, field obstruction zones |
| 4 | `level-4` | **Polarity Switch** | 3 blocks, sequential magnetic switches, locked gates, magnetic barriers |
| 5 | `level-5` | **Heavy Metal** | Heavy high-mass block mechanics, close-range polarity & energy management |
| 6 | `level-6` | **Chain Reaction** | Momentum transfer & multi-block chain-reaction puzzles |
| 7 | `level-7` | **Magnetic Mastermind** | Final boss combining all mechanics, multi-switch vaults & grand victory sequence |

## 6. Technical Risks & Testing Requirements
- **Tunneling / Stuck Blocks**: High repulsion impulses near thin walls or moving obstacles could wedge blocks; mitigate with sub-stepped/clamped velocities, chamfered bodies, and minimum corridor clearances (`>= 68px` for `42px` blocks).
- **Target Displacement**: Completed blocks must lock securely so attracting nearby blocks cannot pull an already-scored block out of its target zone.
- **Verification**: Run `node --check` on all JS modules, geometry overlap audits across all registered levels, and an automated Node + Matter.js integration harness verifying movement, attraction, repulsion, wall/block collisions, switch/gate state, target detection, restart, pause, and level progression after every milestone.

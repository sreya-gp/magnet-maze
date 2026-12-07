(function (global) {
  'use strict';

  function buildOuterWalls(w, h) {
    return [
      { x: w / 2, y: 12, w: w, h: 24, color: 'blue', isOuter: true },
      { x: w / 2, y: h - 12, w: w, h: 24, color: 'blue', isOuter: true },
      { x: 12, y: h / 2, w: 24, h: h, color: 'purple', isOuter: true },
      { x: w - 12, y: h / 2, w: 24, h: h, color: 'purple', isOuter: true }
    ];
  }

  function normalizeLevel(raw) {
    const magneticSettings = {
      maxRange: raw.magnetMaxRange || 500,
      hasEnergyMeter: raw.hasEnergyMeter !== false,
      energyDrain: raw.energyDrain ?? 10.0,
      energyRegen: raw.energyRegen ?? 18.0,
      attractScale: raw.attractScale ?? 1.0,
      repelScale: raw.repelScale ?? 1.0,
      ...(raw.magneticSettings || {})
    };

    const completionConditions = {
      requiredTargets: (raw.targetZones || []).length,
      requireAllSwitches: (raw.switches || []).length > 0,
      requireExitEntry: Boolean(raw.requireExitEntry),
      timeLimitMs: raw.timeLimitMs || null,
      ...(raw.completionConditions || {})
    };

    return {
      ...raw,
      name: raw.name || raw.subtitle,
      implemented: raw.implemented !== false,
      switches: raw.switches || [],
      lockedGates: raw.lockedGates || [],
      movingObstacles: raw.movingObstacles || [],
      rotatingObstacles: raw.rotatingObstacles || [],
      magneticBarriers: raw.magneticBarriers || [],
      obstructionZones: raw.obstructionZones || [],
      floorLabels: raw.floorLabels || [],
      magneticSettings,
      completionConditions,
      // Flat aliases kept for backward compatibility with renderer/physics
      magnetMaxRange: magneticSettings.maxRange,
      hasEnergyMeter: magneticSettings.hasEnergyMeter,
      energyDrain: magneticSettings.energyDrain,
      energyRegen: magneticSettings.energyRegen,
      requireExitEntry: completionConditions.requireExitEntry,
      timeLimitMs: completionConditions.timeLimitMs
    };
  }

  function createStubLevel({ id, number, code, name, difficulty, cardDesc }) {
    return normalizeLevel({
      id,
      number,
      code,
      name,
      title: 'MAGNET MAZE',
      subtitle: `Level ${number}: ${name}`,
      difficulty,
      implemented: false,
      threeStarScore: number * 1200 + 650,
      twoStarScore: number * 1200 + 350,
      cardDesc,
      width: 1050,
      height: 700,
      playerRadius: 21,
      blockSize: 42,
      magneticSettings: { maxRange: 520, hasEnergyMeter: true, energyDrain: 10, energyRegen: 18 },
      completionConditions: { requiredTargets: 1, requireAllSwitches: false, requireExitEntry: true, timeLimitMs: null },
      bannerTag: `LEVEL ${code} · ${name.toUpperCase()}`,
      bannerHtml: `${name} — upcoming sector in the 7-level campaign.`,
      tipTitle: 'Sector Briefing',
      tipCopy: 'Use Attraction (A) and Repulsion (R) strategically to deliver metal blocks into target zones.',
      objective: `Deliver the metal block to the target zone in ${name}.`,
      playerSpawn: { x: 140, y: 350 },
      blocks: [{ id: 1, x: 320, y: 350, label: 'Fe-1', color: '#00e5ff' }],
      targetZones: [{ id: 1, x: 860, y: 350, size: 76, label: 'TARGET 1', color: '#00e5ff' }],
      exitGate: { x: 525, y: 24, w: 128, h: 16, side: 'top' },
      walls: buildOuterWalls(1050, 700)
    });
  }

  const LEVELS = [
    normalizeLevel({
      id: 'level-1',
      number: 1,
      code: '01',
      name: 'Magnetic Basics',
      title: 'MAGNET MAZE',
      subtitle: 'Level 1: Magnetic Basics',
      difficulty: 'Beginner',
      interactiveTutorial: true,
      threeStarScore: 1850,
      twoStarScore: 1550,
      cardDesc: '1 Metal Block · Narrow Passage · Interactive Attraction/Repulsion Tutorial',
      width: 900,
      height: 600,
      playerRadius: 22,
      blockSize: 44,
      magneticSettings: {
        maxRange: 490,
        hasEnergyMeter: true,
        energyDrain: 5.5,
        energyRegen: 24.0
      },
      completionConditions: {
        requiredTargets: 1,
        requireAllSwitches: false,
        requireExitEntry: true,
        timeLimitMs: null
      },
      floorLabels: [
        { x: 40, y: 46, text: 'MAGNETIC BAY', box: { x: 26, y: 26, w: 196, h: 174 }, fill: 'rgba(0, 229, 255, 0.04)' },
        { x: 528, y: 458, text: 'NARROW PASSAGE' }
      ],
      bannerTag: 'INTERACTIVE TUTORIAL · STEP 1 / 4',
      bannerHtml:
        'Move up toward the bay and press <kbd class="kbd-attract">A</kbd> to activate <strong>BLUE Attraction</strong>.',
      tipTitle: 'Physics Tip',
      tipCopy:
        'Blue Attraction (A) pulls metal blocks toward you. Red Repulsion (R) pushes them away — ideal for launching through the Narrow Passage.',
      objective:
        'Use Attraction (A) to pull the metal block from its bay, then use Repulsion (R) to push it through the Narrow Passage into the Target Zone.',
      playerSpawn: { x: 115, y: 465 },
      blocks: [
        { id: 1, x: 96, y: 120, label: 'Fe', color: '#00e5ff' }
      ],
      targetZones: [
        { id: 1, x: 780, y: 454, size: 78, label: 'TARGET ZONE', color: '#00e5ff' }
      ],
      exitGate: { x: 760, y: 24, w: 126, h: 16, side: 'top' },
      walls: [
        ...buildOuterWalls(900, 600),
        // Starting bay shelf
        { x: 128, y: 215, w: 208, h: 26, color: 'purple' },
        // Upper central divider
        { x: 380, y: 165, w: 26, h: 282, color: 'blue' },
        // Target chamber ceiling
        { x: 758, y: 325, w: 236, h: 26, color: 'blue' },
        // Narrow passage walls (74px tall at y: 417..491)
        { x: 580, y: 405, w: 140, h: 24, color: 'purple' },
        { x: 580, y: 503, w: 140, h: 24, color: 'purple' },
        // Seal above & below narrow passage so player cannot bypass
        { x: 640, y: 365, w: 24, h: 56, color: 'blue' },
        { x: 640, y: 545, w: 24, h: 62, color: 'blue' },
        // Upper-right obstacle node
        { x: 615, y: 165, w: 46, h: 46, color: 'purple', isObstacle: true }
      ]
    }),

    normalizeLevel({
      id: 'level-2',
      number: 2,
      code: '02',
      name: 'Twin Blocks',
      title: 'MAGNET MAZE',
      subtitle: 'Level 2: Twin Blocks',
      difficulty: 'Intermediate',
      threeStarScore: 2950,
      twoStarScore: 2650,
      cardDesc: '2 Distinct Blocks (B1/B2) · 2 Targets · Narrow Passages · 2:00 Countdown',
      width: 1050,
      height: 700,
      playerRadius: 21,
      blockSize: 42,
      magneticSettings: {
        maxRange: 520,
        hasEnergyMeter: true,
        energyDrain: 9.5,
        energyRegen: 18.0
      },
      completionConditions: {
        requiredTargets: 2,
        requireAllSwitches: false,
        requireExitEntry: false,
        timeLimitMs: 120000
      },
      floorLabels: [
        { x: 448, y: 150, text: 'UPPER NARROW PASSAGE' },
        { x: 448, y: 558, text: 'LOWER NARROW PASSAGE' }
      ],
      bannerTag: 'LEVEL 2 · TWIN BLOCKS (02:00)',
      bannerHtml:
        'Attract &amp; repel <strong style="color:#00e5ff">B1 (◆ Cyan)</strong> into <strong>Target 1</strong> and <strong style="color:#fbbf24">B2 (◎ Amber)</strong> into <strong>Target 2</strong> before 02:00 expires!',
      tipTitle: 'Twin Block Tactics',
      tipCopy:
        'Each block has a unique symbol and color (◆ B1 / ◎ B2) and only locks in its matching target zone. Watch the shifting central hazard!',
      objective:
        'Guide B1 (Cyan ◆) into Target 1 and B2 (Amber ◎) into Target 2 through the narrow passages within 02:00.',
      playerSpawn: { x: 105, y: 350 },
      blocks: [
        { id: 1, x: 105, y: 125, label: 'B1', color: '#00e5ff', mark: 'diamond' },
        { id: 2, x: 105, y: 575, label: 'B2', color: '#fbbf24', mark: 'ring' }
      ],
      targetZones: [
        { id: 1, x: 935, y: 130, size: 78, label: 'TARGET 1', color: '#00e5ff', mark: 'diamond' },
        { id: 2, x: 935, y: 570, size: 78, label: 'TARGET 2', color: '#fbbf24', mark: 'ring' }
      ],
      exitGate: { x: 675, y: 676, w: 130, h: 16, side: 'bottom' },
      movingObstacles: [
        { x: 735, y: 350, w: 32, h: 86, axis: 'y', min: 210, max: 490, speed: 1.7, color: 'purple', kind: 'obstacle' }
      ],
      walls: [
        ...buildOuterWalls(1050, 700),
        // Starting bay dividers
        { x: 124, y: 235, w: 202, h: 26, color: 'purple' },
        { x: 124, y: 465, w: 202, h: 26, color: 'blue' },
        // Mid-arena obstacles
        { x: 350, y: 265, w: 46, h: 46, color: 'blue', isObstacle: true },
        { x: 350, y: 435, w: 46, h: 46, color: 'purple', isObstacle: true },
        // Upper narrow passage (72px tall at y: 110..182)
        { x: 525, y: 67, w: 180, h: 86, color: 'blue' },
        { x: 525, y: 194, w: 180, h: 24, color: 'blue' },
        // Lower narrow passage (72px tall at y: 518..590)
        { x: 525, y: 506, w: 180, h: 24, color: 'purple' },
        { x: 525, y: 633, w: 180, h: 86, color: 'purple' },
        // Target bay divider
        { x: 930, y: 350, w: 192, h: 26, color: 'purple' }
      ]
    }),

    normalizeLevel({
      id: 'level-3',
      number: 3,
      code: '03',
      name: 'Magnetic Corridors',
      title: 'MAGNET MAZE',
      subtitle: 'Level 3: Magnetic Corridors',
      difficulty: 'Advanced',
      threeStarScore: 4050,
      twoStarScore: 3750,
      cardDesc: '3 Blocks · Moving & Rotating Hazards · Field Obstruction Zones · Corridors',
      width: 1200,
      height: 800,
      playerRadius: 21,
      blockSize: 42,
      magneticSettings: {
        maxRange: 540,
        hasEnergyMeter: true,
        energyDrain: 10.0,
        energyRegen: 17.5
      },
      completionConditions: {
        requiredTargets: 3,
        requireAllSwitches: false,
        requireExitEntry: true,
        timeLimitMs: null
      },
      floorLabels: [
        { x: 400, y: 124, text: 'NORTH CORRIDOR' },
        { x: 482, y: 674, text: 'SOUTH CORRIDOR' },
        { x: 965, y: 582, text: 'CORNER ENTRY' }
      ],
      bannerTag: 'LEVEL 3 · MAGNETIC CORRIDORS & HAZARDS',
      bannerHtml:
        'Time past <strong>moving barriers</strong> &amp; <strong>rotating turbines</strong>, and avoid orange <strong>Flux Obstruction Zones</strong> that weaken your magnet!',
      tipTitle: 'Hazard & Field Tip',
      tipCopy:
        'Orange Flux Obstruction Zones dampen magnetic force by 75%. Reposition your magnet outside the zone for full pull/push power!',
      objective:
        'Deliver all three metal blocks past moving barriers, rotating turbines, and field obstruction zones into Targets 1–3, then enter the Exit Gate.',
      playerSpawn: { x: 105, y: 400 },
      blocks: [
        { id: 1, x: 100, y: 115, label: 'Fe-1', color: '#00e5ff', mark: 'diamond' },
        { id: 2, x: 105, y: 685, label: 'Fe-2', color: '#fbbf24', mark: 'ring' },
        { id: 3, x: 645, y: 400, label: 'Fe-3', color: '#c084fc' }
      ],
      targetZones: [
        { id: 1, x: 1085, y: 115, size: 76, label: 'TARGET 1', color: '#00e5ff', mark: 'diamond' },
        { id: 2, x: 1085, y: 395, size: 76, label: 'TARGET 2', color: '#fbbf24', mark: 'ring' },
        { id: 3, x: 1085, y: 675, size: 76, label: 'TARGET 3', color: '#c084fc' }
      ],
      exitGate: { x: 800, y: 24, w: 130, h: 16, side: 'top' },
      movingObstacles: [
        { x: 778, y: 205, w: 24, h: 92, axis: 'y', min: 120, max: 300, speed: 1.65, color: 'blue', kind: 'wall' },
        { x: 495, y: 510, w: 84, h: 24, axis: 'x', min: 445, max: 545, speed: 1.55, color: 'purple', kind: 'obstacle' }
      ],
      rotatingObstacles: [
        { x: 485, y: 295, length: 98, thickness: 18, speed: 0.022, color: 'purple' },
        { x: 745, y: 575, length: 96, thickness: 18, speed: -0.022, color: 'blue' }
      ],
      obstructionZones: [
        { x: 665, y: 115, w: 110, h: 90, label: 'FIELD OBSTRUCTION', attenuation: 0.25 },
        { x: 745, y: 710, w: 116, h: 86, label: 'FIELD OBSTRUCTION', attenuation: 0.25 }
      ],
      walls: [
        ...buildOuterWalls(1200, 800),
        // Upper-left bay & dead-end spur
        { x: 145, y: 220, w: 242, h: 24, color: 'purple' },
        { x: 180, y: 120, w: 24, h: 110, color: 'blue' },
        // Lower-left bay & dead-end spur
        { x: 145, y: 580, w: 242, h: 24, color: 'blue' },
        { x: 266, y: 690, w: 24, h: 110, color: 'purple' },
        // North narrow corridor (72px tall at y: 84..156)
        { x: 465, y: 54, w: 200, h: 60, color: 'blue' },
        { x: 465, y: 168, w: 200, h: 24, color: 'blue' },
        // South narrow corridor (72px tall at y: 634..706)
        { x: 545, y: 622, w: 190, h: 24, color: 'purple' },
        { x: 545, y: 741, w: 190, h: 70, color: 'purple' },
        // Interconnected central dividers
        { x: 375, y: 400, w: 24, h: 220, color: 'purple' },
        { x: 645, y: 315, w: 140, h: 24, color: 'blue' },
        { x: 645, y: 485, w: 140, h: 24, color: 'purple' },
        // Right target dividers & corner obstacles
        { x: 1010, y: 260, w: 332, h: 24, color: 'purple' },
        { x: 1010, y: 530, w: 332, h: 24, color: 'blue' },
        { x: 965, y: 135, w: 46, h: 46, color: 'blue', isObstacle: true },
        { x: 955, y: 395, w: 46, h: 46, color: 'purple', isObstacle: true },
        // Corner trap spur before Target 3 (72px gap above at y: 542..614)
        { x: 950, y: 695, w: 24, h: 162, color: 'purple' }
      ]
    }),

    normalizeLevel({
      id: 'level-4',
      number: 4,
      code: '04',
      name: 'Polarity Switch',
      title: 'MAGNET MAZE',
      subtitle: 'Level 4: Polarity Switch',
      difficulty: 'Expert',
      implemented: true,
      threeStarScore: 5250,
      twoStarScore: 4950,
      cardDesc: '3 Blocks · Magnetic Switches · Locked Doors · Magnetic Barrier · Sequential Logic',
      width: 1200,
      height: 800,
      playerRadius: 21,
      blockSize: 42,
      magneticSettings: {
        maxRange: 545,
        hasEnergyMeter: true,
        energyDrain: 10.0,
        energyRegen: 18.0
      },
      completionConditions: {
        requiredTargets: 3,
        requireAllSwitches: true,
        requireExitEntry: true,
        timeLimitMs: null
      },
      floorLabels: [
        { x: 40, y: 46, text: 'BARRIER VAULT', box: { x: 26, y: 26, w: 234, h: 208 }, fill: 'rgba(168, 85, 247, 0.04)' },
        { x: 375, y: 482, text: 'SECTION 2 · GATE A', box: { x: 362, y: 467, w: 366, h: 306 }, fill: 'rgba(0, 229, 255, 0.03)' },
        { x: 882, y: 48, text: 'EAST TARGET VAULT' }
      ],
      bannerTag: 'LEVEL 4 · POLARITY SWITCH',
      bannerHtml:
        'Attract <strong style="color:#00e5ff">Fe-1</strong> through the Magnetic Barrier onto <strong style="color:#00e5ff">SW-A</strong> to open <strong>Gate A</strong>, then hit <strong style="color:#c084fc">SW-B</strong> to open <strong>Gate B</strong>!',
      tipTitle: 'Switch Sequence',
      tipCopy:
        'Switches activate when a metal block rolls onto them. Activate SW-A first to unlock Section 2, then guide Fe-2 onto SW-B to open the East Target Vault.',
      objective:
        'Activate SW-A and SW-B in sequence to unlock Gate A and Gate B, seat all three blocks in Targets 1–3, and enter the Exit Gate.',
      playerSpawn: { x: 105, y: 400 },
      blocks: [
        { id: 1, x: 115, y: 130, label: 'Fe-1', color: '#00e5ff', mark: 'diamond' },
        { id: 2, x: 475, y: 650, label: 'Fe-2', color: '#fbbf24', mark: 'ring' },
        { id: 3, x: 600, y: 340, label: 'Fe-3', color: '#c084fc' }
      ],
      targetZones: [
        { id: 1, x: 1080, y: 120, size: 76, label: 'TARGET 1', color: '#00e5ff', mark: 'diamond' },
        { id: 2, x: 1080, y: 395, size: 76, label: 'TARGET 2', color: '#fbbf24', mark: 'ring' },
        { id: 3, x: 1080, y: 670, size: 76, label: 'TARGET 3', color: '#c084fc' }
      ],
      exitGate: { x: 650, y: 24, w: 130, h: 16, side: 'top' },
      switches: [
        { id: 'A', x: 475, y: 130, radius: 24, label: 'SW-A', color: '#00e5ff', linkX: 350, linkY: 515 },
        { id: 'B', x: 645, y: 560, radius: 24, label: 'SW-B', color: '#c084fc', linkX: 860, linkY: 225 }
      ],
      lockedGates: [
        { id: 'gateA', switchId: 'A', x: 350, y: 515, w: 24, h: 120, label: 'GATE A' },
        { id: 'gateB', switchId: 'B', x: 860, y: 225, w: 24, h: 130, label: 'GATE B' }
      ],
      magneticBarriers: [
        { id: 'barrier1', x: 270, y: 134, w: 20, h: 222, label: 'MAGNETIC BARRIER' }
      ],
      walls: [
        ...buildOuterWalls(1200, 800),
        // Section 1: Magnetic Barrier vault floor
        { x: 147, y: 245, w: 246, h: 24, color: 'purple' },
        // Section 2 enclosure (paired with GATE A)
        { x: 545, y: 455, w: 390, h: 24, color: 'blue' },
        { x: 740, y: 615, w: 24, h: 322, color: 'blue' },
        { x: 350, y: 676, w: 24, h: 200, color: 'purple' },
        // Section 3: East Target Vault enclosure (paired with GATE B)
        { x: 860, y: 92, w: 24, h: 136, color: 'purple' },
        { x: 860, y: 533, w: 24, h: 486, color: 'purple' },
        // Obstacles inside East Target Vault
        { x: 965, y: 255, w: 46, h: 46, color: 'blue', isObstacle: true },
        { x: 965, y: 535, w: 46, h: 46, color: 'purple', isObstacle: true }
      ]
    }),

    createStubLevel({
      id: 'level-5',
      number: 5,
      code: '05',
      name: 'Heavy Metal',
      difficulty: 'Expert',
      cardDesc: 'Heavy Ferromagnetic Core · Energy Discipline · Precision Polarity'
    }),

    createStubLevel({
      id: 'level-6',
      number: 6,
      code: '06',
      name: 'Chain Reaction',
      difficulty: 'Master',
      cardDesc: 'Momentum Transfers · Multi-Block Cascades · Kinetic Triggers'
    }),

    createStubLevel({
      id: 'level-7',
      number: 7,
      code: '07',
      name: 'Magnetic Mastermind',
      difficulty: 'Final Boss',
      cardDesc: 'Final Boss · All Mechanics Combined · Ultimate Containment Finale'
    })
  ];

  function getLevelById(id) {
    return LEVELS.find((lvl) => lvl.id === id) || null;
  }

  function getLevelByNumber(num) {
    return LEVELS.find((lvl) => lvl.number === num) || null;
  }

  function validateLevelConfig(lvl) {
    return Boolean(
      lvl &&
      lvl.id &&
      lvl.name &&
      lvl.difficulty &&
      lvl.playerSpawn &&
      Array.isArray(lvl.walls) &&
      Array.isArray(lvl.blocks) &&
      Array.isArray(lvl.targetZones) &&
      lvl.magneticSettings &&
      lvl.completionConditions
    );
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.LEVELS = LEVELS;
  global.MagnetMaze.LEVEL_REGISTRY = {
    levels: LEVELS,
    getLevelById,
    getLevelByNumber,
    validateLevelConfig,
    buildOuterWalls,
    normalizeLevel
  };
})(window);

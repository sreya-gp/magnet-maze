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
        requireExitEntry: false,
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
      cardDesc: 'Shifting Stage Geometry · 2:00 Countdown · Magnetic Barrier · Multi-Block',
      width: 1050,
      height: 700,
      playerRadius: 21,
      blockSize: 42,
      magneticSettings: {
        maxRange: 520,
        hasEnergyMeter: true,
        energyDrain: 10.5,
        energyRegen: 17.0
      },
      completionConditions: {
        requiredTargets: 3,
        requireAllSwitches: false,
        requireExitEntry: false,
        timeLimitMs: 120000
      },
      floorLabels: [
        { x: 775, y: 46, text: 'CONTAINMENT VAULT', box: { x: 755, y: 26, w: 268, h: 220 }, fill: 'rgba(168, 85, 247, 0.045)' },
        { x: 506, y: 345, text: 'NARROW PASSAGE' }
      ],
      bannerTag: 'LEVEL 2 · TWIN & MULTI-BLOCK PREP',
      bannerHtml:
        'Match all metal blocks to their targets before the <strong>2:00</strong> countdown expires. Press <kbd>Space</kbd> while moving to recharge Energy!',
      tipTitle: 'Tactical Guide',
      tipCopy:
        'Purple-cyan Magnetic Barriers block your magnet but let metal blocks pass through. Use Space while moving to regenerate Magnetic Energy.',
      objective:
        'Position all metal blocks in their matching Target Zones while managing Magnetic Energy and timing past shifting hazards.',
      playerSpawn: { x: 105, y: 345 },
      blocks: [
        { id: 1, x: 100, y: 585, label: 'Fe-1', color: '#00e5ff' },
        { id: 2, x: 405, y: 515, label: 'Fe-2', color: '#fbbf24' },
        { id: 3, x: 952, y: 125, label: 'Fe-3', color: '#c084fc' }
      ],
      targetZones: [
        { id: 1, x: 475, y: 105, size: 76, label: 'TARGET 1', color: '#00e5ff' },
        { id: 2, x: 935, y: 341, size: 76, label: 'TARGET 2', color: '#fbbf24' },
        { id: 3, x: 935, y: 585, size: 76, label: 'TARGET 3', color: '#c084fc' }
      ],
      exitGate: { x: 675, y: 676, w: 130, h: 16, side: 'bottom' },
      movingObstacles: [
        { x: 755, y: 340, w: 38, h: 74, axis: 'y', min: 330, max: 545, speed: 1.75, color: 'purple', kind: 'obstacle' }
      ],
      magneticBarriers: [
        { id: 'vaultBarrier', x: 745, y: 136, w: 20, h: 224, label: 'MAGNETIC BARRIER' }
      ],
      walls: [
        ...buildOuterWalls(1050, 700),
        { x: 127, y: 478, w: 206, h: 26, color: 'purple' },
        { x: 320, y: 590, w: 46, h: 46, color: 'blue', isObstacle: true },
        { x: 275, y: 238, w: 220, h: 26, color: 'blue' },
        { x: 569, y: 99, w: 28, h: 151, color: 'purple' },
        { x: 557, y: 293, w: 175, h: 28, color: 'blue' },
        { x: 557, y: 389, w: 175, h: 28, color: 'blue' },
        { x: 544, y: 593, w: 28, h: 166, color: 'purple' },
        { x: 880, y: 262, w: 292, h: 28, color: 'purple' },
        { x: 855, y: 125, w: 54, h: 54, color: 'blue', isObstacle: true },
        { x: 935, y: 443, w: 182, h: 26, color: 'blue' }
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
      cardDesc: '3+ Blocks · Narrow Corridors · Rotating & Moving Obstacles · Switches',
      width: 1200,
      height: 800,
      playerRadius: 21,
      blockSize: 42,
      heavyBlockSize: 50,
      magneticSettings: {
        maxRange: 540,
        hasEnergyMeter: true,
        energyDrain: 10.5,
        energyRegen: 17.5
      },
      completionConditions: {
        requiredTargets: 4,
        requireAllSwitches: true,
        requireExitEntry: true,
        timeLimitMs: null
      },
      floorLabels: [
        { x: 42, y: 570, text: 'HEAVY FOUNDRY', box: { x: 26, y: 548, w: 206, h: 226 }, fill: 'rgba(249, 115, 22, 0.045)' },
        { x: 366, y: 98, text: 'NARROW CORRIDOR' }
      ],
      bannerTag: 'LEVEL 3 · MAGNETIC CORRIDORS',
      bannerHtml:
        'Trigger switches (<strong style="color:#00e5ff">SW-A</strong>, <strong style="color:#c084fc">SW-B</strong>), seat all blocks into their targets, then drive into the <strong>Exit Gate</strong>!',
      tipTitle: 'Corridor Strategy',
      tipCopy:
        'Use narrow corridors and switches carefully to clear barriers and gates before guiding your magnet to the exit.',
      objective:
        'Activate Magnetic Switches, place all metal blocks into their Target Zones, and guide your magnet into the Exit Gate.',
      playerSpawn: { x: 105, y: 400 },
      blocks: [
        { id: 1, x: 105, y: 124, label: 'Fe-1', color: '#00e5ff' },
        { id: 2, x: 215, y: 124, label: 'Fe-2', color: '#fbbf24' },
        { id: 3, x: 640, y: 455, label: 'Fe-3', color: '#c084fc' },
        { id: 4, x: 115, y: 655, label: 'HEAVY', color: '#f97316', heavy: true }
      ],
      targetZones: [
        { id: 1, x: 965, y: 120, size: 76, label: 'TARGET 1', color: '#00e5ff' },
        { id: 2, x: 675, y: 685, size: 76, label: 'TARGET 2', color: '#fbbf24' },
        { id: 3, x: 1085, y: 665, size: 76, label: 'TARGET 3', color: '#c084fc' },
        { id: 4, x: 965, y: 385, size: 84, label: 'TARGET 4', color: '#f97316' }
      ],
      exitGate: { x: 1095, y: 24, w: 128, h: 16, side: 'top' },
      switches: [
        { id: 'A', x: 420, y: 124, radius: 24, label: 'SW-A', color: '#00e5ff', linkX: 878, linkY: 654 },
        { id: 'B', x: 540, y: 560, radius: 24, label: 'SW-B', color: '#c084fc', linkX: 936, linkY: 235 }
      ],
      lockedGates: [
        { id: 'gateB', switchId: 'B', x: 936, y: 235, w: 112, h: 24, label: 'GATE B' }
      ],
      magneticBarriers: [
        { id: 'barrierA', switchId: 'A', x: 878, y: 654, w: 20, h: 244, label: 'BARRIER A' }
      ],
      movingObstacles: [
        { x: 770, y: 185, w: 24, h: 88, axis: 'y', min: 115, max: 265, speed: 1.75, color: 'blue', kind: 'wall' },
        { x: 375, y: 435, w: 88, h: 24, axis: 'x', min: 295, max: 455, speed: 1.65, color: 'purple', kind: 'obstacle' }
      ],
      rotatingObstacles: [
        { x: 640, y: 300, length: 112, thickness: 18, speed: 0.024, color: 'purple' },
        { x: 385, y: 655, length: 100, thickness: 18, speed: -0.026, color: 'blue' }
      ],
      walls: [
        ...buildOuterWalls(1200, 800),
        { x: 139, y: 248, w: 232, h: 26, color: 'purple' },
        { x: 420, y: 54, w: 160, h: 60, color: 'blue' },
        { x: 420, y: 176, w: 160, h: 24, color: 'blue' },
        { x: 129, y: 533, w: 212, h: 26, color: 'purple' },
        { x: 540, y: 690, w: 26, h: 172, color: 'blue' },
        { x: 868, y: 129, w: 24, h: 212, color: 'purple' },
        { x: 1084, y: 235, w: 184, h: 24, color: 'purple' },
        { x: 1022, y: 519, w: 308, h: 26, color: 'blue' },
        { x: 1105, y: 385, w: 46, h: 46, color: 'purple', isObstacle: true },
        { x: 970, y: 635, w: 46, h: 46, color: 'blue', isObstacle: true }
      ]
    }),

    createStubLevel({
      id: 'level-4',
      number: 4,
      code: '04',
      name: 'Polarity Switch',
      difficulty: 'Expert',
      cardDesc: '3 Blocks · Magnetic Switches · Locked Doors · Sequential Gate Logic'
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

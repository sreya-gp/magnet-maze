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

  const LEVELS = [
    {
      number: 1,
      code: '01',
      title: 'MAGNET MAZE',
      subtitle: 'Level 1: Magnetic Basics',
      difficulty: 'Beginner',
      threeStarScore: 1850,
      twoStarScore: 1550,
      cardDesc: '1 Metal Block · 1 Target Zone · Gentle Energy · Beginner Tutorial',
      width: 900,
      height: 600,
      hasEnergyMeter: true,
      energyDrain: 5.5,
      energyRegen: 24.0,
      playerRadius: 22,
      blockSize: 44,
      magnetMaxRange: 490,
      bannerTag: 'QUICK TUTORIAL · LEVEL 1',
      bannerHtml:
        'Pull the metal block out of its starting bay using <kbd class="kbd-attract">A</kbd> <strong>Attract</strong>, steer it through the maze, and push it into the <strong>Target Zone</strong> with <kbd class="kbd-repel">R</kbd> <strong>Repel</strong>!',
      tipTitle: 'Physics Tip',
      tipCopy:
        'Magnetic force increases as your device gets closer to the metal block. Walls block both your magnet and the metal cube.',
      objective:
        'Pull the metal block from its starting bay using Attraction (A), guide it through the maze, and push it into the Target Zone using Repulsion (R).',
      playerSpawn: { x: 115, y: 495 },
      blocks: [
        { id: 1, x: 86, y: 112, label: 'Fe', color: '#00e5ff' }
      ],
      targetZones: [
        { id: 1, x: 785, y: 472, size: 78, label: 'TARGET ZONE', color: '#00e5ff' }
      ],
      exitGate: { x: 760, y: 24, w: 126, h: 16, side: 'top' },
      switches: [],
      lockedGates: [],
      movingObstacles: [],
      rotatingObstacles: [],
      magneticBarriers: [],
      walls: [
        ...buildOuterWalls(900, 600),
        // Starting alcove divider
        { x: 118, y: 215, w: 188, h: 26, color: 'purple' },
        // Upper central divider
        { x: 425, y: 150, w: 28, h: 252, color: 'blue' },
        // Lower-mid horizontal baffle
        { x: 410, y: 420, w: 260, h: 28, color: 'purple' },
        // Target bay upper barrier
        { x: 760, y: 356, w: 232, h: 26, color: 'blue' },
        // Upper-right obstacle node
        { x: 645, y: 175, w: 48, h: 48, color: 'purple', isObstacle: true }
      ]
    },
    {
      number: 2,
      code: '02',
      title: 'MAGNET MAZE',
      subtitle: 'Level 2: Magnetic Challenges',
      difficulty: 'Intermediate',
      threeStarScore: 2950,
      twoStarScore: 2650,
      timeLimitMs: 120000,
      cardDesc: '3 Blocks · Shifting Geometry · 2:00 Countdown · Magnetic Barrier',
      width: 1050,
      height: 700,
      hasEnergyMeter: true,
      energyDrain: 10.5,
      energyRegen: 17.0,
      playerRadius: 21,
      blockSize: 42,
      magnetMaxRange: 520,
      bannerTag: 'LEVEL 2 · MAGNETIC CHALLENGES',
      bannerHtml:
        'Match all 3 metal blocks (<strong style="color:#00e5ff">Fe-1</strong>, <strong style="color:#fbbf24">Fe-2</strong>, <strong style="color:#c084fc">Fe-3</strong>) to their targets. Press <kbd>Space</kbd> while moving to recharge Energy!',
      tipTitle: 'Tactical Guide',
      tipCopy:
        'Purple-cyan Magnetic Barriers block your magnet but let metal blocks pass through. Use Space while moving to regenerate Magnetic Energy.',
      objective:
        'Position all three metal blocks in their matching Target Zones while managing Magnetic Energy, navigating corners, a narrow passage, a moving obstacle, and a magnetic barrier.',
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
      switches: [],
      lockedGates: [],
      rotatingObstacles: [],
      movingObstacles: [
        {
          x: 755,
          y: 340,
          w: 38,
          h: 74,
          axis: 'y',
          min: 330,
          max: 545,
          speed: 1.75,
          color: 'purple',
          kind: 'obstacle'
        }
      ],
      magneticBarriers: [
        { id: 'vaultBarrier', x: 745, y: 136, w: 20, h: 224, label: 'MAGNETIC BARRIER' }
      ],
      walls: [
        ...buildOuterWalls(1050, 700),
        // Bottom-left corner shelf
        { x: 127, y: 478, w: 206, h: 26, color: 'purple' },
        // Bottom-left fixed obstacle (67px+ horizontal clearance from shelf)
        { x: 320, y: 590, w: 46, h: 46, color: 'blue', isObstacle: true },
        // Upper-left corner baffle
        { x: 275, y: 238, w: 220, h: 26, color: 'blue' },
        // Top-center divider protecting Target 1 pocket
        { x: 569, y: 99, w: 28, h: 151, color: 'purple' },
        // Narrow passage walls (68px vertical gap at y: 307..375 for Block 2)
        { x: 557, y: 293, w: 175, h: 28, color: 'blue' },
        { x: 557, y: 389, w: 175, h: 28, color: 'blue' },
        // Lower-center vertical divider
        { x: 544, y: 593, w: 28, h: 166, color: 'purple' },
        // Upper-right vault floor
        { x: 880, y: 262, w: 292, h: 28, color: 'purple' },
        // Fixed obstacle inside vault
        { x: 855, y: 125, w: 54, h: 54, color: 'blue', isObstacle: true },
        // Divider between Target 2 and Target 3 bays
        { x: 935, y: 443, w: 182, h: 26, color: 'blue' }
      ]
    },
    {
      number: 3,
      code: '03',
      title: 'MAGNET MAZE',
      subtitle: 'Level 3: Magnetic Mastermind',
      difficulty: 'Mastermind Boss',
      threeStarScore: 4050,
      twoStarScore: 3750,
      cardDesc: '4 Blocks · Heavy Core · Switches · Locked Gate · Rotating & Moving Hazards',
      width: 1200,
      height: 800,
      hasEnergyMeter: true,
      energyDrain: 10.5,
      energyRegen: 17.5,
      requireExitEntry: true,
      playerRadius: 21,
      blockSize: 42,
      heavyBlockSize: 50,
      magnetMaxRange: 540,
      bannerTag: 'LEVEL 3 · MAGNETIC MASTERMIND',
      bannerHtml:
        'Final Challenge: Trigger switches (<strong style="color:#00e5ff">SW-A</strong>, <strong style="color:#c084fc">SW-B</strong>), seat all 4 blocks including <strong style="color:#f97316">HEAVY Fe-4</strong>, then drive into the <strong>Exit Gate</strong>!',
      tipTitle: 'Mastermind Briefing',
      tipCopy:
        'Use chain reactions (slam Fe-1 into Fe-2) to trigger SW-A. Heavy Fe-4 resists magnetic pull and needs close range—use it to cross SW-B and unlock Gate B!',
      objective:
        'Activate both Magnetic Switches, place all four metal blocks (including the Heavy block) into their Target Zones, then guide your magnet into the Final Exit Gate.',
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
        // Upper-left bay shelf
        { x: 139, y: 248, w: 232, h: 26, color: 'purple' },
        // Upper narrow corridor (80px tall at y: 84..164 containing SW-A)
        { x: 420, y: 54, w: 160, h: 60, color: 'blue' },
        { x: 420, y: 176, w: 160, h: 24, color: 'blue' },
        // Lower-left Heavy Foundry shelf
        { x: 129, y: 533, w: 212, h: 26, color: 'purple' },
        // Lower-center vertical divider (84px gap above for SW-B)
        { x: 540, y: 690, w: 26, h: 172, color: 'blue' },
        // Top-right vault left enclosure wall (seals chamber behind GATE B)
        { x: 868, y: 129, w: 24, h: 212, color: 'purple' },
        // Top-right vault bottom solid section (paired with GATE B)
        { x: 1084, y: 235, w: 184, h: 24, color: 'purple' },
        // Mid-right / Bottom-right horizontal floor
        { x: 1022, y: 519, w: 308, h: 26, color: 'blue' },
        // Fixed obstacles on right side
        { x: 1105, y: 385, w: 46, h: 46, color: 'purple', isObstacle: true },
        { x: 970, y: 635, w: 46, h: 46, color: 'blue', isObstacle: true }
      ]
    }
  ];

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.LEVELS = LEVELS;
})(window);

(function (global) {
  'use strict';

  const TILE = {
    FLOOR: 0,
    WALL: 1,
    OBSTACLE: 2,
    TARGET: 3,
    PATH: 4
  };

  // Legend:
  // # = WALL, . = FLOOR, = = PATHWAY, O = OBSTACLE, T = TARGET
  const LEVEL_MAPS = {
    1: {
      code: '01',
      name: 'Magnetic Training Chamber',
      difficulty: 'BEGINNER',
      tileSize: 60, // 15 x 10 = 900 x 600
      timeLimitSec: null, // Unlimited time for training
      desc: 'Simple chamber with 2 alloy blocks and no moving hazards. Use E (Attract) and R (Repel) to place both blocks on their matching target pads.',
      instruction: 'Move with WASD / Arrows · Hold/Press [E] to Attract · [R] to Repel · [Space] to Stop & Recharge',
      playerSpawn: { col: 2, row: 5 },
      blocks: [
        { id: 1, col: 5, row: 3, label: 'Fe-1', color: '#38bdf8' },
        { id: 2, col: 5, row: 6, label: 'Fe-2', color: '#f43f5e' }
      ],
      targets: [
        { id: 1, col: 12, row: 3, label: 'T1', color: '#38bdf8' },
        { id: 2, col: 12, row: 6, label: 'T2', color: '#f43f5e' }
      ],
      movingObstacles: [],
      shiftingWalls: [],
      grid: [
        '###############',
        '#.............#',
        '#...===.===...#',
        '#...===.===.T.#',
        '#.............#',
        '#.....===.....#',
        '#...===.===.T.#',
        '#...===.===...#',
        '#.............#',
        '###############'
      ]
    },
    2: {
      code: '02',
      name: 'Shifting Magnetic Chamber',
      difficulty: 'INTERMEDIATE',
      tileSize: 50, // 18 x 12 = 900 x 600
      timeLimitSec: 120,
      desc: 'Larger maze with narrow pathways, 3 alloy blocks, shifting walls, temporary barriers, moving hazards, and a 02:00 countdown.',
      instruction: 'Avoid red hazard zones & beat the 02:00 timer! Combine [E] Attract and [R] Repel around shifting barriers.',
      playerSpawn: { col: 2, row: 6 },
      blocks: [
        { id: 1, col: 4, row: 2, label: 'Fe-1', color: '#38bdf8' },
        { id: 2, col: 8, row: 6, label: 'Fe-2', color: '#f43f5e' },
        { id: 3, col: 4, row: 9, label: 'Fe-3', color: '#fbbf24' }
      ],
      targets: [
        { id: 1, col: 15, row: 2, label: 'T1', color: '#38bdf8' },
        { id: 2, col: 15, row: 6, label: 'T2', color: '#f43f5e' },
        { id: 3, col: 15, row: 9, label: 'T3', color: '#fbbf24' }
      ],
      movingObstacles: [
        { x: 575, y: 180, w: 28, h: 68, axis: 'y', min: 100, max: 295, speed: 95, color: '#f43f5e' },
        { x: 575, y: 420, w: 28, h: 68, axis: 'y', min: 315, max: 500, speed: -95, color: '#f43f5e' }
      ],
      shiftingWalls: [
        { x: 350, y: 300, w: 26, h: 96, axis: 'y', min: 165, max: 435, speed: 60, color: '#38bdf8' }
      ],
      temporaryBarriers: [
        { x: 465, y: 165, w: 22, h: 110, periodSec: 6.0, activeRatio: 0.5, phaseSec: 0, label: 'TEMP BARRIER' },
        { x: 465, y: 435, w: 22, h: 110, periodSec: 6.0, activeRatio: 0.5, phaseSec: 3.0, label: 'TEMP BARRIER' }
      ],
      shiftingPlatforms: [
        { x: 250, y: 300, w: 72, h: 24, axis: 'x', min: 180, max: 310, speed: 48, color: '#38bdf8' }
      ],
      hazardZones: [
        { x: 645, y: 140, w: 68, h: 52, label: 'HAZARD' },
        { x: 645, y: 460, w: 68, h: 52, label: 'HAZARD' }
      ],
      grid: [
        '##################',
        '#..#...====...#..#',
        '#..=...====...=.T#',
        '#..#..O====O..#..#',
        '#.....======.....#',
        '#..#..======..#..#',
        '#..=...====...=.T#',
        '#..#..======..#..#',
        '#.....======.....#',
        '#..=...====...=.T#',
        '#..#..O====O..#..#',
        '##################'
      ]
    },
    3: {
      code: '03',
      name: 'Flux Corridors',
      difficulty: 'ADVANCED',
      tileSize: 60,
      timeLimitSec: null,
      desc: 'Navigate narrow metallic corridors and maneuver three alloy blocks into their target pads.',
      instruction: 'Master narrow corridors using [E] Attract, [R] Repel, and [Space] to recharge energy.',
      playerSpawn: { col: 1, row: 8 },
      blocks: [
        { id: 1, col: 3, row: 2, label: 'Fe-1', color: '#38bdf8' },
        { id: 2, col: 7, row: 4, label: 'Fe-2', color: '#f43f5e' },
        { id: 3, col: 4, row: 7, label: 'Fe-3', color: '#fbbf24' }
      ],
      targets: [
        { id: 1, col: 13, row: 2, label: 'T1', color: '#38bdf8' },
        { id: 2, col: 13, row: 5, label: 'T2', color: '#f43f5e' },
        { id: 3, col: 13, row: 7, label: 'T3', color: '#fbbf24' }
      ],
      movingObstacles: [],
      shiftingWalls: [],
      grid: [
        '###############',
        '#..O..===..#..#',
        '#.....===..=.T#',
        '#..##.===..O..#',
        '#..#..===..=..#',
        '#..#..###..=.T#',
        '#..===...===..#',
        '#..===.O.===.T#',
        '#..===...===..#',
        '###############'
      ]
    }
  };

  function charToTile(ch) {
    if (ch === '#') return TILE.WALL;
    if (ch === 'O') return TILE.OBSTACLE;
    if (ch === 'T') return TILE.TARGET;
    if (ch === '=') return TILE.PATH;
    return TILE.FLOOR;
  }

  class Maze {
    constructor(levelNum = 1) {
      this.tileSize = 60;
      this.levelNum = 1;
      this.cols = 15;
      this.rows = 10;
      this.width = 900;
      this.height = 600;
      this.tiles = [];
      this.targets = [];
      this.movingObstacles = [];
      this.shiftingWalls = [];
      this.temporaryBarriers = [];
      this.shiftingPlatforms = [];
      this.hazardZones = [];
      this.dynamicTime = 0;
      this.meta = LEVEL_MAPS[1];

      this.loadLevel(levelNum);
    }

    loadLevel(levelNum) {
      const def = LEVEL_MAPS[levelNum] || LEVEL_MAPS[1];
      this.levelNum = LEVEL_MAPS[levelNum] ? levelNum : 1;
      this.meta = def;
      this.tileSize = def.tileSize || 60;
      this.rows = def.grid.length;
      this.cols = def.grid[0].length;
      this.width = this.cols * this.tileSize;
      this.height = this.rows * this.tileSize;
      this.tiles = [];

      for (let r = 0; r < this.rows; r++) {
        const rowArr = [];
        for (let c = 0; c < this.cols; c++) {
          rowArr.push(charToTile(def.grid[r][c]));
        }
        this.tiles.push(rowArr);
      }

      this.targets = (def.targets || []).map((t) => ({
        id: t.id,
        col: t.col,
        row: t.row,
        label: t.label,
        color: t.color,
        x: t.col * this.tileSize + this.tileSize / 2,
        y: t.row * this.tileSize + this.tileSize / 2,
        size: Math.round(this.tileSize * 0.84),
        occupied: false
      }));

      this.movingObstacles = (def.movingObstacles || []).map((m) => ({
        ...m,
        dir: m.speed >= 0 ? 1 : -1,
        absSpeed: Math.abs(m.speed)
      }));

      this.shiftingWalls = (def.shiftingWalls || []).map((w) => ({
        ...w,
        dir: w.speed >= 0 ? 1 : -1,
        absSpeed: Math.abs(w.speed)
      }));

      this.temporaryBarriers = (def.temporaryBarriers || []).map((b) => ({
        ...b,
        active: true
      }));

      this.shiftingPlatforms = (def.shiftingPlatforms || []).map((p) => ({
        ...p,
        dir: p.speed >= 0 ? 1 : -1,
        absSpeed: Math.abs(p.speed)
      }));

      this.hazardZones = (def.hazardZones || []).map((z) => ({ ...z }));
      this.dynamicTime = 0;
    }

    updateDynamicGeometry(dtSec) {
      this.dynamicTime += dtSec;

      const advance = (item) => {
        if (item.axis === 'y') {
          item.y += item.absSpeed * item.dir * dtSec;
          if (item.y >= item.max) { item.y = item.max; item.dir = -1; }
          if (item.y <= item.min) { item.y = item.min; item.dir = 1; }
        } else {
          item.x += item.absSpeed * item.dir * dtSec;
          if (item.x >= item.max) { item.x = item.max; item.dir = -1; }
          if (item.x <= item.min) { item.x = item.min; item.dir = 1; }
        }
      };

      for (const m of this.movingObstacles) advance(m);
      for (const w of this.shiftingWalls) advance(w);
      for (const p of this.shiftingPlatforms) advance(p);

      for (const b of this.temporaryBarriers) {
        const phase = ((this.dynamicTime + (b.phaseSec || 0)) % b.periodSec) / b.periodSec;
        b.active = phase < (b.activeRatio ?? 0.5);
      }
    }

    hitsHazard(cx, cy, radius) {
      for (const z of this.hazardZones) {
        const left = z.x - z.w / 2;
        const top = z.y - z.h / 2;
        const closestX = Math.max(left, Math.min(cx, left + z.w));
        const closestY = Math.max(top, Math.min(cy, top + z.h));
        const dx = cx - closestX;
        const dy = cy - closestY;
        if (dx * dx + dy * dy < (radius * 0.72) ** 2) {
          return true;
        }
      }
      return false;
    }

    tileToWorld(col, row) {
      return {
        x: col * this.tileSize + this.tileSize / 2,
        y: row * this.tileSize + this.tileSize / 2
      };
    }

    getTile(col, row) {
      if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) {
        return TILE.WALL;
      }
      return this.tiles[row][col];
    }

    isSolid(col, row) {
      const t = this.getTile(col, row);
      return t === TILE.WALL || t === TILE.OBSTACLE;
    }

    getSolidRectsInRange(minX, minY, maxX, maxY) {
      const ts = this.tileSize;
      const c0 = Math.floor(minX / ts) - 1;
      const c1 = Math.floor(maxX / ts) + 1;
      const r0 = Math.floor(minY / ts) - 1;
      const r1 = Math.floor(maxY / ts) + 1;

      const rects = [];
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (this.isSolid(c, r)) {
            rects.push({ x: c * ts, y: r * ts, w: ts, h: ts });
          }
        }
      }

      for (const m of this.movingObstacles) {
        rects.push({ x: m.x - m.w / 2, y: m.y - m.h / 2, w: m.w, h: m.h });
      }
      for (const w of this.shiftingWalls) {
        rects.push({ x: w.x - w.w / 2, y: w.y - w.h / 2, w: w.w, h: w.h });
      }
      for (const b of this.temporaryBarriers) {
        if (b.active) {
          rects.push({ x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h });
        }
      }
      return rects;
    }

    collidesCircle(cx, cy, radius) {
      const rects = this.getSolidRectsInRange(cx - radius, cy - radius, cx + radius, cy + radius);
      for (const rect of rects) {
        const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
        const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
        const dx = cx - closestX;
        const dy = cy - closestY;
        if (dx * dx + dy * dy < radius * radius) {
          return true;
        }
      }
      return false;
    }

    collidesRect(x, y, size) {
      const half = size / 2;
      const minX = x - half;
      const maxX = x + half;
      const minY = y - half;
      const maxY = y + half;
      const rects = this.getSolidRectsInRange(minX, minY, maxX, maxY);
      for (const r of rects) {
        if (maxX > r.x && minX < r.x + r.w && maxY > r.y && minY < r.y + r.h) {
          return true;
        }
      }
      return false;
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.TILE = TILE;
  global.MagnetMaze.LEVEL_MAPS = LEVEL_MAPS;
  global.MagnetMaze.Maze = Maze;
})(window);

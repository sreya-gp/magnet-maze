(function (global) {
  'use strict';

  const TILE = {
    FLOOR: 0,
    WALL: 1,
    OBSTACLE: 2,
    TARGET: 3,
    PATH: 4
  };

  const TILE_SIZE = 60; // 15 cols x 10 rows = 900 x 600 canvas

  // Legend:
  // # = WALL, . = FLOOR, = = PATHWAY, O = OBSTACLE, T = TARGET
  const LEVEL_MAPS = {
    1: {
      code: '01',
      name: 'Magnetic Basics',
      desc: 'Use WASD or Arrow keys to move around the steel walls and push the alloy block into the target zone.',
      playerSpawn: { col: 2, row: 7 },
      blocks: [
        { id: 1, col: 5, row: 4, label: 'Fe-1', color: '#38bdf8' }
      ],
      grid: [
        '###############',
        '#..#..===..#..#',
        '#..#..===..#..#',
        '#..O..===.....#',
        '#.....===..O..#',
        '#..#..===..#..#',
        '#..#..===..#..#',
        '#.....===...T.#',
        '#..O..===.....#',
        '###############'
      ]
    },
    2: {
      code: '02',
      name: 'Twin Polarity',
      desc: 'Two alloy blocks require careful positioning around central steel obstacles into separate targets.',
      playerSpawn: { col: 2, row: 5 },
      blocks: [
        { id: 1, col: 5, row: 2, label: 'Fe-1', color: '#38bdf8' },
        { id: 2, col: 5, row: 7, label: 'Fe-2', color: '#f43f5e' }
      ],
      grid: [
        '###############',
        '#..#..===..#..#',
        '#..=..===..=.T#',
        '#..=..#O#..=..#',
        '#..=..===..=..#',
        '#..=..===..=..#',
        '#..=..#O#..=..#',
        '#..=..===..=.T#',
        '#..#..===..#..#',
        '###############'
      ]
    },
    3: {
      code: '03',
      name: 'Flux Corridors',
      desc: 'Navigate narrow metallic corridors and maneuver three alloy blocks into their target pads.',
      playerSpawn: { col: 1, row: 8 },
      blocks: [
        { id: 1, col: 3, row: 2, label: 'Fe-1', color: '#38bdf8' },
        { id: 2, col: 7, row: 4, label: 'Fe-2', color: '#f43f5e' },
        { id: 3, col: 4, row: 7, label: 'Fe-3', color: '#fbbf24' }
      ],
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
      this.tileSize = TILE_SIZE;
      this.levelNum = 1;
      this.cols = 15;
      this.rows = 10;
      this.width = this.cols * this.tileSize;
      this.height = this.rows * this.tileSize;
      this.tiles = [];
      this.targets = [];
      this.meta = LEVEL_MAPS[1];

      this.loadLevel(levelNum);
    }

    loadLevel(levelNum) {
      const def = LEVEL_MAPS[levelNum] || LEVEL_MAPS[1];
      this.levelNum = LEVEL_MAPS[levelNum] ? levelNum : 1;
      this.meta = def;
      this.rows = def.grid.length;
      this.cols = def.grid[0].length;
      this.width = this.cols * this.tileSize;
      this.height = this.rows * this.tileSize;
      this.tiles = [];
      this.targets = [];

      for (let r = 0; r < this.rows; r++) {
        const rowArr = [];
        for (let c = 0; c < this.cols; c++) {
          const tile = charToTile(def.grid[r][c]);
          rowArr.push(tile);
          if (tile === TILE.TARGET) {
            this.targets.push({
              col: c,
              row: r,
              x: c * this.tileSize + this.tileSize / 2,
              y: r * this.tileSize + this.tileSize / 2
            });
          }
        }
        this.tiles.push(rowArr);
      }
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
            rects.push({
              x: c * ts,
              y: r * ts,
              w: ts,
              h: ts
            });
          }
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
  global.MagnetMaze.TILE_SIZE = TILE_SIZE;
  global.MagnetMaze.LEVEL_MAPS = LEVEL_MAPS;
  global.MagnetMaze.Maze = Maze;
})(window);

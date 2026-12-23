(function (global) {
  'use strict';

  const MAGNET_CONFIG = {
    attractStrength: 580,
    repelStrength: 660,
    maxRange: 260,
    minDistance: 36,
    forceDecayExponent: 1.35,
    maxBlockSpeed: 290,
    energyMax: 100,
    energyDrainPerSec: 28,
    energyRegenPerSec: 20,
    cooldownReenableAt: 22
  };

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.radius = 18;
      this.accel = 1380;
      this.maxSpeed = 240;
      this.friction = 0.84;
      this.facingAngle = 0;
      this.animPhase = 0;
      this.moving = false;
      this.magneticMode = 'neutral'; // 'neutral' | 'attract' | 'repel'
    }

    reset(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.facingAngle = 0;
      this.moving = false;
      this.magneticMode = 'neutral';
    }

    update(dtSec, input, maze, blocks) {
      let ix = 0;
      let iy = 0;
      if (input.left) ix -= 1;
      if (input.right) ix += 1;
      if (input.up) iy -= 1;
      if (input.down) iy += 1;

      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;
        this.vx += ix * this.accel * dtSec;
        this.vy += iy * this.accel * dtSec;
        this.facingAngle = Math.atan2(iy, ix);
        this.moving = true;
      } else {
        this.moving = false;
      }

      const drag = Math.pow(this.friction, dtSec * 60);
      this.vx *= drag;
      this.vy *= drag;

      const speed = Math.hypot(this.vx, this.vy);
      if (speed > this.maxSpeed) {
        const s = this.maxSpeed / speed;
        this.vx *= s;
        this.vy *= s;
      } else if (speed < 2 && !this.moving) {
        this.vx = 0;
        this.vy = 0;
      }

      const nextX = this.x + this.vx * dtSec;
      if (!maze.collidesCircle(nextX, this.y, this.radius)) {
        this.x = nextX;
      } else {
        this.vx = 0;
      }

      const nextY = this.y + this.vy * dtSec;
      if (!maze.collidesCircle(this.x, nextY, this.radius)) {
        this.y = nextY;
      } else {
        this.vy = 0;
      }

      const pad = maze.tileSize + this.radius;
      this.x = Math.max(pad, Math.min(maze.width - pad, this.x));
      this.y = Math.max(pad, Math.min(maze.height - pad, this.y));

      for (const block of blocks) {
        this.resolveBlockCollision(block, maze);
      }

      this.animPhase += dtSec * (this.moving ? 9.5 : 3.2);
    }

    resolveBlockCollision(block, maze) {
      const half = block.size / 2;
      const closestX = Math.max(block.x - half, Math.min(this.x, block.x + half));
      const closestY = Math.max(block.y - half, Math.min(this.y, block.y + half));
      const dx = this.x - closestX;
      const dy = this.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= this.radius * this.radius) return;

      const dist = Math.sqrt(distSq);
      let nx = 1;
      let ny = 0;
      let overlap = this.radius;
      if (dist > 0.0001) {
        nx = dx / dist;
        ny = dy / dist;
        overlap = this.radius - dist;
      }

      if (!block.locked) {
        const pushX = -nx * overlap * 0.72;
        const pushY = -ny * overlap * 0.72;
        if (block.tryMove(pushX, pushY, maze)) {
          block.vx -= nx * 42;
          block.vy -= ny * 42;
        }
      }

      const pull = block.locked ? overlap : overlap * 0.4;
      const px = this.x + nx * pull;
      const py = this.y + ny * pull;
      if (!maze.collidesCircle(px, this.y, this.radius)) this.x = px;
      if (!maze.collidesCircle(this.x, py, this.radius)) this.y = py;
    }
  }

  class MetalBlock {
    constructor({ id, x, y, label, color, size = 40 }) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.size = size;
      this.label = label || `Fe-${id}`;
      this.color = color || '#38bdf8';
      this.friction = 0.87;
      this.maxSpeed = MAGNET_CONFIG.maxBlockSpeed;
      this.onTarget = false;
      this.locked = false;
      this.activeForce = 0;
    }

    tryMove(dx, dy, maze) {
      if (this.locked) return false;
      let moved = false;
      const nx = this.x + dx;
      if (Math.abs(dx) > 0.0001 && !maze.collidesRect(nx, this.y, this.size)) {
        this.x = nx;
        moved = true;
      }
      const ny = this.y + dy;
      if (Math.abs(dy) > 0.0001 && !maze.collidesRect(this.x, ny, this.size)) {
        this.y = ny;
        moved = true;
      }
      return moved;
    }

    applyMagneticForce(player, mode, dtSec, config = MAGNET_CONFIG) {
      this.activeForce = 0;
      if (this.locked || mode === 'neutral') return 0;

      const dx = this.x - player.x;
      const dy = this.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1 || dist > config.maxRange) return 0;

      const ux = dx / dist;
      const uy = dy / dist;
      const clamped = Math.max(config.minDistance, dist);
      const norm = Math.max(0, 1 - (clamped - config.minDistance) / (config.maxRange - config.minDistance));
      const falloff = Math.pow(norm, config.forceDecayExponent);
      this.activeForce = falloff;

      const baseStrength = mode === 'attract' ? config.attractStrength : config.repelStrength;
      const dirSign = mode === 'attract' ? -1 : 1;
      const accel = baseStrength * (0.28 + 0.72 * falloff);

      this.vx += ux * dirSign * accel * dtSec;
      this.vy += uy * dirSign * accel * dtSec;

      const spd = Math.hypot(this.vx, this.vy);
      if (spd > config.maxBlockSpeed) {
        const s = config.maxBlockSpeed / spd;
        this.vx *= s;
        this.vy *= s;
      }
      return falloff;
    }

    update(dtSec, maze) {
      if (this.locked) {
        this.vx = 0;
        this.vy = 0;
        return;
      }

      const drag = Math.pow(this.friction, dtSec * 60);
      this.vx *= drag;
      this.vy *= drag;

      const speed = Math.hypot(this.vx, this.vy);
      if (speed > this.maxSpeed) {
        const s = this.maxSpeed / speed;
        this.vx *= s;
        this.vy *= s;
      } else if (speed < 1.5) {
        this.vx = 0;
        this.vy = 0;
      }

      const nextX = this.x + this.vx * dtSec;
      if (!maze.collidesRect(nextX, this.y, this.size)) {
        this.x = nextX;
      } else {
        this.vx = 0;
      }

      const nextY = this.y + this.vy * dtSec;
      if (!maze.collidesRect(this.x, nextY, this.size)) {
        this.y = nextY;
      } else {
        this.vy = 0;
      }

      const pad = maze.tileSize + this.size / 2;
      this.x = Math.max(pad, Math.min(maze.width - pad, this.x));
      this.y = Math.max(pad, Math.min(maze.height - pad, this.y));

      // Individual target detection matching block.id === target.id
      this.onTarget = false;
      const matchingTarget = maze.targets.find((t) => t.id === this.id);
      if (matchingTarget && Math.hypot(this.x - matchingTarget.x, this.y - matchingTarget.y) < 22) {
        this.onTarget = true;
        this.locked = true;
        this.x = matchingTarget.x;
        this.y = matchingTarget.y;
        this.vx = 0;
        this.vy = 0;
        matchingTarget.occupied = true;
      }
    }

    static resolveBlockPairs(blocks, maze) {
      for (let i = 0; i < blocks.length; i++) {
        for (let j = i + 1; j < blocks.length; j++) {
          const a = blocks[i];
          const b = blocks[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = (a.size + b.size) / 2;
          const overlapX = minDist - Math.abs(dx);
          const overlapY = minDist - Math.abs(dy);

          if (overlapX > 0 && overlapY > 0) {
            if (overlapX < overlapY) {
              const sign = dx >= 0 ? 1 : -1;
              const shift = overlapX / 2;
              if (!a.locked) a.tryMove(-sign * shift, 0, maze);
              if (!b.locked) b.tryMove(sign * shift, 0, maze);
              if (!a.locked && !b.locked) {
                const avgVx = (a.vx + b.vx) * 0.5;
                a.vx = avgVx;
                b.vx = avgVx;
              }
            } else {
              const sign = dy >= 0 ? 1 : -1;
              const shift = overlapY / 2;
              if (!a.locked) a.tryMove(0, -sign * shift, maze);
              if (!b.locked) b.tryMove(0, sign * shift, maze);
              if (!a.locked && !b.locked) {
                const avgVy = (a.vy + b.vy) * 0.5;
                a.vy = avgVy;
                b.vy = avgVy;
              }
            }
          }
        }
      }
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.MAGNET_CONFIG = MAGNET_CONFIG;
  global.MagnetMaze.Player = Player;
  global.MagnetMaze.MetalBlock = MetalBlock;
})(window);

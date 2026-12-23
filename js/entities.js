(function (global) {
  'use strict';

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.radius = 19;
      this.accel = 1350;
      this.maxSpeed = 240;
      this.friction = 0.84;
      this.facingAngle = 0;
      this.animPhase = 0;
      this.moving = false;
    }

    reset(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.facingAngle = 0;
      this.moving = false;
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

      // Smooth damping & max speed cap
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

      // Axis-separated movement with tile collision resolution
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

      // Clamp to maze outer bounds
      const pad = maze.tileSize + this.radius;
      this.x = Math.max(pad, Math.min(maze.width - pad, this.x));
      this.y = Math.max(pad, Math.min(maze.height - pad, this.y));

      // Resolve player vs metal block collisions (allows smooth pushing)
      for (const block of blocks) {
        this.resolveBlockCollision(block, maze);
      }

      // Animation phase advances faster while moving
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
      let nx = 0;
      let ny = 0;
      let overlap = this.radius - dist;

      if (dist > 0.0001) {
        nx = dx / dist;
        ny = dy / dist;
      } else {
        nx = 1;
        ny = 0;
        overlap = this.radius;
      }

      // Push block away if space permits
      const pushX = -nx * overlap * 0.72;
      const pushY = -ny * overlap * 0.72;
      const blockMoved = block.tryMove(pushX, pushY, maze);
      if (blockMoved) {
        block.vx -= nx * 42;
        block.vy -= ny * 42;
      }

      // Push player back out of any remaining overlap
      const pPull = blockMoved ? overlap * 0.35 : overlap;
      const px = this.x + nx * pPull;
      const py = this.y + ny * pPull;
      if (!maze.collidesCircle(px, this.y, this.radius)) this.x = px;
      if (!maze.collidesCircle(this.x, py, this.radius)) this.y = py;
    }
  }

  class MetalBlock {
    constructor({ id, x, y, label, color }) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.size = 44;
      this.label = label || `Fe-${id}`;
      this.color = color || '#38bdf8';
      this.friction = 0.86;
      this.maxSpeed = 280;
      this.onTarget = false;
    }

    tryMove(dx, dy, maze) {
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

    update(dtSec, maze) {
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

      // Guarantee block stays strictly inside outer maze walls
      const pad = maze.tileSize + this.size / 2;
      this.x = Math.max(pad, Math.min(maze.width - pad, this.x));
      this.y = Math.max(pad, Math.min(maze.height - pad, this.y));

      // Check target zone overlap
      this.onTarget = false;
      for (const t of maze.targets) {
        if (Math.hypot(this.x - t.x, this.y - t.y) < 18) {
          this.onTarget = true;
          break;
        }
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
              a.tryMove(-sign * shift, 0, maze);
              b.tryMove(sign * shift, 0, maze);
              const avgVx = (a.vx + b.vx) * 0.5;
              a.vx = avgVx;
              b.vx = avgVx;
            } else {
              const sign = dy >= 0 ? 1 : -1;
              const shift = overlapY / 2;
              a.tryMove(0, -sign * shift, maze);
              b.tryMove(0, sign * shift, maze);
              const avgVy = (a.vy + b.vy) * 0.5;
              a.vy = avgVy;
              b.vy = avgVy;
            }
          }
        }
      }
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.Player = Player;
  global.MagnetMaze.MetalBlock = MetalBlock;
})(window);

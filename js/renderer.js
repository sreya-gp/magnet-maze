(function (global) {
  'use strict';

  const THEME = {
    bgDark: '#0b0f17',
    bgCenter: '#141c2b',
    gridLine: 'rgba(148, 163, 184, 0.08)',
    gridNode: 'rgba(56, 189, 248, 0.22)',
    steelFrame: '#334155',
    northPole: '#38bdf8',
    southPole: '#f43f5e',
    metalCore: '#94a3b8'
  };

  class MagneticBackground {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.width = 1280;
      this.height = 720;
      this.particles = [];
      this.elapsed = 0;

      if (this.canvas && this.ctx) {
        this.resize();
        this.seedParticles();
      }
    }

    resize() {
      if (!this.canvas || !this.ctx) return;
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.width = global.innerWidth || 1280;
      this.height = global.innerHeight || 720;
      this.canvas.width = this.width * dpr;
      this.canvas.height = this.height * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    seedParticles() {
      this.particles = [];
      const count = 42;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 0.55,
          vy: (Math.random() - 0.5) * 0.55,
          radius: 1.5 + Math.random() * 2.2,
          pole: i % 2 === 0 ? 'N' : 'S'
        });
      }
    }

    updateAndRender(dtSec) {
      if (!this.ctx) return;
      this.elapsed += dtSec;

      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);

      // Animated magnetic pole attractors drifting slowly
      const northX = w * 0.28 + Math.cos(this.elapsed * 0.35) * 70;
      const northY = h * 0.42 + Math.sin(this.elapsed * 0.42) * 55;
      const southX = w * 0.72 + Math.cos(this.elapsed * 0.3 + Math.PI) * 70;
      const southY = h * 0.58 + Math.sin(this.elapsed * 0.38 + Math.PI) * 55;

      // Subtle flux rings around poles
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const phase = (this.elapsed * 0.25 + i / 3) % 1;
        const r = 45 + phase * 190;
        const alpha = (1 - phase) * 0.14;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([8, 10]);

        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(northX, northY, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(244, 63, 94, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(southX, southY, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Move & draw metallic particles with flux links
      const stepScale = dtSec * 60;
      for (const p of this.particles) {
        const targetX = p.pole === 'N' ? southX : northX;
        const targetY = p.pole === 'N' ? southY : northY;
        const dx = targetX - p.x;
        const dy = targetY - p.y;
        const dist = Math.max(80, Math.hypot(dx, dy));

        p.vx += (dx / dist) * 0.008 * stepScale;
        p.vy += (dy / dist) * 0.008 * stepScale;
        p.vx *= 0.992;
        p.vy *= 0.992;

        p.x += p.vx * stepScale;
        p.y += p.vy * stepScale;

        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h;
        if (p.y > h) p.y = 0;
      }

      for (let i = 0; i < this.particles.length; i++) {
        const a = this.particles[i];
        for (let j = i + 1; j < this.particles.length; j++) {
          const b = this.particles[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) {
            const alpha = (1 - d / 130) * 0.14;
            ctx.strokeStyle = a.pole === b.pole
              ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
              : `rgba(244, 63, 94, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const p of this.particles) {
        ctx.fillStyle = p.pole === 'N' ? THEME.northPole : THEME.southPole;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 900;
      this.height = 600;
      this.configure(this.width, this.height);
    }

    configure(width, height) {
      this.width = width;
      this.height = height;
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.canvas.width = width * dpr;
      this.canvas.height = height * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    render(state) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      if (state.maze) {
        this.drawMazeTiles(ctx, state.maze, state.elapsed);
        this.drawTargetZones(ctx, state.maze, state.elapsed);
        this.drawDynamicGeometry(ctx, state.maze);
      } else {
        this.drawMetallicFloor(ctx);
        this.drawChamberBorder(ctx);
      }

      if (state.player && state.blocks) {
        this.drawMagneticFieldEffects(
          ctx,
          state.player,
          state.blocks,
          state.shockwaves || [],
          state.particles || [],
          state.elapsed
        );
      }

      if (state.blocks) {
        for (const block of state.blocks) {
          this.drawMetalBlock(ctx, block);
        }
      }

      if (state.player) {
        this.drawPlayer(ctx, state.player, state.elapsed);
      } else {
        this.drawMagneticFieldPreview(ctx, state);
        this.drawMagneticCore(ctx, state);
      }
    }

    drawTargetZones(ctx, maze, elapsed) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4);
      for (const t of maze.targets) {
        const half = t.size / 2;
        const col = t.occupied ? '#4ade80' : t.color;
        ctx.save();
        ctx.fillStyle = t.occupied ? 'rgba(74, 222, 128, 0.24)' : 'rgba(15, 23, 42, 0.65)';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(t.x - half, t.y - half, t.size, t.size);
        ctx.fillRect(t.x - half, t.y - half, t.size, t.size);
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(t.x, t.y, 10 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.font = '800 9.5px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.occupied ? `${t.label} ✓` : t.label, t.x, t.y - half - 9);
        ctx.restore();
      }
    }

    drawDynamicGeometry(ctx, maze) {
      // Dangerous hazard zones
      for (const z of maze.hazardZones || []) {
        const x = z.x - z.w / 2;
        const y = z.y - z.h / 2;
        ctx.save();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.fillRect(x, y, z.w, z.h);
        ctx.strokeRect(x, y, z.w, z.h);
        ctx.setLineDash([]);
        ctx.fillStyle = '#fda4af';
        ctx.font = '800 9px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(z.label || 'HAZARD', z.x, z.y);
        ctx.restore();
      }

      // Shifting platforms
      for (const p of maze.shiftingPlatforms || []) {
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.fillRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
        ctx.strokeRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
        ctx.restore();
      }

      // Shifting walls
      for (const w of maze.shiftingWalls || []) {
        ctx.save();
        ctx.fillStyle = '#1d2b3f';
        ctx.strokeStyle = w.color || '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.fillRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h);
        ctx.strokeRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h);
        ctx.restore();
      }

      // Temporary barriers (active vs open cycle)
      for (const b of maze.temporaryBarriers || []) {
        const x = b.x - b.w / 2;
        const y = b.y - b.h / 2;
        ctx.save();
        if (b.active) {
          ctx.fillStyle = 'rgba(168, 85, 247, 0.28)';
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2.4;
          ctx.fillRect(x, y, b.w, b.h);
          ctx.strokeRect(x, y, b.w, b.h);
        } else {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 6]);
          ctx.strokeRect(x, y, b.w, b.h);
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      // Moving obstacles
      for (const m of maze.movingObstacles || []) {
        ctx.save();
        ctx.fillStyle = '#2d1624';
        ctx.strokeStyle = m.color || '#f43f5e';
        ctx.lineWidth = 2.2;
        ctx.fillRect(m.x - m.w / 2, m.y - m.h / 2, m.w, m.h);
        ctx.strokeRect(m.x - m.w / 2, m.y - m.h / 2, m.w, m.h);
        ctx.fillStyle = '#fda4af';
        ctx.beginPath();
        ctx.arc(m.x, m.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawMagneticFieldEffects(ctx, player, blocks, shockwaves, particles, elapsed) {
      ctx.save();

      // Magnetic particles
      for (const pt of particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Expanding repulsion shockwaves
      for (const sw of shockwaves) {
        ctx.strokeStyle = `rgba(244, 63, 94, ${Math.max(0, sw.alpha).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (player.magneticMode !== 'neutral') {
        const isAttract = player.magneticMode === 'attract';
        const color = isAttract ? '#38bdf8' : '#f43f5e';

        for (let i = 0; i < 3; i++) {
          const phase = (elapsed * 1.5 + i / 3) % 1;
          const r = isAttract ? 24 + (1 - phase) * 58 : 24 + phase * 62;
          const alpha = (isAttract ? phase : 1 - phase) * 0.4;
          ctx.strokeStyle = isAttract
            ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
            : `rgba(244, 63, 94, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(player.x, player.y, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Flux lines to affected blocks
        for (const blk of blocks) {
          if (blk.locked || blk.activeForce <= 0.01) continue;
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.25 + blk.activeForce * 0.55;
          ctx.lineWidth = 1.6 + blk.activeForce * 1.6;
          ctx.setLineDash([7, 6]);
          ctx.lineDashOffset = isAttract ? elapsed * 65 : -elapsed * 65;
          ctx.beginPath();
          ctx.moveTo(player.x, player.y);
          ctx.lineTo(blk.x, blk.y);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      ctx.restore();
    }

    drawMazeTiles(ctx, maze, elapsed) {
      const { TILE } = global.MagnetMaze;
      const ts = maze.tileSize;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4);

      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          const tile = maze.tiles[r][c];
          const x = c * ts;
          const y = r * ts;

          // Base floor tile
          ctx.fillStyle = (r + c) % 2 === 0 ? '#0d131d' : '#101724';
          ctx.fillRect(x, y, ts, ts);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);

          if (tile === TILE.PATH) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
            ctx.fillRect(x + 4, y + 4, ts - 8, ts - 8);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
            ctx.strokeRect(x + 4.5, y + 4.5, ts - 9, ts - 9);
          } else if (tile === TILE.WALL) {
            ctx.fillStyle = '#1e2736';
            ctx.fillRect(x, y, ts, ts);
            ctx.strokeStyle = '#3c4a60';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 1, y + 1, ts - 2, ts - 2);
            ctx.fillStyle = '#283447';
            ctx.fillRect(x + 6, y + 6, ts - 12, ts - 12);
          } else if (tile === TILE.OBSTACLE) {
            ctx.fillStyle = '#241a29';
            ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 3, y + 3, ts - 6, ts - 6);
            ctx.beginPath();
            ctx.moveTo(x + 10, y + 10);
            ctx.lineTo(x + ts - 10, y + ts - 10);
            ctx.moveTo(x + ts - 10, y + 10);
            ctx.lineTo(x + 10, y + ts - 10);
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
            ctx.stroke();
          } else if (tile === TILE.TARGET) {
            const cx = x + ts / 2;
            const cy = y + ts / 2;
            ctx.fillStyle = `rgba(34, 197, 94, ${(0.1 + pulse * 0.1).toFixed(3)})`;
            ctx.fillRect(x + 4, y + 4, ts - 8, ts - 8);
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 4]);
            ctx.strokeRect(x + 5, y + 5, ts - 10, ts - 10);
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(cx, cy, 8 + pulse * 2, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    }

    drawMetalBlock(ctx, block) {
      const half = block.size / 2;
      const borderCol = block.onTarget ? '#4ade80' : block.color;

      ctx.save();
      ctx.translate(block.x, block.y);
      ctx.shadowColor = borderCol;
      ctx.shadowBlur = block.onTarget ? 16 : 8;

      const grad = ctx.createLinearGradient(-half, -half, half, half);
      grad.addColorStop(0, '#475569');
      grad.addColorStop(0.5, '#1e293b');
      grad.addColorStop(1, '#334155');
      ctx.fillStyle = grad;
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 2.4;
      ctx.fillRect(-half, -half, block.size, block.size);
      ctx.strokeRect(-half, -half, block.size, block.size);

      // Corner rivets
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#cbd5e1';
      const off = half - 7;
      [[-off, -off], [off, -off], [-off, off], [off, off]].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Center core label
      ctx.fillStyle = borderCol;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090d16';
      ctx.font = '800 8.5px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(block.label, 0, 0.5);
      ctx.restore();
    }

    drawPlayer(ctx, player) {
      const pulse = Math.sin(player.animPhase) * (player.moving ? 2.4 : 1.1);
      const r = player.radius;

      ctx.save();
      ctx.translate(player.x, player.y);

      // Subtle animated aura ring
      ctx.strokeStyle = player.moving ? 'rgba(56, 189, 248, 0.55)' : 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4 + pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Rotate chassis to face movement direction
      ctx.rotate(player.facingAngle);

      ctx.fillStyle = '#131b29';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // North / South dipole arcs
      ctx.lineWidth = 4;
      ctx.strokeStyle = THEME.northPole;
      ctx.beginPath();
      ctx.arc(0, 0, r - 4, -Math.PI * 0.48, Math.PI * 0.48);
      ctx.stroke();

      ctx.strokeStyle = THEME.southPole;
      ctx.beginPath();
      ctx.arc(0, 0, r - 4, Math.PI * 0.52, Math.PI * 1.48);
      ctx.stroke();

      // Forward pointer triangle
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(r - 1, 0);
      ctx.lineTo(r - 8, -4.5);
      ctx.lineTo(r - 8, 4.5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    drawMetallicFloor(ctx) {
      const w = this.width;
      const h = this.height;

      const bg = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.65);
      bg.addColorStop(0, THEME.bgCenter);
      bg.addColorStop(1, THEME.bgDark);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const step = 45;
      ctx.strokeStyle = THEME.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      ctx.fillStyle = THEME.gridNode;
      for (let x = step * 2; x < w; x += step * 2) {
        for (let y = step * 2; y < h; y += step * 2) {
          ctx.beginPath();
          ctx.arc(x, y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawChamberBorder(ctx) {
      ctx.save();
      ctx.strokeStyle = THEME.steelFrame;
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, this.width - 28, this.height - 28);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(20, 20, this.width - 40, this.height - 40);
      ctx.restore();
    }

    drawMagneticFieldPreview(ctx, state) {
      const cx = this.width / 2;
      const cy = this.height / 2;

      ctx.save();
      for (let i = 0; i < 3; i++) {
        const phase = (state.elapsed * 0.45 + i / 3) % 1;
        const radius = 38 + phase * 115;
        const alpha = (1 - phase) * 0.35;

        ctx.strokeStyle = i % 2 === 0
          ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
          : `rgba(244, 63, 94, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawMagneticCore(ctx, state) {
      const cx = this.width / 2;
      const cy = this.height / 2;
      const angle = state.elapsed * 0.55;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.lineWidth = 5;
      ctx.strokeStyle = THEME.northPole;
      ctx.beginPath();
      ctx.arc(0, 0, 24, Math.PI * 0.58, Math.PI * 1.42);
      ctx.stroke();

      ctx.strokeStyle = THEME.southPole;
      ctx.beginPath();
      ctx.arc(0, 0, 24, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.metalCore;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawStatusOverlay(ctx, state) {
      ctx.save();
      ctx.font = '700 12px Consolas, monospace';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
      ctx.textAlign = 'center';
      ctx.fillText(
        `LEVEL ${state.stage} CHAMBER · LOOP ACTIVE (${state.fps || 60} FPS)`,
        this.width / 2,
        this.height - 34
      );
      ctx.restore();
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.Renderer = Renderer;
  global.MagnetMaze.MagneticBackground = MagneticBackground;
})(window);

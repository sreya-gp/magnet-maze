(function (global) {
  'use strict';

  const COLORS = {
    bg: '#050814',
    grid: 'rgba(56, 189, 248, 0.065)',
    gridAccent: 'rgba(168, 85, 247, 0.12)',
    blueNeon: '#00e5ff',
    blueFill: '#0b1e36',
    purpleNeon: '#a855f7',
    purpleFill: '#1a1033',
    attract: '#00e5ff',
    repel: '#fb7185',
    off: '#94a3b8',
    green: '#22c55e',
    greenBright: '#4ade80'
  };

  class AmbientBackground {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.nodes = [];
      if (this.canvas && this.ctx) {
        this.resize();
        this.seed();
      }
    }

    resize() {
      if (!this.canvas || !this.ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      this.width = w;
      this.height = h;
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    seed() {
      this.nodes = [];
      const count = 34;
      for (let i = 0; i < count; i++) {
        this.nodes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          r: 1.5 + Math.random() * 2.2,
          color: i % 2 === 0 ? '#00e5ff' : '#a855f7'
        });
      }
    }

    render(dtSec) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);

      for (const n of this.nodes) {
        n.x += n.vx * (dtSec * 60);
        n.y += n.vy * (dtSec * 60);
        if (n.x < 0) n.x = w;
        if (n.x > w) n.x = 0;
        if (n.y < 0) n.y = h;
        if (n.y > h) n.y = 0;
      }

      ctx.save();
      for (let i = 0; i < this.nodes.length; i++) {
        const a = this.nodes[i];
        for (let j = i + 1; j < this.nodes.length; j++) {
          const b = this.nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 145) {
            const alpha = (1 - dist / 145) * 0.16;
            ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const n of this.nodes) {
        ctx.fillStyle = n.color;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  class MazeRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.logicalWidth = 900;
      this.logicalHeight = 600;
    }

    configure(width, height) {
      this.logicalWidth = width;
      this.logicalHeight = height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = width * dpr;
      this.canvas.height = height * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    render(state) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);

      this.drawBackground(ctx, state);
      this.drawObstructionZones(ctx, state);
      this.drawSwitchConduits(ctx, state);
      this.drawSwitches(ctx, state);
      this.drawTargetZones(ctx, state);
      this.drawExitGate(ctx, state);
      this.drawMagneticBarriers(ctx, state);
      this.drawLockedGates(ctx, state);
      this.drawMagneticField(ctx, state);
      this.drawWalls(ctx, state);
      this.drawMovingObstacles(ctx, state);
      this.drawRotatingObstacles(ctx, state);
      this.drawMetalBlocks(ctx, state);
      this.drawPlayerMagnet(ctx, state);
      this.drawEffects(ctx, state);

      if (state.targetCompleted) {
        this.drawTargetCompletedBanner(ctx, state);
      }
    }

    drawBackground(ctx, state) {
      const w = this.logicalWidth;
      const h = this.logicalHeight;

      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, w, h);

      const grad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.62);
      grad.addColorStop(0, 'rgba(14, 30, 62, 0.42)');
      grad.addColorStop(1, 'rgba(5, 8, 20, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const step = 40;
      ctx.lineWidth = 1;
      ctx.strokeStyle = COLORS.grid;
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

      ctx.fillStyle = COLORS.gridAccent;
      for (let x = step * 2; x < w; x += step * 2) {
        for (let y = step * 2; y < h; y += step * 2) {
          ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
        }
      }

      if (Array.isArray(state.level.floorLabels)) {
        ctx.save();
        ctx.font = '600 10px Consolas, monospace';
        for (const fl of state.level.floorLabels) {
          if (fl.box) {
            ctx.fillStyle = fl.fill || 'rgba(0, 229, 255, 0.04)';
            ctx.fillRect(fl.box.x, fl.box.y, fl.box.w, fl.box.h);
          }
          ctx.fillStyle = fl.color || 'rgba(148, 163, 184, 0.58)';
          ctx.fillText(fl.text, fl.x, fl.y);
        }
        ctx.restore();
      }
    }

    drawObstructionZones(ctx, state) {
      const zones = state.level.obstructionZones || [];
      if (zones.length === 0) return;

      const pulse = 0.5 + 0.5 * Math.sin(state.animTime * 4.5);
      for (const z of zones) {
        const x = z.x - z.w / 2;
        const y = z.y - z.h / 2;
        ctx.save();
        ctx.fillStyle = `rgba(249, 115, 22, ${0.09 + pulse * 0.06})`;
        ctx.strokeStyle = `rgba(251, 146, 60, ${0.55 + pulse * 0.25})`;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -state.animTime * 22;
        this.roundRect(ctx, x, y, z.w, z.h, 10);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        // Subtle hazard diagonal lines inside zone
        ctx.beginPath();
        ctx.rect(x + 4, y + 4, z.w - 8, z.h - 8);
        ctx.clip();
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.14)';
        ctx.lineWidth = 2;
        for (let dx = -z.h; dx < z.w + z.h; dx += 18) {
          ctx.moveTo(x + dx, y);
          ctx.lineTo(x + dx - z.h, y + z.h);
        }
        ctx.stroke();

        ctx.font = '800 8.5px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(253, 186, 116, 0.85)';
        ctx.fillText(z.label || 'FIELD OBSTRUCTION', z.x, y + 14);
        ctx.restore();
      }
    }

    drawSwitchConduits(ctx, state) {
      if (state.switches.length === 0) return;
      ctx.save();
      for (const sw of state.switches) {
        ctx.strokeStyle = sw.activated ? COLORS.greenBright : this.hexToRgba(sw.color, 0.28);
        ctx.lineWidth = sw.activated ? 2.5 : 1.5;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -state.animTime * 28;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo(sw.linkX, sw.linkY);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawSwitches(ctx, state) {
      for (const sw of state.switches) {
        const pulse = 0.5 + 0.5 * Math.sin(state.animTime * 5);
        const color = sw.activated ? COLORS.greenBright : sw.color;

        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = sw.activated ? 18 : 10 + pulse * 6;
        ctx.fillStyle = sw.activated ? 'rgba(34, 197, 94, 0.24)' : this.hexToRgba(sw.color, 0.12);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;

        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius * 0.52, 0, Math.PI * 2);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.font = '800 9.5px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.fillText(sw.activated ? `${sw.label} ON` : sw.label, sw.x, sw.y + sw.radius + 14);
        ctx.restore();
      }
    }

    drawWalls(ctx, state) {
      for (const body of state.walls) {
        const meta = body.renderMeta;
        const isBlue = meta.color === 'blue';
        const strokeColor = isBlue ? COLORS.blueNeon : COLORS.purpleNeon;
        const fillColor = isBlue ? COLORS.blueFill : COLORS.purpleFill;
        const x = meta.x - meta.w / 2;
        const y = meta.y - meta.h / 2;

        ctx.save();
        ctx.shadowColor = strokeColor;
        ctx.shadowBlur = meta.isObstacle ? 16 : 12;
        ctx.fillStyle = fillColor;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2;

        this.roundRect(ctx, x + 1, y + 1, meta.w - 2, meta.h - 2, meta.isOuter ? 2 : 6);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = isBlue ? 'rgba(0, 229, 255, 0.24)' : 'rgba(192, 132, 252, 0.25)';
        ctx.lineWidth = 1;
        if (meta.w > 8 && meta.h > 8) {
          this.roundRect(ctx, x + 5, y + 5, meta.w - 10, meta.h - 10, 3);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    drawMagneticBarriers(ctx, state) {
      for (const mb of state.magneticBarriers) {
        if (mb.disabled) continue;
        const meta = mb.meta;
        const x = meta.x - meta.w / 2;
        const y = meta.y - meta.h / 2;
        const pulse = 0.55 + 0.45 * Math.sin(state.animTime * 6);

        ctx.save();
        const grad = ctx.createLinearGradient(x, y, x + meta.w, y + meta.h);
        grad.addColorStop(0, `rgba(168, 85, 247, ${0.28 + pulse * 0.22})`);
        grad.addColorStop(0.5, `rgba(0, 229, 255, ${0.35 + pulse * 0.25})`);
        grad.addColorStop(1, `rgba(168, 85, 247, ${0.28 + pulse * 0.22})`);
        ctx.fillStyle = grad;
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 18;
        ctx.fillRect(x + 2, y + 4, meta.w - 4, meta.h - 8);

        ctx.strokeStyle = `rgba(216, 180, 254, ${0.65 + pulse * 0.3})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -state.animTime * 48;
        ctx.beginPath();
        ctx.moveTo(meta.x, y + 6);
        ctx.lineTo(meta.x, y + meta.h - 6);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#1e1b4b';
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 2;
        this.roundRect(ctx, x - 3, y, meta.w + 6, 12, 3);
        ctx.fill();
        ctx.stroke();
        this.roundRect(ctx, x - 3, y + meta.h - 12, meta.w + 6, 12, 3);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.save();
        ctx.translate(meta.x - 16, meta.y);
        ctx.rotate(-Math.PI / 2);
        ctx.font = '700 9px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(216, 180, 254, 0.88)';
        ctx.fillText(meta.label || 'MAGNETIC BARRIER', 0, 0);
        ctx.restore();

        ctx.restore();
      }
    }

    drawLockedGates(ctx, state) {
      for (const gate of state.lockedGates) {
        const meta = gate.meta;
        const x = meta.x - meta.w / 2;
        const y = meta.y - meta.h / 2;

        ctx.save();
        if (gate.unlocked) {
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.38)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 6]);
          ctx.strokeRect(x + 2, y + 4, meta.w - 4, meta.h - 8);
          ctx.setLineDash([]);
          ctx.font = '700 9px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = COLORS.greenBright;
          ctx.fillText(`${meta.label} OPEN`, meta.x, y - 5);
        } else {
          const pulse = 0.65 + 0.35 * Math.sin(state.animTime * 7);
          ctx.shadowColor = '#fb7185';
          ctx.shadowBlur = 14 * pulse;
          ctx.fillStyle = 'rgba(88, 28, 135, 0.48)';
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2.4;
          this.roundRect(ctx, x, y, meta.w, meta.h, 5);
          ctx.fill();
          ctx.stroke();

          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let bx = x + 12; bx < x + meta.w - 8; bx += 16) {
            ctx.moveTo(bx, y + 4);
            ctx.lineTo(bx + 7, y + meta.h - 4);
          }
          ctx.stroke();

          ctx.font = '800 9.5px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fecdd3';
          ctx.fillText(`${meta.label} · SW-${meta.switchId}`, meta.x, y - 6);
        }
        ctx.restore();
      }
    }

    drawMovingObstacles(ctx, state) {
      for (const mo of state.movingObstacles) {
        const { meta, body } = mo;
        const x = body.position.x - meta.w / 2;
        const y = body.position.y - meta.h / 2;

        ctx.save();
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.28)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        if (meta.axis === 'y') {
          ctx.moveTo(meta.x, meta.min);
          ctx.lineTo(meta.x, meta.max);
        } else {
          ctx.moveTo(meta.min, meta.y);
          ctx.lineTo(meta.max, meta.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        const isMovingWall = meta.kind === 'wall';
        const strokeCol = isMovingWall ? COLORS.blueNeon : '#fb7185';
        const fillCol = isMovingWall ? COLORS.blueFill : '#291233';

        ctx.shadowColor = isMovingWall ? COLORS.blueNeon : '#f43f5e';
        ctx.shadowBlur = 16;
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.2;
        this.roundRect(ctx, x, y, meta.w, meta.h, 7);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        if (isMovingWall) {
          ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
          ctx.lineWidth = 1;
          this.roundRect(ctx, x + 4, y + 4, meta.w - 8, meta.h - 8, 3);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#fda4af';
          ctx.beginPath();
          ctx.arc(body.position.x, body.position.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawRotatingObstacles(ctx, state) {
      for (const ro of state.rotatingObstacles) {
        const { body, meta } = ro;
        const { x, y } = body.position;
        const halfLen = meta.length / 2;
        const halfThick = meta.thickness / 2;
        const strokeColor = meta.color === 'blue' ? COLORS.blueNeon : COLORS.purpleNeon;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(body.angle);

        ctx.shadowColor = strokeColor;
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#1b1138';
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2;

        this.roundRect(ctx, -halfLen, -halfThick, meta.length, meta.thickness, 6);
        ctx.fill();
        ctx.stroke();

        this.roundRect(ctx, -halfThick, -halfLen, meta.thickness, meta.length, 6);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 10;
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    drawTargetZones(ctx, state) {
      const pulse = 0.5 + 0.5 * Math.sin(state.animTime * 4);

      for (const tz of state.level.targetZones) {
        const blk = state.blocks.find((b) => b.id === tz.id);
        const isLocked = blk ? blk.locked : false;
        const half = tz.size / 2;
        const activeColor = isLocked ? COLORS.greenBright : tz.color;

        ctx.save();

        const radial = ctx.createRadialGradient(tz.x, tz.y, 6, tz.x, tz.y, tz.size * 1.12);
        if (isLocked) {
          radial.addColorStop(0, 'rgba(74, 222, 128, 0.45)');
          radial.addColorStop(0.6, 'rgba(34, 197, 94, 0.18)');
          radial.addColorStop(1, 'rgba(34, 197, 94, 0)');
        } else {
          radial.addColorStop(0, this.hexToRgba(activeColor, 0.16 + pulse * 0.1));
          radial.addColorStop(1, this.hexToRgba(activeColor, 0));
        }
        ctx.fillStyle = radial;
        ctx.beginPath();
        ctx.arc(tz.x, tz.y, tz.size * 1.12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isLocked ? 'rgba(34, 197, 94, 0.2)' : this.hexToRgba(activeColor, 0.08);
        ctx.strokeStyle = activeColor;
        ctx.shadowColor = activeColor;
        ctx.shadowBlur = isLocked ? 22 : 10 + pulse * 6;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -state.animTime * 20;
        this.roundRect(ctx, tz.x - half, tz.y - half, tz.size, tz.size, 10);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        const cLen = 11;
        ctx.lineWidth = 2.8;
        const left = tz.x - half - 4;
        const right = tz.x + half + 4;
        const top = tz.y - half - 4;
        const bottom = tz.y + half + 4;
        ctx.beginPath();
        ctx.moveTo(left, top + cLen);
        ctx.lineTo(left, top);
        ctx.lineTo(left + cLen, top);
        ctx.moveTo(right - cLen, top);
        ctx.lineTo(right, top);
        ctx.lineTo(right, top + cLen);
        ctx.moveTo(left, bottom - cLen);
        ctx.lineTo(left, bottom);
        ctx.lineTo(left + cLen, bottom);
        ctx.moveTo(right - cLen, bottom);
        ctx.lineTo(right, bottom);
        ctx.lineTo(right, bottom - cLen);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.font = '700 10.5px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isLocked ? COLORS.greenBright : activeColor;
        ctx.fillText(isLocked ? `${tz.label} ✓` : tz.label, tz.x, tz.y - half - 11);

        if (tz.mark === 'diamond') {
          ctx.strokeStyle = this.hexToRgba(activeColor, 0.45);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(tz.x, tz.y - 16);
          ctx.lineTo(tz.x + 16, tz.y);
          ctx.lineTo(tz.x, tz.y + 16);
          ctx.lineTo(tz.x - 16, tz.y);
          ctx.closePath();
          ctx.stroke();
        } else if (tz.mark === 'ring') {
          ctx.strokeStyle = this.hexToRgba(activeColor, 0.45);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(tz.x, tz.y, 15, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    drawExitGate(ctx, state) {
      const gate = state.level.exitGate;
      const isTop = gate.side === 'top';
      const gx = gate.x - gate.w / 2;
      const gy = isTop ? 4 : this.logicalHeight - 22;

      ctx.save();
      const color = state.exitUnlocked ? COLORS.greenBright : '#c084fc';
      ctx.shadowColor = color;
      ctx.shadowBlur = state.exitUnlocked ? 20 : 10;

      ctx.fillStyle = state.exitUnlocked ? 'rgba(34, 197, 94, 0.25)' : 'rgba(168, 85, 247, 0.2)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, gx, gy, gate.w, 18, 5);
      ctx.fill();
      ctx.stroke();

      if (!state.exitUnlocked) {
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let bx = gx + 14; bx < gx + gate.w - 10; bx += 18) {
          ctx.moveTo(bx, gy + 3);
          ctx.lineTo(bx + 6, gy + 15);
        }
        ctx.stroke();
      } else {
        const portalY = isTop ? 24 : this.logicalHeight - 24;
        const grad = ctx.createLinearGradient(0, portalY, 0, portalY + (isTop ? 36 : -36));
        grad.addColorStop(0, 'rgba(74, 222, 128, 0.45)');
        grad.addColorStop(1, 'rgba(74, 222, 128, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(gx + 4, isTop ? 24 : portalY - 36, gate.w - 8, 36);
      }

      ctx.shadowBlur = 0;
      ctx.font = '700 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = state.exitUnlocked ? COLORS.greenBright : '#d8b4fe';
      ctx.fillText(
        state.exitUnlocked ? 'EXIT UNLOCKED' : 'EXIT LOCKED',
        gate.x,
        isTop ? 40 : this.logicalHeight - 32
      );
      ctx.restore();
    }

    drawMagneticField(ctx, state) {
      const px = state.player.position.x;
      const py = state.player.position.y;
      const maxRange = state.level.magnetMaxRange;

      ctx.save();

      if (state.magneticMode !== 'off') {
        const isAttract = state.magneticMode === 'attract';
        const color = isAttract ? COLORS.attract : COLORS.repel;

        for (let i = 0; i < 3; i++) {
          const phase = (state.animTime * 1.4 + i / 3) % 1;
          const r = isAttract ? 28 + (1 - phase) * 62 : 28 + phase * 68;
          const alpha = (isAttract ? phase : 1 - phase) * 0.42;

          ctx.strokeStyle = isAttract
            ? `rgba(0, 229, 255, ${alpha.toFixed(3)})`
            : `rgba(251, 113, 133, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        for (const blk of state.blocks) {
          if (blk.locked || blk.activeForce <= 0.01) continue;
          const bx = blk.body.position.x;
          const by = blk.body.position.y;
          const dist = Math.hypot(bx - px, by - py);
          if (dist >= maxRange || dist <= 10) continue;

          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.2 + blk.activeForce * 0.62;
          ctx.lineWidth = 1.4 + blk.activeForce * 1.8;
          ctx.setLineDash([8, 8]);
          ctx.lineDashOffset = isAttract ? state.animTime * 75 : -state.animTime * 75;

          const angle = Math.atan2(by - py, bx - px);
          const perpX = -Math.sin(angle);
          const perpY = Math.cos(angle);
          const curveAmp = Math.min(30, dist * 0.12);

          [-1, 0, 1].forEach((lane) => {
            ctx.beginPath();
            ctx.moveTo(px, py);
            const midX = (px + bx) / 2 + perpX * curveAmp * lane;
            const midY = (py + by) / 2 + perpY * curveAmp * lane;
            ctx.quadraticCurveTo(midX, midY, bx, by);
            ctx.stroke();
          });
          ctx.setLineDash([]);

          // Directional force chevron midpoint indicator
          const arrowDir = isAttract ? angle + Math.PI : angle;
          const arrowX = px + Math.cos(angle) * Math.min(dist * 0.5, 95);
          const arrowY = py + Math.sin(angle) * Math.min(dist * 0.5, 95);
          ctx.save();
          ctx.translate(arrowX, arrowY);
          ctx.rotate(arrowDir);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(7, 0);
          ctx.lineTo(-5, -5);
          ctx.lineTo(-5, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.arc(px, py, 50, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
    }

    drawMetalBlocks(ctx, state) {
      for (const blk of state.blocks) {
        const size = blk.size;
        const half = size / 2;
        const { x, y } = blk.body.position;
        ctx.save();
        ctx.translate(x, y);

        let coreColor = blk.color;
        let rimColor = blk.color;
        if (blk.locked) {
          coreColor = COLORS.greenBright;
          rimColor = COLORS.greenBright;
        } else if (state.magneticMode === 'repel' && blk.activeForce > 0.05) {
          rimColor = COLORS.repel;
        }

        ctx.shadowColor = rimColor;
        ctx.shadowBlur = blk.locked ? 20 : blk.heavy ? 15 : 11;
        const grad = ctx.createLinearGradient(-half, -half, half, half);
        grad.addColorStop(0, blk.heavy ? '#334155' : '#475569');
        grad.addColorStop(0.5, blk.heavy ? '#0f172a' : '#1e293b');
        grad.addColorStop(1, '#334155');
        ctx.fillStyle = grad;
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = blk.heavy ? 3.2 : 2.2;
        this.roundRect(ctx, -half, -half, size, size, 7);
        ctx.fill();
        ctx.stroke();

        if (blk.heavy) {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.45)';
          ctx.lineWidth = 1.5;
          this.roundRect(ctx, -half + 5, -half + 5, size - 10, size - 10, 4);
          ctx.stroke();
        }

        ctx.shadowBlur = 0;
        ctx.fillStyle = blk.heavy ? '#fb923c' : '#cbd5e1';
        const rOff = half - 8;
        [
          [-rOff, -rOff],
          [rOff, -rOff],
          [-rOff, rOff],
          [rOff, rOff]
        ].forEach(([rx, ry]) => {
          ctx.beginPath();
          ctx.arc(rx, ry, blk.heavy ? 2.5 : 2, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.shadowColor = coreColor;
        ctx.shadowBlur = 12;
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, blk.heavy ? 12.5 : 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#06101f';
        ctx.font = blk.heavy ? '800 7.5px Consolas, monospace' : '800 8.5px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(blk.label, 0, 0.5);

        if (blk.mark === 'diamond') {
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(0, -half + 4);
          ctx.lineTo(half - 4, 0);
          ctx.lineTo(0, half - 4);
          ctx.lineTo(-half + 4, 0);
          ctx.closePath();
          ctx.stroke();
        } else if (blk.mark === 'ring') {
          ctx.strokeStyle = 'rgba(254, 243, 199, 0.75)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, half - 5, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (state.wrongTargetBlockId === blk.id) {
          ctx.font = '700 9px Consolas, monospace';
          ctx.fillStyle = '#fda4af';
          ctx.fillText('MATCH TARGET ' + blk.id, 0, -half - 9);
        }

        ctx.restore();
      }
    }

    drawPlayerMagnet(ctx, state) {
      const { x, y } = state.player.position;
      const r = state.level.playerRadius;

      let modeColor = '#94a3b8';
      if (state.magneticMode === 'attract') modeColor = COLORS.attract;
      if (state.magneticMode === 'repel') modeColor = COLORS.repel;

      ctx.save();
      ctx.translate(x, y);

      if (state.level.hasEnergyMeter) {
        const energyRatio = Math.max(0, state.magneticEnergy / 100);
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.stroke();

        if (energyRatio > 0) {
          ctx.strokeStyle =
            energyRatio < 0.25 || state.energyCooldown
              ? '#fb7185'
              : energyRatio < 0.55
                ? '#fbbf24'
                : '#4ade80';
          ctx.beginPath();
          ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * energyRatio);
          ctx.stroke();
        }
      }

      ctx.shadowColor = modeColor;
      ctx.shadowBlur = state.magneticMode === 'off' ? 10 : 20;

      ctx.fillStyle = '#0b1428';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 4.2;
      ctx.strokeStyle = COLORS.blueNeon;
      ctx.beginPath();
      ctx.arc(0, 0, r - 2.5, Math.PI * 0.55, Math.PI * 1.45);
      ctx.stroke();

      ctx.strokeStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(0, 0, r - 2.5, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();

      ctx.fillStyle = modeColor;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#040814';
      ctx.font = '800 9px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const symbol = state.magneticMode === 'attract' ? '+' : state.magneticMode === 'repel' ? '−' : '•';
      ctx.fillText(symbol, 0, 0.5);

      if (state.magneticMode !== 'off') {
        ctx.font = '800 8.5px Consolas, monospace';
        ctx.fillStyle = modeColor;
        ctx.fillText(state.magneticMode === 'attract' ? 'ATTRACT' : 'REPEL', 0, r + 17);
      }

      ctx.restore();
    }

    drawEffects(ctx, state) {
      ctx.save();
      for (const s of state.shockwaves) {
        ctx.strokeStyle = this.hexToRgba(s.color || COLORS.greenBright, s.alpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const p of state.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawTargetCompletedBanner(ctx, state) {
      const pulse = 0.8 + 0.2 * Math.sin(state.animTime * 8);
      let titleText = state.blocks.length > 1 ? 'ALL TARGETS COMPLETED' : 'TARGET COMPLETED';
      let subText = `EXIT GATE OPEN · LEVEL ${state.level.number + 1} UNLOCKED`;

      if (state.level.requireExitEntry) {
        const isLast = state.level.number >= 7;
        if (state.finalVictoryTriggered) {
          titleText = isLast ? 'MAGNET MAZE COMPLETED!' : `LEVEL ${state.level.number} CLEARED!`;
          subText = isLast
            ? 'ALL 7 MAGNETIC SECTORS HARMONIZED'
            : `NEXT SECTOR UNLOCKED · LEVEL ${state.level.number + 1}`;
        } else {
          titleText = 'EXIT GATE OPEN!';
          subText = 'GUIDE YOUR MAGNET INTO THE GREEN EXIT GATE';
        }
      }

      ctx.save();
      ctx.fillStyle = 'rgba(4, 20, 12, 0.88)';
      ctx.strokeStyle = COLORS.greenBright;
      ctx.shadowColor = COLORS.greenBright;
      ctx.shadowBlur = 20 * pulse;
      ctx.lineWidth = 2.5;

      const bw = 410;
      const bh = 56;
      const bx = (this.logicalWidth - bw) / 2;
      const by = 46;
      this.roundRect(ctx, bx, by, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.greenBright;
      ctx.font = '800 20px "Segoe UI", sans-serif';
      ctx.fillText(titleText, this.logicalWidth / 2, by + 26);

      ctx.fillStyle = '#bbf7d0';
      ctx.font = '600 11.5px Consolas, monospace';
      ctx.fillText(subText, this.logicalWidth / 2, by + 45);
      ctx.restore();
    }

    hexToRgba(hex, alpha) {
      const clean = hex.replace('#', '');
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.MazeRenderer = MazeRenderer;
  global.MagnetMaze.AmbientBackground = AmbientBackground;
})(window);

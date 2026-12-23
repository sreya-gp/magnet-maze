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

      this.drawMetallicFloor(ctx);
      this.drawChamberBorder(ctx);
      this.drawMagneticFieldPreview(ctx, state);
      this.drawMagneticCore(ctx, state);
      this.drawStatusOverlay(ctx, state);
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

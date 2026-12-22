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

      // Steel plate grid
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

      // Intersection nodes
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

      // Outer brushed steel ring
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // North & South magnetic arcs
      ctx.lineWidth = 5;
      ctx.strokeStyle = THEME.northPole;
      ctx.beginPath();
      ctx.arc(0, 0, 24, Math.PI * 0.58, Math.PI * 1.42);
      ctx.stroke();

      ctx.strokeStyle = THEME.southPole;
      ctx.beginPath();
      ctx.arc(0, 0, 24, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();

      // Center core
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
        `MAGNETIC CHAMBER INITIALIZED · LOOP ACTIVE (${state.fps || 60} FPS)`,
        this.width / 2,
        this.height - 34
      );
      ctx.restore();
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.Renderer = Renderer;
})(window);

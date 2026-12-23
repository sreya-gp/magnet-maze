(function (global) {
  'use strict';

  const { Renderer, MagneticBackground } = global.MagnetMaze;

  class Game {
    constructor(canvas, bgCanvas) {
      this.canvas = canvas;
      this.renderer = new Renderer(canvas);
      this.background = new MagneticBackground(bgCanvas);

      this.state = {
        running: false,
        playing: false,
        elapsed: 0,
        fps: 0,
        stage: '01',
        polarity: 'STANDBY'
      };

      this.lastTimestamp = 0;
      this.frameCounter = 0;
      this.fpsTimer = 0;
      this.rafId = null;

      this.elFps = document.getElementById('telemetry-fps');
      this.elEngineStatus = document.getElementById('hud-engine-status');
      this.elHudStage = document.getElementById('hud-stage');
      this.elLevelName = document.getElementById('hud-level-name');
      this.elChamberDesc = document.getElementById('sidebar-chamber-desc');

      global.addEventListener('resize', () => this.background.resize());
    }

    init() {
      this.state.running = true;
      this.lastTimestamp = global.performance.now();
      if (this.elEngineStatus) {
        this.elEngineStatus.textContent = 'RUNNING';
      }
      this.rafId = global.requestAnimationFrame((ts) => this.loop(ts));
    }

    setLevel(levelNum, meta) {
      this.state.playing = true;
      this.state.stage = meta?.code || String(levelNum).padStart(2, '0');
      this.renderer.configure(900, 600);

      if (this.elHudStage) this.elHudStage.textContent = this.state.stage;
      if (this.elLevelName && meta) this.elLevelName.textContent = `Level ${meta.code} · ${meta.name}`;
      if (this.elChamberDesc && meta) this.elChamberDesc.textContent = meta.desc;
    }

    update(dtSec) {
      this.state.elapsed += dtSec;

      this.frameCounter += 1;
      this.fpsTimer += dtSec;
      if (this.fpsTimer >= 0.5) {
        this.state.fps = Math.round(this.frameCounter / this.fpsTimer);
        if (this.elFps) {
          this.elFps.textContent = `${this.state.fps} FPS`;
        }
        this.frameCounter = 0;
        this.fpsTimer = 0;
      }
    }

    render(dtSec) {
      this.background.updateAndRender(dtSec);
      this.renderer.render(this.state);
    }

    loop(timestamp) {
      if (!this.state.running) return;

      const rawDt = (timestamp - this.lastTimestamp) * 0.001;
      this.lastTimestamp = timestamp;
      const dtSec = Math.min(0.05, Math.max(0, rawDt));

      this.update(dtSec);
      this.render(dtSec);

      this.rafId = global.requestAnimationFrame((ts) => this.loop(ts));
    }

    stop() {
      this.state.running = false;
      if (this.rafId !== null) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.Game = Game;
})(window);

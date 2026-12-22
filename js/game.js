(function (global) {
  'use strict';

  const { Renderer } = global.MagnetMaze;

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.renderer = new Renderer(canvas);
      this.state = {
        running: false,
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
    }

    init() {
      this.state.running = true;
      this.lastTimestamp = global.performance.now();
      if (this.elEngineStatus) {
        this.elEngineStatus.textContent = 'RUNNING';
      }
      this.rafId = global.requestAnimationFrame((ts) => this.loop(ts));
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

    render() {
      this.renderer.render(this.state);
    }

    loop(timestamp) {
      if (!this.state.running) return;

      const rawDt = (timestamp - this.lastTimestamp) * 0.001;
      this.lastTimestamp = timestamp;
      const dtSec = Math.min(0.05, Math.max(0, rawDt));

      this.update(dtSec);
      this.render();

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

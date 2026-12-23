(function (global) {
  'use strict';

  const { Renderer, MagneticBackground, Maze, Player, MetalBlock } = global.MagnetMaze;

  class Game {
    constructor(canvas, bgCanvas) {
      this.canvas = canvas;
      this.renderer = new Renderer(canvas);
      this.background = new MagneticBackground(bgCanvas);
      this.maze = new Maze(1);
      this.player = null;
      this.blocks = [];

      this.keys = new Set();

      this.state = {
        running: false,
        playing: false,
        elapsed: 0,
        fps: 0,
        stage: '01',
        polarity: 'STANDBY',
        maze: this.maze,
        player: null,
        blocks: []
      };

      this.lastTimestamp = 0;
      this.frameCounter = 0;
      this.fpsTimer = 0;
      this.rafId = null;

      this.elFps = document.getElementById('telemetry-fps');
      this.elEngineStatus = document.getElementById('hud-engine-status');
      this.elHudStage = document.getElementById('hud-stage');
      this.elHudTargets = document.getElementById('hud-targets');
      this.elLevelName = document.getElementById('hud-level-name');
      this.elChamberDesc = document.getElementById('sidebar-chamber-desc');

      global.addEventListener('resize', () => this.background.resize());
      global.addEventListener('keydown', (e) => this.handleKeyDown(e));
      global.addEventListener('keyup', (e) => this.handleKeyUp(e));
      global.addEventListener('blur', () => this.keys.clear());

      this.loadLevelEntities(1);
    }

    handleKeyDown(e) {
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      this.keys.add(e.code);
    }

    handleKeyUp(e) {
      this.keys.delete(e.code);
    }

    getInput() {
      return {
        up: this.keys.has('KeyW') || this.keys.has('ArrowUp'),
        down: this.keys.has('KeyS') || this.keys.has('ArrowDown'),
        left: this.keys.has('KeyA') || this.keys.has('ArrowLeft'),
        right: this.keys.has('KeyD') || this.keys.has('ArrowRight')
      };
    }

    loadLevelEntities(levelNum) {
      this.maze.loadLevel(levelNum);
      this.renderer.configure(this.maze.width, this.maze.height);

      const spawn = this.maze.tileToWorld(
        this.maze.meta.playerSpawn.col,
        this.maze.meta.playerSpawn.row
      );
      if (this.player) {
        this.player.reset(spawn.x, spawn.y);
      } else {
        this.player = new Player(spawn.x, spawn.y);
      }

      this.blocks = (this.maze.meta.blocks || []).map((b) => {
        const pos = this.maze.tileToWorld(b.col, b.row);
        return new MetalBlock({
          id: b.id,
          x: pos.x,
          y: pos.y,
          label: b.label,
          color: b.color
        });
      });

      this.state.stage = this.maze.meta.code;
      this.state.maze = this.maze;
      this.state.player = this.player;
      this.state.blocks = this.blocks;
      this.keys.clear();

      if (this.elHudStage) this.elHudStage.textContent = this.state.stage;
      if (this.elLevelName) this.elLevelName.textContent = `Level ${this.maze.meta.code} · ${this.maze.meta.name}`;
      if (this.elChamberDesc) this.elChamberDesc.textContent = this.maze.meta.desc;
      this.updateTargetsHud();
    }

    updateTargetsHud() {
      if (!this.elHudTargets) return;
      const done = this.blocks.filter((b) => b.onTarget).length;
      this.elHudTargets.textContent = `${done} / ${this.blocks.length}`;
    }

    init() {
      this.state.running = true;
      this.lastTimestamp = global.performance.now();
      if (this.elEngineStatus) {
        this.elEngineStatus.textContent = 'RUNNING';
      }
      this.rafId = global.requestAnimationFrame((ts) => this.loop(ts));
    }

    setLevel(levelNum) {
      this.state.playing = true;
      this.loadLevelEntities(levelNum);
    }

    update(dtSec) {
      this.state.elapsed += dtSec;

      if (this.player && this.maze) {
        this.player.update(dtSec, this.getInput(), this.maze, this.blocks);
        for (const block of this.blocks) {
          block.update(dtSec, this.maze);
        }
        MetalBlock.resolveBlockPairs(this.blocks, this.maze);
        this.updateTargetsHud();
      }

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

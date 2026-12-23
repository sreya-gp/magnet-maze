(function (global) {
  'use strict';

  const { Renderer, MagneticBackground, Maze, Player, MetalBlock, MAGNET_CONFIG } = global.MagnetMaze;

  class Game {
    constructor(canvas, bgCanvas) {
      this.canvas = canvas;
      this.renderer = new Renderer(canvas);
      this.background = new MagneticBackground(bgCanvas);
      this.maze = new Maze(1);
      this.player = null;
      this.blocks = [];
      this.shockwaves = [];

      this.keys = new Set();
      this.energy = MAGNET_CONFIG.energyMax;
      this.energyCooldown = false;
      this.levelElapsedSec = 0;
      this.score = 0;
      this.levelCompleted = false;
      this.unlockedLevel = 1;

      this.state = {
        running: false,
        playing: false,
        elapsed: 0,
        fps: 0,
        stage: '01',
        polarity: 'NEUTRAL',
        maze: this.maze,
        player: null,
        blocks: [],
        shockwaves: this.shockwaves
      };

      this.lastTimestamp = 0;
      this.frameCounter = 0;
      this.fpsTimer = 0;
      this.rafId = null;

      this.elFps = document.getElementById('telemetry-fps');
      this.elHudStage = document.getElementById('hud-stage');
      this.elHudPolarity = document.getElementById('hud-polarity');
      this.elHudEnergyBar = document.getElementById('hud-energy-bar');
      this.elHudEnergyVal = document.getElementById('hud-energy-val');
      this.elHudTargets = document.getElementById('hud-targets');
      this.elHudTime = document.getElementById('hud-time');
      this.elHudScore = document.getElementById('hud-score');
      this.elLevelName = document.getElementById('hud-level-name');
      this.elChamberDesc = document.getElementById('sidebar-chamber-desc');
      this.elInstructionBar = document.getElementById('hud-instruction-bar');

      this.elCompleteOverlay = document.getElementById('level-complete-overlay');
      this.elCompleteTitle = document.getElementById('complete-title');
      this.elCompleteTime = document.getElementById('complete-time');
      this.elCompleteScore = document.getElementById('complete-score');
      this.btnNextLevel = document.getElementById('btn-next-level');
      this.btnReplayLevel = document.getElementById('btn-replay-level');
      this.btnRestart = document.getElementById('btn-game-restart');

      global.addEventListener('resize', () => this.background.resize());
      global.addEventListener('keydown', (e) => this.handleKeyDown(e));
      global.addEventListener('keyup', (e) => this.handleKeyUp(e));
      global.addEventListener('blur', () => this.keys.clear());

      if (this.btnRestart) this.btnRestart.addEventListener('click', () => this.loadLevelEntities(this.maze.levelNum));
      if (this.btnReplayLevel) this.btnReplayLevel.addEventListener('click', () => this.loadLevelEntities(this.maze.levelNum));
      if (this.btnNextLevel) {
        this.btnNextLevel.addEventListener('click', () => {
          const next = this.maze.levelNum < 3 ? this.maze.levelNum + 1 : 1;
          this.loadLevelEntities(next);
        });
      }

      this.loadLevelEntities(1);
    }

    handleKeyDown(e) {
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }
      this.keys.add(e.code);

      if (this.levelCompleted || e.repeat) return;

      if (e.code === 'KeyE') {
        this.setMagneticMode('attract');
      } else if (e.code === 'KeyR') {
        this.setMagneticMode('repel');
      } else if (e.code === 'Space') {
        this.setMagneticMode('neutral');
      }
    }

    handleKeyUp(e) {
      this.keys.delete(e.code);
    }

    setMagneticMode(mode) {
      if (!this.player || this.levelCompleted) return;
      if (mode !== 'neutral' && (this.energyCooldown || this.energy <= 0.5)) {
        this.energyCooldown = true;
        this.player.magneticMode = 'neutral';
        this.updatePolarityHud();
        return;
      }

      this.player.magneticMode = mode;
      this.state.polarity = mode.toUpperCase();

      if (mode === 'repel') {
        this.shockwaves.push({
          x: this.player.x,
          y: this.player.y,
          radius: 16,
          maxRadius: MAGNET_CONFIG.maxRange * 0.72,
          alpha: 0.9
        });
      }
      this.updatePolarityHud();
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

      const blockSize = Math.round(this.maze.tileSize * 0.72);
      this.blocks = (this.maze.meta.blocks || []).map((b) => {
        const pos = this.maze.tileToWorld(b.col, b.row);
        return new MetalBlock({
          id: b.id,
          x: pos.x,
          y: pos.y,
          label: b.label,
          color: b.color,
          size: blockSize
        });
      });

      this.shockwaves = [];
      this.energy = MAGNET_CONFIG.energyMax;
      this.energyCooldown = false;
      this.levelElapsedSec = 0;
      this.score = 0;
      this.levelCompleted = false;
      this.keys.clear();

      this.state.stage = this.maze.meta.code;
      this.state.maze = this.maze;
      this.state.player = this.player;
      this.state.blocks = this.blocks;
      this.state.shockwaves = this.shockwaves;

      if (this.elHudStage) this.elHudStage.textContent = this.state.stage;
      if (this.elLevelName) this.elLevelName.textContent = `Level ${this.maze.meta.code} · ${this.maze.meta.name}`;
      if (this.elChamberDesc) this.elChamberDesc.textContent = this.maze.meta.desc;
      if (this.elInstructionBar) this.elInstructionBar.textContent = this.maze.meta.instruction;
      if (this.elCompleteOverlay) this.elCompleteOverlay.classList.add('is-hidden');

      this.updatePolarityHud();
      this.updateEnergyHud();
      this.updateTargetsHud();
      this.updateTimeAndScoreHud();
    }

    updatePolarityHud() {
      if (!this.elHudPolarity || !this.player) return;
      this.elHudPolarity.classList.remove('polarity-standby', 'polarity-attract', 'polarity-repel', 'polarity-cooldown');
      if (this.energyCooldown && this.player.magneticMode === 'neutral') {
        this.elHudPolarity.textContent = 'COOLDOWN';
        this.elHudPolarity.classList.add('polarity-cooldown');
      } else if (this.player.magneticMode === 'attract') {
        this.elHudPolarity.textContent = 'ATTRACT (E)';
        this.elHudPolarity.classList.add('polarity-attract');
      } else if (this.player.magneticMode === 'repel') {
        this.elHudPolarity.textContent = 'REPEL (R)';
        this.elHudPolarity.classList.add('polarity-repel');
      } else {
        this.elHudPolarity.textContent = 'NEUTRAL';
        this.elHudPolarity.classList.add('polarity-standby');
      }
    }

    updateEnergyHud() {
      const pct = Math.max(0, Math.round(this.energy));
      if (this.elHudEnergyBar) {
        this.elHudEnergyBar.style.width = `${pct}%`;
        this.elHudEnergyBar.style.background =
          this.energyCooldown || pct < 25
            ? 'linear-gradient(90deg, #f43f5e, #fbbf24)'
            : 'linear-gradient(90deg, #22c55e, #38bdf8)';
      }
      if (this.elHudEnergyVal) this.elHudEnergyVal.textContent = `${pct}%`;
    }

    updateTargetsHud() {
      if (!this.elHudTargets) return;
      const done = this.blocks.filter((b) => b.onTarget).length;
      this.elHudTargets.textContent = `${done} / ${this.blocks.length}`;
    }

    formatTime(sec) {
      const total = Math.floor(sec);
      const m = String(Math.floor(total / 60)).padStart(2, '0');
      const s = String(total % 60).padStart(2, '0');
      return `${m}:${s}`;
    }

    updateTimeAndScoreHud() {
      this.score = Math.max(100, this.maze.levelNum * 1000 - Math.floor(this.levelElapsedSec) * 5);
      if (this.elHudTime) this.elHudTime.textContent = this.formatTime(this.levelElapsedSec);
      if (this.elHudScore) this.elHudScore.textContent = String(this.score);
    }

    checkLevelCompletion() {
      if (this.levelCompleted || this.blocks.length === 0) return;
      if (!this.blocks.every((b) => b.onTarget)) return;

      this.levelCompleted = true;
      this.player.magneticMode = 'neutral';
      this.keys.clear();
      this.unlockedLevel = Math.max(this.unlockedLevel, Math.min(3, this.maze.levelNum + 1));

      if (this.elCompleteTitle) {
        this.elCompleteTitle.textContent = `Level ${this.maze.meta.code} Complete!`;
      }
      if (this.elCompleteTime) this.elCompleteTime.textContent = this.formatTime(this.levelElapsedSec);
      if (this.elCompleteScore) this.elCompleteScore.textContent = String(this.score);
      if (this.elCompleteOverlay) this.elCompleteOverlay.classList.remove('is-hidden');
      this.updatePolarityHud();
    }

    init() {
      this.state.running = true;
      this.lastTimestamp = global.performance.now();
      this.rafId = global.requestAnimationFrame((ts) => this.loop(ts));
    }

    setLevel(levelNum) {
      this.state.playing = true;
      this.loadLevelEntities(levelNum);
    }

    update(dtSec) {
      this.state.elapsed += dtSec;

      if (this.player && this.maze && !this.levelCompleted) {
        this.levelElapsedSec += dtSec;
        this.maze.updateDynamicGeometry(dtSec);

        // Energy drain & regeneration + cooldown recovery
        if (this.player.magneticMode !== 'neutral') {
          this.energy = Math.max(0, this.energy - MAGNET_CONFIG.energyDrainPerSec * dtSec);
          if (this.energy <= 0) {
            this.energyCooldown = true;
            this.player.magneticMode = 'neutral';
            this.updatePolarityHud();
          }
        } else {
          this.energy = Math.min(MAGNET_CONFIG.energyMax, this.energy + MAGNET_CONFIG.energyRegenPerSec * dtSec);
          if (this.energyCooldown && this.energy >= MAGNET_CONFIG.cooldownReenableAt) {
            this.energyCooldown = false;
            this.updatePolarityHud();
          }
        }

        // Apply magnetic force to blocks
        for (const block of this.blocks) {
          block.applyMagneticForce(this.player, this.player.magneticMode, dtSec, MAGNET_CONFIG);
        }

        this.player.update(dtSec, this.getInput(), this.maze, this.blocks);
        for (const block of this.blocks) {
          block.update(dtSec, this.maze);
        }
        MetalBlock.resolveBlockPairs(this.blocks, this.maze);

        this.updateEnergyHud();
        this.updateTargetsHud();
        this.updateTimeAndScoreHud();
        this.checkLevelCompletion();
      }

      // Animate repulsion shockwaves
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += 260 * dtSec;
        sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);
        if (sw.radius >= sw.maxRadius) this.shockwaves.splice(i, 1);
      }

      this.frameCounter += 1;
      this.fpsTimer += dtSec;
      if (this.fpsTimer >= 0.5) {
        this.state.fps = Math.round(this.frameCounter / this.fpsTimer);
        if (this.elFps) this.elFps.textContent = `${this.state.fps} FPS`;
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

(function (global) {
  'use strict';

  const { Renderer, MagneticBackground, Maze, Player, MetalBlock, MAGNET_CONFIG } = global.MagnetMaze;

  class Game {
    constructor(canvas, bgCanvas, sound = null) {
      this.canvas = canvas;
      this.renderer = new Renderer(canvas);
      this.background = new MagneticBackground(bgCanvas);
      this.sound = sound;
      this.menu = null;

      this.maze = new Maze(1);
      this.player = null;
      this.blocks = [];
      this.shockwaves = [];
      this.particles = [];

      this.keys = new Set();
      this.energy = MAGNET_CONFIG.energyMax;
      this.energyCooldown = false;
      this.levelElapsedSec = 0;
      this.magneticActions = 0;
      this.score = 0;
      this.lastCountdownWarnSec = -1;

      this.isPaused = false;
      this.isLost = false;
      this.levelCompleted = false;
      this.unlockedLevel = 1;
      this.lockedCountPrev = 0;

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
        shockwaves: this.shockwaves,
        particles: this.particles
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
      this.elCompleteStars = document.getElementById('complete-stars');
      this.elCompleteTime = document.getElementById('complete-time');
      this.elCompleteScore = document.getElementById('complete-score');

      this.elPauseOverlay = document.getElementById('pause-overlay');
      this.elLoseOverlay = document.getElementById('lose-overlay');
      this.elLoseTag = document.getElementById('lose-tag');
      this.elLoseTitle = document.getElementById('lose-title');
      this.elLoseSubtitle = document.getElementById('lose-subtitle');

      global.addEventListener('resize', () => this.background.resize());
      global.addEventListener('keydown', (e) => this.handleKeyDown(e));
      global.addEventListener('keyup', (e) => this.handleKeyUp(e));
      global.addEventListener('blur', () => this.keys.clear());

      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', fn);
      };

      bind('btn-game-pause', () => this.togglePause());
      bind('btn-game-restart', () => this.loadLevelEntities(this.maze.levelNum));
      bind('btn-resume-game', () => this.setPaused(false));
      bind('btn-pause-restart', () => this.loadLevelEntities(this.maze.levelNum));
      bind('btn-pause-menu', () => this.returnToMenu());

      bind('btn-lose-retry', () => this.loadLevelEntities(this.maze.levelNum));
      bind('btn-lose-menu', () => this.returnToMenu());

      bind('btn-replay-level', () => this.loadLevelEntities(this.maze.levelNum));
      bind('btn-complete-menu', () => this.returnToMenu());
      bind('btn-next-level', () => {
        const next = this.maze.levelNum < 3 ? this.maze.levelNum + 1 : 1;
        this.loadLevelEntities(next);
      });

      this.loadLevelEntities(1);
    }

    setMenu(menu) {
      this.menu = menu;
    }

    returnToMenu() {
      this.setPaused(false);
      this.keys.clear();
      if (this.menu) this.menu.showScreen('menu');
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

      if (e.code === 'Escape' && !this.levelCompleted && !this.isLost) {
        this.togglePause();
        return;
      }

      this.keys.add(e.code);

      if (this.isPaused || this.isLost || this.levelCompleted || e.repeat) return;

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

    togglePause() {
      if (this.levelCompleted || this.isLost) return;
      this.setPaused(!this.isPaused);
    }

    setPaused(paused) {
      this.isPaused = Boolean(paused);
      this.keys.clear();
      if (this.elPauseOverlay) {
        this.elPauseOverlay.classList.toggle('is-hidden', !this.isPaused);
      }
    }

    setMagneticMode(mode) {
      if (!this.player || this.levelCompleted || this.isLost || this.isPaused) return;
      if (mode !== 'neutral' && (this.energyCooldown || this.energy <= 0.5)) {
        this.energyCooldown = true;
        this.player.magneticMode = 'neutral';
        this.updatePolarityHud();
        return;
      }

      const prev = this.player.magneticMode;
      this.player.magneticMode = mode;
      this.state.polarity = mode.toUpperCase();

      if (mode !== prev) {
        if (mode === 'attract') {
          this.magneticActions += 1;
          if (this.sound) this.sound.playAttract();
        } else if (mode === 'repel') {
          this.magneticActions += 1;
          if (this.sound) this.sound.playRepel();
          this.shockwaves.push({
            x: this.player.x,
            y: this.player.y,
            radius: 16,
            maxRadius: MAGNET_CONFIG.maxRange * 0.72,
            alpha: 0.9
          });
          this.spawnBurst(this.player.x, this.player.y, '#f43f5e', 12);
        }
      }
      this.updatePolarityHud();
    }

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const speed = 45 + Math.random() * 110;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          size: 2.2 + Math.random() * 2,
          color
        });
      }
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
      this.particles = [];
      this.energy = MAGNET_CONFIG.energyMax;
      this.energyCooldown = false;
      this.levelElapsedSec = 0;
      this.magneticActions = 0;
      this.score = 0;
      this.lastCountdownWarnSec = -1;
      this.lockedCountPrev = 0;

      this.isPaused = false;
      this.isLost = false;
      this.levelCompleted = false;
      this.keys.clear();

      this.state.stage = this.maze.meta.code;
      this.state.maze = this.maze;
      this.state.player = this.player;
      this.state.blocks = this.blocks;
      this.state.shockwaves = this.shockwaves;
      this.state.particles = this.particles;

      if (this.elHudStage) this.elHudStage.textContent = this.state.stage;
      if (this.elLevelName) this.elLevelName.textContent = `Level ${this.maze.meta.code} · ${this.maze.meta.name}`;
      if (this.elChamberDesc) this.elChamberDesc.textContent = this.maze.meta.desc;
      if (this.elInstructionBar) this.elInstructionBar.textContent = this.maze.meta.instruction;
      if (this.elCompleteOverlay) this.elCompleteOverlay.classList.add('is-hidden');
      if (this.elPauseOverlay) this.elPauseOverlay.classList.add('is-hidden');
      if (this.elLoseOverlay) this.elLoseOverlay.classList.add('is-hidden');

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
      const total = Math.max(0, Math.floor(sec));
      const m = String(Math.floor(total / 60)).padStart(2, '0');
      const s = String(total % 60).padStart(2, '0');
      return `${m}:${s}`;
    }

    computeScoreAndStars() {
      const placed = this.blocks.filter((b) => b.onTarget).length;
      const placedBonus = placed * 300;
      const timeBonus = this.maze.meta.timeLimitSec
        ? Math.max(0, Math.floor((this.maze.meta.timeLimitSec - this.levelElapsedSec) * 6))
        : Math.max(0, 400 - Math.floor(this.levelElapsedSec) * 4);
      const energyBonus = Math.round(this.energy * 3);
      const efficiencyPenalty = Math.min(350, this.magneticActions * 15);
      const totalScore = Math.max(100, placedBonus + timeBonus + energyBonus - efficiencyPenalty);

      const stars = totalScore >= 1100 ? 3 : totalScore >= 750 ? 2 : 1;
      return { score: totalScore, stars };
    }

    updateTimeAndScoreHud() {
      const { score } = this.computeScoreAndStars();
      this.score = score;

      if (this.elHudTime) {
        if (this.maze.meta.timeLimitSec) {
          const remaining = Math.max(0, this.maze.meta.timeLimitSec - this.levelElapsedSec);
          this.elHudTime.textContent = this.formatTime(remaining);
          const remSec = Math.ceil(remaining);
          if (remSec <= 15 && remSec > 0 && remSec !== this.lastCountdownWarnSec) {
            this.lastCountdownWarnSec = remSec;
            if (this.sound) this.sound.playCountdownWarn();
          }
        } else {
          this.elHudTime.textContent = this.formatTime(this.levelElapsedSec);
        }
      }
      if (this.elHudScore) this.elHudScore.textContent = String(this.score);
    }

    triggerLose(reason) {
      if (this.isLost || this.levelCompleted) return;
      this.isLost = true;
      this.keys.clear();
      if (this.player) this.player.magneticMode = 'neutral';
      if (this.sound) this.sound.playGameOver();

      if (this.elLoseTag) {
        this.elLoseTag.textContent = reason === 'time' ? 'TIME EXPIRED' : 'HAZARD BREACH';
      }
      if (this.elLoseTitle) {
        this.elLoseTitle.textContent = reason === 'time' ? 'Time Ran Out!' : 'Game Over';
      }
      if (this.elLoseSubtitle) {
        this.elLoseSubtitle.textContent =
          reason === 'time'
            ? 'The countdown reached 00:00 before all metallic blocks were locked.'
            : 'Your magnetic device entered a dangerous hazard zone.';
      }
      if (this.elLoseOverlay) this.elLoseOverlay.classList.remove('is-hidden');
      this.updatePolarityHud();
    }

    checkLevelCompletion() {
      if (this.levelCompleted || this.isLost || this.blocks.length === 0) return;

      const done = this.blocks.filter((b) => b.onTarget).length;
      if (done > this.lockedCountPrev) {
        this.lockedCountPrev = done;
        const newlyLocked = this.blocks.find((b) => b.locked);
        if (newlyLocked) this.spawnBurst(newlyLocked.x, newlyLocked.y, '#4ade80', 14);
        if (this.sound && done < this.blocks.length) this.sound.playBlockPlaced();
      }

      if (done < this.blocks.length) return;

      this.levelCompleted = true;
      this.player.magneticMode = 'neutral';
      this.keys.clear();
      this.unlockedLevel = Math.max(this.unlockedLevel, Math.min(3, this.maze.levelNum + 1));

      const { score, stars } = this.computeScoreAndStars();
      this.score = score;

      if (this.sound) this.sound.playLevelComplete();
      this.spawnBurst(this.player.x, this.player.y, '#4ade80', 18);

      if (this.elCompleteTitle) this.elCompleteTitle.textContent = `Level ${this.maze.meta.code} Complete!`;
      if (this.elCompleteStars) {
        this.elCompleteStars.innerHTML = [1, 2, 3]
          .map((i) => `<span class="${i <= stars ? 'lit' : ''}">★</span>`)
          .join('');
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

      if (this.player && this.maze && !this.isPaused && !this.isLost && !this.levelCompleted) {
        this.levelElapsedSec += dtSec;
        this.maze.updateDynamicGeometry(dtSec);

        // Countdown check
        if (this.maze.meta.timeLimitSec && this.levelElapsedSec >= this.maze.meta.timeLimitSec) {
          this.triggerLose('time');
          return;
        }

        // Energy drain, cooldown & regeneration
        if (this.player.magneticMode !== 'neutral') {
          this.energy = Math.max(0, this.energy - MAGNET_CONFIG.energyDrainPerSec * dtSec);
          if (Math.random() < 0.25) {
            this.spawnBurst(
              this.player.x,
              this.player.y,
              this.player.magneticMode === 'attract' ? '#38bdf8' : '#f43f5e',
              1
            );
          }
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

        for (const block of this.blocks) {
          block.applyMagneticForce(this.player, this.player.magneticMode, dtSec, MAGNET_CONFIG);
        }

        this.player.update(dtSec, this.getInput(), this.maze, this.blocks);

        // Hazard zone failure check
        if (this.maze.hitsHazard(this.player.x, this.player.y, this.player.radius)) {
          this.triggerLose('hazard');
          return;
        }

        for (const block of this.blocks) {
          block.update(dtSec, this.maze);
          const spd = Math.hypot(block.vx, block.vy);
          if (spd > 65 && this.sound) this.sound.playBlockMove(spd);
        }
        MetalBlock.resolveBlockPairs(this.blocks, this.maze);

        this.updateEnergyHud();
        this.updateTargetsHud();
        this.updateTimeAndScoreHud();
        this.checkLevelCompletion();
      }

      // Animate shockwaves & particles
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += 260 * dtSec;
        sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);
        if (sw.radius >= sw.maxRadius) this.shockwaves.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dtSec;
        pt.y += pt.vy * dtSec;
        pt.life -= dtSec;
        if (pt.life <= 0) this.particles.splice(i, 1);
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

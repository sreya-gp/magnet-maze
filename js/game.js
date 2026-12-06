(function (global) {
  'use strict';

  const { Engine, World, Bodies, Body, Events } = global.Matter;
  const { LEVELS, SoundManager } = global.MagnetMaze;

  const FIXED_DT = 1000 / 60;
  const PLAYER_SPEED = 4.25;
  const BLOCK_MAX_SPEED = 6.35;

  const MAGNET_MIN_DIST = 52;
  const MAGNET_MAX_ACCEL = 0.0022;

  const ENERGY_MAX = 100;
  const ENERGY_REENABLE_THRESHOLD = 12;

  const CATEGORY_WALL = 0x0001;
  const CATEGORY_PLAYER = 0x0002;
  const CATEGORY_BLOCK = 0x0004;
  const CATEGORY_BARRIER = 0x0008;

  const SAVE_STORAGE_KEY = 'magnetMazeSave_v4';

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

  class MagnetMazeGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.sound = new SoundManager();

      // HUD & UI elements
      this.elLevelSubtitle = document.getElementById('level-subtitle');
      this.elLevelNum = document.getElementById('hud-level-number');
      this.elModePill = document.getElementById('hud-mode-pill');
      this.elModeValue = document.getElementById('hud-mode-value');
      this.elEnergyPill = document.getElementById('hud-energy-pill');
      this.elEnergyBar = document.getElementById('hud-energy-bar');
      this.elEnergyPct = document.getElementById('hud-energy-pct');
      this.elFieldBar = document.getElementById('hud-field-bar');
      this.elFieldPct = document.getElementById('hud-field-pct');
      this.elTargetsPill = document.getElementById('hud-targets-pill');
      this.elTargetsValue = document.getElementById('hud-targets-value');
      this.elScoreValue = document.getElementById('hud-score-value');
      this.elExitPill = document.getElementById('hud-exit-pill');
      this.elExitValue = document.getElementById('hud-exit-value');
      this.elObjectiveText = document.getElementById('objective-text');
      this.elChecklist = document.getElementById('objective-checklist');
      this.elSidebarTimer = document.getElementById('sidebar-timer');
      this.elTipTitle = document.getElementById('tip-card-title');
      this.elTipCopy = document.getElementById('tip-card-copy');

      this.levelTabs = [
        document.getElementById('lvl-tab-1'),
        document.getElementById('lvl-tab-2'),
        document.getElementById('lvl-tab-3')
      ];

      this.modeButtons = {
        attract: document.getElementById('mode-btn-attract'),
        repel: document.getElementById('mode-btn-repel'),
        off: document.getElementById('mode-btn-off')
      };

      this.touchModeButtons = {
        attract: document.getElementById('touch-attract'),
        repel: document.getElementById('touch-repel'),
        off: document.getElementById('touch-off')
      };

      this.btnMenu = document.getElementById('btn-menu');
      this.btnTutorial = document.getElementById('btn-tutorial');
      this.btnSound = document.getElementById('btn-sound');
      this.elSoundIcon = document.getElementById('sound-icon');
      this.elSoundLabel = document.getElementById('sound-label');
      this.btnPause = document.getElementById('btn-pause');
      this.btnRestart = document.getElementById('btn-restart');

      this.tutorialBanner = document.getElementById('tutorial-banner');
      this.elBannerTag = document.getElementById('tutorial-banner-tag');
      this.elBannerCopy = document.getElementById('tutorial-banner-copy');
      this.btnDismissBanner = document.getElementById('btn-dismiss-banner');

      // Main Menu, Level Select & Settings Overlays
      this.overlayMainMenu = document.getElementById('overlay-main-menu');
      this.elMenuProgressStrip = document.getElementById('menu-progress-strip');
      this.btnMenuPlay = document.getElementById('btn-menu-play');
      this.btnMenuLevels = document.getElementById('btn-menu-levels');
      this.btnMenuHowto = document.getElementById('btn-menu-howto');
      this.btnMenuSettings = document.getElementById('btn-menu-settings');

      this.overlayLevelSelect = document.getElementById('overlay-level-select');
      this.elLevelCardsGrid = document.getElementById('level-cards-grid');
      this.btnCloseLevelSelect = document.getElementById('btn-close-level-select');

      this.overlaySettings = document.getElementById('overlay-settings');
      this.btnMusicToggle = document.getElementById('set-music-toggle');
      this.sliderMusicVol = document.getElementById('set-music-vol');
      this.btnSfxToggle = document.getElementById('set-sfx-toggle');
      this.sliderSfxVol = document.getElementById('set-sfx-vol');
      this.btnTouchMode = document.getElementById('set-touch-mode');
      this.btnResetProgress = document.getElementById('btn-reset-progress');
      this.elResetStatus = document.getElementById('reset-progress-status');
      this.btnCloseSettings = document.getElementById('btn-close-settings');

      this.touchControlsEl = document.getElementById('touch-controls');

      this.overlayPause = document.getElementById('overlay-pause');
      this.btnResume = document.getElementById('btn-resume');
      this.btnPauseRestart = document.getElementById('btn-pause-restart');
      this.btnPauseMenu = document.getElementById('btn-pause-menu');

      this.overlayTutorial = document.getElementById('overlay-tutorial');
      this.btnCloseTutorial = document.getElementById('btn-close-tutorial');

      this.overlayComplete = document.getElementById('overlay-complete');
      this.elCompleteBadge = document.getElementById('complete-badge');
      this.elCompleteTitle = document.getElementById('complete-title');
      this.elCompleteSubtitle = document.getElementById('complete-subtitle');
      this.elUnlockCallout = document.getElementById('unlock-callout');
      this.elLevelsSummary = document.getElementById('complete-levels-summary');
      this.elStatTimeLabel = document.getElementById('stat-time-label');
      this.elStatTime = document.getElementById('stat-time');
      this.elStatSwitchesLabel = document.getElementById('stat-switches-label');
      this.elStatSwitches = document.getElementById('stat-switches');
      this.elStatScoreLabel = document.getElementById('stat-score-label');
      this.elStatScore = document.getElementById('stat-score');
      this.btnNextLevel = document.getElementById('btn-next-level');
      this.btnReplayLevel = document.getElementById('btn-replay-level');
      this.btnCompleteMenu = document.getElementById('btn-complete-menu');

      // Campaign save & settings
      this.saveData = this.loadSaveData();
      this.touchMode = this.saveData.settings.touchMode || 'auto';
      this.applySavedAudioSettings();

      // Game State
      this.currentLevelIndex = 0;
      this.logicalWidth = 900;
      this.logicalHeight = 600;
      this.engine = null;
      this.player = null;
      this.blocks = [];
      this.walls = [];
      this.movingObstacles = [];
      this.rotatingObstacles = [];
      this.magneticBarriers = [];
      this.lockedGates = [];
      this.switches = [];

      this.keys = new Set();
      this.magneticMode = 'off';
      this.currentFieldStrength = 0;
      this.magneticEnergy = ENERGY_MAX;
      this.energyCooldown = false;
      this.wrongTargetBlockId = null;

      this.isMainMenuOpen = true;
      this.isLevelSelectOpen = false;
      this.isSettingsOpen = false;
      this.isPaused = false;
      this.isTutorialOpen = false;
      this.isLevelCompleteModalOpen = false;
      this.returnToMenuAfterSubmodal = false;

      this.targetCompleted = false;
      this.exitUnlocked = false;
      this.finalVictoryTriggered = false;
      this.completeDelayTimer = null;

      this.elapsedMs = 0;
      this.powerActivations = 0;
      this.animTime = 0;
      this.particles = [];
      this.shockwaves = [];

      this.lastFrameTime = performance.now();
      this.accumulator = 0;

      this.bindEvents();
      this.applyTouchControlsVisibility();
      this.loadLevel(0);
      this.openMainMenu();
      requestAnimationFrame((t) => this.loop(t));
    }

    defaultSaveData() {
      return {
        unlockedLevel: 1,
        levelStats: {},
        settings: {
          musicEnabled: true,
          sfxEnabled: true,
          musicVolume: 0.45,
          sfxVolume: 0.75,
          touchMode: 'auto'
        }
      };
    }

    loadSaveData() {
      try {
        const raw = global.localStorage.getItem(SAVE_STORAGE_KEY);
        if (!raw) return this.defaultSaveData();
        const parsed = JSON.parse(raw);
        const def = this.defaultSaveData();
        return {
          unlockedLevel: Math.max(1, Math.min(LEVELS.length, parsed.unlockedLevel || 1)),
          levelStats: parsed.levelStats || {},
          settings: { ...def.settings, ...(parsed.settings || {}) }
        };
      } catch (_) {
        return this.defaultSaveData();
      }
    }

    persistSaveData() {
      try {
        global.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.saveData));
      } catch (_) {}
    }

    applySavedAudioSettings() {
      const s = this.saveData.settings;
      this.sound.setMusicEnabled(s.musicEnabled);
      this.sound.setSfxEnabled(s.sfxEnabled);
      this.sound.setMusicVolume(s.musicVolume);
      this.sound.setSfxVolume(s.sfxVolume);
      this.syncAudioButtonsUI();
    }

    syncAudioButtonsUI() {
      const anyAudio = this.sound.sfxEnabled || this.sound.musicEnabled;
      this.btnSound.setAttribute('aria-pressed', String(anyAudio));
      this.elSoundIcon.textContent = anyAudio ? '🔊' : '🔇';
      this.elSoundLabel.textContent = anyAudio ? 'Audio: ON' : 'Audio: OFF';

      this.btnMusicToggle.textContent = this.sound.musicEnabled ? 'ON' : 'OFF';
      this.btnMusicToggle.classList.toggle('on', this.sound.musicEnabled);
      this.sliderMusicVol.value = String(Math.round(this.sound.musicVolume * 100));

      this.btnSfxToggle.textContent = this.sound.sfxEnabled ? 'ON' : 'OFF';
      this.btnSfxToggle.classList.toggle('on', this.sound.sfxEnabled);
      this.sliderSfxVol.value = String(Math.round(this.sound.sfxVolume * 100));

      this.btnTouchMode.textContent = this.touchMode.toUpperCase();
      this.btnTouchMode.classList.toggle('on', this.touchMode === 'on');
    }

    applyTouchControlsVisibility() {
      this.touchControlsEl.classList.remove('force-show', 'force-hide');
      if (this.touchMode === 'on') {
        this.touchControlsEl.classList.add('force-show');
      } else if (this.touchMode === 'off') {
        this.touchControlsEl.classList.add('force-hide');
      }
    }

    unlockNextLevel(completedLevelNum) {
      if (completedLevelNum < LEVELS.length) {
        this.saveData.unlockedLevel = Math.max(this.saveData.unlockedLevel, completedLevelNum + 1);
        this.persistSaveData();
        this.updateLevelTabsUI();
      }
    }

    saveLevelResult(levelNum, timeMs, activations) {
      const score = this.computeLevelScore(levelNum, timeMs, activations);
      const prev = this.saveData.levelStats[levelNum];
      this.saveData.levelStats[levelNum] = {
        completed: true,
        timeMs,
        activations,
        score,
        bestScore: prev ? Math.max(prev.bestScore || prev.score || 0, score) : score,
        bestTimeMs: prev && prev.bestTimeMs ? Math.min(prev.bestTimeMs, timeMs) : timeMs
      };
      this.persistSaveData();
      return score;
    }

    computeLevelScore(levelNum, timeMs, activations) {
      const base = levelNum * 1200;
      const secs = Math.floor(timeMs / 1000);
      const speedBonus = Math.max(0, 600 - secs * 4);
      const efficiencyBonus = Math.max(0, 400 - activations * 10);
      return base + speedBonus + efficiencyBonus;
    }

    isSimulationFrozen() {
      return (
        this.isMainMenuOpen ||
        this.isLevelSelectOpen ||
        this.isSettingsOpen ||
        this.isPaused ||
        this.isTutorialOpen
      );
    }

    configureHiDpiCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = this.logicalWidth * dpr;
      this.canvas.height = this.logicalHeight * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    wakeAudioOnGesture() {
      this.sound.ensureContext();
      if (this.sound.musicEnabled) {
        this.sound.startMusic();
      }
    }

    bindEvents() {
      window.addEventListener('resize', () => this.configureHiDpiCanvas());
      window.addEventListener('keydown', (e) => this.handleKeyDown(e));
      window.addEventListener('keyup', (e) => this.handleKeyUp(e));
      window.addEventListener('blur', () => {
        this.keys.clear();
      });

      // Top HUD level tabs
      this.levelTabs.forEach((tab, idx) => {
        if (!tab) return;
        tab.addEventListener('click', () => {
          this.wakeAudioOnGesture();
          tab.blur();
          if (idx + 1 > this.saveData.unlockedLevel) return;
          this.sound.playUiClick();
          this.closeAllMenuModals();
          this.loadLevel(idx);
        });
      });

      // Main Menu & Navigation
      this.btnMenu.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.btnMenu.blur();
        this.openMainMenu();
      });

      this.btnMenuPlay.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        const targetIndex = Math.min(LEVELS.length - 1, this.saveData.unlockedLevel - 1);
        this.closeAllMenuModals();
        this.loadLevel(targetIndex);
      });

      this.btnMenuLevels.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.openLevelSelect();
      });

      this.btnCloseLevelSelect.addEventListener('click', () => {
        this.sound.playUiClick();
        this.isLevelSelectOpen = false;
        this.overlayLevelSelect.classList.add('hidden');
        this.openMainMenu();
      });

      this.btnMenuHowto.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.returnToMenuAfterSubmodal = true;
        this.isMainMenuOpen = false;
        this.overlayMainMenu.classList.add('hidden');
        this.openTutorialModal(true);
      });

      this.btnMenuSettings.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.openSettingsModal();
      });

      this.btnCloseSettings.addEventListener('click', () => {
        this.sound.playUiClick();
        this.isSettingsOpen = false;
        this.overlaySettings.classList.add('hidden');
        this.openMainMenu();
      });

      // Settings controls
      this.btnMusicToggle.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        const next = !this.sound.musicEnabled;
        this.sound.setMusicEnabled(next);
        this.saveData.settings.musicEnabled = next;
        this.persistSaveData();
        this.syncAudioButtonsUI();
        this.sound.playUiClick();
      });

      this.sliderMusicVol.addEventListener('input', (e) => {
        this.wakeAudioOnGesture();
        const vol = Number(e.target.value) / 100;
        this.sound.setMusicVolume(vol);
        this.saveData.settings.musicVolume = vol;
        this.persistSaveData();
      });

      this.btnSfxToggle.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        const next = !this.sound.sfxEnabled;
        this.sound.setSfxEnabled(next);
        this.saveData.settings.sfxEnabled = next;
        this.persistSaveData();
        this.syncAudioButtonsUI();
        if (next) this.sound.playUiClick();
      });

      this.sliderSfxVol.addEventListener('input', (e) => {
        this.wakeAudioOnGesture();
        const vol = Number(e.target.value) / 100;
        this.sound.setSfxVolume(vol);
        this.saveData.settings.sfxVolume = vol;
        this.persistSaveData();
      });

      this.btnTouchMode.addEventListener('click', () => {
        this.sound.playUiClick();
        const order = ['auto', 'on', 'off'];
        this.touchMode = order[(order.indexOf(this.touchMode) + 1) % order.length];
        this.saveData.settings.touchMode = this.touchMode;
        this.persistSaveData();
        this.applyTouchControlsVisibility();
        this.syncAudioButtonsUI();
      });

      this.btnResetProgress.addEventListener('click', () => {
        this.sound.playUiClick();
        this.saveData.unlockedLevel = 1;
        this.saveData.levelStats = {};
        this.persistSaveData();
        this.updateLevelTabsUI();
        this.updateMainMenuProgress();
        this.elResetStatus.textContent = 'Progress reset to Level 1!';
        setTimeout(() => {
          this.elResetStatus.textContent = 'Lock levels 2–3 & clear scores';
        }, 2000);
        this.loadLevel(0);
      });

      // Action buttons
      this.btnRestart.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.btnRestart.blur();
        this.closeAllMenuModals();
        this.loadLevel(this.currentLevelIndex);
      });

      this.btnPause.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.btnPause.blur();
        this.togglePause();
      });

      this.btnResume.addEventListener('click', () => {
        this.sound.playUiClick();
        this.setPaused(false);
      });

      this.btnPauseRestart.addEventListener('click', () => {
        this.sound.playUiClick();
        this.loadLevel(this.currentLevelIndex);
      });

      this.btnPauseMenu.addEventListener('click', () => {
        this.sound.playUiClick();
        this.setPaused(false);
        this.openMainMenu();
      });

      this.btnSound.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.btnSound.blur();
        const next = !this.sound.enabled;
        this.sound.setEnabled(next);
        this.saveData.settings.musicEnabled = next;
        this.saveData.settings.sfxEnabled = next;
        this.persistSaveData();
        this.syncAudioButtonsUI();
      });

      this.btnTutorial.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.btnTutorial.blur();
        this.returnToMenuAfterSubmodal = false;
        this.openTutorialModal(true);
      });

      this.btnCloseTutorial.addEventListener('click', () => {
        this.sound.playUiClick();
        this.openTutorialModal(false);
        if (this.returnToMenuAfterSubmodal) {
          this.returnToMenuAfterSubmodal = false;
          this.openMainMenu();
        }
      });

      this.btnDismissBanner.addEventListener('click', () => {
        this.sound.playUiClick();
        this.tutorialBanner.classList.add('hidden');
      });

      // Sidebar & Touch polarity buttons
      [this.modeButtons, this.touchModeButtons].forEach((group) => {
        Object.entries(group).forEach(([mode, btn]) => {
          if (!btn) return;
          btn.addEventListener('click', () => {
            this.wakeAudioOnGesture();
            btn.blur();
            if (this.isSimulationFrozen() || this.finalVictoryTriggered) return;
            this.setMagneticMode(mode);
          });
        });
      });

      // Touch D-pad directional holds
      const dpadButtons = this.touchControlsEl.querySelectorAll('.dpad-btn');
      dpadButtons.forEach((btn) => {
        const keyCode = btn.getAttribute('data-key');
        const press = (e) => {
          e.preventDefault();
          this.wakeAudioOnGesture();
          if (this.isSimulationFrozen() || this.finalVictoryTriggered) return;
          this.keys.add(keyCode);
          btn.classList.add('pressed');
        };
        const release = (e) => {
          e.preventDefault();
          this.keys.delete(keyCode);
          btn.classList.remove('pressed');
        };
        btn.addEventListener('pointerdown', press);
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointerleave', release);
        btn.addEventListener('pointercancel', release);
      });

      // Complete modal actions
      this.btnNextLevel.addEventListener('click', () => {
        this.sound.playUiClick();
        if (this.currentLevelIndex >= LEVELS.length - 1) {
          this.loadLevel(0);
          return;
        }
        const nextIndex = this.currentLevelIndex + 1;
        if (nextIndex + 1 <= this.saveData.unlockedLevel) {
          this.loadLevel(nextIndex);
        } else {
          this.loadLevel(0);
        }
      });

      this.btnReplayLevel.addEventListener('click', () => {
        this.sound.playUiClick();
        this.loadLevel(this.currentLevelIndex);
      });

      this.btnCompleteMenu.addEventListener('click', () => {
        this.sound.playUiClick();
        this.overlayComplete.classList.add('hidden');
        this.isLevelCompleteModalOpen = false;
        this.openMainMenu();
      });
    }

    closeAllMenuModals() {
      this.isMainMenuOpen = false;
      this.isLevelSelectOpen = false;
      this.isSettingsOpen = false;
      this.isTutorialOpen = false;
      this.isPaused = false;
      this.overlayMainMenu.classList.add('hidden');
      this.overlayLevelSelect.classList.add('hidden');
      this.overlaySettings.classList.add('hidden');
      this.overlayTutorial.classList.add('hidden');
      this.overlayPause.classList.add('hidden');
    }

    updateMainMenuProgress() {
      const clearedCount = LEVELS.filter((l) => this.saveData.levelStats[l.number]?.completed).length;
      const totalBestScore = LEVELS.reduce(
        (sum, l) => sum + (this.saveData.levelStats[l.number]?.bestScore || 0),
        0
      );
      this.elMenuProgressStrip.textContent = `Cleared: ${clearedCount} / ${LEVELS.length} · Best Total Score: ${totalBestScore.toLocaleString()}`;
      this.btnMenuPlay.textContent =
        clearedCount > 0 && this.saveData.unlockedLevel > 1
          ? `Continue (Level ${this.saveData.unlockedLevel})`
          : 'Play Game';
    }

    openMainMenu() {
      this.keys.clear();
      this.isMainMenuOpen = true;
      this.isLevelSelectOpen = false;
      this.isSettingsOpen = false;
      this.isPaused = false;
      this.overlayLevelSelect.classList.add('hidden');
      this.overlaySettings.classList.add('hidden');
      this.overlayPause.classList.add('hidden');
      this.overlayComplete.classList.add('hidden');
      this.updateMainMenuProgress();
      this.overlayMainMenu.classList.remove('hidden');
    }

    openLevelSelect() {
      this.isMainMenuOpen = false;
      this.isLevelSelectOpen = true;
      this.overlayMainMenu.classList.add('hidden');
      this.renderLevelSelectCards();
      this.overlayLevelSelect.classList.remove('hidden');
    }

    openSettingsModal() {
      this.isMainMenuOpen = false;
      this.isSettingsOpen = true;
      this.overlayMainMenu.classList.add('hidden');
      this.syncAudioButtonsUI();
      this.overlaySettings.classList.remove('hidden');
    }

    renderLevelSelectCards() {
      this.elLevelCardsGrid.innerHTML = LEVELS.map((lvl, idx) => {
        const unlocked = lvl.number <= this.saveData.unlockedLevel;
        const stat = this.saveData.levelStats[lvl.number];
        const cleared = Boolean(stat?.completed);
        const statusClass = !unlocked ? 'locked' : cleared ? 'cleared' : '';
        const metaText = !unlocked
          ? `Locked · Beat Level ${lvl.number - 1}`
          : cleared
            ? `✓ Cleared · ${this.formatTime(stat.bestTimeMs)} · ${(stat.bestScore || stat.score).toLocaleString()} pts`
            : 'Ready to Play';
        const btnLabel = !unlocked ? 'Locked 🔒' : cleared ? 'Play Again' : 'Start Level';

        return `<div class="level-card ${statusClass}">
          <div>
            <div class="level-card-num">LEVEL ${lvl.code}</div>
            <h3 class="level-card-title">${lvl.subtitle.replace(/^Level \d+:\s*/, '')}</h3>
            <p class="level-card-desc">${lvl.cardDesc}</p>
          </div>
          <div>
            <div class="level-card-meta">${metaText}</div>
          </div>
          <button class="primary-btn level-card-btn" type="button" data-select-level="${idx}" ${unlocked ? '' : 'disabled'}>
            ${btnLabel}
          </button>
        </div>`;
      }).join('');

      this.elLevelCardsGrid.querySelectorAll('[data-select-level]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-select-level'), 10);
          if (idx + 1 > this.saveData.unlockedLevel) return;
          this.sound.playUiClick();
          this.closeAllMenuModals();
          this.loadLevel(idx);
        });
      });
    }

    handleKeyDown(e) {
      const code = e.code;

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      this.wakeAudioOnGesture();

      if (code === 'Escape') {
        e.preventDefault();
        if (this.isTutorialOpen) {
          this.openTutorialModal(false);
          if (this.returnToMenuAfterSubmodal) {
            this.returnToMenuAfterSubmodal = false;
            this.openMainMenu();
          }
        } else if (this.isLevelSelectOpen) {
          this.isLevelSelectOpen = false;
          this.overlayLevelSelect.classList.add('hidden');
          this.openMainMenu();
        } else if (this.isSettingsOpen) {
          this.isSettingsOpen = false;
          this.overlaySettings.classList.add('hidden');
          this.openMainMenu();
        } else if (!this.isMainMenuOpen && !this.isLevelCompleteModalOpen) {
          this.togglePause();
        }
        return;
      }

      if (this.isSimulationFrozen() || this.finalVictoryTriggered) return;

      this.keys.add(code);

      if (e.repeat) return;

      if (code === 'KeyA') {
        this.setMagneticMode('attract');
      } else if (code === 'KeyR') {
        this.setMagneticMode('repel');
      } else if (code === 'Space') {
        this.setMagneticMode('off');
      }
    }

    handleKeyUp(e) {
      this.keys.delete(e.code);
    }

    loadLevel(index) {
      if (this.completeDelayTimer) {
        clearTimeout(this.completeDelayTimer);
        this.completeDelayTimer = null;
      }

      this.currentLevelIndex = index;
      this.level = LEVELS[index];
      this.logicalWidth = this.level.width;
      this.logicalHeight = this.level.height;
      this.configureHiDpiCanvas();

      this.engine = Engine.create({
        gravity: { x: 0, y: 0, scale: 0 }
      });

      this.walls = this.level.walls.map((w) =>
        Bodies.rectangle(w.x, w.y, w.w, w.h, {
          isStatic: true,
          label: 'wall',
          friction: 0.08,
          frictionStatic: 0.1,
          restitution: 0.15,
          collisionFilter: {
            category: CATEGORY_WALL,
            mask: CATEGORY_PLAYER | CATEGORY_BLOCK
          },
          renderMeta: w
        })
      );

      this.magneticBarriers = (this.level.magneticBarriers || []).map((b) => {
        const body = Bodies.rectangle(b.x, b.y, b.w, b.h, {
          isStatic: true,
          label: 'magneticBarrier',
          friction: 0.05,
          restitution: 0.2,
          collisionFilter: {
            category: CATEGORY_BARRIER,
            mask: CATEGORY_PLAYER
          },
          renderMeta: b
        });
        return { body, meta: b, disabled: false };
      });

      this.lockedGates = (this.level.lockedGates || []).map((g) => {
        const body = Bodies.rectangle(g.x, g.y, g.w, g.h, {
          isStatic: true,
          label: 'lockedGate',
          friction: 0.08,
          restitution: 0.15,
          collisionFilter: {
            category: CATEGORY_WALL,
            mask: CATEGORY_PLAYER | CATEGORY_BLOCK
          },
          renderMeta: g
        });
        return { body, meta: g, unlocked: false };
      });

      this.movingObstacles = (this.level.movingObstacles || []).map((m) => {
        const body = Bodies.rectangle(m.x, m.y, m.w, m.h, {
          isStatic: true,
          label: 'movingObstacle',
          friction: 0.08,
          restitution: 0.2,
          collisionFilter: {
            category: CATEGORY_WALL,
            mask: CATEGORY_PLAYER | CATEGORY_BLOCK
          }
        });
        return {
          body,
          meta: m,
          pos: m.axis === 'x' ? m.x : m.y,
          dir: 1
        };
      });

      this.rotatingObstacles = (this.level.rotatingObstacles || []).map((r) => {
        const barH = Bodies.rectangle(r.x, r.y, r.length, r.thickness);
        const barV = Bodies.rectangle(r.x, r.y, r.thickness, r.length);
        const body = Body.create({
          parts: [barH, barV],
          isStatic: true,
          label: 'rotatingObstacle',
          friction: 0.05,
          restitution: 0.25,
          collisionFilter: {
            category: CATEGORY_WALL,
            mask: CATEGORY_PLAYER | CATEGORY_BLOCK
          }
        });
        return { body, meta: r };
      });

      this.switches = (this.level.switches || []).map((s) => ({
        ...s,
        activated: false
      }));

      this.player = Bodies.circle(
        this.level.playerSpawn.x,
        this.level.playerSpawn.y,
        this.level.playerRadius,
        {
          label: 'player',
          friction: 0.05,
          frictionStatic: 0.08,
          frictionAir: 0.15,
          restitution: 0.08,
          density: 0.004,
          inertia: Infinity,
          collisionFilter: {
            category: CATEGORY_PLAYER,
            mask: CATEGORY_WALL | CATEGORY_BLOCK | CATEGORY_BARRIER
          }
        }
      );

      this.blocks = this.level.blocks.map((bDef) => {
        const size = bDef.heavy
          ? this.level.heavyBlockSize || 50
          : this.level.blockSize;
        const body = Bodies.rectangle(bDef.x, bDef.y, size, size, {
          label: 'metalBlock',
          chamfer: { radius: 7 },
          friction: bDef.heavy ? 0.16 : 0.12,
          frictionStatic: bDef.heavy ? 0.18 : 0.14,
          frictionAir: bDef.heavy ? 0.095 : 0.078,
          restitution: bDef.heavy ? 0.12 : 0.18,
          density: bDef.heavy ? 0.0068 : 0.0025,
          inertia: Infinity,
          collisionFilter: {
            category: CATEGORY_BLOCK,
            mask: CATEGORY_WALL | CATEGORY_PLAYER | CATEGORY_BLOCK
          }
        });
        return {
          id: bDef.id,
          label: bDef.label,
          color: bDef.color,
          heavy: Boolean(bDef.heavy),
          size,
          body,
          locked: false,
          holdTime: 0,
          activeForce: 0
        };
      });

      World.add(this.engine.world, [
        ...this.walls,
        ...this.magneticBarriers.map((b) => b.body),
        ...this.lockedGates.map((g) => g.body),
        ...this.movingObstacles.map((m) => m.body),
        ...this.rotatingObstacles.map((r) => r.body),
        this.player,
        ...this.blocks.map((b) => b.body)
      ]);

      Events.on(this.engine, 'collisionStart', (event) => {
        for (const pair of event.pairs) {
          const { bodyA, bodyB } = pair;
          const involvesBlock = bodyA.label === 'metalBlock' || bodyB.label === 'metalBlock';
          const involvesPlayer = bodyA.label === 'player' || bodyB.label === 'player';
          if (involvesBlock || involvesPlayer) {
            const speedA = Math.hypot(bodyA.velocity.x, bodyA.velocity.y);
            const speedB = Math.hypot(bodyB.velocity.x, bodyB.velocity.y);
            const speed = Math.max(speedA, speedB);
            if (speed > 0.85) {
              this.sound.playWallHit(speed);
            }
          }
        }
      });

      // Reset gameplay state
      this.keys.clear();
      this.magneticMode = 'off';
      this.currentFieldStrength = 0;
      this.magneticEnergy = ENERGY_MAX;
      this.energyCooldown = false;
      this.wrongTargetBlockId = null;

      this.isPaused = false;
      this.isTutorialOpen = false;
      this.isLevelCompleteModalOpen = false;
      this.targetCompleted = false;
      this.exitUnlocked = false;
      this.finalVictoryTriggered = false;
      this.elapsedMs = 0;
      this.powerActivations = 0;
      this.particles = [];
      this.shockwaves = [];

      // Update UI text & badges
      this.elLevelSubtitle.textContent = this.level.subtitle;
      this.elLevelNum.textContent = this.level.code;
      this.elObjectiveText.textContent = this.level.objective;
      this.elTipTitle.textContent = this.level.tipTitle;
      this.elTipCopy.textContent = this.level.tipCopy;
      document.title = `${this.level.title} – ${this.level.subtitle}`;

      this.elBannerTag.textContent = this.level.bannerTag;
      this.elBannerCopy.innerHTML = this.level.bannerHtml;
      this.tutorialBanner.classList.remove('hidden');

      this.overlayPause.classList.add('hidden');
      this.overlayTutorial.classList.add('hidden');
      this.overlayComplete.classList.add('hidden');
      this.btnPause.classList.remove('is-active');
      this.btnPause.setAttribute('aria-pressed', 'false');

      this.updateLevelTabsUI();
      this.renderChecklistUI();
      this.updateModeUI();
      this.updateEnergyUI();
      this.updateFieldMeterUI(0);
      this.updateTargetsUI();
      this.updateScoreUI();
      this.updateExitUI();
      this.updateTimerUI();
    }

    updateLevelTabsUI() {
      this.levelTabs.forEach((tab, idx) => {
        if (!tab) return;
        const levelNum = idx + 1;
        const unlocked = levelNum <= this.saveData.unlockedLevel;
        tab.disabled = !unlocked;
        tab.classList.toggle('locked', !unlocked);
        tab.classList.toggle('active', idx === this.currentLevelIndex);
        tab.textContent = unlocked ? `L${levelNum}` : `L${levelNum} 🔒`;
        tab.title = unlocked
          ? LEVELS[idx].subtitle
          : `Complete Level ${levelNum - 1} to unlock Level ${levelNum}`;
      });
    }

    setMagneticMode(mode, { autoDepleted = false } = {}) {
      if (this.finalVictoryTriggered) return;

      if (mode !== 'off' && this.level.hasEnergyMeter) {
        if (this.energyCooldown && this.magneticEnergy < ENERGY_REENABLE_THRESHOLD) {
          this.sound.playEnergyDepleted();
          return;
        }
        if (this.magneticEnergy <= 0.5) {
          this.energyCooldown = true;
          this.sound.playEnergyDepleted();
          return;
        }
      }

      if (this.magneticMode !== mode) {
        this.magneticMode = mode;
        if (mode === 'attract' || mode === 'repel') {
          this.powerActivations += 1;
        }
        if (autoDepleted) {
          this.sound.playEnergyDepleted();
        } else {
          this.sound.playModeChange(mode);
        }
        this.updateModeUI();
        this.updateScoreUI();
      }
    }

    togglePause() {
      if (this.isMainMenuOpen || this.isLevelSelectOpen || this.isSettingsOpen || this.isLevelCompleteModalOpen) {
        return;
      }
      this.setPaused(!this.isPaused);
    }

    setPaused(paused) {
      this.isPaused = paused;
      this.keys.clear();
      this.overlayPause.classList.toggle('hidden', !paused);
      this.btnPause.classList.toggle('is-active', paused);
      this.btnPause.setAttribute('aria-pressed', String(paused));
    }

    openTutorialModal(open) {
      this.isTutorialOpen = open;
      this.keys.clear();
      this.overlayTutorial.classList.toggle('hidden', !open);
    }

    updateModeUI() {
      this.elModePill.classList.remove('mode-attract', 'mode-repel', 'mode-off');
      [this.modeButtons, this.touchModeButtons].forEach((group) => {
        Object.values(group).forEach((b) => b && b.classList.remove('active'));
      });

      if (this.magneticMode === 'attract') {
        this.elModePill.classList.add('mode-attract');
        this.elModeValue.textContent = 'ATTRACT (A)';
        this.modeButtons.attract?.classList.add('active');
        this.touchModeButtons.attract?.classList.add('active');
      } else if (this.magneticMode === 'repel') {
        this.elModePill.classList.add('mode-repel');
        this.elModeValue.textContent = 'REPEL (R)';
        this.modeButtons.repel?.classList.add('active');
        this.touchModeButtons.repel?.classList.add('active');
      } else {
        this.elModePill.classList.add('mode-off');
        this.elModeValue.textContent = this.energyCooldown ? 'RECHARGING...' : 'OFF (SPACE)';
        this.modeButtons.off?.classList.add('active');
        this.touchModeButtons.off?.classList.add('active');
      }
    }

    updateEnergyUI() {
      const pct = Math.max(0, Math.round(this.magneticEnergy));
      this.elEnergyBar.style.width = `${pct}%`;
      this.elEnergyPct.textContent = `${pct}%`;

      const isLow = pct < 25 || this.energyCooldown;
      this.elEnergyPill.classList.toggle('energy-low', isLow);

      if (isLow) {
        this.elEnergyBar.style.background = 'linear-gradient(90deg, #fb7185, #f97316)';
      } else if (pct < 55) {
        this.elEnergyBar.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
      } else {
        this.elEnergyBar.style.background = 'linear-gradient(90deg, #22c55e, #00e5ff)';
      }
    }

    updateFieldMeterUI(strength) {
      const pct = Math.round(strength * 100);
      this.elFieldBar.style.width = `${pct}%`;
      this.elFieldPct.textContent = `${pct}%`;

      if (this.magneticMode === 'repel') {
        this.elFieldBar.style.background = 'linear-gradient(90deg, #fb7185, #f97316)';
      } else if (this.magneticMode === 'attract') {
        this.elFieldBar.style.background = 'linear-gradient(90deg, #00e5ff, #38bdf8)';
      } else {
        this.elFieldBar.style.background = 'linear-gradient(90deg, #475569, #64748b)';
      }
    }

    updateTargetsUI() {
      const total = this.blocks.length;
      const done = this.blocks.filter((b) => b.locked).length;
      this.elTargetsValue.textContent = `${done} / ${total}`;
      this.elTargetsPill.classList.toggle('all-done', done === total);
      this.renderChecklistUI();
    }

    updateScoreUI() {
      const liveScore = this.computeLevelScore(this.level.number, this.elapsedMs, this.powerActivations);
      this.elScoreValue.textContent = liveScore.toLocaleString();
    }

    updateExitUI() {
      this.elExitPill.classList.toggle('exit-unlocked', this.exitUnlocked);
      this.elExitPill.classList.toggle('exit-locked', !this.exitUnlocked);
      this.elExitValue.textContent = this.exitUnlocked ? 'UNLOCKED' : 'LOCKED';
    }

    updateTimerUI() {
      this.elSidebarTimer.textContent = this.formatTime(this.elapsedMs);
    }

    formatTime(ms) {
      const totalSeconds = Math.floor(ms / 1000);
      const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
      const secs = String(totalSeconds % 60).padStart(2, '0');
      return `${mins}:${secs}`;
    }

    renderChecklistUI() {
      const items = [];
      if (this.level.number === 1) {
        const block = this.blocks[0];
        const pulled = block && block.body.position.x > 195;
        items.push({
          text: 'Pull block out with Attract (A)',
          done: pulled || this.targetCompleted
        });
        items.push({
          text: 'Deliver block to Target Zone',
          done: this.targetCompleted
        });
        items.push({
          text: 'Unlock Exit & Advance to Level 2',
          done: this.exitUnlocked
        });
      } else {
        this.switches.forEach((sw) => {
          items.push({
            text: `Activate Switch ${sw.id} (${sw.label})`,
            done: sw.activated,
            color: sw.color
          });
        });
        this.blocks.forEach((b) => {
          items.push({
            text: `Seat ${b.label} in Target ${b.id}`,
            done: b.locked,
            color: b.color
          });
        });
        items.push({
          text: this.level.requireExitEntry
            ? 'Guide Magnet into Open Exit Gate'
            : `Open Exit Gate & Unlock Level ${this.level.number + 1}`,
          done: this.level.requireExitEntry ? this.finalVictoryTriggered : this.exitUnlocked
        });
      }

      this.elChecklist.innerHTML = items
        .map((item) => {
          const dotStyle = !item.done && item.color ? `style="border-color:${item.color}"` : '';
          return `<li class="check-item ${item.done ? 'done' : ''}"><span class="check-dot" ${dotStyle}></span><span>${item.text}</span></li>`;
        })
        .join('');
    }

    loop(now) {
      const rawDelta = now - this.lastFrameTime;
      this.lastFrameTime = now;
      const frameDelta = Math.min(50, Math.max(0, rawDelta));

      this.animTime += frameDelta * 0.001;

      if (!this.isSimulationFrozen()) {
        this.accumulator += frameDelta;
        while (this.accumulator >= FIXED_DT) {
          this.stepPhysics(FIXED_DT);
          this.accumulator -= FIXED_DT;
        }
      }

      this.updateVisualEffects(frameDelta * 0.001);
      this.render();

      requestAnimationFrame((t) => this.loop(t));
    }

    stepPhysics(dt) {
      const dtSec = dt * 0.001;
      const timerRunning = this.level.requireExitEntry
        ? !this.finalVictoryTriggered && !this.isLevelCompleteModalOpen
        : !this.targetCompleted && !this.isLevelCompleteModalOpen;

      if (timerRunning) {
        const prevSec = Math.floor(this.elapsedMs / 1000);
        this.elapsedMs += dt;
        this.updateTimerUI();
        if (Math.floor(this.elapsedMs / 1000) !== prevSec) {
          this.updateScoreUI();
        }
      }

      // 1. Moving Obstacles / Moving Walls patrol
      for (const mo of this.movingObstacles) {
        const prevPos = mo.pos;
        mo.pos += mo.meta.speed * mo.dir;
        if (mo.pos >= mo.meta.max) {
          mo.pos = mo.meta.max;
          mo.dir = -1;
        } else if (mo.pos <= mo.meta.min) {
          mo.pos = mo.meta.min;
          mo.dir = 1;
        }
        const delta = mo.pos - prevPos;
        const nextX = mo.meta.axis === 'x' ? mo.pos : mo.body.position.x;
        const nextY = mo.meta.axis === 'y' ? mo.pos : mo.body.position.y;
        Body.setPosition(mo.body, { x: nextX, y: nextY });
        Body.setVelocity(mo.body, {
          x: mo.meta.axis === 'x' ? delta : 0,
          y: mo.meta.axis === 'y' ? delta : 0
        });
      }

      // 2. Rotating Obstacles spin
      for (const ro of this.rotatingObstacles) {
        Body.rotate(ro.body, ro.meta.speed);
      }

      // 3. Player movement steering
      let moveX = 0;
      let moveY = 0;
      if (!this.finalVictoryTriggered) {
        if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) moveY -= 1;
        if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) moveY += 1;
        if (this.keys.has('ArrowLeft')) moveX -= 1;
        if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) moveX += 1;
      }

      if (moveX !== 0 || moveY !== 0) {
        const len = Math.hypot(moveX, moveY);
        moveX /= len;
        moveY /= len;
      }

      const targetVx = moveX * PLAYER_SPEED;
      const targetVy = moveY * PLAYER_SPEED;
      const blend = moveX !== 0 || moveY !== 0 ? 0.34 : 0.28;

      Body.setVelocity(this.player, {
        x: this.player.velocity.x + (targetVx - this.player.velocity.x) * blend,
        y: this.player.velocity.y + (targetVy - this.player.velocity.y) * blend
      });

      // 4. Magnetic Energy management
      if (this.level.hasEnergyMeter && !this.finalVictoryTriggered) {
        const drainRate = this.level.energyDrain ?? 10.5;
        const regenRate = this.level.energyRegen ?? 17.0;
        if (this.magneticMode === 'attract' || this.magneticMode === 'repel') {
          this.magneticEnergy = Math.max(0, this.magneticEnergy - drainRate * dtSec);
          if (this.magneticEnergy <= 0) {
            this.energyCooldown = true;
            this.setMagneticMode('off', { autoDepleted: true });
          }
        } else {
          this.magneticEnergy = Math.min(ENERGY_MAX, this.magneticEnergy + regenRate * dtSec);
          if (this.energyCooldown && this.magneticEnergy >= ENERGY_REENABLE_THRESHOLD) {
            this.energyCooldown = false;
            this.updateModeUI();
          }
        }
        this.updateEnergyUI();
      }

      // 5. Distance-dependent Magnetic Force
      const maxRange = this.level.magnetMaxRange;
      let peakFieldStrength = 0;

      for (const blk of this.blocks) {
        blk.activeForce = 0;
        if (blk.locked || this.finalVictoryTriggered) continue;

        const dx = blk.body.position.x - this.player.position.x;
        const dy = blk.body.position.y - this.player.position.y;
        const dist = Math.hypot(dx, dy);

        if (this.magneticMode !== 'off' && dist > 1 && dist < maxRange) {
          const ux = dx / dist;
          const uy = dy / dist;

          const clamped = Math.max(MAGNET_MIN_DIST, dist);
          const norm = Math.max(0, 1 - (clamped - MAGNET_MIN_DIST) / (maxRange - MAGNET_MIN_DIST));
          const strength = Math.min(
            1,
            0.18 * Math.pow(norm, 1.35) + 0.82 * Math.pow(110 / clamped, 1.15) * norm
          );

          blk.activeForce = strength;
          if (strength > peakFieldStrength) peakFieldStrength = strength;

          const dirSign = this.magneticMode === 'attract' ? -1 : 1;
          let contactScale = 1;
          if (this.magneticMode === 'attract' && dist < 50) {
            contactScale = Math.max(0.15, (dist - 40) / 10);
          }

          const heavyScale = blk.heavy ? 0.48 : 1.0;
          const forceMag = MAGNET_MAX_ACCEL * blk.body.mass * strength * contactScale * heavyScale;
          Body.applyForce(blk.body, blk.body.position, {
            x: ux * dirSign * forceMag,
            y: uy * dirSign * forceMag
          });

          if (Math.random() < 0.32 * strength) {
            this.spawnFieldParticle(ux, uy, dist);
          }
        }

        const speed = Math.hypot(blk.body.velocity.x, blk.body.velocity.y);
        const cap = blk.heavy ? BLOCK_MAX_SPEED * 0.78 : BLOCK_MAX_SPEED;
        if (speed > cap) {
          const scale = cap / speed;
          Body.setVelocity(blk.body, {
            x: blk.body.velocity.x * scale,
            y: blk.body.velocity.y * scale
          });
        }
      }

      this.currentFieldStrength = peakFieldStrength;
      this.updateFieldMeterUI(peakFieldStrength);

      // 6. Step Matter.js physics engine
      Engine.update(this.engine, dt);

      // 7. Check Magnetic Switches, Target Zones & Exit Portal
      this.checkMagneticSwitches();
      this.checkTargetZones(dt);
      this.checkExitPortalEntry();

      if (this.level.number === 1 && !this.targetCompleted) {
        this.renderChecklistUI();
      }
    }

    checkMagneticSwitches() {
      if (this.switches.length === 0) return;

      for (const sw of this.switches) {
        if (sw.activated) continue;

        for (const blk of this.blocks) {
          const dist = Math.hypot(blk.body.position.x - sw.x, blk.body.position.y - sw.y);
          if (dist < sw.radius + blk.size * 0.45) {
            sw.activated = true;
            this.sound.playSwitchActivate();
            this.spawnBurst(sw.x, sw.y, sw.color, 20);
            this.shockwaves.push({
              x: sw.x,
              y: sw.y,
              radius: 12,
              maxRadius: 95,
              alpha: 0.95,
              color: sw.color
            });

            for (const mb of this.magneticBarriers) {
              if (!mb.disabled && mb.meta.switchId === sw.id) {
                mb.disabled = true;
                World.remove(this.engine.world, mb.body);
                this.spawnBurst(mb.meta.x, mb.meta.y, sw.color, 18);
              }
            }

            for (const gate of this.lockedGates) {
              if (!gate.unlocked && gate.meta.switchId === sw.id) {
                gate.unlocked = true;
                World.remove(this.engine.world, gate.body);
                this.spawnBurst(gate.meta.x, gate.meta.y, COLORS.greenBright, 22);
                this.shockwaves.push({
                  x: gate.meta.x,
                  y: gate.meta.y,
                  radius: 12,
                  maxRadius: 105,
                  alpha: 0.95,
                  color: COLORS.greenBright
                });
              }
            }

            this.renderChecklistUI();
            this.tryOpenExitGate();
            break;
          }
        }
      }
    }

    checkTargetZones(dt) {
      let wrongId = null;

      for (const blk of this.blocks) {
        const matchingTarget = this.level.targetZones.find((t) => t.id === blk.id);
        if (!matchingTarget) continue;

        if (blk.locked) {
          const dx = matchingTarget.x - blk.body.position.x;
          const dy = matchingTarget.y - blk.body.position.y;
          Body.setPosition(blk.body, {
            x: blk.body.position.x + dx * 0.2,
            y: blk.body.position.y + dy * 0.2
          });
          Body.setVelocity(blk.body, { x: 0, y: 0 });
          continue;
        }

        const dx = matchingTarget.x - blk.body.position.x;
        const dy = matchingTarget.y - blk.body.position.y;
        const dist = Math.hypot(dx, dy);
        const halfTrigger = matchingTarget.size * 0.44;

        if (Math.abs(dx) < halfTrigger && Math.abs(dy) < halfTrigger) {
          Body.applyForce(blk.body, blk.body.position, {
            x: dx * 0.00018,
            y: dy * 0.00018
          });
          blk.holdTime += dt;

          if (dist < 24 || blk.holdTime >= 200) {
            this.lockBlockInTarget(blk, matchingTarget);
          }
        } else {
          blk.holdTime = 0;

          for (const otherTarget of this.level.targetZones) {
            if (otherTarget.id === blk.id) continue;
            if (
              Math.abs(otherTarget.x - blk.body.position.x) < otherTarget.size * 0.4 &&
              Math.abs(otherTarget.y - blk.body.position.y) < otherTarget.size * 0.4
            ) {
              wrongId = blk.id;
            }
          }
        }
      }

      this.wrongTargetBlockId = wrongId;
    }

    lockBlockInTarget(blk, target) {
      blk.locked = true;
      blk.activeForce = 0;
      Body.setStatic(blk.body, true);
      Body.setPosition(blk.body, { x: target.x, y: target.y });
      Body.setVelocity(blk.body, { x: 0, y: 0 });

      this.spawnBurst(target.x, target.y, COLORS.greenBright, 22);
      this.shockwaves.push({
        x: target.x,
        y: target.y,
        radius: 14,
        maxRadius: 110,
        alpha: 0.95,
        color: COLORS.greenBright
      });

      this.updateTargetsUI();
      const didOpenExit = this.tryOpenExitGate();
      if (!didOpenExit) {
        this.sound.playTargetLock(blk.id);
      }
    }

    tryOpenExitGate() {
      if (this.exitUnlocked) return false;
      const allTargetsLocked = this.blocks.every((b) => b.locked);
      const allSwitchesActive = this.switches.every((s) => s.activated);

      if (!allTargetsLocked || !allSwitchesActive) return false;

      this.targetCompleted = true;
      this.exitUnlocked = true;
      this.sound.playTargetComplete();
      this.unlockNextLevel(this.level.number);

      this.updateTargetsUI();
      this.updateExitUI();
      this.renderChecklistUI();

      const gate = this.level.exitGate;
      for (const tz of this.level.targetZones) {
        this.spawnBurst(tz.x, tz.y, COLORS.greenBright, 24);
        this.shockwaves.push({
          x: tz.x,
          y: tz.y,
          radius: 18,
          maxRadius: 145,
          alpha: 1,
          color: COLORS.greenBright
        });
      }
      this.spawnBurst(gate.x, gate.y + (gate.side === 'top' ? 14 : -14), COLORS.greenBright, 26);
      this.shockwaves.push({
        x: gate.x,
        y: gate.y,
        radius: 14,
        maxRadius: 135,
        alpha: 0.95,
        color: COLORS.greenBright
      });

      if (!this.level.requireExitEntry) {
        this.magneticMode = 'off';
        this.currentFieldStrength = 0;
        this.updateModeUI();
        this.updateFieldMeterUI(0);
        this.saveLevelResult(this.level.number, this.elapsedMs, this.powerActivations);
        this.completeDelayTimer = setTimeout(() => {
          this.showLevelCompleteModal();
        }, 1250);
      }

      return true;
    }

    checkExitPortalEntry() {
      if (!this.exitUnlocked || this.isLevelCompleteModalOpen || this.finalVictoryTriggered) return;
      const gate = this.level.exitGate;
      const px = this.player.position.x;
      const py = this.player.position.y;
      const inX = Math.abs(px - gate.x) < gate.w * 0.54;
      const inY = Math.abs(py - gate.y) < 42;
      if (!inX || !inY) return;

      if (this.level.requireExitEntry) {
        this.triggerFinalVictorySequence();
      } else {
        this.showLevelCompleteModal();
      }
    }

    triggerFinalVictorySequence() {
      this.finalVictoryTriggered = true;
      this.magneticMode = 'off';
      this.currentFieldStrength = 0;
      this.updateModeUI();
      this.updateFieldMeterUI(0);
      this.renderChecklistUI();

      this.saveLevelResult(this.level.number, this.elapsedMs, this.powerActivations);
      this.sound.playGrandVictory();

      const cx = this.player.position.x;
      const cy = this.player.position.y;
      const palette = [COLORS.blueNeon, COLORS.purpleNeon, COLORS.greenBright, '#fbbf24'];
      palette.forEach((col, i) => {
        this.spawnBurst(cx, cy, col, 22);
        this.shockwaves.push({
          x: cx,
          y: cy,
          radius: 10 + i * 16,
          maxRadius: 260 + i * 40,
          alpha: 1,
          color: col
        });
      });

      this.completeDelayTimer = setTimeout(() => {
        this.showLevelCompleteModal();
      }, 1350);
    }

    showLevelCompleteModal() {
      if (this.isLevelCompleteModalOpen) return;
      if (this.completeDelayTimer) {
        clearTimeout(this.completeDelayTimer);
        this.completeDelayTimer = null;
      }
      this.isLevelCompleteModalOpen = true;
      this.keys.clear();

      const isFinalBoss = this.level.number === 3;
      const levelScore = this.computeLevelScore(this.level.number, this.elapsedMs, this.powerActivations);

      if (isFinalBoss) {
        this.elCompleteBadge.textContent = 'FINAL BOSS CLEARED · ALL SYSTEMS ONLINE';
        this.elCompleteTitle.textContent = 'MAGNET MAZE COMPLETED!';
        this.elCompleteSubtitle.textContent =
          'You conquered Magnetic Basics, Magnetic Challenges, and Magnetic Mastermind!';
        this.elUnlockCallout.classList.add('hidden');

        let totalMs = 0;
        let totalScore = 0;
        const rowsHtml = LEVELS.map((lvl) => {
          const stat = this.saveData.levelStats[lvl.number];
          const tMs = stat ? stat.timeMs : 0;
          const sc = stat ? stat.score : this.computeLevelScore(lvl.number, 0, 0);
          totalMs += tMs;
          totalScore += sc;
          const timeLabel = stat ? this.formatTime(tMs) : 'Cleared';
          return `<div class="level-summary-row">
            <span class="level-summary-name"><span class="level-summary-check">✓</span>${lvl.subtitle}</span>
            <span class="level-summary-meta">${timeLabel} · ${sc.toLocaleString()} pts</span>
          </div>`;
        }).join('');

        this.elLevelsSummary.innerHTML = rowsHtml;
        this.elLevelsSummary.classList.remove('hidden');

        this.elStatTimeLabel.textContent = 'TOTAL TIME';
        this.elStatTime.textContent = this.formatTime(totalMs);
        this.elStatSwitchesLabel.textContent = 'L3 ACTIVATIONS';
        this.elStatSwitches.textContent = String(this.powerActivations);
        this.elStatScoreLabel.textContent = 'TOTAL SCORE';
        this.elStatScore.textContent = totalScore.toLocaleString();

        this.btnNextLevel.textContent = 'Play Again';
        this.btnReplayLevel.textContent = 'Replay Level 3';
      } else {
        this.elLevelsSummary.classList.add('hidden');
        this.elCompleteBadge.textContent =
          this.blocks.length > 1
            ? 'ALL TARGETS COMPLETED · EXIT UNLOCKED'
            : 'TARGET COMPLETED · EXIT UNLOCKED';
        this.elCompleteTitle.textContent = `Level ${this.level.number} Complete!`;
        this.elCompleteSubtitle.textContent =
          this.level.number === 2
            ? 'All three metal blocks locked into their target zones and the exit gate opened.'
            : 'The metal block locked into the target zone and unlocked the maze exit.';

        const nextLvl = LEVELS[this.currentLevelIndex + 1];
        this.elUnlockCallout.textContent = nextLvl ? `★ ${nextLvl.subtitle.toUpperCase()} UNLOCKED` : '';
        this.elUnlockCallout.classList.toggle('hidden', !nextLvl);

        this.elStatTimeLabel.textContent = 'COMPLETION TIME';
        this.elStatTime.textContent = this.formatTime(this.elapsedMs);
        this.elStatSwitchesLabel.textContent = 'ACTIVATIONS';
        this.elStatSwitches.textContent = String(this.powerActivations);
        this.elStatScoreLabel.textContent = 'LEVEL SCORE';
        this.elStatScore.textContent = levelScore.toLocaleString();

        this.btnNextLevel.textContent = 'Next Level →';
        this.btnReplayLevel.textContent = 'Replay Level';
      }

      this.overlayComplete.classList.remove('hidden');
    }

    spawnFieldParticle(ux, uy, dist) {
      const isAttract = this.magneticMode === 'attract';
      const t = Math.random();
      const startDist = isAttract ? dist * (0.35 + t * 0.6) : 26 + t * Math.min(dist * 0.45, 90);
      const jitter = (Math.random() - 0.5) * 26;
      const px = -uy;
      const py = ux;

      this.particles.push({
        x: this.player.position.x + ux * startDist + px * jitter,
        y: this.player.position.y + uy * startDist + py * jitter,
        vx: ux * (isAttract ? -3.1 : 3.2),
        vy: uy * (isAttract ? -3.1 : 3.2),
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 2 + Math.random() * 2,
        color: isAttract ? COLORS.attract : COLORS.repel
      });
    }

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
        const speed = 1.4 + Math.random() * 3.8;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.65 + Math.random() * 0.55,
          maxLife: 1.2,
          size: 2.5 + Math.random() * 2.5,
          color
        });
      }
    }

    updateVisualEffects(dtSec) {
      if (this.finalVictoryTriggered) {
        if (Math.random() < 0.6) {
          const rx = this.logicalWidth * (0.2 + Math.random() * 0.6);
          const ry = this.logicalHeight * (0.15 + Math.random() * 0.7);
          const cols = [COLORS.blueNeon, COLORS.purpleNeon, COLORS.greenBright, '#fbbf24'];
          this.spawnBurst(rx, ry, cols[Math.floor(Math.random() * cols.length)], 5);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= dtSec;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const s = this.shockwaves[i];
        s.radius += dtSec * 210;
        s.alpha = Math.max(0, 1 - s.radius / s.maxRadius);
        if (s.radius >= s.maxRadius) {
          this.shockwaves.splice(i, 1);
        }
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);

      this.drawBackground(ctx);
      this.drawSwitchConduits(ctx);
      this.drawSwitches(ctx);
      this.drawTargetZones(ctx);
      this.drawExitGate(ctx);
      this.drawMagneticBarriers(ctx);
      this.drawLockedGates(ctx);
      this.drawMagneticField(ctx);
      this.drawWalls(ctx);
      this.drawMovingObstacles(ctx);
      this.drawRotatingObstacles(ctx);
      this.drawMetalBlocks(ctx);
      this.drawPlayerMagnet(ctx);
      this.drawEffects(ctx);

      if (this.targetCompleted) {
        this.drawTargetCompletedBanner(ctx);
      }
    }

    drawBackground(ctx) {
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

      if (this.level.number === 1) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 229, 255, 0.04)';
        ctx.fillRect(26, 26, 184, 174);
        ctx.font = '600 10px Consolas, monospace';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.fillText('MAGNETIC BAY', 40, 46);
        ctx.restore();
      } else if (this.level.number === 2) {
        ctx.save();
        ctx.fillStyle = 'rgba(168, 85, 247, 0.045)';
        ctx.fillRect(755, 26, 268, 220);
        ctx.font = '600 10px Consolas, monospace';
        ctx.fillStyle = 'rgba(192, 132, 252, 0.6)';
        ctx.fillText('CONTAINMENT VAULT', 775, 46);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.fillText('NARROW PASSAGE', 506, 345);
        ctx.restore();
      } else if (this.level.number === 3) {
        ctx.save();
        ctx.fillStyle = 'rgba(249, 115, 22, 0.045)';
        ctx.fillRect(26, 548, 206, 226);
        ctx.font = '600 10px Consolas, monospace';
        ctx.fillStyle = 'rgba(251, 146, 60, 0.65)';
        ctx.fillText('HEAVY FOUNDRY', 42, 570);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.fillText('NARROW CORRIDOR', 366, 98);
        ctx.restore();
      }
    }

    drawSwitchConduits(ctx) {
      if (this.switches.length === 0) return;
      ctx.save();
      for (const sw of this.switches) {
        ctx.strokeStyle = sw.activated ? COLORS.greenBright : this.hexToRgba(sw.color, 0.28);
        ctx.lineWidth = sw.activated ? 2.5 : 1.5;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -this.animTime * 28;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo(sw.linkX, sw.linkY);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawSwitches(ctx) {
      for (const sw of this.switches) {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 5);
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

    drawWalls(ctx) {
      for (const body of this.walls) {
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

    drawMagneticBarriers(ctx) {
      for (const mb of this.magneticBarriers) {
        if (mb.disabled) continue;
        const meta = mb.meta;
        const x = meta.x - meta.w / 2;
        const y = meta.y - meta.h / 2;
        const pulse = 0.55 + 0.45 * Math.sin(this.animTime * 6);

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
        ctx.lineDashOffset = -this.animTime * 48;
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

    drawLockedGates(ctx) {
      for (const gate of this.lockedGates) {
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
          const pulse = 0.65 + 0.35 * Math.sin(this.animTime * 7);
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

    drawMovingObstacles(ctx) {
      for (const mo of this.movingObstacles) {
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

    drawRotatingObstacles(ctx) {
      for (const ro of this.rotatingObstacles) {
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

    drawTargetZones(ctx) {
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4);

      for (const tz of this.level.targetZones) {
        const blk = this.blocks.find((b) => b.id === tz.id);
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
        ctx.lineDashOffset = -this.animTime * 20;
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

        ctx.restore();
      }
    }

    drawExitGate(ctx) {
      const gate = this.level.exitGate;
      const isTop = gate.side === 'top';
      const gx = gate.x - gate.w / 2;
      const gy = isTop ? 4 : this.logicalHeight - 22;

      ctx.save();
      const color = this.exitUnlocked ? COLORS.greenBright : '#c084fc';
      ctx.shadowColor = color;
      ctx.shadowBlur = this.exitUnlocked ? 20 : 10;

      ctx.fillStyle = this.exitUnlocked ? 'rgba(34, 197, 94, 0.25)' : 'rgba(168, 85, 247, 0.2)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, gx, gy, gate.w, 18, 5);
      ctx.fill();
      ctx.stroke();

      if (!this.exitUnlocked) {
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
      ctx.fillStyle = this.exitUnlocked ? COLORS.greenBright : '#d8b4fe';
      ctx.fillText(
        this.exitUnlocked ? 'EXIT UNLOCKED' : 'EXIT LOCKED',
        gate.x,
        isTop ? 40 : this.logicalHeight - 32
      );
      ctx.restore();
    }

    drawMagneticField(ctx) {
      const px = this.player.position.x;
      const py = this.player.position.y;
      const maxRange = this.level.magnetMaxRange;

      ctx.save();

      if (this.magneticMode !== 'off') {
        const isAttract = this.magneticMode === 'attract';
        const color = isAttract ? COLORS.attract : COLORS.repel;

        for (let i = 0; i < 3; i++) {
          const phase = (this.animTime * 1.4 + i / 3) % 1;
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

        for (const blk of this.blocks) {
          if (blk.locked || blk.activeForce <= 0.01) continue;
          const bx = blk.body.position.x;
          const by = blk.body.position.y;
          const dist = Math.hypot(bx - px, by - py);
          if (dist >= maxRange || dist <= 10) continue;

          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.2 + blk.activeForce * 0.62;
          ctx.lineWidth = 1.4 + blk.activeForce * 1.8;
          ctx.setLineDash([8, 8]);
          ctx.lineDashOffset = isAttract ? this.animTime * 75 : -this.animTime * 75;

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

    drawMetalBlocks(ctx) {
      for (const blk of this.blocks) {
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
        } else if (this.magneticMode === 'repel' && blk.activeForce > 0.05) {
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

        if (this.wrongTargetBlockId === blk.id) {
          ctx.font = '700 9px Consolas, monospace';
          ctx.fillStyle = '#fda4af';
          ctx.fillText('MATCH TARGET ' + blk.id, 0, -half - 9);
        }

        ctx.restore();
      }
    }

    drawPlayerMagnet(ctx) {
      const { x, y } = this.player.position;
      const r = this.level.playerRadius;

      let modeColor = '#94a3b8';
      if (this.magneticMode === 'attract') modeColor = COLORS.attract;
      if (this.magneticMode === 'repel') modeColor = COLORS.repel;

      ctx.save();
      ctx.translate(x, y);

      if (this.level.hasEnergyMeter) {
        const energyRatio = Math.max(0, this.magneticEnergy / ENERGY_MAX);
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.stroke();

        if (energyRatio > 0) {
          ctx.strokeStyle =
            energyRatio < 0.25 || this.energyCooldown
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
      ctx.shadowBlur = this.magneticMode === 'off' ? 10 : 20;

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
      const symbol = this.magneticMode === 'attract' ? '+' : this.magneticMode === 'repel' ? '−' : '•';
      ctx.fillText(symbol, 0, 0.5);

      ctx.restore();
    }

    drawEffects(ctx) {
      ctx.save();
      for (const s of this.shockwaves) {
        ctx.strokeStyle = this.hexToRgba(s.color || COLORS.greenBright, s.alpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const p of this.particles) {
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

    drawTargetCompletedBanner(ctx) {
      const pulse = 0.8 + 0.2 * Math.sin(this.animTime * 8);
      let titleText = this.blocks.length > 1 ? 'ALL TARGETS COMPLETED' : 'TARGET COMPLETED';
      let subText = `EXIT GATE OPEN · LEVEL ${this.level.number + 1} UNLOCKED`;

      if (this.level.requireExitEntry) {
        if (this.finalVictoryTriggered) {
          titleText = 'MAGNET MAZE COMPLETED!';
          subText = 'ALL MAGNETIC SYSTEMS HARMONIZED';
        } else {
          titleText = 'FINAL EXIT GATE OPEN!';
          subText = 'GUIDE YOUR MAGNET TO THE TOP-RIGHT EXIT';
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

  window.addEventListener('DOMContentLoaded', () => {
    global.MagnetMaze.game = new MagnetMazeGame();
  });
})(window);

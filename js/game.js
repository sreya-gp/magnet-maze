(function (global) {
  'use strict';

  const { Engine, World, Bodies, Body, Events } = global.Matter;
  const { LEVELS, LEVEL_REGISTRY, SoundManager, SaveManager, MazeRenderer, AmbientBackground } =
    global.MagnetMaze;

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

  class MagnetMazeGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.renderer = new MazeRenderer(this.canvas);
      this.ambientBg = new AmbientBackground(document.getElementById('ambient-bg-canvas'));
      this.sound = new SoundManager();
      this.save = new SaveManager(LEVELS);

      // Screens
      this.screens = {
        home: document.getElementById('screen-home'),
        levels: document.getElementById('screen-levels'),
        howto: document.getElementById('screen-howto'),
        settings: document.getElementById('screen-settings'),
        game: document.getElementById('screen-game')
      };
      this.activeScreen = 'home';
      this.returnScreenFromSubscreen = 'home';

      // Home screen elements
      this.btnHomePlay = document.getElementById('btn-home-play');
      this.elHomePlayLabel = document.getElementById('btn-home-play-label');
      this.btnHomeLevels = document.getElementById('btn-home-levels');
      this.elHomeLevelChip = document.getElementById('home-level-chip');
      this.btnHomeHowto = document.getElementById('btn-home-howto');
      this.btnHomeSettings = document.getElementById('btn-home-settings');
      this.btnHomeAudio = document.getElementById('home-audio-btn');
      this.elHomeAudioIcon = document.getElementById('home-audio-icon');
      this.elHomeAudioLabel = document.getElementById('home-audio-label');
      this.elHomeRankBadge = document.getElementById('home-rank-badge');
      this.elHomeStatCleared = document.getElementById('home-stat-cleared');
      this.elHomeStatStars = document.getElementById('home-stat-stars');
      this.elHomeStatScore = document.getElementById('home-stat-score');

      // Level select & sub-screens
      this.btnLevelsBack = document.getElementById('btn-levels-back');
      this.elLevelCardsGrid = document.getElementById('level-cards-grid');
      this.elLevelsTotalStars = document.getElementById('levels-total-stars');

      this.btnHowtoBack = document.getElementById('btn-howto-back');
      this.btnHowtoPlay = document.getElementById('btn-howto-play');

      this.btnSettingsBack = document.getElementById('btn-settings-back');
      this.btnMusicToggle = document.getElementById('set-music-toggle');
      this.sliderMusicVol = document.getElementById('set-music-vol');
      this.btnSfxToggle = document.getElementById('set-sfx-toggle');
      this.sliderSfxVol = document.getElementById('set-sfx-vol');
      this.btnTouchMode = document.getElementById('set-touch-mode');
      this.btnResetProgress = document.getElementById('btn-reset-progress');
      this.elResetStatus = document.getElementById('reset-progress-status');

      // In-Game HUD & Controls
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
      this.elTimerPill = document.getElementById('hud-timer-pill');
      this.elTimerValue = document.getElementById('hud-timer-value');
      this.elExitPill = document.getElementById('hud-exit-pill');
      this.elExitValue = document.getElementById('hud-exit-value');
      this.elObjectiveText = document.getElementById('objective-text');
      this.elChecklist = document.getElementById('objective-checklist');
      this.elSidebarTimer = document.getElementById('sidebar-timer');
      this.elTipTitle = document.getElementById('tip-card-title');
      this.elTipCopy = document.getElementById('tip-card-copy');

      this.btnHome = document.getElementById('btn-home');
      this.btnLevels = document.getElementById('btn-levels');
      this.btnTutorial = document.getElementById('btn-tutorial');
      this.btnSound = document.getElementById('btn-sound');
      this.elSoundIcon = document.getElementById('sound-icon');
      this.elSoundLabel = document.getElementById('sound-label');
      this.btnPause = document.getElementById('btn-pause');
      this.btnRestart = document.getElementById('btn-restart');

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
      this.touchControlsEl = document.getElementById('touch-controls');

      this.tutorialBanner = document.getElementById('tutorial-banner');
      this.elBannerTag = document.getElementById('tutorial-banner-tag');
      this.elBannerCopy = document.getElementById('tutorial-banner-copy');
      this.btnDismissBanner = document.getElementById('btn-dismiss-banner');

      this.overlayPause = document.getElementById('overlay-pause');
      this.btnResume = document.getElementById('btn-resume');
      this.btnPauseRestart = document.getElementById('btn-pause-restart');
      this.btnPauseLevels = document.getElementById('btn-pause-levels');
      this.btnPauseHome = document.getElementById('btn-pause-home');

      this.overlayLose = document.getElementById('overlay-lose');
      this.elLoseSubtitle = document.getElementById('lose-subtitle');
      this.btnLoseRetry = document.getElementById('btn-lose-retry');
      this.btnLoseLevels = document.getElementById('btn-lose-levels');
      this.btnLoseHome = document.getElementById('btn-lose-home');

      this.overlayComplete = document.getElementById('overlay-complete');
      this.elCompleteBadge = document.getElementById('complete-badge');
      this.elCompleteTitle = document.getElementById('complete-title');
      this.elCompleteStars = document.getElementById('complete-stars');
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
      this.btnCompleteLevels = document.getElementById('btn-complete-levels');
      this.btnCompleteHome = document.getElementById('btn-complete-home');

      // Settings & Audio init
      this.touchMode = this.save.data.settings.touchMode || 'auto';
      this.applySavedAudioSettings();
      this.applyTouchControlsVisibility();

      // Physics & Gameplay State
      this.currentLevelIndex = 0;
      this.level = LEVELS[0];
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

      this.isPaused = false;
      this.isLevelLost = false;
      this.isLevelCompleteModalOpen = false;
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
      this.loadLevel(0);
      this.navigateTo('home');
      requestAnimationFrame((t) => this.loop(t));
    }

    get saveData() {
      return this.save.data;
    }

    applySavedAudioSettings() {
      const s = this.save.data.settings;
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
      this.elSoundLabel.textContent = anyAudio ? 'Audio' : 'Muted';

      this.btnHomeAudio.setAttribute('aria-pressed', String(anyAudio));
      this.elHomeAudioIcon.textContent = anyAudio ? '🔊' : '🔇';
      this.elHomeAudioLabel.textContent = anyAudio ? 'Audio: ON' : 'Audio: OFF';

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

    wakeAudioOnGesture() {
      this.sound.ensureContext();
      if (this.sound.musicEnabled) {
        this.sound.startMusic();
      }
    }

    navigateTo(screenName) {
      this.keys.clear();
      this.activeScreen = screenName;
      Object.entries(this.screens).forEach(([name, el]) => {
        if (el) el.classList.toggle('active', name === screenName);
      });

      if (screenName === 'home') {
        this.refreshHomeScreen();
      } else if (screenName === 'levels') {
        this.renderLevelSelectCards();
      } else if (screenName === 'settings') {
        this.syncAudioButtonsUI();
      } else if (screenName === 'game') {
        this.renderer.configure(this.level.width, this.level.height);
      }
    }

    refreshHomeScreen() {
      const summary = this.save.getSummary();
      this.elHomeStatCleared.textContent = `${summary.cleared} / ${summary.totalLevels}`;
      this.elHomeStatStars.textContent = `${summary.totalStars} / ${summary.maxStars} ★`;
      this.elHomeStatScore.textContent = summary.bestTotalScore.toLocaleString();
      this.elHomeRankBadge.textContent = summary.rank;
      this.elHomeLevelChip.textContent = `${this.save.data.unlockedLevel} / ${LEVELS.length} UNLOCKED`;

      this.elHomePlayLabel.textContent =
        summary.cleared > 0 && this.save.data.unlockedLevel > 1
          ? `CONTINUE LEVEL ${this.save.data.unlockedLevel}`
          : 'PLAY GAME';
    }

    renderStarsMarkup(starsCount) {
      let html = '';
      for (let i = 1; i <= 3; i++) {
        html += `<span class="${i <= starsCount ? 'lit' : ''}">★</span>`;
      }
      return html;
    }

    renderLevelSelectCards() {
      const summary = this.save.getSummary();
      this.elLevelsTotalStars.textContent = `★ ${summary.totalStars} / ${summary.maxStars}`;

      this.elLevelCardsGrid.innerHTML = LEVELS.map((lvl, idx) => {
        const unlocked = lvl.number <= this.save.data.unlockedLevel && lvl.implemented !== false;
        const stat = this.save.data.levelStats[lvl.number];
        const cleared = Boolean(stat?.completed);
        const statusClass = !unlocked ? 'locked' : cleared ? 'cleared' : '';
        const stars = cleared ? stat.stars || 1 : 0;
        const isBoss = lvl.number >= 6;

        const bestTime = cleared ? this.formatTime(stat.bestTimeMs) : '--:--';
        const bestScore = cleared ? (stat.bestScore || stat.score).toLocaleString() : '0';
        const btnLabel =
          lvl.implemented === false
            ? 'IN DEVELOPMENT 🔒'
            : !unlocked
              ? `LOCKED · BEAT LEVEL ${lvl.number - 1} 🔒`
              : cleared
                ? 'PLAY AGAIN →'
                : 'PLAY LEVEL →';

        return `<article class="pro-level-card ${statusClass}">
          <div>
            <div class="pro-card-top">
              <span class="stage-badge">STAGE ${lvl.code}</span>
              <span class="difficulty-tag ${isBoss ? 'boss' : ''}">${lvl.difficulty}</span>
            </div>
            <h3 class="pro-card-title">${lvl.subtitle.replace(/^Level \d+:\s*/, '')}</h3>
            <p class="pro-card-desc">${lvl.cardDesc}</p>
          </div>

          <div>
            <div class="pro-card-stars" aria-label="${stars} of 3 stars">${this.renderStarsMarkup(stars)}</div>
            <div class="pro-card-stats">
              <div class="pro-stat-item">
                <span class="pro-stat-lbl">BEST TIME</span>
                <span class="pro-stat-val">${bestTime}</span>
              </div>
              <div class="pro-stat-item">
                <span class="pro-stat-lbl">HIGH SCORE</span>
                <span class="pro-stat-val">${bestScore}</span>
              </div>
            </div>
          </div>

          <button class="pro-card-btn" type="button" data-select-level="${idx}" ${unlocked ? '' : 'disabled'}>
            ${btnLabel}
          </button>
        </article>`;
      }).join('');

      this.elLevelCardsGrid.querySelectorAll('[data-select-level]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.wakeAudioOnGesture();
          const idx = parseInt(btn.getAttribute('data-select-level'), 10);
          if (idx + 1 > this.save.data.unlockedLevel) return;
          this.sound.playUiClick();
          this.loadLevel(idx);
          this.navigateTo('game');
        });
      });
    }

    bindEvents() {
      window.addEventListener('resize', () => {
        this.ambientBg.resize();
        if (this.activeScreen === 'game') {
          this.renderer.configure(this.level.width, this.level.height);
        }
      });
      window.addEventListener('keydown', (e) => this.handleKeyDown(e));
      window.addEventListener('keyup', (e) => this.handleKeyUp(e));
      window.addEventListener('blur', () => {
        this.keys.clear();
      });

      // Home Screen Actions
      this.btnHomePlay.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        const targetIndex = Math.min(LEVELS.length - 1, this.save.data.unlockedLevel - 1);
        this.loadLevel(targetIndex);
        this.navigateTo('game');
      });

      this.btnHomeLevels.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.navigateTo('levels');
      });

      this.btnHomeHowto.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.returnScreenFromSubscreen = 'home';
        this.navigateTo('howto');
      });

      this.btnHomeSettings.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.navigateTo('settings');
      });

      this.btnHomeAudio.addEventListener('click', () => {
        this.toggleGlobalAudio();
      });

      // Sub-screen navigation
      this.btnLevelsBack.addEventListener('click', () => {
        this.sound.playUiClick();
        this.navigateTo('home');
      });

      this.btnHowtoBack.addEventListener('click', () => {
        this.sound.playUiClick();
        this.navigateTo(this.returnScreenFromSubscreen || 'home');
      });

      this.btnHowtoPlay.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        if (this.returnScreenFromSubscreen === 'game') {
          this.navigateTo('game');
        } else {
          const targetIndex = Math.min(LEVELS.length - 1, this.save.data.unlockedLevel - 1);
          this.loadLevel(targetIndex);
          this.navigateTo('game');
        }
      });

      this.btnSettingsBack.addEventListener('click', () => {
        this.sound.playUiClick();
        this.navigateTo('home');
      });

      // Settings controls
      this.btnMusicToggle.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        const next = !this.sound.musicEnabled;
        this.sound.setMusicEnabled(next);
        this.save.data.settings.musicEnabled = next;
        this.save.persist();
        this.syncAudioButtonsUI();
        this.sound.playUiClick();
      });

      this.sliderMusicVol.addEventListener('input', (e) => {
        this.wakeAudioOnGesture();
        const vol = Number(e.target.value) / 100;
        this.sound.setMusicVolume(vol);
        this.save.data.settings.musicVolume = vol;
        this.save.persist();
      });

      this.btnSfxToggle.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        const next = !this.sound.sfxEnabled;
        this.sound.setSfxEnabled(next);
        this.save.data.settings.sfxEnabled = next;
        this.save.persist();
        this.syncAudioButtonsUI();
        if (next) this.sound.playUiClick();
      });

      this.sliderSfxVol.addEventListener('input', (e) => {
        this.wakeAudioOnGesture();
        const vol = Number(e.target.value) / 100;
        this.sound.setSfxVolume(vol);
        this.save.data.settings.sfxVolume = vol;
        this.save.persist();
      });

      this.btnTouchMode.addEventListener('click', () => {
        this.sound.playUiClick();
        const order = ['auto', 'on', 'off'];
        this.touchMode = order[(order.indexOf(this.touchMode) + 1) % order.length];
        this.save.data.settings.touchMode = this.touchMode;
        this.save.persist();
        this.applyTouchControlsVisibility();
        this.syncAudioButtonsUI();
      });

      this.btnResetProgress.addEventListener('click', () => {
        this.sound.playUiClick();
        this.save.resetProgress();
        this.loadLevel(0);
        this.refreshHomeScreen();
        this.elResetStatus.textContent = 'Progress reset to Level 1!';
        setTimeout(() => {
          this.elResetStatus.textContent = 'Lock levels 2–3 & clear stars and scores';
        }, 2200);
      });

      // In-Game HUD buttons
      this.btnHome.addEventListener('click', () => {
        this.sound.playUiClick();
        this.btnHome.blur();
        this.navigateTo('home');
      });

      this.btnLevels.addEventListener('click', () => {
        this.sound.playUiClick();
        this.btnLevels.blur();
        this.navigateTo('levels');
      });

      this.btnTutorial.addEventListener('click', () => {
        this.sound.playUiClick();
        this.btnTutorial.blur();
        this.returnScreenFromSubscreen = 'game';
        this.navigateTo('howto');
      });

      this.btnSound.addEventListener('click', () => {
        this.btnSound.blur();
        this.toggleGlobalAudio();
      });

      this.btnPause.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.btnPause.blur();
        this.togglePause();
      });

      this.btnRestart.addEventListener('click', () => {
        this.wakeAudioOnGesture();
        this.sound.playUiClick();
        this.btnRestart.blur();
        this.loadLevel(this.currentLevelIndex);
      });

      this.btnDismissBanner.addEventListener('click', () => {
        this.sound.playUiClick();
        this.tutorialBanner.classList.add('hidden');
      });

      // Pause overlay buttons
      this.btnResume.addEventListener('click', () => {
        this.sound.playUiClick();
        this.setPaused(false);
      });
      this.btnPauseRestart.addEventListener('click', () => {
        this.sound.playUiClick();
        this.loadLevel(this.currentLevelIndex);
      });
      this.btnPauseLevels.addEventListener('click', () => {
        this.sound.playUiClick();
        this.setPaused(false);
        this.navigateTo('levels');
      });
      this.btnPauseHome.addEventListener('click', () => {
        this.sound.playUiClick();
        this.setPaused(false);
        this.navigateTo('home');
      });

      // Lose overlay buttons
      this.btnLoseRetry.addEventListener('click', () => {
        this.sound.playUiClick();
        this.loadLevel(this.currentLevelIndex);
      });
      this.btnLoseLevels.addEventListener('click', () => {
        this.sound.playUiClick();
        this.navigateTo('levels');
      });
      this.btnLoseHome.addEventListener('click', () => {
        this.sound.playUiClick();
        this.navigateTo('home');
      });

      // Complete overlay buttons
      this.btnNextLevel.addEventListener('click', () => {
        this.sound.playUiClick();
        if (this.currentLevelIndex >= LEVELS.length - 1) {
          this.loadLevel(0);
          return;
        }
        const nextIndex = this.currentLevelIndex + 1;
        const nextLvl = LEVELS[nextIndex];
        if (nextLvl && nextLvl.implemented !== false && nextIndex + 1 <= this.save.data.unlockedLevel) {
          this.loadLevel(nextIndex);
        } else {
          this.resetCurrentLevel();
        }
      });

      this.btnReplayLevel.addEventListener('click', () => {
        this.sound.playUiClick();
        this.loadLevel(this.currentLevelIndex);
      });

      this.btnCompleteLevels.addEventListener('click', () => {
        this.sound.playUiClick();
        this.navigateTo('levels');
      });

      this.btnCompleteHome.addEventListener('click', () => {
        this.sound.playUiClick();
        this.navigateTo('home');
      });

      // Polarity Mode buttons (Sidebar + Touch)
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

      // Touch D-Pad holds
      this.touchControlsEl.querySelectorAll('.dpad-btn').forEach((btn) => {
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
    }

    toggleGlobalAudio() {
      this.wakeAudioOnGesture();
      const next = !this.sound.enabled;
      this.sound.setEnabled(next);
      this.save.data.settings.musicEnabled = next;
      this.save.data.settings.sfxEnabled = next;
      this.save.persist();
      this.syncAudioButtonsUI();
    }

    isSimulationFrozen() {
      return this.activeScreen !== 'game' || this.isPaused || this.isLevelLost;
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
        if (this.activeScreen === 'game') {
          e.preventDefault();
        }
      }

      this.wakeAudioOnGesture();

      if (code === 'Escape') {
        e.preventDefault();
        if (this.activeScreen === 'howto') {
          this.navigateTo(this.returnScreenFromSubscreen || 'home');
        } else if (this.activeScreen === 'levels' || this.activeScreen === 'settings') {
          this.navigateTo('home');
        } else if (this.activeScreen === 'game' && !this.isLevelCompleteModalOpen) {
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

    loadLevelById(id) {
      const idx = LEVELS.findIndex((lvl) => lvl.id === id);
      if (idx >= 0) {
        this.loadLevel(idx);
        return true;
      }
      return false;
    }

    resetCurrentLevel() {
      this.loadLevel(this.currentLevelIndex);
    }

    loadLevel(index) {
      if (this.completeDelayTimer) {
        clearTimeout(this.completeDelayTimer);
        this.completeDelayTimer = null;
      }

      const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.currentLevelIndex = safeIndex;
      this.level = LEVELS[safeIndex];
      if (LEVEL_REGISTRY && !LEVEL_REGISTRY.validateLevelConfig(this.level)) {
        throw new Error(`Invalid level configuration at index ${safeIndex}`);
      }
      this.renderer.configure(this.level.width, this.level.height);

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
        return { body, meta: m, pos: m.axis === 'x' ? m.x : m.y, dir: 1 };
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
          mark: bDef.mark || null,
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
      this.isLevelLost = false;
      this.isLevelCompleteModalOpen = false;
      this.targetCompleted = false;
      this.exitUnlocked = false;
      this.finalVictoryTriggered = false;
      this.tutorialStage = 0;
      this.hasUsedAttract = false;
      this.hasUsedRepel = false;
      this.elapsedMs = 0;
      this.powerActivations = 0;
      this.particles = [];
      this.shockwaves = [];

      // Update HUD text & overlays
      this.elLevelSubtitle.textContent = this.level.subtitle;
      this.elLevelNum.textContent = `${this.level.code} / 0${LEVELS.length}`;
      this.elObjectiveText.textContent = this.level.objective;
      this.elTipTitle.textContent = this.level.tipTitle;
      this.elTipCopy.textContent = this.level.tipCopy;
      document.title = `${this.level.title} – ${this.level.subtitle}`;

      this.elBannerTag.textContent = this.level.bannerTag;
      this.elBannerCopy.innerHTML = this.level.bannerHtml;
      this.tutorialBanner.classList.remove('hidden');

      this.overlayPause.classList.add('hidden');
      this.overlayLose.classList.add('hidden');
      this.overlayComplete.classList.add('hidden');
      this.btnPause.classList.remove('is-active');
      this.btnPause.setAttribute('aria-pressed', 'false');

      this.renderChecklistUI();
      this.updateModeUI();
      this.updateEnergyUI();
      this.updateFieldMeterUI(0);
      this.updateTargetsUI();
      this.updateScoreUI();
      this.updateExitUI();
      this.updateTimerUI();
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
        if (mode === 'attract') {
          this.hasUsedAttract = true;
          this.powerActivations += 1;
        } else if (mode === 'repel') {
          this.hasUsedRepel = true;
          this.powerActivations += 1;
        }
        if (autoDepleted) {
          this.sound.playEnergyDepleted();
        } else {
          this.sound.playModeChange(mode);
        }
        this.updateModeUI();
        this.updateScoreUI();
        this.updateInteractiveTutorial();
      }
    }

    togglePause() {
      if (this.activeScreen !== 'game' || this.isLevelCompleteModalOpen || this.isLevelLost) return;
      this.setPaused(!this.isPaused);
    }

    setPaused(paused) {
      this.isPaused = paused;
      this.keys.clear();
      this.overlayPause.classList.toggle('hidden', !paused);
      this.btnPause.classList.toggle('is-active', paused);
      this.btnPause.setAttribute('aria-pressed', String(paused));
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
      this.elTargetsValue.textContent = `${done}/${total}`;
      this.elTargetsPill.classList.toggle('all-done', done === total);
      this.renderChecklistUI();
    }

    updateScoreUI() {
      const liveScore = this.save.computeLevelScore(
        this.level.number,
        this.elapsedMs,
        this.powerActivations
      );
      this.elScoreValue.textContent = liveScore.toLocaleString();
    }

    updateExitUI() {
      this.elExitPill.classList.toggle('exit-unlocked', this.exitUnlocked);
      this.elExitPill.classList.toggle('exit-locked', !this.exitUnlocked);
      this.elExitValue.textContent = this.exitUnlocked ? 'UNLOCKED' : 'LOCKED';
    }

    updateTimerUI() {
      this.elSidebarTimer.classList.remove('warning', 'critical');
      this.elTimerPill.classList.remove('warning', 'critical');

      if (this.level.timeLimitMs) {
        const remaining = Math.max(0, this.level.timeLimitMs - this.elapsedMs);
        const formatted = this.formatTime(remaining);
        this.elSidebarTimer.textContent = `⏱ ${formatted}`;
        this.elTimerValue.textContent = formatted;
        if (remaining <= 15000) {
          this.elSidebarTimer.classList.add('critical');
          this.elTimerPill.classList.add('critical');
        } else if (remaining <= 35000) {
          this.elSidebarTimer.classList.add('warning');
          this.elTimerPill.classList.add('warning');
        }
      } else {
        const formatted = this.formatTime(this.elapsedMs);
        this.elSidebarTimer.textContent = formatted;
        this.elTimerValue.textContent = formatted;
      }
    }

    triggerLevelLost() {
      if (this.isLevelLost || this.targetCompleted) return;
      this.isLevelLost = true;
      this.keys.clear();
      this.magneticMode = 'off';
      this.currentFieldStrength = 0;
      this.updateModeUI();
      this.updateFieldMeterUI(0);
      this.sound.playEnergyDepleted();

      const done = this.blocks.filter((b) => b.locked).length;
      this.elLoseSubtitle.textContent = `Time ran out with ${done} / ${this.blocks.length} targets secured. Try again!`;
      this.overlayLose.classList.remove('hidden');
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
        const pulled = block && (block.body.position.x > 245 || block.body.position.y > 250);
        items.push({ text: 'Pull block out with Attract (A)', done: pulled || this.targetCompleted });
        items.push({ text: 'Push through Narrow Passage into Target', done: this.targetCompleted });
        items.push({ text: 'Enter Unlocked Exit Gate', done: this.isLevelCompleteModalOpen || this.finalVictoryTriggered });
      } else {
        this.switches.forEach((sw) => {
          items.push({
            text: `Activate Switch ${sw.id} (${sw.label})`,
            done: sw.activated,
            color: sw.color
          });
        });
        this.blocks.forEach((b) => {
          items.push({ text: `Seat ${b.label} in Target ${b.id}`, done: b.locked, color: b.color });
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
      const dtSec = frameDelta * 0.001;

      this.animTime += dtSec;

      if (this.activeScreen !== 'game') {
        this.ambientBg.render(dtSec);
      } else {
        if (!this.isSimulationFrozen()) {
          this.accumulator += frameDelta;
          while (this.accumulator >= FIXED_DT) {
            this.stepPhysics(FIXED_DT);
            this.accumulator -= FIXED_DT;
          }
        }
        this.updateVisualEffects(dtSec);
        this.renderer.render({
          level: this.level,
          player: this.player,
          blocks: this.blocks,
          walls: this.walls,
          movingObstacles: this.movingObstacles,
          rotatingObstacles: this.rotatingObstacles,
          magneticBarriers: this.magneticBarriers,
          lockedGates: this.lockedGates,
          switches: this.switches,
          magneticMode: this.magneticMode,
          magneticEnergy: this.magneticEnergy,
          energyCooldown: this.energyCooldown,
          wrongTargetBlockId: this.wrongTargetBlockId,
          targetCompleted: this.targetCompleted,
          exitUnlocked: this.exitUnlocked,
          finalVictoryTriggered: this.finalVictoryTriggered,
          animTime: this.animTime,
          particles: this.particles,
          shockwaves: this.shockwaves
        });
      }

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
        if (this.level.timeLimitMs && this.elapsedMs >= this.level.timeLimitMs) {
          this.triggerLevelLost();
          return;
        }
      }

      // 1. Moving Obstacles / Walls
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

      // 2. Rotating Obstacles
      for (const ro of this.rotatingObstacles) {
        Body.rotate(ro.body, ro.meta.speed);
      }

      // 3. Player steering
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

      // 4. Magnetic Energy drain & regeneration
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
          if (this.magneticMode === 'attract' && dist < 52) {
            contactScale = Math.max(0.18, (dist - 40) / 12);
          } else if (this.magneticMode === 'repel' && dist < 58) {
            // Smooth close-range ramp prevents sudden unrealistic impulse spikes
            contactScale = Math.max(0.45, (dist - 36) / 22);
          }

          const modeSettings = this.level.magneticSettings || {};
          const modeScale =
            this.magneticMode === 'attract'
              ? modeSettings.attractScale ?? 1.0
              : modeSettings.repelScale ?? 1.0;

          const heavyScale = blk.heavy ? 0.48 : 1.0;
          const zoneAttenuation = this.computeObstructionAttenuation(
            this.player.position,
            blk.body.position
          );
          const effectiveStrength = strength * zoneAttenuation;
          blk.activeForce = effectiveStrength;
          if (effectiveStrength > peakFieldStrength) peakFieldStrength = effectiveStrength;

          const forceMag = Math.min(
            MAGNET_MAX_ACCEL * blk.body.mass * 1.1,
            MAGNET_MAX_ACCEL * blk.body.mass * effectiveStrength * contactScale * heavyScale * modeScale
          );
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
        } else if (speed > 0 && speed < 0.025 && this.magneticMode === 'off') {
          Body.setVelocity(blk.body, { x: 0, y: 0 });
        }
      }

      this.currentFieldStrength = peakFieldStrength;
      this.updateFieldMeterUI(peakFieldStrength);

      // 6. Step Matter.js physics engine in 2 substeps for solid wall & block collisions
      const subDt = dt / 2;
      Engine.update(this.engine, subDt);
      Engine.update(this.engine, subDt);

      // Boundary containment guard (prevents blocks or player escaping maze walls)
      this.enforceArenaBounds();

      // 7. Check Magnetic Switches, Targets & Exit Gate
      this.checkMagneticSwitches();
      this.checkTargetZones(dt);
      this.checkExitPortalEntry();

      if (this.level.interactiveTutorial) {
        this.updateInteractiveTutorial();
      }
      if (this.level.number === 1 && !this.targetCompleted) {
        this.renderChecklistUI();
      }
    }

    updateInteractiveTutorial() {
      if (!this.level.interactiveTutorial) return;
      const blk = this.blocks[0];
      const outOfBay = blk && (blk.body.position.x > 245 || blk.body.position.y > 250);

      let nextStage = 1;
      if (this.targetCompleted) nextStage = 4;
      else if (outOfBay) nextStage = 3;
      else if (this.hasUsedAttract) nextStage = 2;

      if (nextStage === this.tutorialStage) return;
      this.tutorialStage = nextStage;

      if (nextStage === 1) {
        this.elBannerTag.textContent = 'INTERACTIVE TUTORIAL · STEP 1 / 4';
        this.elBannerCopy.innerHTML =
          'Move near the upper-left bay and press <kbd class="kbd-attract">A</kbd> for <strong style="color:#00e5ff">BLUE Attraction</strong>.';
      } else if (nextStage === 2) {
        this.elBannerTag.textContent = 'INTERACTIVE TUTORIAL · STEP 2 / 4';
        this.elBannerCopy.innerHTML =
          'Great! Pull the glowing <strong>Fe</strong> block right out of the bay into the central hall.';
      } else if (nextStage === 3) {
        this.elBannerTag.textContent = 'INTERACTIVE TUTORIAL · STEP 3 / 4';
        this.elBannerCopy.innerHTML =
          'Line up left of the block at the <strong>Narrow Passage</strong> and press <kbd class="kbd-repel">R</kbd> (<strong style="color:#fb7185">RED Repulsion</strong>) to push it into Target!';
      } else if (nextStage === 4) {
        this.elBannerTag.textContent = 'INTERACTIVE TUTORIAL · STEP 4 / 4';
        this.elBannerCopy.innerHTML =
          '<strong>Target Activated!</strong> Exit unlocked — drive into the green <strong>Exit Gate</strong> above!';
      }
    }

    computeObstructionAttenuation(pPos, bPos) {
      const zones = this.level.obstructionZones || [];
      if (zones.length === 0) return 1;

      let factor = 1;
      for (const z of zones) {
        const minX = z.x - z.w / 2;
        const maxX = z.x + z.w / 2;
        const minY = z.y - z.h / 2;
        const maxY = z.y + z.h / 2;

        // Sample midpoint & block position inside obstruction zone
        const mx = (pPos.x + bPos.x) / 2;
        const my = (pPos.y + bPos.y) / 2;
        const blockInside = bPos.x >= minX && bPos.x <= maxX && bPos.y >= minY && bPos.y <= maxY;
        const midInside = mx >= minX && mx <= maxX && my >= minY && my <= maxY;
        if (blockInside || midInside) {
          factor = Math.min(factor, z.attenuation ?? 0.25);
        }
      }
      return factor;
    }

    enforceArenaBounds() {
      const wallMargin = 24;
      const pr = this.level.playerRadius;
      const minPx = wallMargin + pr;
      const maxPx = this.level.width - wallMargin - pr;
      const minPy = wallMargin + pr;
      const maxPy = this.level.height - wallMargin - pr;

      const px = this.player.position.x;
      const py = this.player.position.y;
      if (px < minPx || px > maxPx || py < minPy || py > maxPy) {
        Body.setPosition(this.player, {
          x: Math.max(minPx, Math.min(maxPx, px)),
          y: Math.max(minPy, Math.min(maxPy, py))
        });
      }

      for (const blk of this.blocks) {
        if (blk.locked) continue;
        const half = blk.size / 2;
        const minX = wallMargin + half;
        const maxX = this.level.width - wallMargin - half;
        const minY = wallMargin + half;
        const maxY = this.level.height - wallMargin - half;
        const bx = blk.body.position.x;
        const by = blk.body.position.y;
        if (bx < minX || bx > maxX || by < minY || by > maxY) {
          Body.setPosition(blk.body, {
            x: Math.max(minX, Math.min(maxX, bx)),
            y: Math.max(minY, Math.min(maxY, by))
          });
          Body.setVelocity(blk.body, { x: 0, y: 0 });
        }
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
                this.spawnBurst(gate.meta.x, gate.meta.y, '#4ade80', 22);
                this.shockwaves.push({
                  x: gate.meta.x,
                  y: gate.meta.y,
                  radius: 12,
                  maxRadius: 105,
                  alpha: 0.95,
                  color: '#4ade80'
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

      this.spawnBurst(target.x, target.y, '#4ade80', 22);
      this.shockwaves.push({
        x: target.x,
        y: target.y,
        radius: 14,
        maxRadius: 110,
        alpha: 0.95,
        color: '#4ade80'
      });

      this.updateTargetsUI();
      const didOpenExit = this.tryOpenExitGate();
      if (!didOpenExit) {
        this.sound.playTargetLock(blk.id);
        const done = this.blocks.filter((b) => b.locked).length;
        const total = this.blocks.length;
        this.elBannerTag.textContent = `TARGET ${blk.id} LOCKED · ${done}/${total} COMPLETE`;
        this.elBannerCopy.innerHTML = `<strong style="color:#4ade80">${blk.label}</strong> secured! Progress: <strong>${done}/${total}</strong> targets.`;
        this.tutorialBanner.classList.remove('hidden');
      }
      this.updateInteractiveTutorial();
    }

    tryOpenExitGate() {
      if (this.exitUnlocked) return false;
      const allTargetsLocked = this.blocks.every((b) => b.locked);
      const allSwitchesActive = this.switches.every((s) => s.activated);

      if (!allTargetsLocked || !allSwitchesActive) return false;

      this.targetCompleted = true;
      this.exitUnlocked = true;
      this.sound.playTargetComplete();
      this.save.unlockNextLevel(this.level.number);

      this.updateTargetsUI();
      this.updateExitUI();
      this.renderChecklistUI();

      const gate = this.level.exitGate;
      for (const tz of this.level.targetZones) {
        this.spawnBurst(tz.x, tz.y, '#4ade80', 24);
        this.shockwaves.push({
          x: tz.x,
          y: tz.y,
          radius: 18,
          maxRadius: 145,
          alpha: 1,
          color: '#4ade80'
        });
      }
      this.spawnBurst(gate.x, gate.y + (gate.side === 'top' ? 14 : -14), '#4ade80', 26);
      this.shockwaves.push({
        x: gate.x,
        y: gate.y,
        radius: 14,
        maxRadius: 135,
        alpha: 0.95,
        color: '#4ade80'
      });

      if (!this.level.requireExitEntry) {
        this.magneticMode = 'off';
        this.currentFieldStrength = 0;
        this.updateModeUI();
        this.updateFieldMeterUI(0);
        this.save.recordCompletion(this.level.number, this.elapsedMs, this.powerActivations);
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

      if (this.currentLevelIndex >= LEVELS.length - 1) {
        this.triggerFinalVictorySequence();
      } else {
        this.magneticMode = 'off';
        this.currentFieldStrength = 0;
        this.updateModeUI();
        this.updateFieldMeterUI(0);
        this.save.recordCompletion(this.level.number, this.elapsedMs, this.powerActivations);
        this.renderChecklistUI();
        this.sound.playTargetComplete();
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

      this.save.recordCompletion(this.level.number, this.elapsedMs, this.powerActivations);
      this.sound.playGrandVictory();

      const cx = this.player.position.x;
      const cy = this.player.position.y;
      const palette = ['#00e5ff', '#a855f7', '#4ade80', '#fbbf24'];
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

      const isFinalBoss = this.currentLevelIndex >= LEVELS.length - 1;
      const levelScore = this.save.computeLevelScore(
        this.level.number,
        this.elapsedMs,
        this.powerActivations
      );
      const levelStars = this.save.computeStars(this.level.number, levelScore);
      const nextLvl = LEVELS[this.currentLevelIndex + 1];
      const nextReady = nextLvl && nextLvl.implemented !== false;

      if (isFinalBoss) {
        const summary = this.save.getSummary();
        this.elCompleteBadge.textContent = `ALL ${LEVELS.length} SECTORS CLEARED · GRAND VICTORY`;
        this.elCompleteTitle.textContent = 'MAGNET MAZE COMPLETED!';
        this.elCompleteStars.innerHTML = this.renderStarsMarkup(levelStars);
        this.elCompleteSubtitle.textContent = `Campaign Complete! Earned ${summary.totalStars} / ${summary.maxStars} Stars.`;
        this.elUnlockCallout.classList.add('hidden');

        let totalMs = 0;
        let totalScore = 0;
        const rowsHtml = LEVELS.map((lvl) => {
          const stat = this.save.data.levelStats[lvl.number];
          const tMs = stat ? stat.timeMs : 0;
          const sc = stat ? stat.score : this.save.computeLevelScore(lvl.number, 0, 0);
          const st = stat ? stat.stars || 1 : 3;
          totalMs += tMs;
          totalScore += sc;
          const timeLabel = stat ? this.formatTime(tMs) : 'Cleared';
          return `<div class="level-summary-row">
            <span class="level-summary-name"><span class="level-summary-check">✓</span>${lvl.subtitle}</span>
            <span class="level-summary-meta">${'★'.repeat(st)} · ${timeLabel} · ${sc.toLocaleString()} pts</span>
          </div>`;
        }).join('');

        this.elLevelsSummary.innerHTML = rowsHtml;
        this.elLevelsSummary.classList.remove('hidden');

        this.elStatTimeLabel.textContent = 'TOTAL TIME';
        this.elStatTime.textContent = this.formatTime(totalMs);
        this.elStatSwitchesLabel.textContent = `L${this.level.number} ACTIVATIONS`;
        this.elStatSwitches.textContent = String(this.powerActivations);
        this.elStatScoreLabel.textContent = 'TOTAL SCORE';
        this.elStatScore.textContent = totalScore.toLocaleString();

        this.btnNextLevel.textContent = 'Play Again';
        this.btnReplayLevel.textContent = `Replay L${this.level.number}`;
      } else {
        this.elLevelsSummary.classList.add('hidden');
        this.elCompleteBadge.textContent =
          this.blocks.length > 1
            ? 'ALL TARGETS COMPLETED · EXIT UNLOCKED'
            : 'TARGET COMPLETED · EXIT UNLOCKED';
        this.elCompleteTitle.textContent = `Level ${this.level.number} Complete!`;
        this.elCompleteStars.innerHTML = this.renderStarsMarkup(levelStars);
        this.elCompleteSubtitle.textContent =
          this.blocks.length > 1
            ? `All ${this.blocks.length} metal blocks locked into their target zones and the exit gate opened.`
            : 'The metal block locked into the target zone and unlocked the maze exit.';

        const nextLvl = LEVELS[this.currentLevelIndex + 1];
        const canAdvance = nextLvl && nextLvl.implemented !== false;
        this.elUnlockCallout.textContent = canAdvance
          ? `★ ${nextLvl.subtitle.toUpperCase()} UNLOCKED`
          : nextLvl
            ? `★ ${nextLvl.subtitle.toUpperCase()} REGISTERED (NEXT PHASE)`
            : '';
        this.elUnlockCallout.classList.toggle('hidden', !nextLvl);

        this.elStatTimeLabel.textContent = 'TIME';
        this.elStatTime.textContent = this.formatTime(this.elapsedMs);
        this.elStatSwitchesLabel.textContent = 'ACTIVATIONS';
        this.elStatSwitches.textContent = String(this.powerActivations);
        this.elStatScoreLabel.textContent = 'LEVEL SCORE';
        this.elStatScore.textContent = levelScore.toLocaleString();

        this.btnNextLevel.textContent = canAdvance ? 'Next Level →' : 'Replay';
        this.btnReplayLevel.textContent = 'Replay';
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
        color: isAttract ? '#00e5ff' : '#fb7185'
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
      if (this.finalVictoryTriggered && Math.random() < 0.6) {
        const rx = this.level.width * (0.2 + Math.random() * 0.6);
        const ry = this.level.height * (0.15 + Math.random() * 0.7);
        const cols = ['#00e5ff', '#a855f7', '#4ade80', '#fbbf24'];
        this.spawnBurst(rx, ry, cols[Math.floor(Math.random() * cols.length)], 5);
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
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.MagnetMaze.game = new MagnetMazeGame();
  });
})(window);

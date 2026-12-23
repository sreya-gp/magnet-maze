(function (global) {
  'use strict';

  const LEVEL_CATALOG = {
    1: { code: '01', name: 'Magnetic Basics', desc: 'Beginner chamber focused on attraction and repulsion fundamentals.' },
    2: { code: '02', name: 'Twin Polarity', desc: 'Coordinate two metal cores around central steel obstacles.' },
    3: { code: '03', name: 'Flux Corridors', desc: 'Navigate narrow metallic channels with precise polarity switches.' }
  };

  class MenuController {
    constructor({ sound, onStartLevel }) {
      this.sound = sound;
      this.onStartLevel = onStartLevel;
      this.activeScreen = 'menu';

      this.screens = {
        menu: document.getElementById('screen-menu'),
        levels: document.getElementById('screen-levels'),
        instructions: document.getElementById('screen-instructions'),
        game: document.getElementById('screen-game')
      };

      this.soundButtons = [
        document.getElementById('btn-menu-sound'),
        document.getElementById('btn-levels-sound'),
        document.getElementById('btn-instructions-sound'),
        document.getElementById('btn-game-sound')
      ];

      this.bindEvents();
      this.syncSoundButtons(this.sound.enabled);
      this.sound.onChange((enabled) => this.syncSoundButtons(enabled));
      this.showScreen('menu');
    }

    showScreen(name) {
      if (!this.screens[name]) return;
      this.activeScreen = name;
      Object.entries(this.screens).forEach(([key, el]) => {
        if (el) {
          el.classList.toggle('is-active', key === name);
        }
      });
    }

    syncSoundButtons(enabled) {
      this.soundButtons.forEach((btn) => {
        if (!btn) return;
        btn.classList.toggle('is-on', enabled);
        btn.setAttribute('aria-pressed', String(enabled));

        const iconEl = btn.querySelector('#menu-sound-icon, [data-sound-icon]');
        const textEl = btn.querySelector('#menu-sound-text, [data-sound-text]');
        if (iconEl) iconEl.textContent = enabled ? '🔊' : '🔇';
        if (textEl) textEl.textContent = enabled ? 'Sound: ON' : 'Sound: OFF';
      });
    }

    launchLevel(levelNum) {
      const meta = LEVEL_CATALOG[levelNum] || LEVEL_CATALOG[1];
      this.showScreen('game');
      if (this.onStartLevel) {
        this.onStartLevel(levelNum, meta);
      }
    }

    bindEvents() {
      const bindClick = (id, handler) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => {
            this.sound.playClick();
            handler();
          });
        }
      };

      bindClick('btn-play', () => this.launchLevel(1));
      bindClick('btn-level-select', () => this.showScreen('levels'));
      bindClick('btn-instructions', () => this.showScreen('instructions'));

      bindClick('btn-levels-back', () => this.showScreen('menu'));
      bindClick('btn-instructions-back', () => this.showScreen('menu'));
      bindClick('btn-instructions-play', () => this.launchLevel(1));

      bindClick('btn-game-levels', () => this.showScreen('levels'));
      bindClick('btn-game-menu', () => this.showScreen('menu'));

      document.querySelectorAll('.level-launch-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
          const lvl = parseInt(btn.getAttribute('data-level') || '1', 10);
          this.launchLevel(lvl);
        });
      });

      this.soundButtons.forEach((btn) => {
        if (!btn) return;
        btn.addEventListener('click', () => {
          this.sound.toggle();
        });
      });
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.MenuController = MenuController;
})(window);

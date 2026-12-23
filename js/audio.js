(function (global) {
  'use strict';

  class SoundManager {
    constructor() {
      this.enabled = true;
      this.volume = 0.7;
      this.ctx = null;
      this.listeners = [];
      this.lastCollisionAt = 0;
      this.lastMoveSoundAt = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggle() {
      this.setEnabled(!this.enabled);
      return this.enabled;
    }

    setEnabled(val) {
      this.enabled = Boolean(val);
      if (this.enabled) {
        this.playClick();
      }
      this.listeners.forEach((fn) => fn(this.enabled));
    }

    setVolume(val01) {
      this.volume = Math.max(0, Math.min(1, Number(val01)));
    }

    onChange(fn) {
      this.listeners.push(fn);
    }

    playTone({ freqStart, freqEnd, duration, type = 'sine', peak = 0.08 }) {
      if (!this.enabled || this.volume <= 0.001) return;
      this.ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      const scaledPeak = Math.max(0.0005, peak * this.volume);
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.exponentialRampToValueAtTime(scaledPeak, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playClick() {
      this.playTone({ freqStart: 520, freqEnd: 760, duration: 0.06, type: 'sine', peak: 0.05 });
    }

    playAttract() {
      this.playTone({ freqStart: 260, freqEnd: 540, duration: 0.14, type: 'sine', peak: 0.07 });
    }

    playRepel() {
      this.playTone({ freqStart: 440, freqEnd: 150, duration: 0.18, type: 'triangle', peak: 0.085 });
    }

    playBlockMove(speed) {
      const now = global.performance ? global.performance.now() : Date.now();
      if (now - this.lastMoveSoundAt < 180) return;
      this.lastMoveSoundAt = now;
      const norm = Math.min(1, Math.max(0.15, speed / 220));
      this.playTone({ freqStart: 95 + norm * 35, freqEnd: 78, duration: 0.07, type: 'sine', peak: 0.025 * norm });
    }

    playCollision(speed) {
      const now = global.performance ? global.performance.now() : Date.now();
      if (now - this.lastCollisionAt < 110) return;
      this.lastCollisionAt = now;
      const norm = Math.min(1, Math.max(0.2, speed / 200));
      this.playTone({ freqStart: 135, freqEnd: 55, duration: 0.08, type: 'triangle', peak: 0.05 * norm });
    }

    playBlockPlaced() {
      this.playTone({ freqStart: 440, freqEnd: 659.25, duration: 0.18, type: 'triangle', peak: 0.09 });
    }

    playCountdownWarn() {
      this.playTone({ freqStart: 780, freqEnd: 640, duration: 0.11, type: 'square', peak: 0.04 });
    }

    playGameOver() {
      this.playTone({ freqStart: 240, freqEnd: 85, duration: 0.35, type: 'sawtooth', peak: 0.08 });
    }

    playLevelComplete() {
      if (!this.enabled || this.volume <= 0.001) return;
      this.ensureContext();
      if (!this.ctx) return;

      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const start = this.ctx.currentTime + i * 0.085;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0005, start);
        gain.gain.exponentialRampToValueAtTime(0.09 * this.volume, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.SoundManager = SoundManager;
})(window);

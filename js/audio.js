(function (global) {
  'use strict';

  const MUSIC_PATTERN = [220, 261.63, 329.63, 392.0, 329.63, 293.66, 261.63, 196.0];

  class SoundManager {
    constructor() {
      this.sfxEnabled = true;
      this.musicEnabled = true;
      this.sfxVolume = 0.75;
      this.musicVolume = 0.45;

      this.ctx = null;
      this.sfxGain = null;
      this.musicGain = null;
      this.musicTimer = null;
      this.musicStep = 0;
      this.lastCollisionAt = 0;
    }

    get enabled() {
      return this.sfxEnabled || this.musicEnabled;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
        this.sfxGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicEnabled ? this.musicVolume * 0.22 : 0;
        this.musicGain.connect(this.ctx.destination);
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setEnabled(val) {
      const next = Boolean(val);
      this.sfxEnabled = next;
      this.musicEnabled = next;
      this.syncGains();
      if (next) {
        this.startMusic();
        this.playUiClick();
      } else {
        this.stopMusic();
      }
    }

    setSfxEnabled(val) {
      this.sfxEnabled = Boolean(val);
      this.syncGains();
    }

    setMusicEnabled(val) {
      this.musicEnabled = Boolean(val);
      this.syncGains();
      if (this.musicEnabled) {
        this.startMusic();
      } else {
        this.stopMusic();
      }
    }

    setSfxVolume(val01) {
      this.sfxVolume = Math.max(0, Math.min(1, val01));
      this.syncGains();
    }

    setMusicVolume(val01) {
      this.musicVolume = Math.max(0, Math.min(1, val01));
      this.syncGains();
    }

    syncGains() {
      if (!this.ctx) return;
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? this.sfxVolume : 0, this.ctx.currentTime, 0.03);
      }
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(
          this.musicEnabled ? this.musicVolume * 0.22 : 0,
          this.ctx.currentTime,
          0.08
        );
      }
    }

    startMusic() {
      if (!this.musicEnabled || this.musicTimer) return;
      this.ensureContext();
      if (!this.ctx) return;

      const scheduleNote = () => {
        if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
        const freq = MUSIC_PATTERN[this.musicStep % MUSIC_PATTERN.length];
        this.musicStep += 1;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(680, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.28, now + 0.08);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.musicGain);

        osc.start(now);
        osc.stop(now + 0.58);

        // Soft sub-bass every 4 steps
        if (this.musicStep % 4 === 1) {
          const bass = this.ctx.createOscillator();
          const bassEnv = this.ctx.createGain();
          bass.type = 'sine';
          bass.frequency.setValueAtTime(freq * 0.5, now);
          bassEnv.gain.setValueAtTime(0.0001, now);
          bassEnv.gain.exponentialRampToValueAtTime(0.32, now + 0.12);
          bassEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
          bass.connect(bassEnv);
          bassEnv.connect(this.musicGain);
          bass.start(now);
          bass.stop(now + 1.2);
        }
      };

      scheduleNote();
      this.musicTimer = setInterval(scheduleNote, 620);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    playTone({ freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.08 }) {
      if (!this.sfxEnabled) return;
      this.ensureContext();
      if (!this.ctx || !this.sfxGain) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playModeChange(mode) {
      if (mode === 'attract') {
        this.playTone({ freqStart: 280, freqEnd: 520, duration: 0.14, type: 'sine', gainPeak: 0.07 });
      } else if (mode === 'repel') {
        this.playTone({ freqStart: 420, freqEnd: 180, duration: 0.16, type: 'triangle', gainPeak: 0.07 });
      } else {
        this.playTone({ freqStart: 240, freqEnd: 120, duration: 0.09, type: 'sine', gainPeak: 0.045 });
      }
    }

    playWallHit(speed) {
      if (!this.sfxEnabled) return;
      const nowMs = performance.now();
      if (nowMs - this.lastCollisionAt < 95) return;
      this.lastCollisionAt = nowMs;

      const intensity = Math.min(1, Math.max(0.15, speed / 7));
      this.playTone({
        freqStart: 120 + intensity * 55,
        freqEnd: 58,
        duration: 0.075,
        type: 'triangle',
        gainPeak: 0.035 * intensity
      });
    }

    playTargetLock(index) {
      if (!this.sfxEnabled) return;
      const base = 440 + (index || 0) * 110;
      this.playTone({ freqStart: base, freqEnd: base * 1.25, duration: 0.16, type: 'triangle', gainPeak: 0.085 });
    }

    playSwitchActivate() {
      if (!this.sfxEnabled) return;
      this.playTone({ freqStart: 392, freqEnd: 784, duration: 0.2, type: 'sine', gainPeak: 0.09 });
    }

    playEnergyDepleted() {
      if (!this.sfxEnabled) return;
      this.playTone({ freqStart: 220, freqEnd: 95, duration: 0.2, type: 'sawtooth', gainPeak: 0.05 });
    }

    playTargetComplete() {
      if (!this.sfxEnabled) return;
      this.ensureContext();
      if (!this.ctx || !this.sfxGain) return;

      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const startAt = this.ctx.currentTime + idx * 0.09;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);

        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.09, startAt + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.34);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(startAt);
        osc.stop(startAt + 0.36);
      });
    }

    playGrandVictory() {
      if (!this.sfxEnabled) return;
      this.ensureContext();
      if (!this.ctx || !this.sfxGain) return;

      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((freq, idx) => {
        const startAt = this.ctx.currentTime + idx * 0.085;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startAt);
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.11, startAt + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.42);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(startAt);
        osc.stop(startAt + 0.44);
      });
    }

    playUiClick() {
      this.playTone({ freqStart: 620, freqEnd: 740, duration: 0.055, type: 'sine', gainPeak: 0.035 });
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.SoundManager = SoundManager;
})(window);

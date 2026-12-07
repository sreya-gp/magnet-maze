(function (global) {
  'use strict';

  const SAVE_STORAGE_KEY = 'magnetMazeSave_v4';

  class SaveManager {
    constructor(levels) {
      this.levels = levels;
      this.data = this.load();
    }

    defaultData() {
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

    load() {
      try {
        const raw = global.localStorage.getItem(SAVE_STORAGE_KEY);
        if (!raw) return this.defaultData();
        const parsed = JSON.parse(raw);
        const def = this.defaultData();
        return {
          unlockedLevel: Math.max(1, Math.min(this.levels.length, parsed.unlockedLevel || 1)),
          levelStats: parsed.levelStats || {},
          settings: { ...def.settings, ...(parsed.settings || {}) }
        };
      } catch (_) {
        return this.defaultData();
      }
    }

    persist() {
      try {
        global.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.data));
      } catch (_) {}
    }

    computeLevelScore(levelNum, timeMs, activations) {
      const base = levelNum * 1200;
      const secs = Math.floor(timeMs / 1000);
      const speedBonus = Math.max(0, 600 - secs * 4);
      const efficiencyBonus = Math.max(0, 400 - activations * 10);
      return base + speedBonus + efficiencyBonus;
    }

    computeStars(levelNum, score) {
      const lvl = this.levels.find((l) => l.number === levelNum);
      const threeStar = lvl?.threeStarScore ?? levelNum * 1200 + 620;
      const twoStar = lvl?.twoStarScore ?? levelNum * 1200 + 320;
      if (score >= threeStar) return 3;
      if (score >= twoStar) return 2;
      return 1;
    }

    unlockNextLevel(completedLevelNum) {
      if (completedLevelNum < this.levels.length) {
        this.data.unlockedLevel = Math.max(this.data.unlockedLevel, completedLevelNum + 1);
        this.persist();
      }
    }

    recordCompletion(levelNum, timeMs, activations) {
      const score = this.computeLevelScore(levelNum, timeMs, activations);
      const stars = this.computeStars(levelNum, score);
      const prev = this.data.levelStats[levelNum];

      this.data.levelStats[levelNum] = {
        completed: true,
        timeMs,
        activations,
        score,
        stars: prev ? Math.max(prev.stars || 1, stars) : stars,
        bestScore: prev ? Math.max(prev.bestScore || prev.score || 0, score) : score,
        bestTimeMs: prev && prev.bestTimeMs ? Math.min(prev.bestTimeMs, timeMs) : timeMs
      };
      this.persist();
      return { score, stars };
    }

    getSummary() {
      let cleared = 0;
      let totalStars = 0;
      let bestTotalScore = 0;
      for (const lvl of this.levels) {
        const stat = this.data.levelStats[lvl.number];
        if (stat?.completed) {
          cleared += 1;
          totalStars += stat.stars || 1;
          bestTotalScore += stat.bestScore || stat.score || 0;
        }
      }

      let rank = 'INITIATE';
      if (cleared === 1) rank = 'OPERATOR';
      else if (cleared === 2) rank = 'FIELD ENGINEER';
      else if (cleared === 3) rank = 'CORRIDOR TACTICIAN';
      else if (cleared === 4) rank = 'POLARITY SPECIALIST';
      else if (cleared === 5) rank = 'HEAVY VANGUARD';
      else if (cleared === 6) rank = 'CHAIN ARCHITECT';
      else if (cleared >= 7) rank = totalStars >= 18 ? 'OMEGA MASTERMIND' : 'MAGNETIC MASTERMIND';

      return {
        cleared,
        totalLevels: this.levels.length,
        totalStars,
        maxStars: this.levels.length * 3,
        bestTotalScore,
        rank
      };
    }

    resetProgress() {
      this.data.unlockedLevel = 1;
      this.data.levelStats = {};
      this.persist();
    }
  }

  global.MagnetMaze = global.MagnetMaze || {};
  global.MagnetMaze.SaveManager = SaveManager;
})(window);

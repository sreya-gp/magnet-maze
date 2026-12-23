(function (global) {
  'use strict';

  function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    const bgCanvas = document.getElementById('magnetic-bg-canvas');
    if (!canvas) {
      throw new Error('Magnet Maze canvas element (#game-canvas) not found.');
    }

    const { Game, SoundManager, MenuController } = global.MagnetMaze;
    const sound = new SoundManager();
    const game = new Game(canvas, bgCanvas, sound);
    const menu = new MenuController({
      sound,
      onStartLevel: (levelNum, meta) => game.setLevel(levelNum, meta)
    });

    game.setMenu(menu);
    game.init();

    global.MagnetMaze.sound = sound;
    global.MagnetMaze.menu = menu;
    global.MagnetMaze.instance = game;
  }

  global.addEventListener('DOMContentLoaded', bootstrap);
})(window);

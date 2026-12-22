(function (global) {
  'use strict';

  function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
      throw new Error('Magnet Maze canvas element (#game-canvas) not found.');
    }

    const { Game } = global.MagnetMaze;
    const game = new Game(canvas);
    game.init();

    global.MagnetMaze.instance = game;
  }

  global.addEventListener('DOMContentLoaded', bootstrap);
})(window);

/* Game chooser: keeps each game's settings (its jobs, careers, and schools) so the Career Phone reads them from the
   games' own js/game.js files instead of a second copy. index.html loads this once after each game.js, before
   shared/core.js, and it leaves window.GAME empty because the chooser is not a game. */
(window.CQ_GAMES = window.CQ_GAMES || []).push(window.GAME);
delete window.GAME;

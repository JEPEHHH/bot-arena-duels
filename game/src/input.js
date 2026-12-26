// Input handling for BotArena
import { SCREEN_TITLE, SCREEN_DUEL, SCREEN_RESULT, SCREEN_REPLAY, SCREEN_LEADERBOARD, SCREEN_DEV, SCREEN_VERSION } from './config.js';

export function createInput(canvas) {
  const actions = { left: false, right: false, up: false, down: false, confirm: false, pause: false };
  let mouseX = 0, mouseY = 0;

  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') actions.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') actions.right = true;
    if (e.key === 'ArrowUp' || e.key === 'w') actions.up = true;
    if (e.key === 'ArrowDown' || e.key === 's') actions.down = true;
    if (e.key === ' ' || e.key === 'Enter') {
      actions.confirm = true;
      e.preventDefault();
    }
    if (e.key === 'Escape' || e.key === 'p') actions.pause = true;
  });

  canvas.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') actions.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') actions.right = false;
    if (e.key === 'ArrowUp' || e.key === 'w') actions.up = false;
    if (e.key === 'ArrowDown' || e.key === 's') actions.down = false;
    if (e.key === ' ' || e.key === 'Enter') actions.confirm = false;
    if (e.key === 'Escape' || e.key === 'p') actions.pause = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = (e.clientX - rect.left) / rect.width;
    mouseY = (e.clientY - rect.top) / rect.height;
  });

  canvas.addEventListener('click', () => {
    actions.confirm = true;
    setTimeout(() => { actions.confirm = false; }, 100);
  });

  return {
    takeActions() {
      const result = {
        left: actions.left,
        right: actions.right,
        up: actions.up,
        down: actions.down,
        confirm: actions.confirm,
        pause: actions.pause,
        mouseX,
        mouseY
      };
      actions.confirm = false;
      actions.pause = false;
      return result;
    },
    mouseX: () => mouseX,
    mouseY: () => mouseY
  };
}

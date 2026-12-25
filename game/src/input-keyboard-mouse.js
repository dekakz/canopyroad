// Input: WASD/arrows to move, click-to-walk, Shift sprint, E grow/board/
// talk/pick up, G glide, M full map, R restart, Enter start. Edge-triggered
// actions are queued so a press is never lost between frames.

export function makeInput(canvas, toWorld) {
  const keys = new Set();
  const input = {
    axisX: 0, axisY: 0, sprint: false,
    pressed: [],            // edge-triggered action names, drained by main
    clickTarget: null,
  };
  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  };
  const ACTIONS = { KeyE: 'interact', KeyG: 'glide', KeyM: 'map', KeyR: 'restart', Enter: 'start', Space: 'start', Escape: 'close' };

  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code] || ACTIONS[e.code]) e.preventDefault();
    if (KEYMAP[e.code]) keys.add(KEYMAP[e.code]);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprint = true;
    if (ACTIONS[e.code] && !e.repeat) input.pressed.push(ACTIONS[e.code]);
    input.clickTarget = null;
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code]) keys.delete(KEYMAP[e.code]);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprint = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clickTarget = toWorld(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
    input.pressed.push('click');
  });

  input.poll = (player) => {
    input.axisX = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    input.axisY = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
    if (input.axisX === 0 && input.axisY === 0 && input.clickTarget && player) {
      const dx = input.clickTarget.x - player.x, dy = input.clickTarget.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.5) input.clickTarget = null;
      else { input.axisX = dx / d; input.axisY = dy / d; }
    }
  };
  input.drain = () => { const p = input.pressed; input.pressed = []; return p; };
  return input;
}

// input.js — input: keyboard and mouse, with edge detection for pass / shoot / start.
// One job: turn keys and clicks into game actions, once per press.

export function makeInput(canvas) {
  const input = {
    keys: {},
    pressed: {},       // keys pressed since the last consume
    click: null,       // {x, y} in canvas pixels, consumed by the game
    attach() {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        if (!e.repeat) input.pressed[e.key.toLowerCase()] = true;
        input.keys[e.key.toLowerCase()] = true;
      });
      window.addEventListener('keyup', (e) => { input.keys[e.key.toLowerCase()] = false; });
      canvas.addEventListener('mousedown', (e) => {
        const r = canvas.getBoundingClientRect();
        input.click = {
          x: (e.clientX - r.left) * (canvas.width / r.width),
          y: (e.clientY - r.top) * (canvas.height / r.height),
        };
      });
    },
    // Movement direction from WASD or arrows, normalised.
    moveDir() {
      let dx = 0, dy = 0;
      if (input.keys['a'] || input.keys['arrowleft']) dx -= 1;
      if (input.keys['d'] || input.keys['arrowright']) dx += 1;
      if (input.keys['w'] || input.keys['arrowup']) dy -= 1;
      if (input.keys['s'] || input.keys['arrowdown']) dy += 1;
      const d = Math.hypot(dx, dy);
      return d ? { x: dx / d, y: dy / d } : null;
    },
    sprinting() { return !!(input.keys['shift']); },
    consume(key) {
      const hit = !!input.pressed[key];
      if (hit) delete input.pressed[key];
      return hit;
    },
    takeClick() { const c = input.click; input.click = null; return c; },
  };
  return input;
}

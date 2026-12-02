export function createControls(canvas, toWorld) {
  const held = new Set();
  let pressed = new Set();
  let clickPoint = null;
  const listen = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'Enter', 'Escape', 'KeyP', 'KeyR', 'Digit1', 'Digit2', 'Digit3']);
  window.addEventListener('keydown', event => {
    if (!listen.has(event.code)) return;
    event.preventDefault();
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', event => { held.delete(event.code); });
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', event => { clickPoint = toWorld(event.clientX, event.clientY); });
  return {
    poll() {
      const taps = pressed; pressed = new Set();
      const has = (...codes) => codes.some(code => held.has(code));
      const take = (...codes) => codes.some(code => taps.has(code));
      const click = clickPoint; clickPoint = null;
      return {
        steer: (has('ArrowRight', 'KeyD') ? 1 : 0) - (has('ArrowLeft', 'KeyA') ? 1 : 0),
        boost: has('ArrowUp', 'KeyW'), brake: has('ArrowDown', 'KeyS'), drift: has('Space'),
        start: take('Enter'), pause: take('KeyP', 'Escape'), restart: take('KeyR'),
        choose: take('Digit1') ? 0 : take('Digit2') ? 1 : take('Digit3') ? 2 : -1,
        click,
      };
    },
  };
}

// Starlight Survey — keyboard and mouse input, one shared object.
// Keys are tracked by code so WASD and arrows both steer; the mouse gives a
// point in canvas pixels and a held button (thrust toward it / scan).
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false },
    pressed: new Set(),
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => input.keys.clear());

  const trackMouse = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (event) => {
    trackMouse(event);
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

export function keyDown(input, ...codes) {
  return codes.some((code) => input.keys.has(code));
}

export function keyPressed(input, ...codes) {
  return codes.some((code) => input.pressed.has(code));
}

// Call once per frame after the world has read the edge-triggered keys.
export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}

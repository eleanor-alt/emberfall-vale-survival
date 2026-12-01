// Emberfall Vale — keyboard and mouse input. The game reads this one
// object; nothing else touches the DOM events directly.
export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    swing: false, // held: axe swing / attack
    swingPressed: false, // edge: one swing per press
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    mousePressed: false,
    keysPressed: new Set(), // edge-triggered keys, consumed each frame
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'swing',
  };

  window.addEventListener('keydown', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) {
      if (mapped === 'swing' && !input.swing) input.swingPressed = true;
      input[mapped] = true;
      event.preventDefault();
    }
    if (!event.repeat) input.keysPressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) input[mapped] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.swing = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      input.mouseDown = true;
      input.mousePressed = true;
      input.swingPressed = true;
    }
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  input.consumeEdges = () => {
    input.swingPressed = false;
    input.mousePressed = false;
    input.keysPressed.clear();
  };
  input.pressed = (code) => input.keysPressed.has(code);
  return input;
}

// Keyboard, mouse and touch steering, normalised into one input object the aircraft reads.
export function makeInput(canvas, hooks) {
  const input = {
    bank: 0, pitch: 0, throttleUp: false, throttleDown: false,
    dropPressed: false, anyPressed: false,
  };
  const keys = new Set();
  let pointer = null;

  const recompute = () => {
    input.bank = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    input.pitch = (keys.has('up') ? 1 : 0) - (keys.has('down') ? 1 : 0);
    input.throttleUp = keys.has('w') || keys.has('shift');
    input.throttleDown = keys.has('s') || keys.has('control');
    if (pointer) {
      input.bank = pointer.bank;
      input.pitch = pointer.pitch;
    }
  };

  const keyMap = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    a: 'left', d: 'right', w: 'w', s: 's', Shift: 'shift', Control: 'control',
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
    input.anyPressed = true;
    hooks.onFirstInput();
    if (e.key === ' ') { input.dropPressed = true; hooks.onDrop(); }
    if (e.key === 'Enter') hooks.onConfirm();
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') hooks.onPause();
    if (e.key === 'm' || e.key === 'M') hooks.onMute();
    if (e.key === 'r' || e.key === 'R') hooks.onRestart();
    const mapped = keyMap[e.key] || keyMap[e.key.toLowerCase()];
    if (mapped) { keys.add(mapped); recompute(); }
  });
  window.addEventListener('keyup', (e) => {
    const mapped = keyMap[e.key] || keyMap[e.key.toLowerCase()];
    if (mapped) { keys.delete(mapped); recompute(); }
    if (e.key === ' ') input.dropPressed = false;
  });

  const setPointer = (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointer = {
      bank: Math.max(-1, Math.min(1, nx * 1.5)),
      pitch: Math.max(-1, Math.min(1, -ny * 1.4)),
    };
    recompute();
  };
  canvas.addEventListener('pointerdown', (e) => {
    input.anyPressed = true;
    hooks.onFirstInput();
    canvas.setPointerCapture(e.pointerId);
    setPointer(e);
    hooks.onPointerDown();
  });
  canvas.addEventListener('pointermove', (e) => { if (pointer) setPointer(e); });
  const release = () => { pointer = null; recompute(); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('dblclick', () => hooks.onDrop());
  window.addEventListener('blur', () => { keys.clear(); release(); });

  return input;
}

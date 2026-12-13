// Keyboard and mouse, translated into plain game intents. The main loop
// subscribes to press/release edges for the context action (cast, hook,
// reel) plus spot switching, selling and panel clicks.

export function bindInput(canvas, handlers) {
  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * canvas.width,
      y: (event.clientY - rect.top) / rect.height * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      handlers.actionDown('key');
    } else if (event.key === '1' || event.key === '2' || event.key === '3') {
      handlers.chooseSpot(Number(event.key) - 1);
    } else if (event.key === 's' || event.key === 'S') {
      handlers.sellAll();
    } else if (event.key === 'h' || event.key === 'H') {
      handlers.togglePanel();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') handlers.actionUp('key');
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGameCoords(event);
    if (handlers.panelClick(p.x, p.y)) return; // shop/log clicks win over casting
    handlers.actionDown('mouse', p);
  });
  window.addEventListener('pointerup', () => handlers.actionUp('mouse'));
  canvas.addEventListener('pointermove', (event) => {
    const p = toGameCoords(event);
    handlers.pointerMove(p.x, p.y);
  });
}

// Keep the 1280x480 stage fitted to the window without distortion.
export function fitCanvasToWindow(canvas) {
  const fit = () => {
    const scale = Math.min(window.innerWidth / canvas.width, window.innerHeight / canvas.height);
    canvas.style.width = `${Math.floor(canvas.width * scale)}px`;
    canvas.style.height = `${Math.floor(canvas.height * scale)}px`;
  };
  window.addEventListener('resize', fit);
  fit();
}

// Lantern Clash — keyboard and mouse input, one job: turn raw events into the
// per-player held / just-pressed state the match reads each frame.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'Comma', kick: 'Period', special: 'Slash',
};
const GAME_KEYS = new Set([
  ...Object.values(P1_KEYS), ...Object.values(P2_KEYS),
  'Enter', 'KeyM', 'KeyP', 'Escape', 'Space',
]);

function emptyPlayerInput() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
}

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this.canvas = canvas;
    window.addEventListener('keydown', (event) => {
      if (GAME_KEYS.has(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
      this.pressed.clear();
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.mouse.clicked = true;
    });
  }

  /** Held and just-pressed state for one player, from a key map. */
  playerInput(keyMap) {
    const input = emptyPlayerInput();
    for (const action of Object.keys(keyMap)) {
      input[action] = this.down.has(keyMap[action]);
    }
    input.pressed = new Set();
    for (const action of Object.keys(keyMap)) {
      if (this.pressed.has(keyMap[action])) input.pressed.add(action);
    }
    return input;
  }

  /** Both players' input for this frame. */
  read() {
    return { p1: this.playerInput(P1_KEYS), p2: this.playerInput(P2_KEYS) };
  }

  /** Edge-triggered keys shared by the whole game: Enter starts, M mutes, P pauses. */
  consume(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  /** End of frame: forget this frame's just-pressed keys and mouse click. */
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}

// Lantern Clash — bootstrap: canvas, match, fixed-step loop, and the ?shot= scenes
// the screenshots are taken from. The game itself needs no network and no build step.
import { Match } from './game.js';
import { drawMatch } from './render.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';
import { STEP, VIEW } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1234');

const match = new Match(seed);
const input = new Input(canvas);
// Exposed for debugging and automated playtests; the game never reads it.
window.__match = match;

/** Keep the 1280x720 arena undistorted in any window: letterbox, never stretch. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const BLANK = { p1: null, p2: null };

if (shotName) {
  // A screenshot scene: run the real match forward on a fixed script, then draw
  // exactly one frame and stop. The frame is what the game really looks like.
  stageShot(shotName, match);
  drawMatch(ctx, match, match.time);
  document.title = `shot-ready:${shotName}`;
} else {
  let accumulator = 0;
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    match.handleMenus(input, input.mouse);
    if (!match.paused) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        // Title and winner screens idle; the fight reads live input.
        match.step(match.phase === 'title' || match.phase === 'matchEnd' ? BLANK : input.read());
        accumulator -= STEP;
      }
    }
    drawMatch(ctx, match, match.time);
    input.endFrame();
  }
  requestAnimationFrame(frame);
}

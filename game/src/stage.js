// Lantern Clash — the stage: a lantern-lit grove at dusk, drawn in flat shapes so
// the fighters, not the background, hold the eye. Pure drawing, no game state.
import { GROUND_Y, STAGE, VIEW } from './config.js';

function lantern(ctx, x, y, scale, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (glow) {
    const gradient = ctx.createRadialGradient(0, 0, 4, 0, 0, 70);
    gradient.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    gradient.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, 70, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(-2, -34, 4, 8);
  ctx.fillStyle = STAGE.lanternPaper;
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c65f3c';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(0, i * 9, 15, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(-2, 24, 4, 6);
  ctx.restore();
}

function tree(ctx, x, baseY, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 7, baseY - height, 14, height);
  ctx.beginPath();
  ctx.moveTo(x - 52, baseY - height + 18);
  ctx.quadraticCurveTo(x - 70, baseY - height - 60, x, baseY - height - 96);
  ctx.quadraticCurveTo(x + 70, baseY - height - 60, x + 52, baseY - height + 18);
  ctx.closePath();
  ctx.fill();
}

/** Draw the whole stage behind the fighters. `time` drives lantern sway and fireflies. */
export function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

  // Moon and its halo.
  const halo = ctx.createRadialGradient(1080, 110, 10, 1080, 110, 120);
  halo.addColorStop(0, 'rgba(255, 233, 184, 0.5)');
  halo.addColorStop(1, 'rgba(255, 233, 184, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(1080, 110, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = STAGE.moon;
  ctx.beginPath();
  ctx.arc(1080, 110, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 164, 92, 0.5)';
  ctx.beginPath();
  ctx.arc(1066, 100, 9, 0, Math.PI * 2);
  ctx.arc(1092, 122, 6, 0, Math.PI * 2);
  ctx.fill();

  // Distant hills and tree line.
  ctx.fillStyle = STAGE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(320, 380, 640, 520);
  ctx.quadraticCurveTo(980, 420, VIEW.width, 540);
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  tree(ctx, 120, GROUND_Y, 150, STAGE.hillFar);
  tree(ctx, 1180, GROUND_Y, 170, STAGE.hillFar);
  tree(ctx, 640, GROUND_Y, 120, STAGE.hillNear);
  tree(ctx, 330, GROUND_Y, 96, STAGE.hillNear);
  tree(ctx, 950, GROUND_Y, 104, STAGE.hillNear);

  // Lantern poles along the back of the arena, swaying gently.
  for (let i = 0; i < 5; i += 1) {
    const x = 180 + i * 235;
    const sway = Math.sin(time * 0.9 + i * 1.7) * 3;
    ctx.strokeStyle = '#2e1f16';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x, GROUND_Y - 210);
    ctx.lineTo(x + 34, GROUND_Y - 210);
    ctx.stroke();
    lantern(ctx, x + 34 + sway, GROUND_Y - 178, 0.9, true);
  }

  // Fireflies drifting over the grass.
  ctx.fillStyle = 'rgba(255, 214, 120, 0.8)';
  for (let i = 0; i < 14; i += 1) {
    const fx = (i * 173 + Math.sin(time * 0.4 + i * 2.3) * 30 + 900) % VIEW.width;
    const fy = 420 + ((i * 97) % 150) + Math.cos(time * 0.6 + i) * 12;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 1.8 + i * 1.3);
    ctx.beginPath();
    ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The ground: dark earth with a warm lit strip where the fight happens.
  ctx.fillStyle = STAGE.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = STAGE.groundTop;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
  const strip = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW.height);
  strip.addColorStop(0, 'rgba(255, 179, 71, 0.16)');
  strip.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = strip;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  // Tufts of grass and a few stones.
  ctx.strokeStyle = '#2f1d15';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i += 1) {
    const gx = (i * 211 + 40) % VIEW.width;
    const gy = GROUND_Y + 34 + ((i * 53) % 66);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 5, gy - 12);
    ctx.moveTo(gx + 4, gy);
    ctx.lineTo(gx + 8, gy - 10);
    ctx.stroke();
  }
}

// Lantern Clash — everything drawn on the canvas: fighters, sparks, health bars,
// banners and screens. Coordinates are arena pixels; y = 0 is the ground line.
import { GROUND_Y, MAX_HEALTH, VIEW } from './config.js';
import { STATE_ATTACK, STATE_BLOCK, STATE_HIT, STATE_JUMP, STATE_KO, STATE_WALK, STATE_WIN } from './fighter.js';
import { drawStage } from './stage.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x, y, length, width, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  roundRect(ctx, 0, -width / 2, length, width, width / 2);
  ctx.fill();
  ctx.restore();
}

/**
 * An attack's drawn reach never overshoots the opponent: the fist or foot lands
 * on the other fighter instead of passing through them. `extend` is the pose's
 * full length in nominal pixels; the gap is measured in world pixels.
 */
function clampedExtend(fighter, opponent, extend) {
  if (!opponent) return extend;
  const gap = Math.abs(opponent.x - fighter.x) - opponent.width / 2 - 8;
  const scale = fighter.def.height / 112;
  return Math.min(extend, Math.max(42, gap / scale + 24));
}

/** Draw one fighter at its arena position. `time` drives idle bob and walk swing. */
export function drawFighter(ctx, fighter, opponent, time) {
  const def = fighter.def;
  const groundX = fighter.x;
  const groundY = GROUND_Y - fighter.y;
  // The drawing is authored at a nominal 112 px tall and scaled to the fighter's
  // real height, so the proportions stay right whatever the fighter's size.
  const h = 112;
  const w = 58;
  const scale = def.height / 112;
  const facing = fighter.facing;
  ctx.save();
  ctx.translate(groundX, groundY);
  if (fighter.state === STATE_KO) {
    // Lying flat, head toward the side it was facing away from.
    ctx.rotate(facing * Math.PI / 2 * 0.92);
    ctx.translate(0, -h * 0.12);
  }
  ctx.scale(facing * scale, scale);
  const bob = fighter.state === 'idle' ? Math.sin(time * 2.4 + fighter.x) * 2 : 0;
  const flash = fighter.state === STATE_HIT && fighter.stateFrame < 6;
  const body = flash ? '#ffffff' : def.body;
  const dark = flash ? '#e8e8e8' : def.dark;

  // Tail (fox only), behind the body.
  if (def.tail === 'fox') {
    ctx.fillStyle = flash ? '#ffffff' : def.accent;
    ctx.beginPath();
    ctx.moveTo(-14, -h * 0.42);
    ctx.quadraticCurveTo(-58, -h * 0.52 + bob, -52, -h * 0.18);
    ctx.quadraticCurveTo(-30, -h * 0.22, -16, -h * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#fff6d8';
    ctx.beginPath();
    ctx.ellipse(-50, -h * 0.3, 9, 12, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const legSwing = fighter.state === STATE_WALK ? Math.sin(fighter.walkCycle * 0.35) * 0.55 : 0;
  const crouch = fighter.state === STATE_BLOCK ? 10 : 0;
  const hipY = -h * 0.48 + crouch;
  // Legs.
  limb(ctx, -6, hipY, h * 0.42, 13, Math.PI / 2 + legSwing * 0.5, dark);
  limb(ctx, 6, hipY, h * 0.42, 13, Math.PI / 2 - legSwing * 0.5, dark);
  // Body.
  ctx.fillStyle = body;
  roundRect(ctx, -w / 2, -h * 0.86 + crouch, w, h * 0.46, 14);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : def.belly;
  roundRect(ctx, -w / 2 + 10, -h * 0.8 + crouch, w - 20, h * 0.34, 10);
  ctx.fill();
  // Head.
  const headY = -h * 0.92 + crouch + bob;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(6, headY, 21, 0, Math.PI * 2);
  ctx.fill();
  if (def.tail === 'fox') {
    // Pointy fox ears.
    ctx.beginPath();
    ctx.moveTo(-6, headY - 14);
    ctx.lineTo(-14, headY - 34);
    ctx.lineTo(4, headY - 20);
    ctx.closePath();
    ctx.moveTo(12, headY - 16);
    ctx.lineTo(16, headY - 36);
    ctx.lineTo(26, headY - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.belly;
    ctx.beginPath();
    ctx.moveTo(2, headY + 8);
    ctx.lineTo(22, headY + 4);
    ctx.lineTo(12, headY + 18);
    ctx.closePath();
    ctx.fill();
  } else {
    // Badger: round ears and a white face stripe.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-6, headY - 16, 7, 0, Math.PI * 2);
    ctx.arc(18, headY - 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.belly;
    ctx.beginPath();
    ctx.ellipse(10, headY - 2, 7, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1c1020';
  ctx.beginPath();
  ctx.arc(14, headY - 4, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Arms, posed by state.
  const shoulderX = 8;
  const shoulderY = -h * 0.74 + crouch + bob;
  if (fighter.state === STATE_ATTACK && fighter.move === 'punch') {
    const raw = fighter.movePhase() === 'active' ? 100 : fighter.movePhase() === 'startup' ? 30 : 45;
    const extend = clampedExtend(fighter, opponent, raw);
    limb(ctx, shoulderX, shoulderY, extend, 12, 0, body);
    ctx.fillStyle = def.belly;
    ctx.beginPath();
    ctx.arc(shoulderX + extend, shoulderY, 8, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -2, shoulderY + 8, 22, 11, 0.7, dark);
  } else if (fighter.state === STATE_ATTACK && fighter.move === 'kick') {
    const raw = fighter.movePhase() === 'active' ? 140 : 45;
    const extend = clampedExtend(fighter, opponent, raw);
    limb(ctx, 0, hipY + 4, extend, 14, -0.12, dark);
    limb(ctx, shoulderX, shoulderY, 26, 11, 0.5, body);
    limb(ctx, -2, shoulderY + 6, 24, 11, 1.1, body);
  } else if (fighter.state === STATE_ATTACK && fighter.move === 'special') {
    const raw = fighter.movePhase() === 'active' ? 165 : 40;
    const extend = clampedExtend(fighter, opponent, raw);
    const fistX = shoulderX + extend * Math.cos(-0.12);
    const fistY = shoulderY + extend * Math.sin(-0.12);
    // Ember glow first, so the fist sits on top of it.
    if (fighter.movePhase() === 'active') {
      ctx.fillStyle = 'rgba(255, 179, 71, 0.45)';
      ctx.beginPath();
      ctx.arc(fistX, fistY, 13, 0, Math.PI * 2);
      ctx.fill();
    }
    limb(ctx, shoulderX, shoulderY, extend, 13, -0.12, body);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(fistX, fistY, 9, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -2, shoulderY + 8, 24, 11, 0.9, dark);
  } else if (fighter.state === STATE_BLOCK) {
    limb(ctx, shoulderX, shoulderY, 26, 12, -1.1, body);
    limb(ctx, -2, shoulderY + 4, 26, 12, -0.7, dark);
  } else if (fighter.state === STATE_WIN) {
    limb(ctx, shoulderX, shoulderY, 34, 12, -1.5, body);
    limb(ctx, -2, shoulderY + 6, 24, 11, 0.9, dark);
  } else if (fighter.state === STATE_JUMP) {
    limb(ctx, shoulderX, shoulderY, 26, 11, -0.9, body);
    limb(ctx, -2, shoulderY + 6, 26, 11, -0.4, dark);
  } else {
    const swing = fighter.state === STATE_WALK ? Math.sin(fighter.walkCycle * 0.35) * 0.35 : Math.sin(time * 2.4) * 0.08;
    limb(ctx, shoulderX, shoulderY, 28, 11, 0.35 + swing, body);
    limb(ctx, -2, shoulderY + 6, 28, 11, 0.35 - swing, dark);
  }
  ctx.restore();
}

function drawHealthBar(ctx, x, y, width, health, alignRight, color) {
  ctx.fillStyle = 'rgba(12, 8, 20, 0.75)';
  roundRect(ctx, x, y, width, 26, 6);
  ctx.fill();
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, 26, 6);
  ctx.stroke();
  const ratio = Math.max(0, health / MAX_HEALTH);
  const fillWidth = (width - 6) * ratio;
  const fillX = alignRight ? x + width - 3 - fillWidth : x + 3;
  const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, '#ffe066');
  ctx.fillStyle = gradient;
  roundRect(ctx, fillX, y + 3, Math.max(0, fillWidth), 20, 4);
  ctx.fill();
  // Damage flash: the empty part stays dark red.
  if (ratio < 1) {
    ctx.fillStyle = 'rgba(120, 20, 30, 0.55)';
    const emptyX = alignRight ? x + 3 : x + 3 + fillWidth;
    roundRect(ctx, emptyX, y + 3, Math.max(0, width - 6 - fillWidth), 20, 4);
    ctx.fill();
  }
}

/** The HUD: names, health bars, round pips, timer. */
export function drawHud(ctx, match) {
  const p1 = match.p1;
  const p2 = match.p2;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff6d8';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${p1.def.name} — ${p1.def.title}`, 48, 44);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.title} — ${p2.def.name}`, VIEW.width - 48, 44);
  drawHealthBar(ctx, 48, 56, 480, p1.health, false, '#ff7a3c');
  drawHealthBar(ctx, VIEW.width - 528, 56, 480, p2.health, true, '#9a7bff');
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(64 + i * 28, 100, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW.width - 64 - i * 28, 100, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer in the middle.
  ctx.fillStyle = 'rgba(12, 8, 20, 0.75)';
  ctx.beginPath();
  ctx.arc(VIEW.width / 2, 74, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff6d8';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(match.timer))), VIEW.width / 2, 86);
}

function bigBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText(text, VIEW.width / 2, VIEW.height / 2 - 30);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(sub, VIEW.width / 2, VIEW.height / 2 + 30);
  }
  ctx.restore();
}

/** Title screen: the game's name, the two fighters, and the controls. */
export function drawTitle(ctx, match, time) {
  drawStage(ctx, time);
  ctx.fillStyle = 'rgba(12, 8, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText('LANTERN CLASH', VIEW.width / 2, 160);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6d8';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('A two-player lantern-grove brawl — first to win 2 rounds', VIEW.width / 2, 210);
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to fight', VIEW.width / 2, 258);
  ctx.globalAlpha = 1;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H ember dash', VIEW.width / 2, 298);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / ember dash', VIEW.width / 2, 324);
  ctx.fillText('M mute · P pause · first to 2 rounds wins the match', VIEW.width / 2, 350);
  // The two fighters, posed wide apart so they never cover the controls.
  const p1 = match.p1;
  const p2 = match.p2;
  p1.x = 260; p1.y = 0; p1.facing = 1; p1.state = 'idle';
  p2.x = 1020; p2.y = 0; p2.facing = -1; p2.state = 'idle';
  drawFighter(ctx, p1, p2, time);
  drawFighter(ctx, p2, p1, time);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Kip the Fox', 260, 660);
  ctx.fillText('Bramble the Badger', 1020, 660);
}

/** Winner screen after the match ends. */
export function drawWinner(ctx, match, time) {
  drawStage(ctx, time);
  ctx.fillStyle = 'rgba(12, 8, 20, 0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const winner = match.winner;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText(`${winner.def.name.toUpperCase()} WINS!`, VIEW.width / 2, 200);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6d8';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${winner.def.name} ${winner.def.title} takes the lanterns, ${winner.roundsWon} rounds to ${match.loser.roundsWon}.`, VIEW.width / 2, 252);
  winner.x = VIEW.width / 2;
  winner.y = 0;
  winner.facing = 1;
  winner.state = STATE_WIN;
  drawFighter(ctx, winner, match.loser, time);
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click for a rematch', VIEW.width / 2, 330);
  ctx.globalAlpha = 1;
}

/** One full frame for the current match phase. */
export function drawMatch(ctx, match, time) {
  ctx.save();
  if (match.shake > 0.5) {
    ctx.translate((match.rng() - 0.5) * match.shake, (match.rng() - 0.5) * match.shake);
  }
  drawStage(ctx, time);
  if (match.phase === 'title') {
    ctx.restore();
    drawTitle(ctx, match, time);
    return;
  }
  if (match.phase === 'matchEnd') {
    ctx.restore();
    drawWinner(ctx, match, time);
    return;
  }
  // Fighters: the one throwing a move draws on top, so an extended arm or leg
  // lands on the other fighter instead of hiding behind them.
  const p2Attacking = match.p2.state === STATE_ATTACK && match.p1.state !== STATE_ATTACK;
  if (p2Attacking) {
    drawFighter(ctx, match.p1, match.p2, time);
    drawFighter(ctx, match.p2, match.p1, time);
  } else {
    drawFighter(ctx, match.p2, match.p1, time);
    drawFighter(ctx, match.p1, match.p2, time);
  }
  // Sparks, in arena coordinates (y negative up from the ground).
  for (const p of match.sparks.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, GROUND_Y + p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, match);
  if (match.phase === 'intro') {
    bigBanner(ctx, `ROUND ${match.round}`, match.introSub, '#ffd27a');
  } else if (match.phase === 'roundEnd') {
    bigBanner(ctx, match.roundEndText, match.roundEndSub, '#ff5a3c');
  }
  ctx.restore();
}

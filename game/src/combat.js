// Lantern Clash — combat resolution and hit sparks: who a move lands on, hit-stop,
// and the particle bursts that make a landed hit read at a glance.
import { MOVES } from './config.js';

/** A seeded PRNG (mulberry32) so screenshot scenes replay byte-identically. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Sparks {
  constructor() {
    this.particles = [];
  }

  burst(x, y, count, colors, speed, rng) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng() * Math.PI * 2;
      const power = speed * (0.35 + rng() * 0.65);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power - speed * 0.25,
        life: 0.28 + rng() * 0.22,
        age: 0,
        size: 3 + rng() * 7,
        color: colors[Math.floor(rng() * colors.length)],
      });
    }
  }

  hitBurst(x, y, rng) {
    this.burst(x, y, 20, ['#ffe066', '#ffb347', '#ff7a3c', '#fff6d8'], 620, rng);
  }

  blockBurst(x, y, rng) {
    this.burst(x, y, 12, ['#bfe8ff', '#ffffff', '#7ec8ff'], 420, rng);
  }

  specialBurst(x, y, rng) {
    this.burst(x, y, 32, ['#ffe066', '#c9b8ff', '#ffb347', '#ffffff'], 800, rng);
  }

  step(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }
}

function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/**
 * Resolve one attacker's active move against the defender. Returns 'hit', 'block'
 * or null. The caller owns hit-stop, sound and shake from the result.
 */
export function resolveAttack(attacker, defender, sparks, rng, sounds) {
  const box = attacker.attackBox();
  if (!box || attacker.moveHasHit) return null;
  const hurt = defender.hurtbox();
  if (!boxesOverlap(box, hurt)) return null;
  attacker.moveHasHit = true;
  const move = MOVES[attacker.move];
  const blocked = defender.blocking && defender.facing === -attacker.facing;
  const damage = attacker.def[`${attacker.move}Damage`] ?? move.damage;
  const impactX = defender.x - defender.facing * (defender.width / 2 + 6);
  const impactY = -defender.height * 0.55 - defender.y;
  if (blocked) {
    defender.takeHit(move, attacker.x, true, 1);
    sparks.blockBurst(impactX, impactY, rng);
    sounds.block();
    return { kind: 'block', move: attacker.move, hitStop: 3 };
  }
  defender.takeHit(move, attacker.x, false, damage);
  if (attacker.move === 'special') sparks.specialBurst(impactX, impactY, rng);
  else sparks.hitBurst(impactX, impactY, rng);
  if (attacker.move === 'punch') sounds.punch();
  else if (attacker.move === 'kick') sounds.kick();
  else sounds.special();
  return { kind: 'hit', move: attacker.move, hitStop: move.hitStop };
}

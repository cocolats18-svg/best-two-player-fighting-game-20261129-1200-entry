// Lantern Clash — one fighter: its physics, its state machine, and the moves it can do.
// Combat resolution (who a hit lands on) lives in combat.js; this file only owns a
// single fighter's body, position and state.
import { ARENA_LEFT, ARENA_RIGHT, GRAVITY, MOVES } from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_ATTACK = 'attack';
export const STATE_BLOCK = 'block';
export const STATE_HIT = 'hit';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = 0; // height above the ground; 0 means standing on it
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.state = STATE_IDLE;
    this.stateFrame = 0;
    this.move = null;
    this.moveHasHit = false;
    this.health = def.health;
    this.roundsWon = 0;
    this.onGround = true;
    this.walkCycle = 0;
    this.stunFrames = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  reset(x, facing) {
    this.x = x;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = STATE_IDLE;
    this.stateFrame = 0;
    this.move = null;
    this.moveHasHit = false;
    this.health = this.def.health;
    this.onGround = true;
  }

  get busy() {
    return this.state === STATE_ATTACK || this.state === STATE_HIT || this.state === STATE_KO;
  }

  get blocking() {
    return this.state === STATE_BLOCK;
  }

  /** The rectangle an attack can touch: the fighter's body, slightly forgiving. */
  hurtbox() {
    const half = this.width / 2 - 4;
    return {
      left: this.x - half,
      right: this.x + half,
      top: -this.height - this.y,
      bottom: -this.y,
    };
  }

  /** Start a move, if the fighter is free to act. Returns true when it came out. */
  startMove(name) {
    if (this.busy || !this.onGround) return false;
    this.state = STATE_ATTACK;
    this.stateFrame = 0;
    this.move = name;
    this.moveHasHit = false;
    this.vx = 0;
    return true;
  }

  /** The move's current phase: startup, active or recovery. */
  movePhase() {
    if (this.state !== STATE_ATTACK || !this.move) return null;
    const move = MOVES[this.move];
    if (this.stateFrame < move.startup) return 'startup';
    if (this.stateFrame < move.startup + move.active) return 'active';
    return 'recovery';
  }

  /** The rectangle a move threatens while it is active, in arena coordinates. */
  attackBox() {
    if (this.movePhase() !== 'active') return null;
    const move = MOVES[this.move];
    const front = this.x + this.facing * (this.width / 2);
    const reach = move.reach;
    const top = this.move === 'kick' ? -this.height * 0.62 : -this.height * 0.82;
    return {
      left: Math.min(front, front + this.facing * reach),
      right: Math.max(front, front + this.facing * reach),
      top,
      bottom: -this.y - this.height * 0.12,
    };
  }

  /** Take a hit: lose health, get shoved, freeze in hitstun. Returns true on a clean hit. */
  takeHit(move, fromX, blocked, damage) {
    const dealt = damage ?? (blocked ? 1 : move.damage);
    this.health = Math.max(0, this.health - dealt);
    const direction = this.x >= fromX ? 1 : -1;
    this.vx = direction * move.knockback * (blocked ? 0.4 : 1);
    this.vy = 0;
    this.state = blocked ? STATE_BLOCK : STATE_HIT;
    this.stateFrame = 0;
    this.stunFrames = blocked ? move.blockstun : move.hitstun;
    this.move = null;
    return !blocked;
  }

  /** One fixed step of physics and state. `input` is this fighter's held/pressed keys. */
  step(input, opponent) {
    this.stateFrame += 1;
    // Face the opponent whenever free to turn.
    if (!this.busy && this.state !== STATE_KO && this.state !== STATE_WIN) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }
    if (this.state === STATE_KO || this.state === STATE_WIN) {
      this.vx = 0;
      this.applyPhysics();
      return;
    }
    if (this.state === STATE_HIT || (this.state === STATE_BLOCK && this.stunFrames > 0)) {
      // Knockback slides the fighter, then ground friction bleeds it off.
      this.vx *= 0.86;
      if (Math.abs(this.vx) < 4) this.vx = 0;
      if (this.stateFrame >= this.stunFrames) {
        this.state = STATE_IDLE;
        this.stateFrame = 0;
      }
      this.applyPhysics();
      return;
    }
    if (this.state === STATE_ATTACK) {
      const move = MOVES[this.move];
      // A lunge carries the fighter forward during startup.
      if (this.stateFrame <= move.startup) this.vx = this.facing * move.lunge;
      else this.vx = 0;
      if (this.stateFrame >= move.startup + move.active + move.recovery) {
        this.state = STATE_IDLE;
        this.stateFrame = 0;
        this.move = null;
      }
      this.applyPhysics();
      return;
    }
    // Free: walk, jump, block, or start a move.
    const wantLeft = input.left && !input.right;
    const wantRight = input.right && !input.left;
    if (input.block && this.onGround) {
      // A fresh block starts its own stun clock; a held block is not blockstun.
      if (this.state !== STATE_BLOCK) {
        this.stateFrame = 0;
        this.stunFrames = 0;
      }
      this.state = STATE_BLOCK;
      this.vx = 0;
    } else if (input.pressed.has('punch') && this.onGround) {
      this.startMove('punch');
    } else if (input.pressed.has('kick') && this.onGround) {
      this.startMove('kick');
    } else if (input.pressed.has('special') && this.onGround) {
      this.startMove('special');
    } else if (input.pressed.has('jump') && this.onGround) {
      this.vy = this.def.jump;
      this.onGround = false;
      this.state = STATE_JUMP;
      this.stateFrame = 0;
    } else if ((wantLeft || wantRight) && this.onGround) {
      this.state = STATE_WALK;
      this.walkCycle += 1;
      this.vx = (wantLeft ? -1 : 1) * this.def.speed;
    } else {
      this.state = this.onGround ? STATE_IDLE : STATE_JUMP;
      this.vx = 0;
    }
    if (!this.onGround && this.state !== STATE_JUMP) this.state = STATE_JUMP;
    this.applyPhysics();
  }

  applyPhysics() {
    if (!this.onGround) {
      this.vy -= GRAVITY * (1 / 60);
      this.y += this.vy * (1 / 60);
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE_JUMP) {
          this.state = STATE_IDLE;
          this.stateFrame = 0;
        }
      }
    }
    this.x += this.vx * (1 / 60);
    // Fighters cannot leave the arena or pass through each other.
    this.x = Math.max(ARENA_LEFT + this.width / 2, Math.min(ARENA_RIGHT - this.width / 2, this.x));
  }
}

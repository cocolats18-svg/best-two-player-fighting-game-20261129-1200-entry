// Lantern Clash — the match: phases, rounds, timer, hit-stop, shake and the winner.
// It owns the two fighters and the sparks; fighter.js owns one body, combat.js owns
// a single hit, render.js owns the drawing.
import { FIGHTERS, ROUNDS_TO_WIN, ROUND_TIME, STEP } from './config.js';
import { Fighter, STATE_KO } from './fighter.js';
import { Sparks, makeRng, resolveAttack } from './combat.js';
import { SoundBank } from './audio.js';

export const PHASE_TITLE = 'title';
export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const P1_START_X = 420;
const P2_START_X = 860;

export class Match {
  constructor(seed = 1234) {
    this.rng = makeRng(seed);
    this.sparks = new Sparks();
    this.sounds = new SoundBank();
    this.p1 = new Fighter(FIGHTERS.kip, P1_START_X, 1);
    this.p2 = new Fighter(FIGHTERS.bramble, P2_START_X, -1);
    this.phase = PHASE_TITLE;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.time = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.phaseTime = 0;
    this.introSub = '';
    this.roundEndText = '';
    this.roundEndSub = '';
    this.winner = null;
    this.loser = null;
    this.roundWinner = null;
    this.drawRound = false;
    this.paused = false;
  }

  /** Start a fresh match from the title screen. */
  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.beginRound();
  }

  beginRound() {
    this.p1.reset(P1_START_X, 1);
    this.p2.reset(P2_START_X, -1);
    this.timer = ROUND_TIME;
    this.hitStop = 0;
    this.shake = 0;
    this.phase = PHASE_INTRO;
    this.phaseTime = 0;
    this.introSub = this.round === 1 ? 'First to 2 rounds takes the grove' : 'Fight!';
    this.sparks.particles = [];
  }

  /** Award a round to `winner`, then the next round or the match end. */
  endRound(winner, reason) {
    if (this.phase !== PHASE_FIGHT) return;
    winner.roundsWon += 1;
    this.phase = PHASE_ROUND_END;
    this.phaseTime = 0;
    this.roundEndText = reason === 'time' ? 'TIME!' : 'K.O.!';
    this.roundEndSub = `${winner.def.name} takes round ${this.round}`;
    this.sounds.ko();
    const loser = winner === this.p1 ? this.p2 : this.p1;
    if (reason !== 'time') loser.state = STATE_KO;
    this.roundWinner = winner;
  }

  /** One fixed step. `inputs` is { p1, p2 } from Input.read() or a scripted scene. */
  step(inputs) {
    this.time += STEP;
    if (this.phase === PHASE_TITLE || this.phase === PHASE_MATCH_END) {
      this.sparks.step(STEP);
      return;
    }
    this.phaseTime += STEP;
    if (this.phase === PHASE_INTRO) {
      if (this.phaseTime > 1.4) {
        this.phase = PHASE_FIGHT;
        this.phaseTime = 0;
        this.sounds.roundStart();
      }
      return;
    }
    if (this.phase === PHASE_ROUND_END) {
      this.sparks.step(STEP);
      this.shake = Math.max(0, this.shake - STEP * 30);
      if (this.phaseTime > 2.0) {
        if (this.drawRound) {
          // A drawn round is replayed: nobody's win count moves.
          this.drawRound = false;
          this.beginRound();
        } else if (this.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
          this.winner = this.roundWinner;
          this.loser = this.winner === this.p1 ? this.p2 : this.p1;
          this.phase = PHASE_MATCH_END;
          this.phaseTime = 0;
        } else {
          this.round += 1;
          this.beginRound();
        }
      }
      return;
    }
    // PHASE_FIGHT.
    this.timer -= STEP;
    if (this.hitStop > 0) {
      this.hitStop -= 1;
      this.sparks.step(STEP * 0.2);
      return;
    }
    this.shake = Math.max(0, this.shake - STEP * 40);
    const p1Input = inputs.p1;
    const p2Input = inputs.p2;
    this.p1.step(p1Input, this.p2);
    this.p2.step(p2Input, this.p1);
    // Keep the fighters from standing inside each other.
    const minGap = (this.p1.width + this.p2.width) / 2 - 8;
    const gap = this.p2.x - this.p1.x;
    if (Math.abs(gap) < minGap) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.p1.x -= dir * push;
      this.p2.x += dir * push;
    }
    // Resolve attacks both ways; a hit freezes the action for a few frames.
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      const result = resolveAttack(attacker, defender, this.sparks, this.rng, this.sounds);
      if (result) {
        this.hitStop = result.hitStop;
        if (result.kind === 'hit') {
          this.shake = result.move === 'special' ? 14 : result.move === 'kick' ? 9 : 5;
        }
        break;
      }
    }
    this.sparks.step(STEP);
    this.sounds.updateMusic();
    // Round ends on a KO or on the timer.
    if (this.p1.health <= 0) this.endRound(this.p2, 'ko');
    else if (this.p2.health <= 0) this.endRound(this.p1, 'ko');
    else if (this.timer <= 0) {
      if (this.p1.health === this.p2.health) {
        this.roundEndText = 'DRAW!';
        this.roundEndSub = 'Nobody takes the round — fight it again';
        this.phase = PHASE_ROUND_END;
        this.phaseTime = 0;
        this.roundWinner = null;
        this.drawRound = true;
      } else {
        this.endRound(this.p1.health > this.p2.health ? this.p1 : this.p2, 'time');
      }
    }
  }

  /** Handle title / winner-screen input and the global keys. Returns nothing. */
  handleMenus(input, mouse) {
    if (input.consume('KeyM')) this.sounds.setMuted(!this.sounds.muted);
    if (input.consume('KeyP') || input.consume('Escape')) this.paused = !this.paused;
    if (this.phase === PHASE_TITLE) {
      if (input.consume('Enter') || input.consume('Space') || mouse.clicked) {
        this.sounds.unlock();
        this.startMatch();
      }
    } else if (this.phase === PHASE_MATCH_END) {
      if (input.consume('Enter') || input.consume('Space') || mouse.clicked) {
        this.sounds.unlock();
        this.startMatch();
      }
    } else if (mouse.clicked) {
      this.sounds.unlock();
    }
  }
}

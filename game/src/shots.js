// Lantern Clash — deterministic screenshot scenes. Each one plays the real match
// forward from a fresh start with a fixed script of inputs, so the frame is what a
// real fight looks like and the same seed always gives the same frame.
import { PHASE_ROUND_END } from './game.js';
import { STEP } from './config.js';

function blankInput() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false, pressed: new Set() };
}

function held(actions) {
  const input = blankInput();
  for (const action of actions) input[action] = true;
  return input;
}

function press(actions, heldActions = []) {
  const input = held(heldActions);
  input.pressed = new Set(actions);
  for (const action of actions) input[action] = true;
  return input;
}

/** Step the match `frames` times with inputs from `script(frame)`. */
function runFrames(match, frames, script) {
  for (let frame = 0; frame < frames; frame += 1) {
    match.step(script(frame));
  }
}

/** Skip the intro banner so the scene starts in the fight. */
function skipIntro(match) {
  runFrames(match, Math.ceil(1.5 / STEP), () => ({ p1: blankInput(), p2: blankInput() }));
}

/**
 * Stage the named scene on a fresh match and return it ready to draw.
 * cover: both fighters mid-fight, trading blows, health bars partway down.
 * hit:   a kick landing with fresh sparks and hit-stop frozen on screen.
 * ko:    the K.O. banner over a fallen fighter, round won.
 * move:  Bramble's ember dash met by Kip's block, sparks flying.
 */
export function stageShot(name, match) {
  match.startMatch();
  if (name === 'hit') {
    skipIntro(match);
    // Kip walks in and kicks; Bramble stands his ground. Freeze the moment the
    // kick lands: step until hit-stop first appears, then hold two more frames.
    let landed = false;
    for (let frame = 0; frame < 600 && !landed; frame += 1) {
      const p1 = frame < 55 ? held(['right']) : frame === 55 ? press(['kick']) : blankInput();
      match.step({ p1, p2: blankInput() });
      if (match.hitStop > 0) landed = true;
    }
    match.step({ p1: blankInput(), p2: blankInput() });
    match.step({ p1: blankInput(), p2: blankInput() });
    return match;
  }
  if (name === 'ko') {
    skipIntro(match);
    // Kip walks in and kicks Bramble down, over and over, until the K.O. banner.
    let frame = 0;
    while (match.phase !== PHASE_ROUND_END && frame < 60 * 40) {
      let p1;
      if (frame % 34 === 0) p1 = press(['kick']);
      else if (frame % 34 < 20) p1 = held(['right']);
      else p1 = blankInput();
      match.step({ p1, p2: blankInput() });
      frame += 1;
    }
    // Let the banner settle for a beat.
    runFrames(match, 30, () => ({ p1: blankInput(), p2: blankInput() }));
    return match;
  }
  if (name === 'move') {
    skipIntro(match);
    // Bramble closes the whole gap first, then lunges with his ember dash while
    // Kip holds block. Seventy frames of walking puts him in dash range.
    runFrames(match, 70, (frame) => ({
      p1: held(['block']),
      p2: held(['left']),
    }));
    runFrames(match, 1, () => ({ p1: held(['block']), p2: press(['special']) }));
    // Step until the block sparks, then freeze on them.
    let blocked = false;
    for (let frame = 0; frame < 120 && !blocked; frame += 1) {
      match.step({ p1: held(['block']), p2: blankInput() });
      if (match.sparks.particles.length > 0) blocked = true;
    }
    match.step({ p1: held(['block']), p2: blankInput() });
    return match;
  }
  // cover: a scrappy opening exchange — both close in, trade punch and kick,
  // Bramble answers with a heavy kick. Freeze mid-exchange.
  skipIntro(match);
  runFrames(match, 55, (frame) => ({
    p1: held(['right']),
    p2: held(['left']),
  }));
  runFrames(match, 1, () => ({ p1: press(['punch']), p2: press(['kick']) }));
  runFrames(match, 12, () => ({ p1: blankInput(), p2: blankInput() }));
  runFrames(match, 1, () => ({ p1: press(['kick']), p2: blankInput() }));
  runFrames(match, 26, (frame) => ({
    p1: frame === 20 ? press(['punch']) : frame < 14 ? held(['left']) : blankInput(),
    p2: frame === 8 ? press(['punch']) : blankInput(),
  }));
  return match;
}

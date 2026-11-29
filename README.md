[![Lantern Clash](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/cocolats18-svg/best-two-player-fighting-game-20261129-1200-entry/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/cocolats18-svg/best-two-player-fighting-game-20261129-1200-entry/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

# Lantern Clash — a two-player fighting game

Kip the Lantern Fox vs Bramble the Root Badger, duelling under paper lanterns in a
grove at dusk. First to win 2 rounds takes the match. Pure static files: open
`game/index.html` in desktop Chrome and play — no build step, no network requests,
all art drawn on canvas and all sound synthesized with WebAudio.

## How to play

| | Move | Jump | Block | Punch | Kick | Ember Dash |
|---|---|---|---|---|---|---|
| **P1 — Kip** | A / D | W | S | F | G | H |
| **P2 — Bramble** | ← / → | ↑ | ↓ | , | . | / |

- **Punch** is fast and short; **kick** reaches further and hits harder but recovers
  slowly; **Ember Dash** lunges across the arena for big damage and a long recovery.
- **Block** stops most damage (1 chip) but not the pushback. Jump to cross over.
- Hits freeze the action for a few frames (hit-stop), burst into sparks and shake
  the screen. A round ends on a K.O. or when the 60-second timer runs out — the
  healthier fighter takes it. Drawn rounds are replayed.
- **M** mutes, **P** / **Esc** pauses, **Enter** or click starts and rematches.

## The fighters

- **Kip, the Lantern Fox** — quick on his feet, short reach, fast recovery.
- **Bramble, the Root Badger** — slow, heavy, longer reach, harder hits.

## Files

- `game/index.html` — the page, canvas and styles.
- `game/src/main.js` — bootstrap, fixed-step loop, `?shot=` screenshot scenes.
- `game/src/config.js` — constants, fighter definitions, the move table.
- `game/src/game.js` — the match: phases, rounds, timer, hit-stop, shake.
- `game/src/fighter.js` — one fighter: physics, state machine, moves.
- `game/src/combat.js` — hit resolution, hit sparks, seeded RNG.
- `game/src/stage.js` — the lantern grove backdrop.
- `game/src/render.js` — fighters, HUD, banners, title and winner screens.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/audio.js` — synthesized WebAudio sounds and the grove music loop.
- `game/src/shots.js` — deterministic scripted scenes for the screenshots.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library.
- `serve.ts` — `node serve.ts` serves `game/` on http://localhost:8080 for local play.

## Screenshots

`1-cover.png` (mid-fight), `2-hit.png` (a kick landing with sparks),
`3-ko.png` (the K.O. banner), `4-move.png` (Ember Dash met by a block) — real
renders of the game's own code, staged by `game/src/shots.js` via `?shot=`.

## License

MIT — see `LICENSE`.

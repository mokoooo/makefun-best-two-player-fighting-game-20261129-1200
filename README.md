# Ember Clash — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mokoooo/makefun-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mokoooo/makefun-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game that plays offline in a desktop browser from
static files. No network, no build step, no borrowed art or names.

## The game

Ash (the Ember Dancer, crimson) and Fern (the Root Guard, teal) fight in a dusk arena.
First to two rounds takes the match; a round ends on a KO or when the 60-second timer
expires (higher health wins the round).

| Move | Range | Damage | Notes |
| --- | --- | --- | --- |
| Jab | short (78) | 5 | fast, 4-frame startup |
| Kick | medium (112) | 9 | slower, more knockback |
| Ember bolt | long (projectile) | 12 | thrown fireball, 14-frame startup |

Blocking cuts any hit to chip damage (1–3). Clean hits freeze both fighters for a few
frames (hitstop); blocked hits flash a blue spark.

## Controls

- **Player 1 (Ash):** A/D move, W jump, S block, F jab, G kick, H ember bolt
- **Player 2 (Fern):** ←/→ move, ↑ jump, ↓ block, K jab, L kick, ; ember bolt
- Enter or click starts, P pauses, R starts a rematch after a match ends.

## Files

- `game/index.html` — the page; `game/src/` holds one module per job:
  `config.js` (tuning + palette), `random.js` (seeded RNG), `world.js` (fight
  simulation, rounds, timer), `input.js` (both keyboards), `render.js` (arena,
  fighters, HUD), `sound.js` (synthesised WebAudio, no assets), `shots.js`
  (screenshot staging), `main.js` (boot + fixed-step loop).
- `screenshots/` — four real renders of the game's own code (`?shot=…&seed=7`).
- `main.ts` / `vendor/makefun-game.ts` — the kit starter's hand-in, unchanged.

## Play it

`node serve.ts`, then open http://localhost:8080 in a desktop browser.

## Screenshots

`shots.json` lists the four staged scenes: title (`1-start.jpg`), a kick landing
(`2-play.jpg`), the ember bolt in flight (`3-special.jpg`), and the match-end
winner banner (`4-end.jpg`).

# Lentera Selat — Lantern Courier of the Strait

[![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/firmansyahgavine/lentera-selat-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/firmansyahgavine/lentera-selat-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

A dusk flight game over an archipelago strait. You are the lantern courier:
thread three glowing sky-rings, swoop low and drop lanterns over two waiting
villages, then land on the home island runway before the light goes.

- Chase view over islands, sea glints and rock spires, lanterns slung under the wings
- Lit instruments: speed, altitude, heading, compass strip, artificial horizon,
  throttle, fuel and hull gauges
- Throttle and turn discipline matter: stall, storm clouds, spires and a hard
  sea all punish careless flying
- Keyboard, mouse and touch; synthesised engine, wind and chime audio
- One static `game/` folder, no network requests, no build step

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Controls: arrow keys bank, climb and descend; W/S throttle; SPACE drops a
lantern; mouse or touch steers; P pauses; M mutes.

## Layout

- `game/` — the playable game (`index.html` plus ES modules in `game/src/`)
- `screenshots/` — real renders of the game
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Entered in the make.fun competition
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200).
MIT licensed.

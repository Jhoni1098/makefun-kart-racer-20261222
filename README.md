# Turbo Tumble GP

A pocket kart racer for the desktop browser: 8 karts, 4 laps around the
Cloverdale Circuit, and one very silly dirt shortcut. You start 4th on the
grid against Zara, Milo, Juno, Pip, Rex, Ivy and Otto. Grab the star boxes
for a Comet Boost, a Bubble Shield, a Slip Peel or a homing Seeker Sprocket
(the further back you are, the better the odds), drift through the hairpins
to charge a mini-turbo, and mind the pond. Grass is slow, dirt is daring,
and first across the chequered line takes the trophy.

Everything is original: the track, karts, items, names, art and the little
synth soundtrack are all drawn and generated in code. No libraries, no
network requests, no build step.

## How to play

- **↑ / W** accelerate, **↓ / S** brake and reverse
- **← → / A D** steer
- **SHIFT** (or SPACE) drift — hold it through a bend, release for a mini-turbo
- **E** or **click** use your item
- **Hold the mouse** to steer toward the pointer
- Tap the throttle in the last second of the countdown for a rocket start
- **R** restarts the race, **ENTER** starts from the title/results screens

## How to run

Serve the `game/` folder with any static file server and open it in Chrome:

```sh
npx serve game        # or: python3 -m http.server -d game 8080
```

Then open the printed URL. The entry hand-in program is `main.ts`
(Node 22, standard library only): it copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` there with the
vendored make.fun library.

## Source layout

- `game/src/track.js` — the circuit spline, shortcut, item rows, scenery
- `game/src/karts.js` — roster, kart physics, drift, rival AI
- `game/src/items.js` — item boxes, roulette odds, peels and sprockets
- `game/src/render.js` — the top-down world, karts and particles
- `game/src/hud.js` — position, lap counter, standings, minimap, screens
- `game/src/audio.js` — generated engine hum and sound effects
- `game/src/main.js` — race state machine, input and camera

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Jhoni1098/makefun-kart-racer-20261222/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Jhoni1098/makefun-kart-racer-20261222/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

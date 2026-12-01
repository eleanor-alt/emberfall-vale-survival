# emberfall-vale-survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/eleanor-alt/emberfall-vale-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/eleanor-alt/emberfall-vale-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Emberfall Vale is an original 2D top-down survival game, built from scratch in plain canvas and JavaScript with no libraries and no network requests. Gather wood, stone, fibre and berries by day; build a campfire, spike traps and torches; then outlast the ember wolves that hunt after dark. Health and hunger, a day/night cycle, a small inventory, crafting that answers a real danger, and a score for every day survived.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Or serve `game/` with any static HTTP server and open `game/index.html`.

## Play

- **WASD / arrows** — move
- **Mouse / click / Space** — aim and swing the axe (chop trees, mine rocks, fight wolves)
- **E** — pick berries from a bush, or eat one when none is near
- **Q** — eat a berry
- **1** — build a campfire (5 wood, 3 stone): heals you nearby, its light keeps wolves back
- **2** — build a spike trap (4 wood, 1 fibre): hurts wolves that step on it
- **3** — build a torch (2 wood, 1 fibre): a small circle of light
- **P** — pause · **M** — mute · **R** — try again after game over

## Layout

- `game/` — the whole game as static files: `index.html` plus `src/` modules (world, player, wolves, rendering, sound, input, screenshot presets)
- `screenshots/` — renders of the game's own code, taken in a browser
- `main.ts` — the make.fun hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts` — a tiny static server for local play

---

<sub>Entered on [make.fun](https://make.fun/?ref=mfztwn6d&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>

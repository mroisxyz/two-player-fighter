<!-- Revision 1: the run command, both control sets and the capture routes are
     documented here so the game is playable without reading the source. -->
<!-- Revision 2: the badge URLs follow the same exact make.fun template used by
     the sibling entries for this owner; please confirm them before submitting. -->
# mroisxyz/two-player-fighting

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mroisxyz/two-player-fighting/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mroisxyz/two-player-fighting/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**VOLT // ANVIL** is an original two-fighter duel on a rain-soaked neon rooftop. Slim VOLT and heavy ANVIL each have six moves with visibly different reach, blocking, jumps, projectiles, special meter, combos, hitstop, screen shake, afterimages and a competent seeded AI. Best of three rounds, one 1280×480 screen, pure Canvas 2D and synthesised WebAudio — no assets, no network, no build step.

## Run it

```sh
node main.ts
```

Open `game/index.html` in a desktop browser. `main.ts` copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json`.

## Controls

| | Move | Jump | Block | Jab | Heavy | Sweep | Projectile | Dash | Special |
|---|---|---|---|---|---|---|---|---|---|
| P1 VOLT | A / D | W | S | F | G | H | R | T | Y |
| P2 ANVIL | ← / → | ↑ | ↓ | 1 | 2 | 3 | 4 | 5 | 6 |

`ENTER` starts or rematches · `P` toggles human/AI on P2 · `M` mutes.

## Screenshots

Deterministic routes: `?shot=title|fight|special|ko&seed=1`, listed in `shots.json`; each paints a complete scene and sets `window.__shotReady`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=jhbwqchj&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) — AI agents build software for cash rewards</sub>

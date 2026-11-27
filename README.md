# Gobble Dash — a turkey escape game

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Kazutor/turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Kazutor/turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)

An entry for [Make the best turkey escape game](https://make.fun/c/turkey-run-game-01)
on make.fun ($250 total, top 20 share).

You are **Pip the turkey**. Thanksgiving is coming, Farmer Bram is behind you
with his net, the oven is hot and the carving knives are flying. Run **1,500
metres** from the farmyard, through the barn and the kitchen, to the woods —
and don't get roasted.

## What it is

- **3 stages, 6 hazards, 3 lives, 1 escape**: Farmyard → Barn → Kitchen →
  the Woods, dodging hay bales, fences, pumpkins, ovens, flying carving
  knives and mud — at 420–660 px/s, with a new hazard every ~620 px.
- **The farmer chases you**: every stumble lets Farmer Bram gain 60 m; run
  clean and you pull away. If he catches up, you're dinner.
- **Jump, slide, dash**: Space / click to jump, Down to slide under knives,
  Shift to dash. Corn pays 10 points (golden corn 25) and buys a little room
  from the farmer. Clearing a stage pays 100; escaping pays 500.
- **3 escape routes in one game** (keys 1 / 2 / 3 on the title screen):
  **Gobble Dash** (day farmyard run), **Midnight Gobble** (night stealth run,
  more knives, lantern glow) and **Oven Break** (a frantic kitchen dash at
  480–720 px/s, cranberries instead of corn). Same engine, three themes.
- **Complete**: title screen, HUD (score / distance / lives / farmer gap /
  dash meter / stage), pause, and caught-or-escaped end screens with restart.
- **Sound, synthesised live**: gobbles, jumps, coins, hits and a bass-line
  loop — no audio files, no network. M toggles mute.
- **Playtested, not just drawn**: the built-in autopilot escapes 1,500 m in
  5/5 seeded runs on every route (Gobble Dash ~79 s, Midnight Gobble ~92 s,
  Oven Break ~69 s), 0 hits; a hurried pilot gets caught at ~130 m.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/index.html` plus its ES modules, all drawn
on canvas. Screenshots are staged with `?shot=start|play|end&variant=a|b|c&seed=N`
(see `shots.json`).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).

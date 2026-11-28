# Gobble Dash v2 — a turkey escape game

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Kazutor/turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Kazutor/turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)

An entry for [Make the best turkey escape game](https://make.fun/c/turkey-run-game-01)
on make.fun ($250 total, top 20 share). **v2** — an iteration on the v1 entry
(round 2 ranked 2971/6307): a 7th hazard, 2 power-ups, a combo scoring system
and a final sprint, all visible in the screenshots.

You are **Pip the turkey**. Thanksgiving is coming, Farmer Bram is behind you
with his net, the oven is hot and the carving knives are flying. Run **1,500
metres** from the farmyard, through the barn and the kitchen, to the woods —
and don't get roasted.

## What it is

- **3 stages, 7 hazards, 2 power-ups, 3 lives, 1 escape**: Farmyard → Barn →
  Kitchen → the Woods, dodging hay bales, fences, pumpkins, ovens, flying
  carving knives, mud — and **Rex the farm dog**, who runs in from the right
  and chases Pip's heels (jump him, and jump early: he closes faster than
  the scroll). Speeds 420–660 px/s, a new hazard every ~620 px.
- **The farmer chases you**: every stumble lets Farmer Bram gain 60 m; run
  clean and you pull away. If he catches up, you're dinner.
- **Feather shields and chilli boosts**: a golden feather blocks one stumble
  outright ("SHIELD SAVED YOU!"); a chilli buys 3 s of fire — 1.35× speed,
  a flame trail and 15 m of farmer gap. Both float in on their own clocks.
- **Combo scoring**: corn in a row without a hit builds a multiplier — x2 at
  5, x3 at 10, x4 at 15 — shown as a gold COMBO badge in the HUD, with
  floating "+30" popups on every pickup. A hit resets it.
- **Final sprint**: the last 150 m run 10% faster while the farmer closes in
  twice as fast — the escape is won or lost at the woods gate.
- **Jump, slide, dash**: Space / click to jump, Down to slide under knives,
  Shift to dash. Corn pays 10 points (golden corn 25, × the combo) and buys
  a little room from the farmer. Clearing a stage pays 100; escaping pays 500.
- **3 escape routes in one game** (keys 1 / 2 / 3 on the title screen):
  **Gobble Dash** (day farmyard run), **Midnight Gobble** (night stealth run,
  more knives, lantern glow) and **Oven Break** (a frantic kitchen dash at
  480–720 px/s, cranberries instead of corn). Same engine, three themes.
- **Complete**: title screen, HUD (score / distance / lives / farmer gap /
  dash meter / combo / shield / chilli timer / stage), pause, and
  caught-or-escaped end screens with restart.
- **Sound, synthesised live**: gobbles, jumps, slides, dashes, coins, hits,
  barks, shield chimes, chilli whooshes and a bass-line loop — no audio
  files, no network. M toggles mute. (v2 also wires up the jump/slide/dash
  sounds, which v1's code had but never played.)
- **Juice**: score popups, screen shake on a hit, dash speed lines, a chilli
  fire trail, a shield bubble, and "REX IS LOOSE!" / "FINAL SPRINT!" banners.
- **Playtested, not just drawn**: the built-in autopilot escapes 1,500 m in
  12/12 seeded runs across all three routes (seeds 7/11/21/42), meeting 1–4
  dogs, 1–4 shields and 0–4 chillis per run, max combo x4; a hurried pilot
  gets caught at ~130 m.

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

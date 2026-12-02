# Emberchain

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/berkahmuse/wordgame-1203-syukuran/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/berkahmuse/wordgame-1203-syukuran/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game with a chain twist: forge a word from an 8-tile rack, and its **last letter becomes the ember** — the next word must start with it. `FLAME → EMBER → RUST → TORCH → …`

- 90 seconds, streak multiplier up to ×3, longer words pay far more and buy back time (+3s at 6 letters, +5s at 7+)
- Used tiles are replaced and the ember letter is always dealt back in, so the chain never starves
- ~2,950-word embedded dictionary (plus derived forms), hint solver, daily seed shared by everyone, new-seed replay
- Keyboard + mouse, sound blips, fully offline — no network, no build step

## Play

```sh
node serve.ts --port 8433   # then open http://localhost:8433
```

Or serve `game/` with any static HTTP server and open `index.html`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output and writes `dossier.json` with the vendored `vendor/makefun-game.ts` (unchanged from the kit).

Entry for [Build a Word Game People Want to Play](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) on make.fun. MIT licensed.

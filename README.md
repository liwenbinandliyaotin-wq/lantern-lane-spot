# Lantern Lane — Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400?ref=shfzq9y6)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/liwenbinandliyaotin-wq/lantern-lane-spot/rank.svg)](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400?ref=shfzq9y6)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/liwenbinandliyaotin-wq/lantern-lane-spot/reward.svg)](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400?ref=shfzq9y6)

Two hand-drawn pictures sit side by side. The right-hand one hides a handful
of quiet changes — a lighthouse that swapped its stripes, a roof cat that
wandered off, a moon that filled itself in. Ring every difference before
your score melts away.

![Lantern Lane start screen](screenshots/1-start.jpg)

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network, no assets: the whole game is static files under
`game/`, drawn with Canvas 2D and sounded with a small WebAudio synth.
`?seed=42` replays the same decoration, `?level=2` jumps straight into a
picture, and `?shot=start|play|end` poses the deterministic screenshot states
listed in `shots.json`.

## How it plays

- **Three pictures**, each drawn procedurally twice from one painter
  function: Harbour Dawn (7 differences), Lantern Lane Market (8) and
  Observatory Hill (9). The right picture is the same drawing with each
  difference switched on, so the pair can never drift apart anywhere else.
- **Click either picture** to ring a difference; the gold ring and green
  check appear on both. The big counter up top always says how many are
  still hiding, with progress dots underneath.
- **Wrong clicks cost five seconds** and leave a fading red cross.
- **Three hints per picture**: a dashed lantern-glow pulses around one
  unfound difference without marking it.
- **Score and stars**: finding pays, dawdling, misses and hints shave points
  off; finish fast and clean for three stars, then read the recap of what
  was hiding.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Ring a difference (either picture), press buttons |
| `H` | Hint |
| `P` / `Esc` | Pause / resume |
| `M` | Mute |
| `R` | Restart the picture |
| `1`–`3` | Jump to a picture |
| `Space` / `Enter` | Start, or next picture after a win |

## Layout

```
main.ts                  hands the entry in: copies game/ + screenshots/, writes dossier.json
serve.ts                 tiny static server for local play
game/index.html          page shell (one canvas, no network)
game/src/scenes.js       pure logic: levels, difference coordinates, hit-testing, scoring
game/src/art.js          the three hand-drawn scenes and their mutations
game/src/main.js         HUD, states, input, markers, overlays, screenshot poses
game/src/audio.js        WebAudio synth: chimes, buzz, hint, fanfare
screenshots/             1-start.jpg (cover), 2-play.jpg, 3-end.jpg
tests/scenes.test.mjs    node --test "tests/*.test.mjs"
vendor/makefun-game.ts   the kit's dossier library, unchanged
```

## Handing in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json`.
MIT licensed; original art, names and sounds throughout.

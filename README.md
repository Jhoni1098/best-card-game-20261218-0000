# Bonsai Barons

[![Make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![Rank](https://make.fun/badge/best-card-game-20261218-0000/Jhoni1098/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![Reward](https://make.fun/badge/best-card-game-20261218-0000/Jhoni1098/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A pruning-league card duel in static files for a desktop browser. No build
step, no network request, every visual drawn in canvas and every sound
synthesised with WebAudio. Plant cards in three groves, out-grow your
rival's canopy, and fell all five Barons of the Pruning League.

## How to play

- Each round you spend **Sap** (it grows by 1 every round, up to 7) to plant
  cards into three groves: Dawn Terrace, Rain Court and Stone Steps. Click a
  card then a grove, or use keys **1-7** to pick a card and **Q/W/E** to
  plant it. **Space** ends your turn.
- Your rival answers, then the **Season Clash** compares every grove. The
  higher canopy deals the difference (capped at 6) to the other gardener's
  **Heartwood**. Shield absorbs damage first. Rooted cards survive the clash
  at half power; everything else is composted.
- Four suits, four jobs: **Sun** is raw power and Glory, **Rain** heals and
  draws, **Wind** is cheap tempo and tricks (Frost Shears, Bee Envoy),
  **Stone** gives shield and deep roots.
- Combos inside one grove: **Suit Chain** (3+ of a suit) +4, **Ladder**
  (3 costs in a row) +4, **Harmony** (all four suits) +3.
- **Prune (D)** composts a hand card for +1 Sap, once per round.
  **Redraw (R)** mulligans your opening hand. **H** is help, **M** is sound.
- Win a match to **draft a graft card** into your deck and heal, then climb:
  Pippa Sprout, Baron Bramble, Madame Monsoon, General Gust, and finally the
  Vermilion Shogun. Each rival's Forecast shows the suit their deck favours,
  and the bonsai in each grove grows with that grove's canopy, so the table
  reads at a glance.

## Run it

```
node serve.ts        # then open http://localhost:8080
```

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to
`/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the
vendored make.fun library. Screenshots are staged from real positions via
`?shot=cover|title|victory|defeat&seed=7` (see `shots.json`); the staging
plays real cards through the same rules engine a player drives.

## Layout

- `game/src/cards.js` - the 30-card pool, suits, groves, the five rivals
- `game/src/world.js` - rules engine and rival AI (pure state, no DOM)
- `game/src/render.js` - washi-paper canvas renderer, procedural bonsai
- `game/src/audio.js` - synthesised koto plucks, rustle and clash knock
- `game/src/shots.js` - deterministic screenshot staging
- `game/src/main.js` - screens, input, campaign flow

MIT licensed. An original game: its own idea, art, sounds and names.

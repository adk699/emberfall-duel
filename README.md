[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/adk699/emberfall-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/adk699/emberfall-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duel** is an original two-player card duel against an AI, built for the [make.fun best-card-game-20261218-0000 bounty](https://make.fun/bounty/best-card-game-20261218-0000).

## Play

Open `game/index.html` in a desktop browser — no build, no network. Or serve the folder locally:

```
cd game
npx serve .
```

## How to Play

Both heroes start with **30 life**. Each turn your energy cap rises by **1** (max **10**) and refills, and you draw **1** card (opening hand: 4).

- **Play a card**: click a card in your hand. Creatures go onto your side of the table (max 5); spells resolve at once.
- **Attack**: click one of your creatures, then click an enemy creature or the enemy hero. Both sides trade damage.
- **End Turn**: press **End Turn** and the Ashen Warden takes its turn (cards, attacks, 0.6s beat between steps).
- **Win**: drop the enemy hero to 0 life or below. **Lose**: your hero reaches 0.

Keyboard: **1–7** play the matching hand card, **Space** ends your turn, **Esc** cancels a selection.

## Cards

18 original cards — 9 creatures and 9 spells — across four rarities (grey/bronze frame = common, blue = rare, violet = epic, gold = legend). Card art is a CSS gradient with a large glyph, drawn in the browser; sounds are synthesized on the spot with WebAudio, no audio files.

## Screenshot modes

Append `?shot=` to the page URL:

- `?shot=title` — title screen
- `?shot=table` — a mid-duel table: 3 creatures per side, 5 cards in hand, both heroes wounded
- `?shot=win` — victory screen
- `?shot=loss` — defeat screen

## Repository layout

- `main.ts` — Node 22 (standard library only) entrypoint: copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` via `vendor/makefun-game.ts`'s `buildDossier`.
- `game/` — the static game (`index.html`, `style.css`, `game.js`).
- `screenshots/` — 4 renders of the game (title, table, victory, defeat), the first by name is the cover.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

## Build hand-in locally

```
$env:MAKEFUN_OUTPUT_DIR="out"; node main.ts
```

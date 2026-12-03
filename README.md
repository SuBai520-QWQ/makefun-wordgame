# KINSHIP

A small word game about the letters you keep. Spend tiles to weave five different words; each distinct letter shared with the previous word returns to your loom. A visible supply of two incoming tiles lets you plan the next link. Reach five words to bloom, or finish with the chain you made when no unused word fits.

The cream, forest-green and amber interface, game rules, and curated 267-word lexicon are included in the source. The game uses no packages, remote fonts, external assets, accounts, or network services.

## Play locally

Run with Node 22.18 or later:

```sh
node serve.ts
```

Open `http://127.0.0.1:8080`. Any static HTTP server can serve `game/`; there is no build or install step.

Type a word and press Enter or click **Weave**. Click a suggestion to fill the input. The **?** button opens the full rules, controls, scoring, and word list. Escape closes help and preserves the current draft. H opens help when focus is outside the word input. Hints and invalid guesses cost no tiles or points.

Scoring is 10 per letter, 12 per distinct shared letter, and 5 per earlier word. Your first word saves its final letter and receives no bridge or chain bonus. Replays use the same starting tiles and supply, so you can compare different chains.

## Verify

```sh
node --test tests/game.test.js
node tests/browser.mjs
node tests/artifact.mjs
```

The browser check uses a locally installed Playwright and Chrome, starts its own static server, plays through a win and a stranded round, tests replay/help/hints/errors, and checks layouts at 375, 768, 844 and 1280 pixels. Set `PLAYWRIGHT_MODULE` to an installed Playwright `index.mjs` and `CHROME_PATH` to your Chrome executable when using another machine. These tools are for development only.

It captures four unedited 1280 × 900 JPEGs through normal UI actions: gameplay first (the cover), introduction, a real five-word result, and the rules. `shots.json` records the states, sizes and hashes. No query parameter or injected state is used. The reproducible example is `STAR → ROSE → SEED → SWAN → WILD`, scoring 322.

The artifact check runs `main.ts` twice in fresh temporary directories, checks the output caps and source copies, rebuilds each dossier with the official library, verifies identical dossier bytes, and checks JavaScript/TypeScript syntax. The kit provides no local grading or judge; its scorer and reference data stay on the server.

## Entry files

| Path | Job |
| --- | --- |
| `game/src/data.js` | Offline words, tile supply, and rules |
| `game/src/game.js` | Tile economy, bridge scoring, suggestions, and round outcomes |
| `game/src/ui.js` | Introduction, playing board, result, and help |
| `game/src/main.js` | Mouse/keyboard controls, draft, and screen navigation |
| `game/styles.css` | Responsive paper-and-loom design |
| `main.ts` | Copy game/screenshots and build the official dossier |
| `vendor/makefun-game.ts` | Unchanged library from this competition's starter |

To create a local dossier:

```sh
MAKEFUN_OUTPUT_DIR=.local-output node main.ts
```

Competition: `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`. Deadline: 2026-12-06 20:00 UTC. This repository prepares the entry; transcript bundling and submission are handled centrally. See `STATUS.md` for verification and commit details.

MIT licensed.

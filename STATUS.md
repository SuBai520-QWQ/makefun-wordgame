# KINSHIP readiness

Ready for central transcript bundling and submission. `submit` was not run.

## Completed

- Finished the offline shared-letter word game in `game/` with a complete win path, an honest stranded-round result, replay, hints, visible next draw, exact scoring feedback, and a full in-game rules/help screen.
- Kept the entry plain and readable: no packages, remote fonts, network requests, external assets, or generated game state.
- Captured four real Chrome renders through UI actions in `screenshots/` (gameplay cover, introduction, result, help), each 1280 × 900 and below 256 KiB. `shots.json` records the capture hashes and states.
- Added `README.md`, focused unit tests, a browser smoke/capture check, and a deterministic artifact check.

## Verification

- `node --test tests/game.test.js` — **PASS**, 8 tests.
- `node tests/browser.mjs` — **PASS**. It played the five-word 322-point win and a stranded round, verified replay, help preserving a draft, hints, invalid input, keyboard submission, reduced motion, no horizontal overflow at 375/768/844/1280 widths, no browser errors, no failed resources, and no external requests.
- `node tests/artifact.mjs` — **PASS**. Two fresh `main.ts` runs produced byte-identical dossiers; each dossier matched the unchanged official `vendor/makefun-game.ts` build, source/screenshot caps passed, and syntax checks passed. Dossier: 557,137 bytes, SHA-256 `e24e10ebd610779f3108c5f2f30d89294b72b72526d42c790c49f3ca500c38a3`.
- The kit states that this competition has no local grade; grading and judging remain server-side.

## Git

- Implementation commit: `ffc5022` (`Finish KINSHIP word game and verified browser captures`)
- A follow-up commit adds this readiness record; the final repository tip is reported in the handoff.

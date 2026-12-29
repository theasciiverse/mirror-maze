# mirror-maze (Asciiverse packaging)

Lazy Ants' laser puzzle (TypeScript, MIT), packaged for the Asciiverse catalog
(id `mirror-maze`, kind `game`, genre `puzzle`). Not our code: keep our changes
small and separate, and list every one in PATCHES.md.

- `upstream` is github.com/lazy-ants/mirror-maze (branch `main`; its tags are not
  pushed); ours is branch `asciiverse`, `origin` github.com/theasciiverse/mirror-maze.
- `npm ci --ignore-scripts`, `npm test`, `npm run typecheck`, and
  `npx tsc --noEmit -p asciiverse/native/tsconfig.json` for the native part.
- `make -f asciiverse/Makefile` makes `out/mirror-maze`: esbuild (it comes with
  tsx) joins `src`, `levels` and `asciiverse/native`, QuickJS-ng compiles it.
  When upstream uses a new call of Node, add it in `asciiverse/native/node`.
- Play all levels by script: `python3 asciiverse/play-check.py out/mirror-maze`
  (ten seconds, its own scratch folder). It takes the solutions from `--solve`.
- Progress is in `$XDG_STATE_HOME/mirror-maze`: run the game by hand with a
  throwaway `HOME` and `XDG_STATE_HOME`.
- After an upstream merge read new level names and hints, and run the tests: one
  checks that every screen fits 50x20 (`min_terminal`).
- Release: tag `v<version>+<date of the last upstream commit>-av.<n>`, push it,
  then run `asciiverse-smoke.yml` with that tag.
- Preview: `python3 asciiverse/record-preview.py out/mirror-maze`.
- Catalog drafts: `asciiverse/mirror-maze.toml` and `.md`, copied to hub.

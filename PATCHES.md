# Changes from upstream

This is the Asciiverse packaging of
[mirror-maze](https://github.com/lazy-ants/mirror-maze) by Lazy Ants, a laser
puzzle for the terminal in TypeScript (MIT, `LICENSE`). Upstream is the
`upstream` remote; this build is its `main` at 15d40dc (December 28, 2026),
which is newer than its tag v0.1.0. The `asciiverse` branch carries the changes
below. The rules, the boards and the solver are upstream's.

## Code

- **State folder** (`src/storage.ts`, `src/app.ts`): progress is kept in
  `$XDG_STATE_HOME/mirror-maze`, else `~/.local/state/mirror-maze` (Windows:
  `%LOCALAPPDATA%\mirror-maze`), not in the data folder. Progress already in the
  data folder is copied once. `MIRROR_MAZE_SAVE` works as before.
- **Window size** (`src/render.ts`, `src/session.ts`, `src/ui.ts`): the line of
  keys is 111 columns long and broke anywhere in a smaller window. Keys, hints
  and messages now break between words, the screen is drawn again when the
  window changes, and a window that is too small says so. Everything fits 50x20.
- **Where it starts** (`src/app.ts`): at the first level not solved yet, not
  always at level 1. `--level` works as before.
- **Fork's hint** (`levels/08-fork.txt`): it called the splitter `%`, its letter
  in the level file; on the board it is `╱`.
- **Session log** (`src/log.ts`, new; `src/ui.ts`, `src/app.ts`):
  `LOG_LEVEL=info` writes the events of a session to stderr, `debug` also every
  key and the state after it.
- `src/levels.ts`, `src/app.ts`: the folder of the levels is looked up when it is
  needed, and the version can be handed in, for the native program.
- `test/`: tests for all this (`test/asciiverse.test.ts`, `test/storage.test.ts`).

The game opens no connections, makes no sound and looks for no updates.

## One native program

- `asciiverse/native/` (new): the game without Node. `bundle.mjs` joins the
  game's own TypeScript, the levels and stand-ins for the few calls of Node it
  makes (`node/`, `terminal.ts`) into one module; `console.c` and
  `windows.manifest` set the Windows console and file names to UTF-8.
- `asciiverse/quickjs/` (new): QuickJS-ng 0.17.0 as in our Rogue Sea and Candy
  Box 2 (two changes in `quickjs-libc.c`, both marked: a signal no longer ends
  the event loop, and on Windows an event without a character no longer blocks
  it), MIT.
- `asciiverse/Makefile`: compiles both into one program of about 1.5 MB that
  needs nothing to run. A program with Node or Bun inside would be 40 to 100 MB.

## Packaging

- `.github/dependabot.yml` is removed on this branch. Upstream's `ci.yml` is left
  as it is; it does not run here.
- `.github/workflows/asciiverse-release.yml`, `asciiverse/package.sh` (new): av
  archives for Linux (static), macOS and Windows, each x86-64 and ARM64, plus
  SHA256SUMS, on a `*-av.*` tag.
- `.github/workflows/asciiverse-smoke.yml`, `asciiverse/smoke-local.py`,
  `asciiverse/play-check.py`, `asciiverse/maze.py` (new): hub's smoke test against
  this repo's own release, then all fifteen levels solved in the real program by
  script.
- `asciiverse/record-preview.py` (new): the catalog preview.
- `asciiverse/mirror-maze.toml`, `.md`, `.cast` (new): the catalog manifest, store
  page and preview.
- `README.md` is about this edition; `CLAUDE.md`, `PATCHES.md` and `UPSTREAM.md`
  are new.

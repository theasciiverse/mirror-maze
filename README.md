# mirror-maze

A laser, a handful of mirrors, and targets that stay dark until you bend the
light their way. Fifteen boards, from one mirror to six.

![Placing mirrors to bend the beam](docs/demo.gif)

This is the Asciiverse edition: `PATCHES.md` lists what it changes. The game is
by Lazy Ants, from https://github.com/lazy-ants/mirror-maze

## Play

    av install mirror-maze
    av play mirror-maze

It runs on Linux, macOS and Windows, in a window of **50x20 or larger**. It is
one small program: a release archive from this repository works on its own, no
Node needed.

## The board

| Symbol | |
| --- | --- |
| `▶ ▲ ▼ ◀` | The laser and the way it shines |
| `○` `◉` | A target, dark and lit. Every one has to be lit |
| `/` `\` | A mirror, yours or fixed to the board: the beam turns 90 degrees |
| `╱` `╲` | A splitter: the beam goes straight on, and a copy turns |
| `◇` `◈` `◆` | A target that needs light from two different sides: none, one, lit |
| `█` | A wall |

Mirrors go on empty floor, and only as many as the level gives you. Beams may
cross. **Par** is the fewest mirrors a level can be solved with; reach it and
the level gets its star.

## Keys

| Key | |
| --- | --- |
| Arrows or `W` `A` `S` `D` | Move the cursor |
| `/` or `1`, `\` or `2` | Place that mirror; again takes it away |
| `X`, `Space`, `Backspace` | Take the mirror away |
| `U`, `Y` | Undo, redo |
| `R` | Start the level again |
| `H` or `?` | A hint |
| `N`, `P` | Next level, previous level |
| `L` | All levels: `Enter` plays one, `Esc` goes back |
| `Q` | Quit |

The game goes on at the first level you have not solved. Progress is kept in
`$XDG_STATE_HOME/mirror-maze` or `~/.local/state/mirror-maze` (Windows:
`%LOCALAPPDATA%\mirror-maze`).

## Options

    mirror-maze --level 8        start on a level
    mirror-maze --list           the levels and your best results
    mirror-maze --solve 3        a solution, if you give up
    mirror-maze --file my.txt    play a level of your own
    mirror-maze --check my.txt   can it be solved, and with how many mirrors?

`NO_COLOR=1` turns colors off. `LOG_LEVEL=info mirror-maze 2>maze.log` logs what
happens, `debug` every key too.

## Your own levels

A level is a text file: a few lines about it, `---`, and the board.

    name: Fork
    hint: One line shown under the board.
    slash: 1
    backslash: 0
    ---
    ###########
    #........o#
    #.........#
    #>..%....o#
    #.........#
    ###########

`slash` and `backslash` are the mirrors you hand out. `#` is a wall, `.` floor,
`>` `<` `^` `v` the laser, `o` a target, `O` one that needs light from two
sides, `/` and `\` fixed mirrors, `%` and `&` splitters that turn light like `/`
and `\`. All rows have the same length. More in `docs/levels.md`.

## Building

`npm ci --ignore-scripts`, then `make -f asciiverse/Makefile` makes
`out/mirror-maze` with Node 22 and a C compiler. `npm start` runs the game on
Node, `npm test` runs the tests.

MIT, see `LICENSE`. QuickJS-ng, which runs the game inside the program, is MIT
too (`asciiverse/quickjs/LICENSE`).

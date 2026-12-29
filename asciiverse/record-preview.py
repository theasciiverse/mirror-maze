#!/usr/bin/env python3
"""Records the catalog preview, asciiverse/mirror-maze.cast (hub/RECORDING.md):
Prism Hall and Heavy Duty, a look at the list, then the Zigzag Vault, played
at 64x20 (the boards are small) with the keys a player presses.

    python3 asciiverse/record-preview.py out/mirror-maze [out.cast]

Needs pyte and ptyprocess.
"""
import json
import os
import sys
import tempfile
import time

from maze import Maze, solution

COLS, ROWS = 64, 20
program = os.path.abspath(sys.argv[1])
here = os.path.dirname(os.path.abspath(__file__))
target = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, "mirror-maze.cast")

home = tempfile.mkdtemp()
solved = {"01-first-light": 1, "02-the-other-way": 1, "03-around-the-wall": 2, "04-the-long-way": 3,
          "05-ricochet": 2, "06-spiral": 3, "07-hall-of-mirrors": 2, "08-fork": 1, "09-two-ways": 2}
state = os.path.join(home, "state", "mirror-maze")
os.makedirs(state)
with open(os.path.join(state, "progress.json"), "w") as file:
    json.dump({"version": 1, "solved": {k: {"mirrors": v} for k, v in solved.items()}}, file)

STEP = 0.16
game = Maze(program, home, COLS, ROWS)
marks = {}


def mark(name):
    marks[name] = time.time() - game.started


def solve(level, detour=None):
    game.wait(f"level {level}", lambda: game.shows(f"level {level}/15"))
    time.sleep(1.6)
    if detour:  # a wrong idea first, taken back
        game.place(*detour, pause=STEP)
        time.sleep(1.3)
        game.key("u")
        time.sleep(0.6)
    for mirror in solution(program, home, level):
        game.place(*mirror, pause=STEP)
        time.sleep(0.7)
    game.wait("solved", lambda: game.shows("Solved"))
    mark(f"solved {level}")
    time.sleep(1.6)


solve(10)
game.key("n")
solve(11, ("\\", 5, 3))
game.key("l")
time.sleep(1.2)
game.key("down", "down", "down", pause=0.3)
mark("list")
time.sleep(0.6)
game.key("enter")
solve(14)
time.sleep(1.4)
end = time.time() - game.started
output = [(at, text) for at, text in game.output if at <= end]
game.stop()

header = {"version": 3, "term": {"cols": COLS, "rows": ROWS, "type": "xterm-256color"},
          "timestamp": int(time.time()), "idle_time_limit": 2.0,
          "command": "mirror-maze", "title": "mirror-maze",
          "env": {"TERM": "xterm-256color", "COLORTERM": "truecolor", "LANG": "C.UTF-8"}}
with open(target, "w", encoding="utf-8") as file:
    file.write(json.dumps(header) + "\n")
    before = 0.0
    for at, text in output:
        file.write(json.dumps([round(at - before, 3), "o", text], ensure_ascii=False) + "\n")
        before = at
    file.write(json.dumps([round(end - before, 3), "o", "\x1b[?25l"]) + "\n")  # a last look
print(f"{target}: {os.path.getsize(target)} bytes, {end:.1f} s", {k: round(v, 1) for k, v in marks.items()})
print("\n".join(game.lines()))

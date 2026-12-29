"""Plays mirror-maze on any system: solves all fifteen levels in the real
program with the keys a player presses, in the smallest window, with a break
in the middle, then looks at the hints, the list and a level of one's own.
Fails when something is not what it should be. For the smoke workflow; less
than a minute.

    python play-check.py PATH/TO/mirror-maze
    (pip install pyte ptyprocess; on Windows pyte pywinpty)
"""
import json
import os
import re
import sys
import tempfile
import time

from maze import WINDOWS, Maze, ask, solution

program = os.path.abspath(sys.argv[1])
# a home folder with letters that are not ASCII
home = os.path.join(tempfile.mkdtemp(), "Zoë Åström")
os.mkdir(home)
kept = os.path.join(home, "state", "mirror-maze", "progress.json")
LEVELS = 15


def progress():
    with open(kept, encoding="utf-8") as file:
        return json.load(file)["solved"]


print("--- the options")
listed, status = ask(program, home, "--list")
assert status == 0 and "Zigzag Vault  (par 5)" in listed, listed
par = [int(n) for n in re.findall(r"\(par (\d+)\)", listed)]
assert len(par) == LEVELS, listed
text, status = ask(program, home)
assert status == 2 and "interactive terminal" in text, text
assert "state" not in os.listdir(home), "looking wrote something"

print("--- all levels at 50x20")
game = Maze(program, home, 50, 20)
game.wait("the first level", lambda: game.shows("level 1/15 · First Light"))
assert game.events("start") == ["window=50x20 levels=15"], game.events("start")
slowest = 0
for level in range(1, LEVELS + 1):
    if level == 8:  # leave, come back: it goes on where we were
        game.key("q")
        game.leaves()
        ended = "".join(t for _, t in game.output)
        assert WINDOWS or "\x1b[?1049l" in ended, repr(ended[-200:])
        game = Maze(program, home, 50, 20)
    game.wait(f"level {level}", lambda: game.shows(f"level {level}/15"))
    assert game.state()["solved"] == "false"
    mirrors = solution(program, home, level)
    assert len(mirrors) == par[level - 1], (level, mirrors)
    for mirror in mirrors:
        game.place(*mirror)
    game.wait(f"level {level} is solved", lambda: game.shows(f"Solved with {len(mirrors)} mirror"))
    assert game.shows("MIRROR MAZE") and game.shows("q quit"), "the screen is cut off"
    began = time.time()
    game.key("n")
    if level < LEVELS:
        game.wait("the next one", lambda: game.shows(f"level {level + 1}/15"))
        slowest = max(slowest, time.time() - began)
    print(f"{time.time() - game.started:5.1f} s  level {level}: {len(mirrors)} mirrors", flush=True)
print(f"         slowest next level {slowest:.2f} s")
game.wait("the last word", lambda: game.shows("That was the last level. Well done!"))
assert len(progress()) == LEVELS and [v["mirrors"] for _, v in sorted(progress().items())] == par, progress()

print("--- the list, hints, undo")
game.key("l")
game.wait("the list", lambda: game.shows("15/15 solved") and game.shows("best 6 / par 6"))
assert sum("★" in line for line in game.lines()) == LEVELS, game.lines()
game.key("esc")
game.wait("the level again", lambda: game.shows("level 15/15"))
game.key("l")
game.key(*["up"] * 10)
game.key("enter")
game.wait("level 5", lambda: game.shows("level 5/15 · Ricochet"))
game.key("h")
hint = game.wait("a hint", lambda: re.search(r"Try a ([/\\]) at column (\d+), row (\d+)", "\n".join(game.lines())))
mirror, x, y = hint[1], int(hint[2]) - 1, int(hint[3]) - 1
game.place(mirror, x, y)
game.key("u")
game.wait("undone", lambda: game.state()["placed"] == "")
game.key("y")
game.wait("done again", lambda: game.state()["placed"] == f"{x},{y}{mirror}")
game.key("x")
game.wait("removed", lambda: game.state()["placed"] == "")
other = "/" if mirror == "\\" else "\\"
game.place(other, x, y)
game.key("?")
game.wait("the way out", lambda: game.shows("in the way") or game.shows("Try a"))
game.key("\x03")
game.leaves()

print("--- a level of one's own")
own = os.path.join(home, "ø.txt")
with open(own, "w", encoding="utf-8") as file:
    file.write("name: Own\nslash: 1\n---\n#######\n#....o#\n#.....#\n#>....#\n#######\n")
text, status = ask(program, home, "--check", own)
assert status == 0 and "solvable, par 1" in text, text
game = Maze(program, home, 80, 24, ["--file", own])
game.wait("the level", lambda: game.shows("level 1/1 · Own"))
game.place("/", 5, 3)
game.wait("solved", lambda: game.shows("Solved with 1 mirror!"))
game.key("q")
game.leaves()
assert len(progress()) == LEVELS + 1, progress()

print("--- a window that is too small")
game = Maze(program, home, 30, 10)
game.wait("the question", lambda: game.shows("too small"))
game.pty.setwinsize(24, 80)
with game.lock:
    game.screen.resize(24, 80)
game.wait("the game", lambda: game.shows("MIRROR MAZE") and game.shows("q quit"))
game.key("q")
game.leaves()
print("ok")

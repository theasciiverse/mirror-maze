"""mirror-maze in a pseudo-terminal on any system, for play-check.py and
record-preview.py. The player presses real keys; where the cursor is and what
has happened it reads from the debug log.
Needs pyte and ptyprocess (on Windows pywinpty).
"""
import os
import re
import signal
import subprocess
import sys
import threading
import time

import pyte

WINDOWS = sys.platform == "win32"
KEYS = {"up": "\x1b[A", "down": "\x1b[B", "right": "\x1b[C", "left": "\x1b[D",
        "enter": "\r", "esc": "\x1b", "backspace": "\x7f"}


def environment(home, **more):
    env = {k: v for k, v in os.environ.items()
           if not k.startswith(("VTE_", "TERM_PROGRAM", "KITTY_", "WT_", "TMUX", "MIRROR_MAZE", "XDG_"))
           and k != "NO_COLOR"}
    env.update(HOME=home, USERPROFILE=home, XDG_STATE_HOME=os.path.join(home, "state"),
               LOG_LEVEL="debug", TERM="xterm-256color", COLORTERM="truecolor",
               LANG="C.UTF-8", USER="player", LOGNAME="player", **more)
    return env


def ask(program, home, *args):
    """What the program prints with these options, and its exit status."""
    done = subprocess.run([program, *args], env=environment(home), capture_output=True,
                          stdin=subprocess.DEVNULL, timeout=60)
    return (done.stdout + done.stderr).decode("utf-8").replace("\r\n", "\n"), done.returncode


class Maze:
    def __init__(self, program, home, cols=100, rows=30, args=()):
        self.log = os.path.join(home, "maze.log")
        open(self.log, "w").close()
        self.screen = pyte.Screen(cols, rows)
        self.stream = pyte.Stream(self.screen)
        self.lock = threading.Lock()
        self.output = []  # (seconds since the start, text)
        self.started = time.time()
        command, env = [program, *args], environment(home)
        if WINDOWS:
            from winpty import PtyProcess
            script = os.path.join(home, "maze.cmd")
            with open(script, "w", encoding="utf-8") as file:
                file.write(f"@chcp 65001 >nul\n@{subprocess.list2cmdline(command)} 2>\"{self.log}\"\n@exit %errorlevel%\n")
            self.pty = PtyProcess.spawn(["cmd.exe", "/c", script], dimensions=(rows, cols), env=env)
        else:
            from ptyprocess import PtyProcessUnicode
            self.pty = PtyProcessUnicode.spawn(
                ["/bin/sh", "-c", 'log=$1; shift; exec "$@" 2>"$log"', "sh", self.log, *command],
                dimensions=(rows, cols), env=env)
        threading.Thread(target=self.read, daemon=True).start()

    def read(self):
        while True:
            try:
                text = self.pty.read(65536)
            except Exception:
                return
            for query, answer in (("\x1b[6n", "\x1b[1;1R"), ("\x1b[c", "\x1b[?62;22c")):
                if query in text:
                    self.pty.write(answer)
            self.output.append((time.time() - self.started, text))
            with self.lock:
                self.stream.feed(text)

    def key(self, *names, pause=0.0):
        """Presses keys and waits until the game has taken each one."""
        for name in names:
            before = len(self.events("key"))
            self.pty.write(KEYS.get(name, name))
            self.wait(f"answer to {name}", lambda: len(self.events("key")) > before)
            time.sleep(pause)

    def lines(self):
        with self.lock:
            return [line.rstrip() for line in self.screen.display]

    def shows(self, text):
        """Whether the screen has this text; a line break counts as a space."""
        return text in " ".join(" ".join(self.lines()).split())

    def events(self, name):
        with open(self.log, encoding="utf-8", errors="replace") as file:
            return re.findall(rf"^\d+ {name}\b ?(.*)\n", file.read(), re.M)

    def state(self):
        """The last state in the log, as a dictionary."""
        return dict(re.findall(r"(\w+)=(\"[^\"]*\"|\S*)", self.events("state")[-1]))

    def wait(self, what, true, seconds=20):
        until = time.time() + seconds
        while not (result := true()):
            if time.time() > until or (not self.pty.isalive() and time.time() > until - seconds + 2):
                with open(self.log, encoding="utf-8", errors="replace") as file:
                    print(file.read()[-1500:])
                sys.exit(f"MISSING: {what}\n" + "\n".join(self.lines()))
            time.sleep(0.02)
        return result

    def go(self, x, y, pause=0.0):
        """Moves the cursor to this cell of the board (from 0)."""
        while (at := tuple(map(int, self.state()["cursor"].split(",")))) != (x, y):
            step = ("right" if x > at[0] else "left") if at[0] != x else ("down" if y > at[1] else "up")
            seen = len(self.events("state"))
            self.key(step, pause=pause)
            self.wait("a step", lambda: len(self.events("state")) > seen)

    def place(self, mirror, x, y, pause=0.0):
        self.go(x, y, pause)
        moves = self.state()["moves"]
        self.key(mirror)
        self.wait(f"{mirror} at {x},{y}", lambda: self.state()["moves"] != moves)

    def leaves(self):
        self.wait("end of the program", lambda: not self.pty.isalive())
        if self.pty.exitstatus:
            sys.exit(f"exit status {self.pty.exitstatus}")
        time.sleep(0.5)

    def stop(self):
        if self.pty.isalive():
            if WINDOWS:
                self.pty.terminate(force=True)
            else:
                self.pty.kill(signal.SIGKILL)
                self.pty.wait()


def solution(program, home, level):
    """The solver's mirrors for a level: [(mirror, x, y)], from 0."""
    text, status = ask(program, home, "--solve", str(level))
    assert status == 0, text
    return [(m, int(x) - 1, int(y) - 1)
            for m, x, y in re.findall(r"^([/\\]) at column (\d+), row (\d+)$", text, re.M)]

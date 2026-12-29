// Tests for what this edition adds (PATCHES.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { sha256 } from "../asciiverse/native/node/crypto.js";
import { main } from "../src/app.js";
import { loadLevels } from "../src/levels.js";
import { SessionLog } from "../src/log.js";
import { visibleWidth, wrap } from "../src/render.js";
import { Session } from "../src/session.js";
import { solve } from "../src/solver.js";
import { emptyProgress } from "../src/storage.js";
import { makeTheme } from "../src/theme.js";
import { runUi, type TerminalInput } from "../src/ui.js";

const plain = makeTheme(false);
const tick = () => new Promise((r) => setImmediate(r));

test("every screen of every level fits 50x20, whatever is said on it", () => {
  const levels = loadLevels();
  const session = new Session(levels, emptyProgress());
  const longest = "Take the mirror at column 13, row 10 away; it is in the way.";
  const fits = (what: string): void => {
    const lines = session.screen(plain, 50).split("\n");
    assert.ok(lines.length <= 20, `${what}: ${lines.length} rows`);
    for (const line of lines) assert.ok(visibleWidth(line) <= 50, `${what}: ${line}`);
  };
  levels.forEach((level, i) => {
    session.load(i);
    session.message = longest;
    fits(level.id);
    for (const m of solve(level.level).solution!) assert.ok(session.game.place(m.x, m.y, m.mirror));
    session.message = longest;
    fits(`${level.id} solved`);
    session.handle({ type: "undo" });
    session.handle({ type: "redo" });
  });
  session.handle({ type: "levels" });
  fits("the list, all solved");
});

test("wrap breaks at the gap and leaves text alone without a width", () => {
  assert.deepEqual(wrap("one two three", 9), ["  one two", "  three"]);
  assert.deepEqual(wrap("a b   c d", 6, "   "), ["  a b", "  c d"]);
  assert.deepEqual(wrap("one two three", undefined), ["  one two three"]);
});

function play(size: { columns: number; rows: number }) {
  const input = new PassThrough() as PassThrough & TerminalInput;
  const written: string[] = [];
  const lines: string[] = [];
  let resize = (): void => {};
  const output = {
    ...size,
    write: (text: string) => written.push(text),
    on: (_: "resize", listener: () => void) => (resize = listener),
    off: () => (resize = () => {}),
  };
  const session = new Session(loadLevels(), emptyProgress(), { par: () => 1 });
  const done = runUi(session, { input, output, theme: plain, log: new SessionLog((line) => void lines.push(line), true) });
  return { input, output, written, lines, session, done, resize: () => resize() };
}

test("a window that is too small says so, and a bigger one draws the game", async () => {
  const t = play({ columns: 30, rows: 10 });
  assert.match(t.written.at(-1)!, /too small[^]*30x10/);
  Object.assign(t.output, { columns: 80, rows: 24 });
  t.resize();
  assert.match(t.written.at(-1)!, /MIRROR MAZE/);
  t.input.write("q");
  await t.done;
});

test("the session log has keys, states and events", async () => {
  const t = play({ columns: 80, rows: 24 });
  t.input.write("s");
  await tick();
  t.input.write("l");
  await tick();
  t.input.write("q");
  await t.done;
  const log = t.lines.map((line) => line.replace(/^\d+ /, ""));
  assert.equal(log[0], "start window=80x24 levels=15");
  assert.equal(log[1], "level n=1 id=01-first-light");
  assert.ok(log.includes('key "s"'));
  assert.ok(log.some((line) => line.startsWith("state mode=play n=1 selected=1 cursor=1,2 ")));
  assert.ok(log.includes("list"));
  assert.equal(log.at(-1), "quit");
});

test("LOG_LEVEL chooses what is logged", () => {
  assert.equal(SessionLog.from({}, () => {}), undefined);
  const lines: string[] = [];
  SessionLog.from({ LOG_LEVEL: "info" }, (line) => void lines.push(line))!.key("x");
  assert.equal(lines.length, 0);
  SessionLog.from({ LOG_LEVEL: "debug" }, (line) => void lines.push(line))!.key("x");
  assert.equal(lines.length, 1);
});

test("the game goes on at the first level that is not solved", async () => {
  const start = async (solved: string[]): Promise<string> => {
    const save = join(mkdtempSync(join(tmpdir(), "mm-start-")), "progress.json");
    writeFileSync(save, JSON.stringify({ version: 1, solved: Object.fromEntries(solved.map((id) => [id, { mirrors: 9 }])) }));
    const stdin = new PassThrough() as PassThrough & TerminalInput;
    const out: string[] = [];
    const run = main([], { stdin, stdout: { write: (t) => out.push(t) }, stderr: { write: () => {} }, env: { MIRROR_MAZE_SAVE: save }, isTTY: true });
    stdin.write("q");
    await run;
    return /level (\d+)\//.exec(out.join(""))![1]!;
  };
  const ids = loadLevels().map((l) => l.id);
  assert.equal(await start([]), "1");
  assert.equal(await start([ids[0]!, ids[1]!, ids[4]!]), "3");
  assert.equal(await start(ids), "1");
});

test("the native program's sha256 is Node's", () => {
  for (const text of ["", "abc", "x".repeat(55), "x".repeat(56), "x".repeat(64), "◆ é 𝄞".repeat(40)]) {
    assert.equal(sha256(text), createHash("sha256").update(text).digest("hex"));
  }
});

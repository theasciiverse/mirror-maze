// The terminal as the game expects it (src/ui.ts), on QuickJS: keys as text on standard input,
// the size of the window, and "resize" when it changes.
import * as os from "qjs:os";
import * as std from "qjs:std";
import type { TerminalInput, TerminalOutput } from "../../src/ui.js";

/** The start of a key's escape sequence whose rest has not come yet. */
const UNFINISHED = /\x1b(?:\[\[?[0-9;]*|O)?$/;
const REST_COMES_WITHIN = 40; // ms
const WINDOWS = os.platform === "win32";

/** Complete UTF-8 characters as text; the bytes of an unfinished one are left out. */
function decode(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; ) {
    const c = bytes[i]!;
    const length = c < 0x80 ? 1 : c >= 0xf0 ? 4 : c >= 0xe0 ? 3 : 2;
    let code = length === 1 ? c : c & (0xff >> (length + 1));
    for (let k = 1; k < length; k++) code = (code << 6) | ((bytes[i + k] ?? 0) & 63);
    if (i + length <= bytes.length && code <= 0x10ffff) text += String.fromCodePoint(code);
    i += length;
  }
  return text;
}

class Input implements TerminalInput {
  private onData: ((chunk: string) => void) | undefined;
  private onEnd: (() => void) | undefined;
  private waiting = "";
  private timer: unknown;

  setEncoding(): void {}

  on(event: "data" | "end", listener: (chunk: string) => void): void {
    if (event === "data") this.onData = listener;
    else this.onEnd = listener as () => void;
  }

  off(event: "data" | "end"): void {
    if (event === "data") this.onData = undefined;
    else this.onEnd = undefined;
  }

  setRawMode(raw: boolean): void {
    // the old mode comes back when the program ends
    if (raw) os.ttySetRaw(0);
  }

  resume(): void {
    const buffer = new ArrayBuffer(4096);
    os.setReadHandler(0, () => {
      const count = os.read(0, buffer, 0, buffer.byteLength);
      if (count <= 0) this.end();
      else this.take(decode(new Uint8Array(buffer, 0, count)));
    });
    if (WINDOWS) return;
    const [HUP, INT, TERM, TSTP] = [1, 2, 15, os.SIGTSTP];
    os.signal(INT, () => this.take("\x03"));
    os.signal(HUP, () => this.end());
    os.signal(TERM, () => this.end());
    os.signal(TSTP, undefined);
  }

  pause(): void {
    os.setReadHandler(0, null);
  }

  private end(): void {
    this.pause();
    this.onEnd?.();
  }

  private take(text: string): void {
    os.clearTimeout(this.timer);
    this.waiting += text;
    if (UNFINISHED.test(this.waiting)) this.timer = os.setTimeout(() => this.pass(), REST_COMES_WITHIN);
    else this.pass();
  }

  private pass(): void {
    const text = this.waiting;
    this.waiting = "";
    if (text !== "") this.onData?.(text);
  }
}

class Output implements TerminalOutput {
  private size = os.ttyGetWinSize(1);
  private onResize: (() => void) | undefined;
  private timer: unknown;

  get columns(): number {
    return this.size?.[0] ?? 0;
  }

  get rows(): number {
    return this.size?.[1] ?? 0;
  }

  write(text: string): void {
    std.out.puts(text);
    std.out.flush();
  }

  on(_event: "resize", listener: () => void): void {
    this.onResize = listener;
    // looked at four times a second, because Windows has no signal for it
    this.timer = os.setInterval(() => this.look(), 250);
  }

  off(): void {
    this.onResize = undefined;
    os.clearInterval(this.timer);
  }

  private look(): void {
    const now = os.ttyGetWinSize(1);
    if (now === null || (now[0] === this.columns && now[1] === this.rows)) return;
    this.size = now;
    this.onResize?.();
  }
}

export const input = new Input();
export const output = new Output();
export const errors = {
  write(text: string): void {
    std.err.puts(text);
    std.err.flush();
  },
};
export const isTTY = os.isatty(0) && os.isatty(1);
export const logTo = os.isatty(2) ? undefined : (line: string): void => errors.write(`${line}\n`);

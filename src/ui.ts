import { decodeKeys } from "./input.js";
import type { SessionLog } from "./log.js";
import type { Session } from "./session.js";
import { visibleWidth } from "./render.js";
import type { Theme } from "./theme.js";

export interface TerminalInput {
  setEncoding(encoding: BufferEncoding): unknown;
  on(event: "data", listener: (chunk: string) => void): unknown;
  on(event: "end", listener: () => void): unknown;
  off(event: "data", listener: (chunk: string) => void): unknown;
  off(event: "end", listener: () => void): unknown;
  resume(): unknown;
  pause(): unknown;
  /** Present on a real TTY only. */
  setRawMode?: (raw: boolean) => unknown;
}

export interface TerminalOutput {
  write(text: string): unknown;
  /** Size of the window; present on a real TTY only. */
  readonly columns?: number;
  readonly rows?: number;
  on?(event: "resize", listener: () => void): unknown;
  off?(event: "resize", listener: () => void): unknown;
}

export interface UiOptions {
  input: TerminalInput;
  output: TerminalOutput;
  theme: Theme;
  log?: SessionLog | undefined;
}

const ENTER_SCREEN = "\x1b[?1049h\x1b[?25l";
const LEAVE_SCREEN = "\x1b[?25h\x1b[?1049l";
const CLEAR = "\x1b[H\x1b[2J";

/** The screen, or a request for a bigger window when it would not fit and scroll away. */
function fit(screen: string, columns: number | undefined, rows: number | undefined): string {
  if (!columns || !rows) return screen;
  const lines = screen.split("\n");
  const width = Math.max(...lines.map(visibleWidth));
  if (width <= columns && lines.length <= rows) return screen;
  const need = `${Math.max(width, columns)}x${Math.max(lines.length, rows)}`;
  return `This window is too small.\nIt is ${columns}x${rows},\nit needs ${need}.\nq quits.`;
}

/** Draws the session and feeds it keystrokes until the player quits (or input ends). */
export function runUi(session: Session, { input, output, theme, log }: UiOptions): Promise<void> {
  return new Promise((resolve) => {
    const draw = (): void => {
      const screen = fit(session.screen(theme, output.columns), output.columns, output.rows);
      output.write(`${CLEAR}${screen.replace(/\n/g, "\r\n")}`);
    };

    let finished = false;
    const finish = (): void => {
      if (finished) return;
      finished = true;
      input.off("data", onData);
      input.off("end", finish);
      output.off?.("resize", draw);
      input.setRawMode?.(false);
      input.pause();
      output.write(LEAVE_SCREEN);
      log?.event("quit");
      resolve();
    };

    const onData = (chunk: string): void => {
      log?.key(chunk);
      for (const action of decodeKeys(chunk)) {
        if (session.handle(action) === "quit") {
          finish();
          return;
        }
        log?.state(session);
      }
      draw();
    };

    input.setEncoding("utf8");
    input.setRawMode?.(true);
    input.on("data", onData);
    input.on("end", finish);
    output.on?.("resize", draw);
    input.resume();
    log?.event(`start window=${output.columns ?? 0}x${output.rows ?? 0} levels=${session.levels.length}`);
    log?.state(session);
    output.write(ENTER_SCREEN);
    draw();
  });
}

import type { Session } from "./session.js";

/** Where one line of the session log goes. */
export type LogSink = (line: string) => void;

/**
 * What happens in a session, for finding out afterwards why something went wrong.
 * `LOG_LEVEL=info` has the events, `LOG_LEVEL=debug` also every key as it arrives and the
 * state after it.
 */
export class SessionLog {
  private last = "";
  private won = false;

  constructor(private readonly sink: LogSink, private readonly debug: boolean) {}

  /** The log that `LOG_LEVEL` asks for, or undefined when it asks for none. */
  static from(env: Record<string, string | undefined>, sink: LogSink): SessionLog | undefined {
    const level = (env.LOG_LEVEL ?? "").toLowerCase();
    if (level !== "info" && level !== "debug") return undefined;
    return new SessionLog(sink, level === "debug");
  }

  event(text: string): void {
    this.sink(`${Date.now()} ${text}`);
  }

  key(chunk: string): void {
    if (this.debug) this.event(`key ${JSON.stringify(chunk)}`);
  }

  /** Call after every change; says what is new. */
  state(session: Session): void {
    const { game, mode, index, message } = session;
    const where = mode === "select" ? `list` : `level n=${index + 1} id=${session.current.id}`;
    if (where !== this.last) {
      this.event(where);
      this.last = where;
      this.won = false;
    }
    if (game.solved && !this.won) this.event(`solved n=${index + 1} mirrors=${game.mirrorsUsed}`);
    this.won = game.solved;
    if (!this.debug) return;
    const placed = [...game.placed].map(([cell, mirror]) => `${cell}${mirror}`).join(";");
    this.event(
      `state mode=${mode} n=${index + 1} selected=${session.selected + 1} cursor=${game.cursor.x},${game.cursor.y}` +
        ` moves=${game.moves} solved=${game.solved} placed=${placed} message=${JSON.stringify(message)}`,
    );
  }
}

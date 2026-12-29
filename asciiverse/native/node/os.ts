// The calls of node:os that the game makes, on QuickJS.
import * as std from "qjs:std";

export function homedir(): string {
  return std.getenv("HOME") || std.getenv("USERPROFILE") || ".";
}

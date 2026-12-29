// The calls of node:path that the game makes, on QuickJS.
import * as os from "qjs:os";

const SEPARATOR = os.platform === "win32" ? "\\" : "/";

export function join(...parts: string[]): string {
  return parts.map((part, i) => (i + 1 < parts.length ? part.replace(/[\\/]+$/, "") : part)).join(SEPARATOR);
}

export function dirname(path: string): string {
  const at = Math.max(path.lastIndexOf("/"), os.platform === "win32" ? path.lastIndexOf("\\") : -1);
  return at < 0 ? "." : path.slice(0, at) || "/";
}

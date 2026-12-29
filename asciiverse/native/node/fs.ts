// The calls of node:fs that the game makes, on QuickJS.
import * as os from "qjs:os";
import * as std from "qjs:std";

const fail = (what: string, path: string, errno: number): Error => new Error(`${what} ${path}: ${std.strerror(errno)}`);
const check = (what: string, path: string, result: number): void => {
  if (result < 0) throw fail(what, path, -result);
};

export function existsSync(path: string): boolean {
  return os.stat(path)[1] === 0;
}

export function mkdirSync(path: string, _options: { recursive: true }): void {
  if (existsSync(path)) return;
  const parent = path.replace(/[\\/]+[^\\/]*$/, "");
  if (parent !== "" && parent !== path) mkdirSync(parent, _options);
  check("mkdir", path, os.mkdir(path, 0o700));
}

export function readFileSync(path: string, _encoding: "utf8"): string {
  const [stat, errno] = os.stat(path);
  if (errno !== 0) throw fail("open", path, errno);
  if ((stat!.mode & os.S_IFMT) === os.S_IFDIR) throw new Error(`${path} is a folder`);
  const text = std.loadFile(path);
  if (text === null) throw new Error(`cannot open ${path}`);
  return text;
}

export function writeFileSync(path: string, text: string): void {
  const error = { errno: 0 };
  const file = std.open(path, "wb", error);
  if (file === null) throw fail("open", path, error.errno);
  file.puts(text);
  file.flush();
  const bad = file.error();
  if (file.close() !== 0 || bad) throw new Error(`cannot write ${path}`);
}

export function copyFileSync(from: string, to: string): void {
  writeFileSync(to, readFileSync(from, "utf8"));
}

export function renameSync(from: string, to: string): void {
  // Windows does not rename over a file that is there
  if (os.platform === "win32" && existsSync(to)) check("remove", to, os.remove(to));
  check("rename", from, os.rename(from, to));
}

export function readdirSync(path: string): string[] {
  const [names, errno] = os.readdir(path);
  if (errno !== 0) throw fail("open", path, errno);
  return names.filter((name) => name !== "." && name !== "..");
}

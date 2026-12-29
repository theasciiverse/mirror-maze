// What the native program uses of QuickJS-ng, and what bundle.mjs puts in.
declare module "qjs:std" {
  export interface File {
    puts(text: string): void;
    flush(): void;
    error(): boolean;
    close(): number;
  }
  export const out: File;
  export const err: File;
  export function open(path: string, mode: string, error?: { errno: number }): File | null;
  export function loadFile(path: string): string | null;
  export function getenv(name: string): string | undefined;
  export function getenviron(): Record<string, string>;
  export function strerror(errno: number): string;
  export function exit(code: number): never;
}
declare module "qjs:os" {
  export const platform: string;
  export const S_IFMT: number;
  export const S_IFDIR: number;
  export const SIGTSTP: number;
  export function stat(path: string): [{ mode: number } | null, number];
  export function mkdir(path: string, mode: number): number;
  export function readdir(path: string): [string[], number];
  export function remove(path: string): number;
  export function rename(from: string, to: string): number;
  export function isatty(fd: number): boolean;
  export function read(fd: number, buffer: ArrayBuffer, offset: number, length: number): number;
  export function setReadHandler(fd: number, handler: (() => void) | null): void;
  export function signal(signal: number, handler: (() => void) | null | undefined): void;
  export function setTimeout(call: () => void, ms: number): unknown;
  export function clearTimeout(timer: unknown): void;
  export function setInterval(call: () => void, ms: number): unknown;
  export function clearInterval(timer: unknown): void;
  export function ttySetRaw(fd: number): void;
  export function ttyGetWinSize(fd: number): [number, number] | null;
}
declare module "built-in" {
  export const files: { id: string; text: string }[];
  export const version: string;
}
declare const scriptArgs: string[];

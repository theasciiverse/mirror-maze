// Starts the game as one native program: src/cli.ts without Node.
import * as std from "qjs:std";
import { files, version } from "built-in";
import { main } from "../../src/app.js";
import { parseLevel } from "../../src/level.js";
import { errors, input, isTTY, logTo, output } from "./terminal.js";

const code = await main(scriptArgs.slice(1), {
  stdin: input,
  stdout: output,
  stderr: errors,
  env: std.getenviron(),
  isTTY,
  version,
  levels: () => files.map(({ id, text }) => ({ id, level: parseLevel(text) })),
  ...(logTo && { log: logTo }),
}).catch((err: unknown) => {
  output.write("\x1b[?25h\x1b[?1049l");
  errors.write(`mirror-maze: ${err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err)}\n`);
  return 1;
});
std.exit(code);

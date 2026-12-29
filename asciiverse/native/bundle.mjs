// Joins the game (src), its levels and the few parts of Node it uses (node/)
// into one module for QuickJS:  node bundle.mjs OUT.mjs VERSION
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const [out, version] = process.argv.slice(2);
const here = fileURLToPath(new URL(".", import.meta.url));
const levels = fileURLToPath(new URL("../../levels/", import.meta.url));

const builtIn = {
  name: "built-in",
  setup(b) {
    b.onResolve({ filter: /^built-in$/ }, () => ({ path: "built-in", namespace: "built-in" }));
    b.onLoad({ filter: /.*/, namespace: "built-in" }, () => {
      const names = readdirSync(levels).filter((name) => name.endsWith(".txt")).sort();
      const files = names.map((name) => ({ id: name.slice(0, -4), text: readFileSync(levels + name, "utf8") }));
      return { contents: JSON.stringify({ files, version }), loader: "json" };
    });
  },
};

await build({
  entryPoints: [`${here}main.ts`],
  outfile: out,
  bundle: true,
  format: "esm",
  target: "es2022",
  charset: "utf8",
  external: ["qjs:std", "qjs:os"],
  alias: Object.fromEntries(["fs", "os", "path", "url", "crypto"].map((name) => [`node:${name}`, `${here}node/${name}.ts`])),
  plugins: [builtIn],
  // no Node here: src/levels.ts and src/app.ts only ask for it when there is no version or level list
  define: { "import.meta.url": '"built-in"' },
  logLevel: "warning",
});

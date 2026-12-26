import { readdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
const graph = new Map();
for (const path of readdirSync("src", { recursive: true })) {
  if (!/\.(ts|vue)$/.test(path)) continue;
  const file = resolve("src", path),
    edges = [];
  const owner = path.match(/^modules[\\/]([^\\/]+)/)?.[1];
  const code = readFileSync(file, "utf8");
  for (const [, name] of code.matchAll(/from\s+["'](\.[^"']+)["']/g)) {
    const target = resolve(dirname(file), name);
    const parts = relative("src", target).split(/[\\/]/);
    if (parts[0] === "modules" && parts[1] !== owner && parts.length > 2)
      throw Error("Use feature public exports in " + path);
    const entry = [target + ".ts", target + "/index.ts", target].find(
      existsSync,
    );
    if (entry) edges.push(entry);
  }
  graph.set(file, edges);
}
const done = new Set(),
  pending = new Set();
function visit(file) {
  if (pending.has(file)) throw Error("Module cycle at " + file);
  if (done.has(file)) return;
  pending.add(file);
  for (const edge of graph.get(file) ?? []) visit(edge);
  pending.delete(file);
  done.add(file);
}
for (const file of graph.keys()) visit(file);

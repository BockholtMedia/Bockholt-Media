import { cpSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const clientDir = "dist/client";
const outDir = "dist";
const clientIndex = join(clientDir, "index.html");
const rootIndex = join(outDir, "index.html");

if (existsSync(clientIndex)) {
  for (const name of readdirSync(clientDir)) {
    cpSync(join(clientDir, name), join(outDir, name), { recursive: true });
  }
}

if (!existsSync(rootIndex)) {
  throw new Error("Production build did not produce dist/index.html");
}

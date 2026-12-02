import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const standalonePath = join(process.cwd(), ".next", "standalone");
const staticPath = join(process.cwd(), ".next", "static");
const publicPath = join(process.cwd(), "public");

if (!existsSync(join(standalonePath, "server.js"))) {
  throw new Error("Next.js standalone output is missing. Run `next build` first.");
}

mkdirSync(join(standalonePath, ".next"), { recursive: true });
cpSync(staticPath, join(standalonePath, ".next", "static"), { recursive: true });
cpSync(publicPath, join(standalonePath, "public"), { recursive: true });

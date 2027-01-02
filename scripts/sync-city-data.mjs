#!/usr/bin/env node
// Copies the city data from @alberthiggs/ciudad-viewer to public/data/city,
// which is git-ignored.
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";

const from = resolve("node_modules/@alberthiggs/ciudad-viewer/data/city");
const to = resolve("public/data/city");

if (!existsSync(resolve(from, "index.json"))) {
  console.error(`[sync-city-data] ${from} is missing; run npm install first.`);
  process.exit(1);
}

rmSync(to, { recursive: true, force: true });
mkdirSync(dirname(to), { recursive: true });
cpSync(from, to, { recursive: true });
console.log(`[sync-city-data] ${to} ← @alberthiggs/ciudad-viewer`);

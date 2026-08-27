#!/usr/bin/env node
// Inlines the shared entry stylesheet into index.html so first paint does not
// wait on an extra render-blocking request. Runs as part of `npm run build`.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const staticDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "static");
const htmlPath = join(staticDir, "index.html");
const html = readFileSync(htmlPath, "utf8");

const linkTag = html.match(/<link href="\/(css\/app(?:\.[0-9a-f]{8})?\.css)" rel="stylesheet">/);
if (!linkTag) {
  console.error("inline-css: could not find the app stylesheet link tag in index.html");
  process.exit(1);
}
const css = readFileSync(join(staticDir, linkTag[1]), "utf8");
writeFileSync(htmlPath, html.replace(linkTag[0], `<style>${css}</style>`));
console.log(`inline-css: inlined ${linkTag[1]} (${css.length} bytes) into index.html`);

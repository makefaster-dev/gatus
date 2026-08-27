#!/usr/bin/env node
// Moves the boot scripts out of the head and inlines them at the end of the
// body, so booting the app needs no extra network requests and the static
// shell markup earlier in the document still paints first.
// Template-delimiter sequences are escaped because index.html is rendered as a
// Go template at runtime.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const staticDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "static");
const htmlPath = join(staticDir, "index.html");
let html = readFileSync(htmlPath, "utf8");

const scriptTags = [...html.matchAll(/<script defer(?:="defer")? src="\/(js\/[^"]+\.js)"><\/script>/g)];
if (scriptTags.length === 0) {
  console.error("inline-js: no boot script tags found in index.html");
  process.exit(1);
}

const inlined = scriptTags
  .map((m) => {
    const source = readFileSync(join(staticDir, m[1]), "utf8").replaceAll("{{", "{{`{{`}}");
    console.log(`inline-js: inlined ${m[1]} (${source.length} bytes)`);
    return `<script>${source}</script>`;
  })
  .join("");

for (const m of scriptTags) html = html.replace(m[0], "");
writeFileSync(htmlPath, html.replace("</body>", `${inlined}</body>`));

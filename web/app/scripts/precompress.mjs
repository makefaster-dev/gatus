#!/usr/bin/env node
// Generates maximum-compression .br (brotli q11) and .gz (gzip -9) siblings for
// the static build artifacts so the server can serve them precompressed instead
// of compressing at a low level on every request.
//
// Runs as part of `npm run build` (see package.json); output lands in ../static
// next to the originals and is embedded into the Go binary like everything else.
import { brotliCompressSync, gzipSync, constants } from "node:zlib";
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { globSync } from "node:fs";

const staticDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "static");
const MIN_SIZE = 1024; // not worth a sibling below this
const patterns = ["js/*.js", "css/*.css", "img/*.svg", "*.svg", "manifest.json"];

for (const pattern of patterns) {
  for (const relative of globSync(pattern, { cwd: staticDir })) {
    const path = join(staticDir, relative);
    if (statSync(path).size < MIN_SIZE) continue;
    const source = readFileSync(path);
    const brotli = brotliCompressSync(source, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
        [constants.BROTLI_PARAM_SIZE_HINT]: source.length,
      },
    });
    const gzip = gzipSync(source, { level: constants.Z_BEST_COMPRESSION });
    if (brotli.length < source.length) writeFileSync(path + ".br", brotli);
    if (gzip.length < source.length) writeFileSync(path + ".gz", gzip);
    console.log(`${relative}: ${source.length} -> br ${brotli.length}, gz ${gzip.length}`);
  }
}

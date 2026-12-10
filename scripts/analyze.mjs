/**
 * Bundle & chunk size analyzer against the 170 KB gzip route budget (E1 / K7).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const chunkDir = path.join(process.cwd(), ".next", "static", "chunks");
if (!existsSync(chunkDir)) {
  console.error("Missing .next/static/chunks — run `npm run build` first.");
  process.exit(1);
}

function walkJs(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkJs(full, out);
    else if (entry.endsWith(".js")) out.push(full);
  }
  return out;
}

const files = walkJs(chunkDir);
const items = files
  .map((full) => {
    const buf = readFileSync(full);
    const gz = gzipSync(buf, { level: 9 }).length;
    return {
      file: path.relative(path.join(process.cwd(), ".next"), full).replace(/\\/g, "/"),
      rawKb: +(buf.length / 1024).toFixed(1),
      gzipKb: +(gz / 1024).toFixed(1),
    };
  })
  .sort((a, b) => b.gzipKb - a.gzipKb);

console.log(`Total JS chunks in .next/static/chunks: ${items.length}`);
console.log("Top 12 chunks (gzip KB):");
for (const item of items.slice(0, 12)) {
  console.log(`  ${String(item.gzipKb).padStart(6)} KB gzip (${String(item.rawKb).padStart(6)} KB raw)  ${item.file}`);
}

const totalGz = +items.reduce((s, x) => s + x.gzipKb, 0).toFixed(1);
console.log(`Aggregate across ALL lazy + eager JS chunks: ${totalGz} KB gzip`);

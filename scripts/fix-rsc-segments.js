/**
 * Post-build script for Cloudflare Pages static export.
 *
 * Next.js static export writes RSC payloads as .txt files (e.g. __next._tree.txt)
 * but the client requests them without the extension (__next._tree).
 *
 * For the four fixed segments (_tree, _head, _index, _full) these never have a
 * directory conflict, so we can create extension-less copies that Cloudflare Pages
 * serves directly as static files — zero function invocation overhead.
 *
 * Route-specific segments (__next.schedule, __next.terms, etc.) DO conflict with
 * same-named directories on the filesystem, so they are skipped here and handled
 * at runtime by functions/[[...path]].ts.
 */

const fs   = require("fs");
const path = require("path");

const DIST = path.resolve(__dirname, "..", "dist");

// These four segments are identical across every route and never have a
// same-name directory sibling, so we can safely create extension-less copies.
const FIXED_SEGMENTS = ["__next._tree", "__next._head", "__next._index", "__next._full"];

let copied = 0;
let skipped = 0;

function processDir(dir) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }

  for (const entry of entries) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (entry.name.startsWith("__next.")) {
        // RSC nested-segment directory (e.g. __next.schedule/)
        // Files inside: __PAGE__.txt → sibling at parent/__next.schedule.__PAGE__
        let subs;
        try { subs = fs.readdirSync(full, { withFileTypes: true }); } catch { continue; }
        for (const sub of subs) {
          if (!sub.isFile() || !sub.name.endsWith(".txt")) continue;
          const subNoExt = sub.name.slice(0, -4);
          const target = path.join(dir, `${entry.name}.${subNoExt}`);
          try {
            fs.copyFileSync(path.join(full, sub.name), target);
            copied++;
          } catch {
            skipped++;
          }
        }
      } else if (!entry.name.startsWith("_next")) {
        processDir(full);
      }
    } else if (
      entry.isFile() &&
      entry.name.endsWith(".txt") &&
      FIXED_SEGMENTS.includes(entry.name.slice(0, -4))
    ) {
      // Only handle the four fixed segments — skip route-specific ones to avoid
      // Windows EPERM when the same-named directory already exists.
      const target = path.join(dir, entry.name.slice(0, -4));
      try {
        fs.copyFileSync(full, target);
        copied++;
      } catch {
        skipped++;
      }
    }
  }
}

console.log("fix-rsc-segments: creating extension-less copies of fixed RSC segments…");
processDir(DIST);
console.log(`fix-rsc-segments: done — ${copied} files created, ${skipped} skipped (handled by function).`);

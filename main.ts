// The Moon Gets One Star — one-star review of the Moon, 120 chars max.
// Writes the entry to /output/entry.txt and verifies it by re-reading.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY =
  "One star. Shows up late, leaves early, only works nights — then takes full credit for the tides.";
const OUT_DIR = "/output";
const OUT_FILE = join(OUT_DIR, "entry.txt");

function validate(text: string): void {
  // Fail fast before touching /output: reject anything the gate would refuse.
  if (text.charCodeAt(0) === 0xfeff) {
    throw new Error("entry must not start with a BOM");
  }
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code < 0x20 && ch !== "\t") {
      throw new Error(`entry contains a control character U+${code.toString(16)}`);
    }
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  const chars = [...text].length;
  if (chars < 1 || chars > 120) {
    throw new Error(`entry must be 1-120 characters, got ${chars}`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes > 480) {
    throw new Error(`entry exceeds 480-byte sanity cap: ${bytes} bytes`);
  }
  // UTF-8 round-trip: the bytes must decode back to the same text.
  if (Buffer.from(text, "utf8").toString("utf8") !== text) {
    throw new Error("entry is not valid UTF-8 round-trip text");
  }
}

function emptyOutputDir(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  for (const name of readdirSync(OUT_DIR)) {
    rmSync(join(OUT_DIR, name), { recursive: true, force: true });
  }
}

function main(): void {
  validate(ENTRY);
  emptyOutputDir();
  writeFileSync(OUT_FILE, ENTRY, "utf8");
  const back = readFileSync(OUT_FILE, "utf8");
  if (back !== ENTRY) {
    throw new Error("read-back mismatch");
  }
  const sha = createHash("sha256").update(back, "utf8").digest("hex");
  console.log(`wrote ${OUT_FILE} (${[...ENTRY].length} chars, sha256 ${sha})`);
}

main();

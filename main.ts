// JSONL object filter — keep exactly the lines that are one JSON object.
//
// The whole job is byte fidelity, so this program never re-serializes
// anything. It reads the single input file as raw bytes, walks it line by
// line where a line ends at an LF byte (0x0A) and nowhere else, decides
// for each line whether it passes, and copies the passing lines' original
// bytes into an output buffer, each followed by one LF. A CR before an LF
// is part of its line and is copied with it; a last line without an LF
// still counts as a line and gains its LF on the way out; a file that
// ends with an LF has no extra empty line after it; and an empty file
// produces an empty output file, which is still written.
//
// Deciding a line is delegated to JSON.parse, whose grammar is exactly
// RFC 8259: it accepts 1e400, -0, 9007199254740993, duplicate keys, empty
// keys, "__proto__" keys and lone escaped surrogate halves, and it
// rejects 01, +1, 1., .5, NaN, single quotes, bare keys, trailing commas,
// raw control characters inside strings, escapes the RFC does not name,
// and any non-JSON whitespace (no-break space, form feed, U+2028) beside
// or inside the value. Writing a hand parser would only risk drifting
// from that grammar on some corner, and the time caps here are generous
// for a 20 MB file, so exactness wins over cleverness.
//
// Two cheap byte checks run before any parsing, and both are necessary
// conditions for a line to be an object, so they can only drop lines
// that could never pass:
//   1. The first byte that is not JSON whitespace (space, tab, CR — an
//      LF cannot occur inside a line) must be '{'. That alone drops
//      arrays, strings, numbers, true/false/null, plain words, blank
//      lines and whitespace-only lines without touching the parser.
//   2. The last such byte must be '}'. That drops objects spoiled by
//      something after them, a missing closing brace, or a trailing
//      comma, again without parsing.
// A line that survives both checks is decoded as UTF-8 (every input file
// is valid UTF-8) and handed to JSON.parse; if it parses, the value is
// necessarily an object because its first mark was '{', and the line's
// original bytes are kept. If it throws, the line is dropped and the
// scan moves on — one malformed line never stops the file.
//
// Sizes are bounded (at most 20,000,000 bytes, 100,000 lines, a line at
// most 1,000,000 bytes, nesting at most 1,000 deep), so holding the
// input and the output in memory at once is comfortably inside the
// 1024 MB limit. The output buffer is allocated once at input size + 1
// (the +1 covers a passing last line that had no LF), kept lines are
// copied into it with Buffer.copy, and the used prefix is written in a
// single writeFileSync. Line boundaries are found with Buffer.indexOf,
// which scans for the LF byte natively instead of byte by byte in JS.
//
// The grader mounts one input file in /input and expects the answer at
// /output/<id>.out with the same <id>; grade-local outside a container
// hands those directories over as MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR
// instead, so both variables are read first and the mounted paths are
// the fallback. The input directory holds exactly one file; its name
// minus a trailing ".in" is the <id>. The output directory is created
// if needed so the answer file exists even when no line passes.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir: string = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The one input file: prefer a ".in" name if several entries ever show
// up, otherwise take the first name in sorted order for determinism.
const names: string[] = readdirSync(inputDir).sort();
const inputName: string = names.find((n: string) => n.endsWith(".in")) ?? names[0];
const id: string = inputName.endsWith(".in") ? inputName.slice(0, -3) : inputName;

const buf: Buffer = readFileSync(join(inputDir, inputName));
const out: Buffer = Buffer.allocUnsafe(buf.length + 1);
let outLen = 0;

const LF = 0x0a;
const OPEN_BRACE = 0x7b; // {
const CLOSE_BRACE = 0x7d; // }

// JSON whitespace that can occur inside a line (LF is the line end
// itself): space, tab and CR, and nothing else — a form feed, a
// no-break space or a U+2028 beside an object makes the line malformed,
// so those bytes must not be skipped here. A lookup table keeps the
// prefilter scans cheap even on a line that is half a million spaces,
// or an object followed by half a million spaces.
const IS_WS = new Uint8Array(256);
IS_WS[0x20] = 1; // space
IS_WS[0x09] = 1; // tab
IS_WS[0x0d] = 1; // CR

let start = 0;
while (start < buf.length) {
  const lf: number = buf.indexOf(LF, start);
  const end: number = lf === -1 ? buf.length : lf; // line is buf[start..end)

  // First non-whitespace byte must open an object.
  let first = start;
  while (first < end && IS_WS[buf[first]]) {
    first++;
  }
  if (first < end && buf[first] === OPEN_BRACE) {
    // Last non-whitespace byte must close it.
    let last = end - 1;
    while (last > first && IS_WS[buf[last]]) {
      last--;
    }
    if (buf[last] === CLOSE_BRACE) {
      let keep = false;
      try {
        const value: unknown = JSON.parse(buf.toString("utf8", start, end));
        keep = typeof value === "object" && value !== null && !Array.isArray(value);
      } catch {
        keep = false; // malformed JSON: drop the line, keep scanning
      }
      if (keep) {
        buf.copy(out, outLen, start, end);
        outLen += end - start;
        out[outLen++] = LF;
      }
    }
  }

  if (lf === -1) break;
  start = lf + 1;
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(process.env.MAKEFUN_OUTPUT_DIR || "/output", id + ".out"), out.subarray(0, outLen));

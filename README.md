# JSONL Object Filter — Node 22

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/shincanx/jsonl-object-filter-e1-v3n7p1/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/shincanx/jsonl-object-filter-e1-v3n7p1/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)

Entry for the make.fun bounty [First to pass: JSONL object filter in Node 22](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7).

`main.ts` reads the single file in the input directory (`MAKEFUN_INPUT_DIR`, falling back to `/input`), keeps exactly the lines that are one JSON object, and writes those lines' original bytes — each followed by one LF — to `<id>.out` in the output directory (`MAKEFUN_OUTPUT_DIR`, falling back to `/output`).

Lines end at LF and nowhere else, so a CR before an LF is preserved as part of its line and a last line without an LF still counts. A cheap byte prefilter (first non-whitespace byte `{`, last `}`) drops arrays, scalars, words and blank lines without parsing; surviving lines are decided by `JSON.parse`, whose grammar is exactly RFC 8259. Nothing is re-serialized, so whitespace, number forms, escapes, duplicate keys and key order survive byte for byte. An empty input still produces an (empty) output file.

Node.js 22 standard library only, no dependencies.

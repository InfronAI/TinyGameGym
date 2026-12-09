# Starling Captions

Paginate multilingual in-game captions with reproducible integer timing.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

Input has width (display columns, 1..40), lines (maximum lines per page, 1..5), and cues, each with unique id, start and end (integer milliseconds, 0 <= start <= end <= 10^9), and text (up to 1200 Unicode code points). Input cue order controls output order, even when intervals overlap.

Normalize each newline-delimited paragraph by trimming ASCII spaces and treating consecutive ASCII spaces as one word separator. Newlines force a line break. An empty paragraph emits an empty line, even at either end of a cue. A glyph is a code point followed by any subsequent combining code points U+0300..U+036F. Inputs never begin a word with a combining code point. Glyph width is 2 if its first code point is in U+4E00..U+9FFF, U+2600..U+27BF, or U+1F300..U+1FAFF, and 1 otherwise. Separating spaces have width 1.

Greedily append whole words to the current line separated by one space if they fit. If a word does not fit, finish any current line and begin a new one. If the word is too wide even on an empty line, split it into maximal width-limited glyph chunks without inserting spaces. A single glyph wider than width occupies its own line. Finish the line immediately after each chunk except the last. The last chunk can share a line with the next word if it fits.

Group wrapped lines sequentially into pages of at most lines lines. For n pages, number pages from i=0 and assign page i the window [start+floor((end-start)*i/n), start+floor((end-start)*(i+1)/n)]. Return {"pages":[{"id":cue ID,"start":integer,"end":integer,"lines":[strings]}]}.

## Example

Input

```json
{"width":8,"lines":1,"cues":[{"id":"a","start":100,"end":301,"text":"fog burns away"}]}
```

Output

```json
{"pages":[{"id":"a","start":100,"end":167,"lines":["fog"]},{"id":"a","start":167,"end":234,"lines":["burns"]},{"id":"a","start":234,"end":301,"lines":["away"]}]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

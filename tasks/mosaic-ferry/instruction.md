# Score the ferry mosaic

Validate rotations and score a growing edge-matching mosaic on a bounded deck.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

The input gives width and height (1..64) and a tiles map from tile IDs to four edge strings [north,east,south,west]. Each entry in moves has the form {"tile":id,"x":column,"y":row,"rotation":integer}. The rotation is 0,1,2,3 clockwise quarter turns. All move IDs exist in tiles. Repeated IDs may be placed at different cells.

Start with an empty board. Reject a move outside the board, in an occupied cell, or with any orthogonally adjacent placed edge that does not match its opposing edge string exactly. The first placed tile can be anywhere. Subsequent placements must be adjacent to at least one existing tile. Rejections change nothing. Empty neighbors and board boundaries impose no edge rule.

Score a successful move by the number of its matching neighbors plus 3 for each newly completed 2-by-2 occupied square, including overlapping squares. Use null for a rejected move. Output {"scores":[...],"total":sum,"board":[[tileIdOrNull,...],...]}, with rows from top to bottom. A successful first move scores zero.

## Example

Input

```json
{"width":3,"height":2,"tiles":{"A":["a","a","a","a"]},"moves":[{"tile":"A","x":0,"y":0,"rotation":0},{"tile":"A","x":1,"y":0,"rotation":0},{"tile":"A","x":0,"y":1,"rotation":0},{"tile":"A","x":1,"y":1,"rotation":0},{"tile":"A","x":2,"y":1,"rotation":0}]}
```

Output

```json
{"scores":[0,1,1,5,1],"total":8,"board":[["A","A",null],["A","A","A"]]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

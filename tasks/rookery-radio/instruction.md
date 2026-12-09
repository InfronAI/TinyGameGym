# Map the rookery radio links

Determine which rooftop radios have line of sight on a height grid with exact corner occlusion.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

The heights input is a rectangular list of lists, up to 64 by 64, with nonnegative integer obstacle heights. The queries array contains entries of the form [x0,y0,z0,x1,y1,z1] with distinct endpoint cells in bounds. The straight signal runs from cell center (x0+0.5,y0+0.5) at height z0 to (x1+0.5,y1+0.5) at height z1. z0, z1, and heights are nonnegative integers at most 1000. The two endpoint cells never block.

Every other cell whose closed square touches the horizontal segment can block, even if it touches at just one corner. Over the segment interval inside a cell, take the minimum signal height, including both ends. The cell blocks when its height is at least that minimum. Use exact comparisons at boundary ties.

Output {"clear":[...]} with one boolean per query in input order. An empty query list returns an empty array.

## Example

Input

```json
{"heights":[[0,4],[0,0]],"queries":[[0,0,4,1,1,4],[0,0,5,1,1,5]]}
```

Output

```json
{"clear":[false,true]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

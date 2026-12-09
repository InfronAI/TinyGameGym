# Ink Atlas

Lay out padded sprite rectangles with reproducible placement coordinates.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

Input has width and height (1..48), padding (0..3), and up to 40 sprites with unique lowercase ASCII id, w and h (1..48), and boolean rotate. Pack in descending unpadded area, breaking ties by ascending id.

For each sprite, scan candidate padded top-left corners with y increasing first (outer loop) and x increasing within each row. At each position try original orientation before a 90-degree rotation when rotate is true. A placement fits when its complete rectangle with padding on all four sides is in the atlas and shares no occupied cells. Use the first fitting placement. Failure leaves the atlas unchanged and processing continues.

Return {"placed":[{"id":ID,"x":integer,"y":integer,"w":integer,"h":integer,"rotated":boolean}],"omitted":[ID]}. Coordinates refer to the unpadded rectangle and w/h are dimensions after rotation. Each array follows packing order among its entries.

## Example

Input

```json
{"width":4,"height":3,"padding":0,"sprites":[{"id":"petal","w":2,"h":4,"rotate":true}]}
```

Output

```json
{"placed":[{"id":"petal","x":0,"y":0,"w":4,"h":2,"rotated":true}],"omitted":[]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

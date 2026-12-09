# Simulate the ember orchard

Advance a turn-based orchard with wind-biased fire and irrigation that acts before ignition.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

The input grid is a rectangular array of strings up to 48 by 48 using T for tree, F for flame, A for ash, W for water, and . for empty. turns is an array of up to 100 objects with wind (N,E,S,W or null) and water (an array of in-bounds [x,y] sprinkler targets). x is the column and y is the row.

At the start of each turn, turn all sprinkler targets containing T, F, or . into W. Then update all cells simultaneously from that board. F becomes A. T ignites if its four orthogonal neighbors include at least two F, or if its upwind neighbor is F. Wind describes where fire travels, so E makes the west neighbor upwind. With null wind, only the two-flame rule applies. W becomes . after the turn, while A and . stay as they were.

Output {"grid":rows,"ignitions":[...]} with one ignition count per turn. Tree positions ignited in a turn only spread in a later turn. A sprinkler target repeated in one turn has the same effect as one application.

## Example

Input

```json
{"grid":["FTTT"],"turns":[{"wind":"E","water":[]},{"wind":"E","water":[]}]}
```

Output

```json
{"grid":["AAFT"],"ignitions":[1,1]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

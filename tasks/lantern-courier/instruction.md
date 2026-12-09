# Route the lantern courier

Find a fuel-feasible delivery path on a weighted hex map where the courier must keep its lantern lit.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

The input gives up to 2000 traversable axial hexes in tiles, a list of unique [q,r,cost] entries. Treat absent tiles as walls. Both start and goal are [q,r] coordinates on the map. fuel is an integer from 0 to 500. Costs are 1 to 20.

The courier starts at start without paying for it. Each move pays the cost of the entered tile. Directions 0 through 5 have [dq,dr] offsets [1,0], [1,-1], [0,-1], [-1,0], [-1,1], and [0,1], respectively. Use only present tiles and stay within fuel.

Among feasible routes, minimize total fuel cost, then move count, then choose the lexicographically smallest direction-number sequence. Output {"cost":total,"path":[start,...,goal]}. If start equals goal, cost is 0 and the path contains that one coordinate. If no route is feasible, output {"cost":null,"path":[]}.

## Example

Input

```json
{"tiles":[[0,0,1],[1,0,8],[2,0,1],[0,1,1],[1,1,1]],"start":[0,0],"goal":[2,0],"fuel":5}
```

Output

```json
{"cost":3,"path":[[0,0],[0,1],[1,1],[2,0]]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

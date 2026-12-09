# Snowline Seeds

Generate a seeded snowfield with a guaranteed route and reproducible terrain.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

Input has width and height (1..64), seed (0..4294967295), and percentages rock and cache (both nonnegative integers with sum <= 100). Coordinates are [x,y], with origin at upper left.

Use a 32-bit unsigned generator. Every draw first updates state = (1664525*state + 1013904223) modulo 2^32 and returns the updated state. Start state is the supplied seed.

Carve a route from [0,0] to [width-1,height-1]. At positions where both a right move and a down move are possible, draw once and move right if ((draw >> 16) modulo 2) is zero, otherwise move down. The shift is unsigned. If exactly one direction is possible, take it without drawing. Include both endpoints in the route. Then visit every cell outside the route in row-major order, using one fresh draw modulo 100 per cell. Roll < rock places "#", roll < rock+cache places "c", and every other roll places ".". Route cells are "o" except start "S" and exit "E". A grid of one cell uses "X".

Return {"grid":[strings],"route":[[x,y],...]}. No random draws occur for route cells during the terrain pass.

## Example

Input

```json
{"seed":9,"width":4,"height":3,"rock":30,"cache":20}
```

Output

```json
{"grid":["S.##","oc.#","oooE"],"route":[[0,0],[0,1],[0,2],[1,2],[2,2],[3,2]]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

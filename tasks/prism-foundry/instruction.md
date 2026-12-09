# Trace the prism foundry

Simulate colored light through mirrors, splitters and filters on a workshop grid.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

The input grid is a rectangular list of strings with each dimension between 1 and 64. Coordinates are zero-based [x,y], with y increasing downward. sources is a list of [x,y,direction,color]. Directions N,E,S,W are numbered 0,1,2,3 and color is a bitmask 1..7 (red 1, green 2, blue 4). A source enters its own cell first.

On entry, record that color at the cell (bitwise OR with earlier colors), except for walls (#), which absorb without recording. A state is (x,y,direction,color) on entry. Stop rays leaving the grid and process each exact state at most once.
- . and @ pass straight. @ is a sensor.
- A slash reflects according to [1,0,3,2]. A backslash reflects according to [3,2,1,0]. In each array, the incoming direction is the index and the outgoing direction is the value.
- + sends this color both straight and 90 degrees clockwise.
- r, g, b pass only their matching bit via bitwise AND. After a filter, stop if the result is zero.

Output {"lit":N,"sensors":[[x,y,color],...]}. lit counts distinct recorded cells. Include every @, even unlit (color 0), in row-major order.

## Example

Input

```json
{"grid":[".+@","...","..@"],"sources":[[0,0,1,3]]}
```

Output

```json
{"lit":5,"sensors":[[2,0,3],[2,2,0]]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

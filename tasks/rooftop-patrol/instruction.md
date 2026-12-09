# Rooftop Patrol

Choose deterministic patrol steps for guards sharing crowded rooftops.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

Input has grid (a rectangular array of strings up to 40 by 40), guards (up to 40 entries), turns (0..100), and penalty (0..20). Grid characters are "#" for walls, digits "0".."9" for open cells of that value, and "." for open cells of value 0. Each guard has a unique lowercase ASCII id, a distinct open integer x/y position with origin upper left, integer capacity in 1..20, and energy in 0..capacity.

Count visits globally across guards. At initialization count all starting positions once. In every turn process guards by ascending id. An energized guard with any unoccupied open 4-neighbor cell must move to one maximizing digit value minus penalty times that cell's visit count (possibly negative). Break ties by smaller y then x. Spend one energy and count one visit when moving. A guard without energy or any valid destination stays and recovers one energy up to capacity without counting a visit. Update occupancy immediately so later guards can use vacated cells.

Return {"turns":[[{"id":ID,"x":integer,"y":integer,"energy":integer},...],...],"visits":[[integer,...],...]}. One guard snapshot per turn appears in processing order. visits is a full row-major grid of final counts including walls (always zero).

## Example

Input

```json
{"grid":["131","212"],"guards":[{"id":"ivy","x":1,"y":1,"energy":3,"capacity":3}],"turns":6,"penalty":2}
```

Output

```json
{"turns":[[{"id":"ivy","x":1,"y":0,"energy":2}],[{"id":"ivy","x":0,"y":0,"energy":1}],[{"id":"ivy","x":0,"y":1,"energy":0}],[{"id":"ivy","x":0,"y":1,"energy":1}],[{"id":"ivy","x":0,"y":0,"energy":0}],[{"id":"ivy","x":0,"y":0,"energy":1}]],"visits":[[2,1,0],[1,1,0]]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

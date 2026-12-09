# Dispatch the tidegate ferry

Schedule priority vehicles through a single ramp with recurring tide windows and strict finish times.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

The input gives period (1..200), open (1..period), horizon (0..5000), and up to 200 vehicles. Each vehicle has a unique id (ASCII string), arrival (0..5000), priority (signed 32-bit integer, higher first), and load (1..200 seconds). Use integer seconds.

For time t, the ramp is open if t modulo period is less than open. A vehicle that starts at t occupies [t,t+load). It is eligible only when that entire interval fits into the current opening and finishes at or before horizon. It must already have arrived. When idle, consider only eligible vehicles and dispatch at the earliest eligible second. Pick highest priority, then earliest arrival, then lexicographically smallest id. Jobs that finish at time t release the ramp before dispatch at t, and vehicles arriving at t can participate in that dispatch.

Output {"departures":[[id,start,end],...],"waiting":[id,...]}. Give departures in execution order. Include every vehicle still waiting at the horizon or arriving after the horizon in ascending id order.

## Example

Input

```json
{"period":10,"open":5,"horizon":22,"vehicles":[{"id":"late","arrival":4,"priority":8,"load":3},{"id":"small","arrival":4,"priority":0,"load":1}]}
```

Output

```json
{"departures":[["small",4,5],["late",10,13]],"waiting":[]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

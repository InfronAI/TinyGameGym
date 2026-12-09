# Comet Track

Step a magnet-driven comet through a track with swept reflections.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

Input has walls, a strictly increasing list of 2..20 integer coordinates (range -1000..1000), initial integer position between the end walls (inclusive), initial velocity (-1000..1000), and commands (up to 128 signed integer accelerations in [-1000,1000]). Coordinates and displacements are in fixed-point units. The comet is a point.

At every tick add the command to velocity. If velocity is zero, report this tick unchanged with no hits. Otherwise, traverse abs(velocity) units in its sign direction. Every wall is solid. If starting on an outermost wall with velocity pointed out of the track, reflect immediately and count the wall as a hit with no motion consumed. A tick starting on any other wall departs in its current direction without counting that wall. Upon reaching the next wall, including exactly at the end of the tick, record its coordinate and flip the velocity. Continue with any remaining distance. Each hit flips the original velocity magnitude for that tick. Internal walls can be left on either side when already at their coordinate at tick start.

Return {"ticks":[{"position":integer,"velocity":integer,"hits":[coordinates in encounter order]}]}, in command order. Test inputs limit total wall hits (including repeated hits) to 10000.

## Example

Input

```json
{"position":2,"velocity":25,"commands":[0,0],"walls":[0,10]}
```

Output

```json
{"ticks":[{"position":7,"velocity":25,"hits":[10,0]},{"position":8,"velocity":-25,"hits":[10,0,10]}]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

# River Loom

Route integer water pulses through a capacity-limited irrigation network.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

Input has nodes (up to 40 unique lowercase ASCII IDs), edges (directed acyclic graph, one edge per ordered pair, containing from, to, capacity), and pulses (up to 50 maps from node ID to nonnegative injected integer units). Capacities and injections are at most 10^9. A node with no outgoing edges is a basin. A node with outgoing edges all at capacity zero is still a junction.

Simulate each pulse independently. Initialize incoming water from that pulse's injections. Resolve junctions only after all parents finish, adding their delivered units before allocating. Sort a junction's outgoing edges by destination ID. In cyclic round-robin order, give one unit to each edge with remaining capacity until the junction runs out of water or every edge reaches capacity. Capacity refreshes every pulse. Units still unallocated at that junction spill. Use a bulk equivalent of the round-robin rule for large values. Basins collect their entire incoming water.

Return {"pulses":[{"basins":{node ID:units},"spill":{node ID:units},"flows":[{"from":ID,"to":ID,"units":integer}]}]}. Include only positive values in basins/spill and only edges with positive flow, sorted by from and then to (ASCII order).

## Example

Input

```json
{"nodes":["well","fig","oak"],"edges":[{"from":"well","to":"oak","capacity":4},{"from":"well","to":"fig","capacity":4}],"pulses":[{"well":5}]}
```

Output

```json
{"pulses":[{"basins":{"fig":3,"oak":2},"spill":{},"flows":[{"from":"well","to":"fig","units":3},{"from":"well","to":"oak","units":2}]}]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

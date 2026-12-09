# River Loom

Route integer water pulses through a capacity-limited irrigation network.

Implement `/app/game.py` using the installed python3 and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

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

From `/app`, run `python3 game.py < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

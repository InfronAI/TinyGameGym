# Archive Dive

Replay dialogue choices and inventory-gated encounters with an auditable trace.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

Input has start, scenes (map from scene ID to a list of its options), and choices (up to 200 choice keys to attempt). Inventory starts empty. Each option has key, to (destination scene ID), needs, take, give (arrays of item IDs, repeats allowed), and once (boolean). Option keys are unique within a scene. Scene and item IDs are lowercase ASCII.

Process choices in given order. If no option at the current scene matches the key, record "unknown". Otherwise, if its once flag is true and the option at that scene already succeeded, record "used". Then check inventory against needs and take as two independent multisets, with duplicates in each requiring multiple units. If either check fails, record "missing". On success, remove take, add give, record "ok", and move to to. Only success changes inventory, location, or whether a once option is used.

Return {"scene":ID,"inventory":{itemID:positive count},"history":[{"choice":key,"status":string,"scene":sceneID}]}. In history, scene gives the current scene after the attempt, even on rejection. Omit inventory items with zero count.

## Example

Input

```json
{"start":"dock","scenes":{"dock":[{"key":"dig","to":"dock","needs":[],"take":[],"give":["wax","wax"],"once":true},{"key":"enter","to":"vault","needs":["wax"],"take":[],"give":[],"once":false},{"key":"trade","to":"dock","needs":[],"take":["wax","wax"],"give":["map"],"once":false}],"vault":[{"key":"seal","to":"dock","needs":["wax","wax"],"take":["wax"],"give":["map"],"once":false},{"key":"back","to":"dock","needs":[],"take":[],"give":[],"once":false},{"key":"open","to":"loft","needs":["map"],"take":[],"give":[],"once":false},{"key":"dig","to":"vault","needs":[],"take":[],"give":["thread"],"once":true}],"loft":[{"key":"open","to":"dock","needs":[],"take":["map"],"give":[],"once":false},{"key":"exit","to":"dock","needs":[],"take":[],"give":[],"once":false}]},"choices":["enter","dig","enter","seal","enter","open","open","enter"]}
```

Output

```json
{"scene":"vault","inventory":{"wax":1},"history":[{"choice":"enter","status":"missing","scene":"dock"},{"choice":"dig","status":"ok","scene":"dock"},{"choice":"enter","status":"ok","scene":"vault"},{"choice":"seal","status":"ok","scene":"dock"},{"choice":"enter","status":"ok","scene":"vault"},{"choice":"open","status":"ok","scene":"loft"},{"choice":"open","status":"ok","scene":"dock"},{"choice":"enter","status":"ok","scene":"vault"}]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

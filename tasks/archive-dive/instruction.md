# Archive Dive

Replay dialogue choices and inventory-gated encounters with an auditable trace.

Implement `/app/game.mjs` using the installed node and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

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

From `/app`, run `node game.mjs < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

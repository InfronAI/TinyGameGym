# Windmill Workshop

Resolve batch recipes and deliver orders with atomic inventory updates.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

Input has stock (map from item ID to count), recipes (up to 16 entries, map from the produced item to {"yield":positive integer,"ingredients":{item ID:positive integer per batch}}), and orders (up to 50 requests, each {"item":ID,"count":positive integer}). Ingredient relationships between recipe outputs are acyclic. Items without a recipe can only come from stock. All IDs are lowercase ASCII and all numbers encountered fit in a signed 32-bit integer.

For each order, satisfy demand from stock first. For any shortfall, run the minimum number of batches for the missing amount, recursively obtaining the combined ingredient quantity for all those batches. Obtain ingredient types in ASCII ID order and subtract them as they are obtained. Add any unused batch output to stock. Deliver the requested items out of the stock. If any demand cannot be fulfilled, fail that whole order and roll back inventory, batch counts, and all other effects. Continue running later orders.

Return {"stock":{item ID:positive count},"orders":[{"ok":boolean,"batches":{item ID:positive count}}]}. Omit zero quantities. Each batches object counts each recipe's batches for that successful order alone and is empty on failure.

## Example

Input

```json
{"stock":{"ore":5,"wood":6},"recipes":{"axle":{"yield":2,"ingredients":{"ore":3}},"wheel":{"yield":1,"ingredients":{"axle":2,"wood":1}},"cart":{"yield":1,"ingredients":{"wheel":2,"wood":2}},"stool":{"yield":2,"ingredients":{"wood":1}}},"orders":[{"item":"axle","count":1},{"item":"axle","count":1},{"item":"stool","count":1}]}
```

Output

```json
{"stock":{"ore":2,"wood":5,"stool":1},"orders":[{"ok":true,"batches":{"axle":1}},{"ok":true,"batches":{}},{"ok":true,"batches":{"stool":1}}]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

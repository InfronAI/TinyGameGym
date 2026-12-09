# Orchard Exchange

Clear a fruit market using a deterministic order book.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

Input has events, at most 1000. Each is either {"id":unique ASCII ID,"side":"buy" or "sell","price":positive integer,"quantity":positive integer} or {"cancel":ID}. Placement IDs are globally unique. Cancel removes a resting order if present and otherwise does nothing.

An incoming buy crosses any ask priced at or below its limit, lowest ask first. An incoming sell crosses any bid priced at or above its limit, highest bid first. At the same price, match the earliest placed resting order first. Execute the minimum of their remaining quantities at the resting order's price. A partial fill preserves the resting order's priority. Continue until the incoming order is filled or no more orders cross. Store any remaining incoming quantity in the book.

Return {"fills":[{"maker":ID,"taker":ID,"price":integer,"quantity":integer}],"bids":[{"id":ID,"price":integer,"quantity":integer}],"asks":[same shape]}. Fill order is event order then match order. Sort both remaining sides by the same matching priority, with highest bids and lowest asks first.

## Example

Input

```json
{"events":[{"id":"a","side":"sell","price":3,"quantity":4},{"id":"b","side":"buy","price":5,"quantity":5}]}
```

Output

```json
{"fills":[{"maker":"a","taker":"b","price":3,"quantity":4}],"bids":[{"id":"b","price":5,"quantity":1}],"asks":[]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

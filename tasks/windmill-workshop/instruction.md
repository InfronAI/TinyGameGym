# Windmill Workshop

Resolve batch recipes and deliver orders with atomic inventory updates.

Implement `/app/game.py` using the installed python3 and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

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

From `/app`, run `python3 game.py < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

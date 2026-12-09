# Orchard Exchange

Clear a fruit market using a deterministic order book.

Implement `/app/game.py` using the installed python3 and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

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

From `/app`, run `python3 game.py < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

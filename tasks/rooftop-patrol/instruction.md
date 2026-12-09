# Rooftop Patrol

Choose deterministic patrol steps for guards sharing crowded rooftops.

Implement `/app/game.mjs` using the installed node and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

Input has grid (a rectangular array of strings up to 40 by 40), guards (up to 40 entries), turns (0..100), and penalty (0..20). Grid characters are "#" for walls, digits "0".."9" for open cells of that value, and "." for open cells of value 0. Each guard has a unique lowercase ASCII id, a distinct open integer x/y position with origin upper left, integer capacity in 1..20, and energy in 0..capacity.

Count visits globally across guards. At initialization count all starting positions once. In every turn process guards by ascending id. An energized guard with any unoccupied open 4-neighbor cell must move to one maximizing digit value minus penalty times that cell's visit count (possibly negative). Break ties by smaller y then x. Spend one energy and count one visit when moving. A guard without energy or any valid destination stays and recovers one energy up to capacity without counting a visit. Update occupancy immediately so later guards can use vacated cells.

Return {"turns":[[{"id":ID,"x":integer,"y":integer,"energy":integer},...],...],"visits":[[integer,...],...]}. One guard snapshot per turn appears in processing order. visits is a full row-major grid of final counts including walls (always zero).

## Example

Input

```json
{"grid":["131","212"],"guards":[{"id":"ivy","x":1,"y":1,"energy":3,"capacity":3}],"turns":6,"penalty":2}
```

Output

```json
{"turns":[[{"id":"ivy","x":1,"y":0,"energy":2}],[{"id":"ivy","x":0,"y":0,"energy":1}],[{"id":"ivy","x":0,"y":1,"energy":0}],[{"id":"ivy","x":0,"y":1,"energy":1}],[{"id":"ivy","x":0,"y":0,"energy":0}],[{"id":"ivy","x":0,"y":0,"energy":1}]],"visits":[[2,1,0],[1,1,0]]}
```

From `/app`, run `node game.mjs < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

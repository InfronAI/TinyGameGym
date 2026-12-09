# Simulate the ember orchard

Advance a turn-based orchard with wind-biased fire and irrigation that acts before ignition.

Implement `/app/game.mjs` using the installed node and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

The input grid is a rectangular array of strings up to 48 by 48 using T for tree, F for flame, A for ash, W for water, and . for empty. turns is an array of up to 100 objects with wind (N,E,S,W or null) and water (an array of in-bounds [x,y] sprinkler targets). x is the column and y is the row.

At the start of each turn, turn all sprinkler targets containing T, F, or . into W. Then update all cells simultaneously from that board. F becomes A. T ignites if its four orthogonal neighbors include at least two F, or if its upwind neighbor is F. Wind describes where fire travels, so E makes the west neighbor upwind. With null wind, only the two-flame rule applies. W becomes . after the turn, while A and . stay as they were.

Output {"grid":rows,"ignitions":[...]} with one ignition count per turn. Tree positions ignited in a turn only spread in a later turn. A sprinkler target repeated in one turn has the same effect as one application.

## Example

Input

```json
{"grid":["FTTT"],"turns":[{"wind":"E","water":[]},{"wind":"E","water":[]}]}
```

Output

```json
{"grid":["AAFT"],"ignitions":[1,1]}
```

From `/app`, run `node game.mjs < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

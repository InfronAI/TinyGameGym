# Route the lantern courier

Find a fuel-feasible delivery path on a weighted hex map where the courier must keep its lantern lit.

Implement `/app/game.py` using the installed python3 and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

The input gives up to 2000 traversable axial hexes in tiles, a list of unique [q,r,cost] entries. Treat absent tiles as walls. Both start and goal are [q,r] coordinates on the map. fuel is an integer from 0 to 500. Costs are 1 to 20.

The courier starts at start without paying for it. Each move pays the cost of the entered tile. Directions 0 through 5 have [dq,dr] offsets [1,0], [1,-1], [0,-1], [-1,0], [-1,1], and [0,1], respectively. Use only present tiles and stay within fuel.

Among feasible routes, minimize total fuel cost, then move count, then choose the lexicographically smallest direction-number sequence. Output {"cost":total,"path":[start,...,goal]}. If start equals goal, cost is 0 and the path contains that one coordinate. If no route is feasible, output {"cost":null,"path":[]}.

## Example

Input

```json
{"tiles":[[0,0,1],[1,0,8],[2,0,1],[0,1,1],[1,1,1]],"start":[0,0],"goal":[2,0],"fuel":5}
```

Output

```json
{"cost":3,"path":[[0,0],[0,1],[1,1],[2,0]]}
```

From `/app`, run `python3 game.py < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

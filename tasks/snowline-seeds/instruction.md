# Snowline Seeds

Generate a seeded snowfield with a guaranteed route and reproducible terrain.

Implement `/app/game.mjs` using the installed node and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

Input has width and height (1..64), seed (0..4294967295), and percentages rock and cache (both nonnegative integers with sum <= 100). Coordinates are [x,y], with origin at upper left.

Use a 32-bit unsigned generator. Every draw first updates state = (1664525*state + 1013904223) modulo 2^32 and returns the updated state. Start state is the supplied seed.

Carve a route from [0,0] to [width-1,height-1]. At positions where both a right move and a down move are possible, draw once and move right if ((draw >> 16) modulo 2) is zero, otherwise move down. The shift is unsigned. If exactly one direction is possible, take it without drawing. Include both endpoints in the route. Then visit every cell outside the route in row-major order, using one fresh draw modulo 100 per cell. Roll < rock places "#", roll < rock+cache places "c", and every other roll places ".". Route cells are "o" except start "S" and exit "E". A grid of one cell uses "X".

Return {"grid":[strings],"route":[[x,y],...]}. No random draws occur for route cells during the terrain pass.

## Example

Input

```json
{"seed":9,"width":4,"height":3,"rock":30,"cache":20}
```

Output

```json
{"grid":["S.##","oc.#","oooE"],"route":[[0,0],[0,1],[0,2],[1,2],[2,2],[3,2]]}
```

From `/app`, run `node game.mjs < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

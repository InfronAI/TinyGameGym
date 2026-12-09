# Trace the prism foundry

Simulate colored light through mirrors, splitters and filters on a workshop grid.

Implement `/app/game.mjs` using the installed node and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

The input grid is a rectangular list of strings with each dimension between 1 and 64. Coordinates are zero-based [x,y], with y increasing downward. sources is a list of [x,y,direction,color]. Directions N,E,S,W are numbered 0,1,2,3 and color is a bitmask 1..7 (red 1, green 2, blue 4). A source enters its own cell first.

On entry, record that color at the cell (bitwise OR with earlier colors), except for walls (#), which absorb without recording. A state is (x,y,direction,color) on entry. Stop rays leaving the grid and process each exact state at most once.
- . and @ pass straight. @ is a sensor.
- A slash reflects according to [1,0,3,2]. A backslash reflects according to [3,2,1,0]. In each array, the incoming direction is the index and the outgoing direction is the value.
- + sends this color both straight and 90 degrees clockwise.
- r, g, b pass only their matching bit via bitwise AND. After a filter, stop if the result is zero.

Output {"lit":N,"sensors":[[x,y,color],...]}. lit counts distinct recorded cells. Include every @, even unlit (color 0), in row-major order.

## Example

Input

```json
{"grid":[".+@","...","..@"],"sources":[[0,0,1,3]]}
```

Output

```json
{"lit":5,"sensors":[[2,0,3],[2,2,0]]}
```

From `/app`, run `node game.mjs < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

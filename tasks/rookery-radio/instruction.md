# Map the rookery radio links

Determine which rooftop radios have line of sight on a height grid with exact corner occlusion.

Implement `/app/game.py` using the installed python3 and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

The heights input is a rectangular list of lists, up to 64 by 64, with nonnegative integer obstacle heights. The queries array contains entries of the form [x0,y0,z0,x1,y1,z1] with distinct endpoint cells in bounds. The straight signal runs from cell center (x0+0.5,y0+0.5) at height z0 to (x1+0.5,y1+0.5) at height z1. z0, z1, and heights are nonnegative integers at most 1000. The two endpoint cells never block.

Every other cell whose closed square touches the horizontal segment can block, even if it touches at just one corner. Over the segment interval inside a cell, take the minimum signal height, including both ends. The cell blocks when its height is at least that minimum. Use exact comparisons at boundary ties.

Output {"clear":[...]} with one boolean per query in input order. An empty query list returns an empty array.

## Example

Input

```json
{"heights":[[0,4],[0,0]],"queries":[[0,0,4,1,1,4],[0,0,5,1,1,5]]}
```

Output

```json
{"clear":[false,true]}
```

From `/app`, run `python3 game.py < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

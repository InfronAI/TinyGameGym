# Score the ferry mosaic

Validate rotations and score a growing edge-matching mosaic on a bounded deck.

Implement `/app/game.py` using the installed python3 and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

The input gives width and height (1..64) and a tiles map from tile IDs to four edge strings [north,east,south,west]. Each entry in moves has the form {"tile":id,"x":column,"y":row,"rotation":integer}. The rotation is 0,1,2,3 clockwise quarter turns. All move IDs exist in tiles. Repeated IDs may be placed at different cells.

Start with an empty board. Reject a move outside the board, in an occupied cell, or with any orthogonally adjacent placed edge that does not match its opposing edge string exactly. The first placed tile can be anywhere. Subsequent placements must be adjacent to at least one existing tile. Rejections change nothing. Empty neighbors and board boundaries impose no edge rule.

Score a successful move by the number of its matching neighbors plus 3 for each newly completed 2-by-2 occupied square, including overlapping squares. Use null for a rejected move. Output {"scores":[...],"total":sum,"board":[[tileIdOrNull,...],...]}, with rows from top to bottom. A successful first move scores zero.

## Example

Input

```json
{"width":3,"height":2,"tiles":{"A":["a","a","a","a"]},"moves":[{"tile":"A","x":0,"y":0,"rotation":0},{"tile":"A","x":1,"y":0,"rotation":0},{"tile":"A","x":0,"y":1,"rotation":0},{"tile":"A","x":1,"y":1,"rotation":0},{"tile":"A","x":2,"y":1,"rotation":0}]}
```

Output

```json
{"scores":[0,1,1,5,1],"total":8,"board":[["A","A",null],["A","A","A"]]}
```

From `/app`, run `python3 game.py < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

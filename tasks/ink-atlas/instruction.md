# Ink Atlas

Lay out padded sprite rectangles with reproducible placement coordinates.

Implement `/app/game.py` using the installed python3 and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

Input has width and height (1..48), padding (0..3), and up to 40 sprites with unique lowercase ASCII id, w and h (1..48), and boolean rotate. Pack in descending unpadded area, breaking ties by ascending id.

For each sprite, scan candidate padded top-left corners with y increasing first (outer loop) and x increasing within each row. At each position try original orientation before a 90-degree rotation when rotate is true. A placement fits when its complete rectangle with padding on all four sides is in the atlas and shares no occupied cells. Use the first fitting placement. Failure leaves the atlas unchanged and processing continues.

Return {"placed":[{"id":ID,"x":integer,"y":integer,"w":integer,"h":integer,"rotated":boolean}],"omitted":[ID]}. Coordinates refer to the unpadded rectangle and w/h are dimensions after rotation. Each array follows packing order among its entries.

## Example

Input

```json
{"width":4,"height":3,"padding":0,"sprites":[{"id":"petal","w":2,"h":4,"rotate":true}]}
```

Output

```json
{"placed":[{"id":"petal","x":0,"y":0,"w":4,"h":2,"rotated":true}],"omitted":[]}
```

From `/app`, run `python3 game.py < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

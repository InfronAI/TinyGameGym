# Judge the moth clock rhythm chart

Match timed key presses to lane notes with deterministic offsets, missed notes and combo scoring.

Implement `/app/game.mjs` using the installed node and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

The input gives notes and presses, each a list of at most 2000 [timeMs,lane] pairs with times in 0..10^9 milliseconds and lane in 0..7. The original arrays determine the zero-based indexes even when the timestamps are out of order. Add offset, an integer in [-10^9,10^9] milliseconds, to every press time before judging.

Sort presses by adjusted time then press index. Before each press, every unmatched note more than 90 ms earlier than that press is missed. Reset combo if at least one note expires. The current press may match an unmatched note in the same lane within +/-90 ms, inclusive. Pick the smallest absolute timing error, then earlier note time, then smaller note index. A press without a match resets combo and is a stray.

Each hit increases combo by 1 and then scores base points plus 5 times (combo-1). Hits within 24 ms inclusive are perfect, worth 100 base points. Other hits are good, worth 60. After the last press, all remaining notes are missed. End-of-stream misses do not change the already recorded best combo.

Output {"hits":[[pressIndex,noteIndex,"perfect" or "good"],...],"misses":[noteIndex,...],"strays":[pressIndex,...],"score":N,"bestCombo":N}. Hits and strays follow processing order, and misses are sorted by note index.

## Example

Input

```json
{"notes":[[100,1],[100,0],[230,0],[400,1]],"presses":[[220,0],[90,0],[90,1],[480,1]],"offset":10}
```

Output

```json
{"hits":[[1,1,"perfect"],[2,0,"perfect"],[0,2,"perfect"],[3,3,"good"]],"misses":[],"strays":[],"score":390,"bestCombo":4}
```

From `/app`, run `node game.mjs < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

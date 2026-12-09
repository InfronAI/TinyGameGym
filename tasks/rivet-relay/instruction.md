# Reconcile the rivet relay replay

Repair a deterministic two-player replay as authoritative input corrections arrive out of order.

Implement `/app/game.py` using the installed python3 and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

The input gives length (2..50) and starts [a,b] at distinct track indices from 0 to length-1. inputs is an ordered list of up to 300 [a,b] command pairs for ticks 0 onward. Each command is -1, 0, or 1. The corrections list has up to 150 entries of the form [tick,player,command], with player 0 or 1 and tick in inputs.

Starting at starts, each tick proposes both movements at once, clamped to track bounds. If the two proposed positions coincide, or the players propose swapping positions, cancel both movements. Otherwise commit both. The checkpoint at tick t is the pair after that tick.

First simulate with inputs. Then apply each correction to the input history in arrival order and recompute that timeline. Count the number of checkpoints that differ from the immediately preceding timeline, regardless of which tick changed. Repeated and no-op corrections still produce a count. Output {"revisions":[counts...],"frames":[[a,b],...]}, using the final timeline. No initial-position frame is included.

## Example

Input

```json
{"length":5,"starts":[0,4],"inputs":[[1,-1],[1,-1],[0,0],[1,0]],"corrections":[[0,0,0],[2,1,-1],[0,0,1]]}
```

Output

```json
{"revisions":[4,0,2],"frames":[[1,3],[1,3],[1,2],[1,2]]}
```

From `/app`, run `python3 game.py < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

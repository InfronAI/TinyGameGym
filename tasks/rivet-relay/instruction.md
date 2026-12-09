# Reconcile the rivet relay replay

Repair a deterministic two-player replay as authoritative input corrections arrive out of order.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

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

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

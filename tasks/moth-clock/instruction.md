# Judge the moth clock rhythm chart

Match timed key presses to lane notes with deterministic offsets, missed notes and combo scoring.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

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

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

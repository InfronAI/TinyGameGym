# Echo Loom

Render sequenced chiptune cues into deterministic PCM bytes.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

Input has samples (0..4096) and voices (up to 64). Each voice has integer start (0..4096), length (0..4096), period (2..4096), gain (-32768..32767), and wave "pulse" or "triangle".

For output sample index i (starting at zero), a voice contributes only if start <= i < start+length. Define p = (i-start) modulo period. A pulse contributes gain if 2*p < period, otherwise -gain. A triangle contributes trunc(gain * (period - 4 * abs(p - floor(period/2))) / period), where trunc rounds toward zero. Sum all voice contributions before clamping the sample to the signed 16-bit range [-32768,32767].

Return {"pcm":string,"peak":integer}. pcm is standard padded Base64 of the signed 16-bit samples in little-endian byte order. It contains no WAV header. peak is the largest absolute value among clamped samples, or zero for an empty track.

## Example

Input

```json
{"samples":9,"voices":[{"start":2,"length":5,"period":4,"wave":"pulse","gain":200}]}
```

Output

```json
{"pcm":"AAAAAMgAyAA4/zj/yAAAAAAA","peak":200}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

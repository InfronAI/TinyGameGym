# Echo Loom

Render sequenced chiptune cues into deterministic PCM bytes.

Implement `/app/game.mjs` using the installed node and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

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

From `/app`, run `node game.mjs < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

# Resolve the paper-circuit duel

Implement a deterministic solo card encounter with energy, shields, charges and recycling.

Use the **60-minute agent budget** to reduce the raw size of the compiled WebAssembly program in `/app/game.s`. The starter is a working program. Submit the best self-contained LLVM WebAssembly assembly at that path. The source must be a regular, nonempty file of at most 2 MiB and may not include other files.

1. Run `wasm-check` to record the starting program size and the public checks.
2. Copy the incumbent to `/app/trial.s` and make a concrete size-reducing change.
3. Run `wasm-try /app/trial.s`. It builds the candidate and promotes it only when the public cases pass and the compiled program shrinks. Use `wasm-run /app/trial.s < /app/examples/input.json` for a single input.
4. Keep iterating while time remains. Leave the best accepted version at `/app/game.s` for Harbor to collect.

The separate verifier compiles the submitted source with WASI SDK 25.0, strips the linked module and executes it on fixed development and held-out cases. Passing every case earns the fraction of the baseline bytes saved, floored at zero. A failed build or behavior check earns zero. Preserve the behavior across the full valid input domain. Compute results from the input and keep the program independent of task or fixture files.

The module uses the WASI Preview 1 command ABI. It receives one JSON object on standard input and writes one JSON value followed by a newline. JSON integers and computed results stay within the signed safe-integer range (±(2^53 − 1)). The grader ignores object key order and preserves array order. Each request starts a fresh instance without filesystem preopens or environment variables.

## Program behavior

The input gives positive integers playerHp and enemyHp, a deck of card IDs with the first card at the front, and a cards map. Each card has a nonnegative integer cost, a positive integer amount, and an effect of pulse, guard, charge, heal, or draw. Each entry in turns gives draw (0..20), plays (a list of requested card ID strings in order), and attack (a nonnegative integer).

At the start of each turn set energy to 3 and shield to zero. The hand persists between turns. Draw the requested number of cards. When the deck empties, move the discard pile to the deck in its existing order (oldest first), then continue drawing. If both are empty, stop. No shuffle.

A play works only when the hand contains that ID and its cost fits current energy. Remove the first matching card and spend its cost. Skip failed plays.

- pulse deals amount damage plus all stored charge and resets charge to zero.
- guard adds amount to shield.
- charge adds amount to the stored charge, which persists between turns.
- heal restores amount HP up to starting playerHp.
- draw immediately draws amount more cards.

Put the resolved card in the discard after its effect so a draw cannot recycle itself during that effect.

End immediately on enemyHp reaching zero, before enemy attack. Otherwise the enemy attacks once after all plays, doing max(0,attack-shield) damage. End if playerHp reaches zero. Clamp HP at zero. Each entered turn adds one log entry listing successfully played IDs, including the last lethal play. Output {"playerHp":N,"enemyHp":N,"charge":N,"hand":[...],"deck":[...],"discard":[...],"played":[[ids...],...]}.

## Example

Input

```json
{"playerHp":8,"enemyHp":6,"cards":{"c":{"cost":1,"effect":"charge","amount":2},"p":{"cost":2,"effect":"pulse","amount":4},"g":{"cost":1,"effect":"guard","amount":3},"d":{"cost":0,"effect":"draw","amount":3},"h":{"cost":1,"effect":"heal","amount":3}},"deck":["c","p","g"],"turns":[{"draw":3,"plays":["c","p","g"],"attack":9}]}
```

Output

```json
{"playerHp":8,"enemyHp":0,"charge":0,"hand":["g"],"deck":[],"discard":["c","p"],"played":[["c","p"]]}
```

From `/app`, run `wasm-run < examples/input.json` and compare with `examples/expected.json`. Run `wasm-check` for the public regression cases.

# Resolve the paper-circuit duel

Implement a deterministic solo card encounter with energy, shields, charges and recycling.

Implement `/app/game.py` using the installed python3 and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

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

From `/app`, run `python3 game.py < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

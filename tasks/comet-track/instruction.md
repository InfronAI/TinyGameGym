# Comet Track

Step a magnet-driven comet through a track with swept reflections.

Implement `/app/game.mjs` using the installed node and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

Input has walls, a strictly increasing list of 2..20 integer coordinates (range -1000..1000), initial integer position between the end walls (inclusive), initial velocity (-1000..1000), and commands (up to 128 signed integer accelerations in [-1000,1000]). Coordinates and displacements are in fixed-point units. The comet is a point.

At every tick add the command to velocity. If velocity is zero, report this tick unchanged with no hits. Otherwise, traverse abs(velocity) units in its sign direction. Every wall is solid. If starting on an outermost wall with velocity pointed out of the track, reflect immediately and count the wall as a hit with no motion consumed. A tick starting on any other wall departs in its current direction without counting that wall. Upon reaching the next wall, including exactly at the end of the tick, record its coordinate and flip the velocity. Continue with any remaining distance. Each hit flips the original velocity magnitude for that tick. Internal walls can be left on either side when already at their coordinate at tick start.

Return {"ticks":[{"position":integer,"velocity":integer,"hits":[coordinates in encounter order]}]}, in command order. Test inputs limit total wall hits (including repeated hits) to 10000.

## Example

Input

```json
{"position":2,"velocity":25,"commands":[0,0],"walls":[0,10]}
```

Output

```json
{"ticks":[{"position":7,"velocity":25,"hits":[10,0]},{"position":8,"velocity":-25,"hits":[10,0,10]}]}
```

From `/app`, run `node game.mjs < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

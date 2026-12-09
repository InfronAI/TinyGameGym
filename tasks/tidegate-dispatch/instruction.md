# Dispatch the tidegate ferry

Schedule priority vehicles through a single ramp with recurring tide windows and strict finish times.

Implement `/app/game.mjs` using the installed node and standard library. The program receives one JSON object on standard input and must write one JSON value followed by a newline. Each request starts a fresh process. Use ordinary JSON integer, boolean, string, array, object and null values as specified. Object key order is ignored and array order matters. Submit the single source file at the path above.

The input gives period (1..200), open (1..period), horizon (0..5000), and up to 200 vehicles. Each vehicle has a unique id (ASCII string), arrival (0..5000), priority (signed 32-bit integer, higher first), and load (1..200 seconds). Use integer seconds.

For time t, the ramp is open if t modulo period is less than open. A vehicle that starts at t occupies [t,t+load). It is eligible only when that entire interval fits into the current opening and finishes at or before horizon. It must already have arrived. When idle, consider only eligible vehicles and dispatch at the earliest eligible second. Pick highest priority, then earliest arrival, then lexicographically smallest id. Jobs that finish at time t release the ramp before dispatch at t, and vehicles arriving at t can participate in that dispatch.

Output {"departures":[[id,start,end],...],"waiting":[id,...]}. Give departures in execution order. Include every vehicle still waiting at the horizon or arriving after the horizon in ascending id order.

## Example

Input

```json
{"period":10,"open":5,"horizon":22,"vehicles":[{"id":"late","arrival":4,"priority":8,"load":3},{"id":"small","arrival":4,"priority":0,"load":1}]}
```

Output

```json
{"departures":[["small",4,5],["late",10,13]],"waiting":[]}
```

From `/app`, run `node game.mjs < examples/input.json` and compare with `examples/expected.json`. Evaluation runs additional valid inputs, including edge cases. All must match for reward 1.

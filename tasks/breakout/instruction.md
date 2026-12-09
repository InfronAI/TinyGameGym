# Shrink the Breakout cartridge

Use the 60-minute agent budget for continuous optimization of the LLVM WebAssembly assembly in `/app/game.s`. Keep the best development-validated version at that path throughout the run. Harbor collects it when execution ends, including at the time limit. The file must be a self-contained, nonempty regular assembly file of at most 1 MiB. The verifier assembles and links it with WASI SDK 25.0 after the agent phase.

1. Run `breakout-check` to record the starting cartridge size.
2. Copy the best version to `/app/trial.s`. Choose a concrete way to reduce its compiled size and work on that copy.
3. Run `breakout-try /app/trial.s`. It builds both versions and atomically replaces `/app/game.s` only if the candidate passes the public development checks and is strictly smaller. Read `promoted`, `incumbentBytes`, and `candidateBytes` in the JSON result. Use `breakout-check /app/trial.s` when you only want diagnostics.
4. Repeat from the best version while time remains. After a successful reduction, pursue another. If an approach fails or stalls, switch to a different part of the program or a smaller change. Keep notes on tried ideas to avoid repeating them.

Continue attempting optimizations until the time budget is exhausted. A passing candidate or a plateau is a checkpoint. Near the deadline, favor short experiments and leave `/app/game.s` ready to collect. Run promotions sequentially and keep unfinished edits in the scratch copy. The final verifier also runs a fixed held-out replay suite.

Preserve the reference gameplay and exact observable output. For identical inputs, the four-color palette, complete 160 × 160 framebuffer, and ordered tone calls must match at every frame. This includes serving, walls, paddle and brick collisions, brick fragments, scoring, life loss, clear and game over, restart, and the host calling `start()` again during play. Keep the WASM-4 ABI: import one 64 KiB page as `env.memory`, optionally import `env.tone`, and export only `start()` and `update()` in the release build. The cartridge may be at most 65,536 bytes and may call `tone` at most 64 times per frame. Keep assets, code, and data in the source file.

Keep the following pure functions callable in a separately linked probe build. They must leave output unchanged across repeated calls.

- `wall_velocity(x, velocity)` takes `x` from 4 through 153 and velocity −1 or +1. Reverse velocity when the next step would leave that interval.
- `brick_color(i)` takes a row-major brick index from 0 through 17. Colors 1 and 2 alternate like a checkerboard across three rows and six columns, beginning with 1.
- `spark_radius(remaining)` takes remaining frames from 0 through 6 and returns 0, 7, 6, 5, 4, 3, or 2, respectively.

The objective is to minimize the raw byte count of the complete linked release cartridge. A submission that passes both suites earns the fraction of reference bytes it saves, floored at zero. A submission that fails to build or changes behavior earns zero.

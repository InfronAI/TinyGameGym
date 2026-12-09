# TinyGameGym

TinyGameGym is a **20-task WebAssembly assembly optimization benchmark**. Each agent starts with a working LLVM WebAssembly assembly program and has **60 minutes** to make its compiled module smaller while preserving behavior. Every episode starts from the same task version and produces a score and a submitted assembly file.

Each standalone task includes a working baseline, public development cases, an independent verifier, and a reference solution.

## What it measures

- **Keep improving a working program.** The agent can test local edits, promote smaller passing candidates and continue searching until the deadline. Scoring measures how much it saves beyond the supplied working baseline.
- **Optimize against a concrete artifact.** The score comes from the raw byte length of a rebuilt, stripped WebAssembly module. The textual size of the assembly and the compressed download size do not enter the score.
- **Preserve a range of behaviors.** Breakout checks visual and audio output frame by frame. The other tasks exercise geometry, rollback, scheduling, procedural generation, audio synthesis, localization and game economies.
- **Inspect the whole evaluation.** Each task ships an Oracle solution and a separate verifier. Teams can reproduce the same tests, compare candidate sizes and inspect the failed cases.

## Tasks

| Task | Program behavior to preserve |
| --- | --- |
| [Breakout](@TASK_PREFIX@breakout/instruction.md) | WASM-4 cartridge with paddle, bricks, scoring, sound, resets and rule probes |
| [Archive Dive](@TASK_PREFIX@archive-dive/instruction.md) | Branching narrative, inventory gates and single-use choices |
| [Comet Track](@TASK_PREFIX@comet-track/instruction.md) | Fixed-point swept collisions and repeated reflections |
| [Echo Loom](@TASK_PREFIX@echo-loom/instruction.md) | Chiptune synthesis, clipping and little-endian PCM encoding |
| [Ember Orchard](@TASK_PREFIX@ember-orchard/instruction.md) | Simultaneous fire spread with wind and sprinkler effects |
| [Ink Atlas](@TASK_PREFIX@ink-atlas/instruction.md) | Deterministic packing of padded, rotatable sprites |
| [Lantern Courier](@TASK_PREFIX@lantern-courier/instruction.md) | Weighted hex-grid routes under a fuel budget |
| [Mosaic Ferry](@TASK_PREFIX@mosaic-ferry/instruction.md) | Rotatable edge-matching tiles and overlapping scoring patterns |
| [Moth Clock](@TASK_PREFIX@moth-clock/instruction.md) | Rhythm input windows, timing ties and combo scoring |
| [Orchard Exchange](@TASK_PREFIX@orchard-exchange/instruction.md) | Price-time matching, cancellations and partially filled orders |
| [Paper Circuit](@TASK_PREFIX@paper-circuit/instruction.md) | Card sequencing, energy, shields and deck recycling |
| [Prism Foundry](@TASK_PREFIX@prism-foundry/instruction.md) | Colored ray tracing with mirrors, splitters, filters and cycles |
| [River Loom](@TASK_PREFIX@river-loom/instruction.md) | Capacity-limited integer flows and deterministic spill |
| [Rivet Relay](@TASK_PREFIX@rivet-relay/instruction.md) | Deterministic rollback after late input corrections |
| [Rooftop Patrol](@TASK_PREFIX@rooftop-patrol/instruction.md) | Utility-based patrol decisions and shared occupancy |
| [Rookery Radio](@TASK_PREFIX@rookery-radio/instruction.md) | Exact line of sight and corner occlusion on a height field |
| [Snowline Seeds](@TASK_PREFIX@snowline-seeds/instruction.md) | Seeded level generation with a guaranteed route |
| [Starling Captions](@TASK_PREFIX@starling-captions/instruction.md) | Multilingual glyph wrapping and timed subtitle pagination |
| [Tidegate Dispatch](@TASK_PREFIX@tidegate-dispatch/instruction.md) | Priority scheduling inside recurring tide windows |
| [Windmill Workshop](@TASK_PREFIX@windmill-workshop/instruction.md) | Batch crafting and transactional rollback of failed orders |

## Verification and scoring

The only submission is **`/app/game.s`**. The agent can check and promote scratch candidates with `wasm-check` and `wasm-try`. Breakout uses `breakout-check` and `breakout-try`. The 60-minute budget covers agent execution. Image builds, agent installation and final verification have separate budgets.

After execution, Harbor transfers the submitted assembly to a separate verifier container. The verifier rebuilds it using WASI SDK 25.0 and compares it with fixed expectations.

| Task type | Behavior checked | Verifier report |
| --- | --- | --- |
| Breakout | Four-color palette, full 160 × 160 framebuffer and ordered tone calls per frame, plus ABI, rule probes and host reset | `verifier/breakout.json` |
| 19 WASI programs | Exact structured JSON responses for 178 cases across the suite, including regression, boundary and stress inputs | `verifier/checks.json` |

A submission that fails to build or fails any required behavior check scores **0**. A passing submission scores **`max(0, (baseline_bytes - verified_bytes) / baseline_bytes)`**. An unchanged baseline passes the behavior checks and scores 0. Breakout uses the WASM-4 cartridge ABI. The other tasks use WASI Preview 1 and fresh instances without filesystem preopens. The toolchain and base images are pinned, and the final verification phase is configured without network access.

For comparisons, report per-task rewards, baseline and verified byte sizes, the agent and model, the timeout and the number of attempts. Report the aggregate against a pinned dataset revision. Oracle results serve as checks of the environment and scorer.

## Release scope

This is an open reproducibility release. The distributed packages include `solution/` and `tests/`, including fixtures held out of the agent container. Because readers and models may have seen these files, treat scores as open-benchmark results. Fixed regression cases sample the specified behavior. They cannot establish equivalence for every valid input.

Breakout is a project implementation of the classic brick-and-paddle mechanic. The other games and simulated systems have original scenarios, rules and fixtures inspired by community techniques. [Red Blob Games](https://www.redblobgames.com/) · [WaveFunctionCollapse](https://github.com/mxgmn/WaveFunctionCollapse) · [GGPO](https://github.com/pond3r/ggpo) · [Godot audio timing](https://docs.godotengine.org/en/stable/tutorials/audio/sync_with_audio.html) · [RectangleBinPack](https://github.com/juj/RectangleBinPack)

TinyGameGym is maintained by InfronAI and distributed under the [MIT License](LICENSE).

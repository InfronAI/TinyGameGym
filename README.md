# TinyGameGym

[![CI](https://github.com/InfronAI/TinyGameGym/actions/workflows/ci.yml/badge.svg)](https://github.com/InfronAI/TinyGameGym/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

TinyGameGym contains 20 standalone Harbor WebAssembly assembly size-optimization tasks. Each task starts from a working LLVM WebAssembly assembly program; the agent has 60 minutes to keep shrinking the compiled module and saves the best version at `/app/game.s`. Every task directory can be copied and run on its own.

## Task catalog

| Task | Program behavior to preserve | WebAssembly interface |
| --- | --- | --- |
| [breakout](tasks/breakout/instruction.md) | Preserve game behavior while shrinking the cartridge as much as possible | WASM-4 |
| [lantern-courier](tasks/lantern-courier/instruction.md) | Plan hex-grid delivery routes within a fuel budget | WASI Preview 1 |
| [prism-foundry](tasks/prism-foundry/instruction.md) | Simulate mirrors, splitters and filters, and compute sensor readings | WASI Preview 1 |
| [rookery-radio](tasks/rookery-radio/instruction.md) | Decide exact radio line-of-sight occlusion on a height grid | WASI Preview 1 |
| [ember-orchard](tasks/ember-orchard/instruction.md) | Simulate orchard fire spread under wind and sprinklers | WASI Preview 1 |
| [mosaic-ferry](tasks/mosaic-ferry/instruction.md) | Validate tile rotation and matching, and score contiguous groups | WASI Preview 1 |
| [tidegate-dispatch](tasks/tidegate-dispatch/instruction.md) | Schedule ferry vehicles by priority and tide windows | WASI Preview 1 |
| [rivet-relay](tasks/rivet-relay/instruction.md) | Recompute a two-player replay from out-of-order input corrections | WASI Preview 1 |
| [moth-clock](tasks/moth-clock/instruction.md) | Match rhythm input and judge tolerance, misses and combos | WASI Preview 1 |
| [paper-circuit](tasks/paper-circuit/instruction.md) | Resolve cards, energy, shields and deck recycling | WASI Preview 1 |
| [orchard-exchange](tasks/orchard-exchange/instruction.md) | Match game-market orders by price and time priority | WASI Preview 1 |
| [echo-loom](tasks/echo-loom/instruction.md) | Mix chip-audio sequences into deterministic PCM data | WASI Preview 1 |
| [ink-atlas](tasks/ink-atlas/instruction.md) | Pack padded, rotatable sprites into a given atlas | WASI Preview 1 |
| [comet-track](tasks/comet-track/instruction.md) | Simulate continuous collisions and reflections over discrete time | WASI Preview 1 |
| [archive-dive](tasks/archive-dive/instruction.md) | Replay branching narrative with inventory gates and single-use choices | WASI Preview 1 |
| [snowline-seeds](tasks/snowline-seeds/instruction.md) | Generate a snowfield level with a guaranteed route from a fixed seed | WASI Preview 1 |
| [windmill-workshop](tasks/windmill-workshop/instruction.md) | Parse batch crafting recipes and roll back failed orders | WASI Preview 1 |
| [rooftop-patrol](tasks/rooftop-patrol/instruction.md) | Choose patrol actions from stamina, visit history and occupancy | WASI Preview 1 |
| [river-loom](tasks/river-loom/instruction.md) | Distribute water in a capacity-limited irrigation network | WASI Preview 1 |
| [starling-captions](tasks/starling-captions/instruction.md) | Wrap text by glyph width and paginate timed multilingual subtitles | WASI Preview 1 |

The 19 WASI tasks exchange JSON over standard input and output. The agent uses `wasm-check` to inspect the starting version and `wasm-try /app/trial.s` to validate and keep a smaller candidate. The final verifier rebuilds and strips the submission with WASI SDK 25.0 and runs development and held-out cases in a separate offline container. When everything passes, the reward is the fraction of baseline raw Wasm bytes saved, floored at 0.

Design draws on public community material. Grids and pathfinding follow Red Blob Games, tile constraints follow WaveFunctionCollapse. Rollback correction follows GGPO, rhythm and physics timing follow the Godot docs, and the atlas tool follows RectangleBinPack. [Red Blob Games](https://www.redblobgames.com/) · [WaveFunctionCollapse](https://github.com/mxgmn/WaveFunctionCollapse) · [GGPO](https://github.com/pond3r/ggpo) · [Godot audio timing](https://docs.godotengine.org/en/stable/tutorials/audio/sync_with_audio.html) · [Godot physics timing](https://docs.godotengine.org/en/stable/tutorials/scripting/idle_and_physics_processing.html) · [RectangleBinPack](https://github.com/juj/RectangleBinPack)

## Breakout

The agent has **60 minutes** to keep optimizing `/app/game.s`. Each round makes a change on a copy and validates it with `breakout-try /app/trial.s`. When the public checks pass and the cartridge is smaller, the command atomically replaces the current submission. Environment builds, agent installation and later verification are timed separately. When the agent finishes, Harbor collects the kept submission and rebuilds the cartridge in a separate verifier container with WASI SDK 25.0.

The public development set and a fixed held-out set compare the palette, framebuffer and ordered tones frame by frame, and check three rule probes and the host reset. When both verifications pass, `verifiedBytes` in the report gives the cartridge's raw byte size. The reward is the fraction of baseline bytes saved, floored at 0. A failed build or behavior check earns 0.

[Task instruction](tasks/breakout/instruction.md) · [Harbor configuration](tasks/breakout/task.toml)

## Running the evaluation

Run from the project root. The examples below use Harbor 0.27.0, uv and Docker.

```bash
# Check the whole dataset's environment, submission handoff and scoring with the reference solutions
uvx --from harbor==0.27.0 harbor run -p tasks -a oracle -n 4

# Evaluate the whole dataset with a credentialed agent, 5 samples per task, up to 4 in parallel
uvx --from harbor==0.27.0 harbor run -p tasks -a codex -m "$MODEL" -k 5 -n 4
```

Replace `-p tasks` with `-p tasks/<id>` to run a single task. `jobs/` is Harbor's default output directory. Each trial's `result.json` records the reward and execution status, `agent/` holds logs, and `artifacts/app/` holds the submission. For WASI tasks, `verifier/checks.json` holds the baseline and candidate byte sizes, the pass count and failing cases; for Breakout, `verifier/breakout.json` holds the candidate byte size and acceptance details. Use `-o` to choose another output directory.

## Publishing tasks

See the [release guide](release/PUBLISH.md) for the Harbor Hub and Hugging Face release layout, commands and reproduction notes.

## Browsing evaluation records

Run `npm run webui` from the project root, then open `http://127.0.0.1:8770/`. Use the `PORT` environment variable to choose another port. The Web UI reads the local `jobs/` and `tasks/` directories and offers run filtering, logs, acceptance results, submission diffs and a model leaderboard ranked by effective reward. No npm dependencies are required to start it.

While the page is visible it checks local records once a second, so run status and the leaderboard update automatically. The model leaderboard groups by task; expanding a model shows individual trials and links to them.

Breakout runs that passed acceptance can be played in the browser from the "Acceptance results" tab. The Web UI rebuilds the submission with the local Docker daemon and the `tinygamegym-breakout-verifier` image, and loads the game only after the cartridge's byte size and SHA-256 match the acceptance record. The build command for the verifier image is in the next section.

Deleting a finished run from the left-hand directory moves that run's directory to `jobs/.trash/`. To restore it, move the run directory back to its original `jobs/<job>/` and refresh the page.

## Debugging Docker from a local Mac

Start Docker Desktop or Colima, then run from the project root. The images support Linux ARM64 and AMD64.

```bash
docker context show
docker build -t tinygamegym-breakout-agent tasks/breakout/environment
docker run --rm -it tinygamegym-breakout-agent bash
# Inside the container, run breakout-check, or breakout-check /app/trial.s to check a candidate
```

If you already have a candidate assembly, you can invoke the same verifier locally. Replace `candidate.s` with the actual file name.

```bash
docker build -t tinygamegym-breakout-verifier tasks/breakout/tests
mkdir -p jobs/local-breakout
docker run --rm --network none \
  --mount "type=bind,src=$PWD/candidate.s,dst=/app/game.s,readonly" \
  --mount "type=bind,src=$PWD/jobs/local-breakout,dst=/logs/verifier" \
  tinygamegym-breakout-verifier /tests/test.sh
```

## Maintaining and adding tasks

Provide `task.toml`, `instruction.md`, `environment/Dockerfile` and `tests/test.sh` under `tasks/<id>/`. A separate verifier container also needs `tests/Dockerfile`. Declare the submission path passed to the verifier in `task.toml`. The verifier writes the score to `/logs/verifier/reward.txt`, and may record several metrics with `reward.json`. Provide an Oracle-runnable reference solution in `solution/solve.sh`. The two Dockerfiles use their own directories as build contexts. [Harbor task format](https://github.com/harbor-framework/harbor/blob/main/docs-mintlify/tasks/configuration.mdx)

The Breakout evaluation source lives in `tasks/breakout/src/` and the baseline assembly in `tasks/breakout/environment/game.s`. After editing, run the following commands with Node.js 22 or newer. Harbor uses the build files stored alongside the task.

```bash
npm ci
npm run harbor:sync
npm run harbor:sync -- --check
# Local scoring regression; WASI_SDK_PATH points to a locally installed WASI SDK 25.0
WASI_SDK_PATH=/path/to/wasi-sdk-25.0 npm test
```

The maintenance source for the 19 WASI tasks is in `tools/assembly/games/`. With a local WASI SDK 25.0, run `python3 tools/assembly/sync.py --sdk /path/to/wasi-sdk-25.0` to regenerate the starter assembly, Oracle assembly and baseline byte counts in the tasks. Add `--check` to verify the saved artifacts. The release packages keep the task files needed to run standalone.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md) first. Report security vulnerabilities privately as described in [SECURITY.md](SECURITY.md); see [CHANGELOG.md](CHANGELOG.md) for change history. Continuous integration runs `npm run harbor:sync -- --check` and `npm test`.

## License

This project is licensed under the [MIT License](LICENSE). The WASM-4 browser runtime and cartridge encoder embedded in the Web UI come from `wasm4@2.7.1` under their own license terms, see [webui/wasm4/LICENSE.txt](webui/wasm4/LICENSE.txt).

# Contributing Guide

Thanks for contributing to TinyGameGym. This project is a set of independent Harbor optimization tasks, each self-contained under `tasks/<id>/`.

## Development environment

- Node.js 22 or newer (see `.nvmrc` / `engines` in `package.json`)
- Docker (to build and debug the evaluation containers)
- [WASI SDK 25.0](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-25) for the local scoring regression

```bash
npm ci
npm test        # requires WASI SDK, see WASI_SDK_PATH below
```

`npm test` compiles the WASM-4 cartridge and runs the Breakout verifier regression. Point it at a local SDK with an environment variable:

```bash
WASI_SDK_PATH=/path/to/wasi-sdk-25.0 npm test
```

If the SDK is unpacked to `.tools/wasi-sdk-25.0-<arch>-<platform>/` (`macos` on macOS, `linux` on Linux), the tests detect it automatically and no environment variable is needed.

## Directory conventions

Provide under `tasks/<id>/`:

- `task.toml` -- Harbor task configuration (`schema_version`, `artifacts`, timeouts, etc.)
- `instruction.md` -- the task description handed to the agent
- `environment/Dockerfile` -- the agent runtime environment
- `tests/Dockerfile` + `tests/test.sh` -- the separate verifier container
- `solution/solve.sh` -- a reference solution the Oracle can run

The verifier must write its result to `/logs/verifier/reward.txt` or `/logs/verifier/reward.json` (Harbor accepts both, json takes priority).

The Breakout evaluation source lives in `tasks/breakout/src/`; after editing, sync the build artifacts:

```bash
npm run harbor:sync
npm run harbor:sync -- --check   # verify the artifacts are in sync
```

## Pre-submission checks

- `npm test` passes
- `npm run harbor:sync -- --check` passes (when `tasks/breakout/src/` changed)
- A new task's reference solution is scored full marks by its evaluator
- Keep the existing code style (see `.editorconfig`)

## Pull Request

- Branch off `main` and keep changes focused
- Explain the motivation, scope and how you verified the change in the PR description
- Do not commit generated artifacts such as `.tools/`, `jobs/` or `node_modules/`

## License

By submitting code you agree to license it under this project's [MIT License](LICENSE).

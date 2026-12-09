# 贡献指南

感谢参与 TinyGameGym。本项目是一组相互独立的 Harbor 优化任务，每个任务在 `tasks/<id>/` 下自包含。

## 开发环境

- Node.js 22 或更高版本（见 `.nvmrc` / `package.json` 的 `engines`）
- Docker（构建与调试评测容器）
- 本地评分回归需要 [WASI SDK 25.0](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-25)

```bash
npm ci
npm test        # 需要 WASI SDK，见下方 WASI_SDK_PATH
```

`npm test` 会编译 WASM-4 卡带并跑通 Breakout 验证器回归。可通过环境变量指向本机 SDK：

```bash
WASI_SDK_PATH=/path/to/wasi-sdk-25.0 npm test
```

若 SDK 解压到 `.tools/wasi-sdk-25.0-<arch>-<platform>/`（macOS 为 `macos`，Linux 为 `linux`），测试会自动识别，无需设置环境变量。

## 目录约定

在 `tasks/<id>/` 中提供：

- `task.toml` —— Harbor 任务配置（`schema_version`、`artifacts`、超时等）
- `instruction.md` —— 提交给 Agent 的任务说明
- `environment/Dockerfile` —— Agent 运行环境
- `tests/Dockerfile` + `tests/test.sh` —— 独立验证容器
- `solution/solve.sh` —— 可由 Oracle 运行的参考解

验证器需将结果写入 `/logs/verifier/reward.txt` 或 `/logs/verifier/reward.json`（两者 Harbor 均支持，json 优先）。

Breakout 的测评源码在 `tasks/breakout/src/`，修改后需同步构建产物：

```bash
npm run harbor:sync
npm run harbor:sync -- --check   # 校验已同步
```

## 提交前检查

- `npm test` 通过
- `npm run harbor:sync -- --check` 通过（若改动了 `tasks/breakout/src/`）
- 新增任务时，其参考解能被对应评测器判为满分
- 保持既有编码风格（见 `.editorconfig`）

## Pull Request

- 从 `main` 拉出特性分支，保持改动聚焦
- 在 PR 描述中说明动机、影响范围与验证方式
- 请勿提交 `.tools/`、`jobs/`、`node_modules/` 等生成产物

## 许可证

提交代码即表示同意以本项目的 [MIT 许可证](LICENSE) 授权。

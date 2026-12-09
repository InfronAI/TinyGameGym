# TinyGameGym

[![CI](https://github.com/InfronAI/TinyGameGym/actions/workflows/ci.yml/badge.svg)](https://github.com/InfronAI/TinyGameGym/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

TinyGameGym 包含 20 个独立的 Harbor 游戏与游戏工程任务。每次 trial 从该任务的固定起始环境开始，Agent 在指定时间内提交产物，Harbor 将其交给独立验证容器评分。每个任务目录都可以单独复制和运行。

## 任务目录

| 任务 | Agent 交付内容 | 运行时 |
| --- | --- | --- |
| [breakout](tasks/breakout/instruction.md) | 保持游戏行为，尽可能缩小卡带 | WebAssembly 汇编 |
| [lantern-courier](tasks/lantern-courier/instruction.md) | 在燃料预算内规划六边形地图送货路线 | Python |
| [prism-foundry](tasks/prism-foundry/instruction.md) | 模拟镜面、分光和滤色，计算传感器读数 | JavaScript |
| [rookery-radio](tasks/rookery-radio/instruction.md) | 在高度网格上精确判定无线电视线遮挡 | Python |
| [ember-orchard](tasks/ember-orchard/instruction.md) | 模拟风向与洒水影响下的果园火势 | JavaScript |
| [mosaic-ferry](tasks/mosaic-ferry/instruction.md) | 校验板块旋转和拼接，计算连片得分 | Python |
| [tidegate-dispatch](tasks/tidegate-dispatch/instruction.md) | 按优先级和潮汐窗口调度渡口车辆 | JavaScript |
| [rivet-relay](tasks/rivet-relay/instruction.md) | 按乱序输入修正重算双人回放 | Python |
| [moth-clock](tasks/moth-clock/instruction.md) | 匹配节奏输入，判定容差、失误与连击 | JavaScript |
| [paper-circuit](tasks/paper-circuit/instruction.md) | 结算卡牌、能量、护盾和牌堆循环 | Python |
| [orchard-exchange](tasks/orchard-exchange/instruction.md) | 按价格和时间优先撮合游戏市场订单 | Python |
| [echo-loom](tasks/echo-loom/instruction.md) | 将芯片音效序列混成确定性的 PCM 数据 | JavaScript |
| [ink-atlas](tasks/ink-atlas/instruction.md) | 在给定图集中排布带边距和可旋转的精灵 | Python |
| [comet-track](tasks/comet-track/instruction.md) | 模拟离散时间内的连续碰撞与反射 | JavaScript |
| [archive-dive](tasks/archive-dive/instruction.md) | 回放带物品条件和一次性选项的分支剧情 | JavaScript |
| [snowline-seeds](tasks/snowline-seeds/instruction.md) | 用固定种子生成带必达路线的雪原关卡 | JavaScript |
| [windmill-workshop](tasks/windmill-workshop/instruction.md) | 解析批量制作配方，并回滚失败订单 | Python |
| [rooftop-patrol](tasks/rooftop-patrol/instruction.md) | 根据体力、访问记录和占位选择巡逻动作 | JavaScript |
| [river-loom](tasks/river-loom/instruction.md) | 在有容量限制的灌溉网络中分配水量 | Python |
| [starling-captions](tasks/starling-captions/instruction.md) | 按字形宽度换行，为多语言字幕分页和分配时间 | Python |

19 个实现题统一使用 JSON 标准输入和输出，Agent 时限为 30 分钟，`river-loom` 为 40 分钟。全部用例通过得 1，否则得 0。每题包含一个公开示例，验收用例在独立、断网的验证容器中运行，每个用例最多执行 6 秒。题面场景、具体规则、样例和参考实现均在本项目内原创编写。

设计灵感来自社区公开资料。网格与寻路参考 Red Blob Games，板块约束参考 WaveFunctionCollapse。回放修正参考 GGPO，节奏与物理时序参考 Godot 文档，图集工具参考 RectangleBinPack。 [Red Blob Games](https://www.redblobgames.com/) · [WaveFunctionCollapse](https://github.com/mxgmn/WaveFunctionCollapse) · [GGPO](https://github.com/pond3r/ggpo) · [Godot 节奏同步](https://docs.godotengine.org/en/stable/tutorials/audio/sync_with_audio.html) · [Godot 物理时序](https://docs.godotengine.org/en/stable/tutorials/scripting/idle_and_physics_processing.html) · [RectangleBinPack](https://github.com/juj/RectangleBinPack)

## Breakout

Agent 有 **60 分钟**持续优化 `/app/game.s`。每轮在副本中尝试改动，用 `breakout-try /app/trial.s` 验证。通过公开检查且卡带更小时，命令会原子替换当前提交。环境构建、Agent 安装和事后验证单独计时。Agent 结束时，Harbor 收集已经保留的提交，在独立验证容器中用 WASI SDK 25.0 重建卡带。

公开开发集和固定留出集会逐帧比较调色板、画面和有序音效，并检查三个规则探针与宿主重置。两套验证都通过时，报告中的 `verifiedBytes` 给出卡带原始字节数。奖励为节省的字节数占基线字节数的比例，最低为 0。构建失败或行为验收失败时奖励为 0。

[任务指令](tasks/breakout/instruction.md) · [Harbor 配置](tasks/breakout/task.toml)

## 运行评测

在项目根目录运行。以下示例使用 Harbor 0.27.0、uv 和 Docker。

```bash
# 用参考解检查整个数据集的环境、提交传递和评分
uvx --from harbor==0.27.0 harbor run -p tasks -a oracle -n 4

# 用已配置凭据的 Agent 评测整个数据集，每个任务采样 5 次，最多并行 4 次
uvx --from harbor==0.27.0 harbor run -p tasks -a codex -m "$MODEL" -k 5 -n 4
```

将 `-p tasks` 换成 `-p tasks/<id>` 可单独运行某道题。`jobs/` 是 Harbor 的默认输出目录。每次 trial 的 `result.json` 记录奖励和执行状态，`agent/` 保存日志，`artifacts/app/` 保存提交。实现题的 `verifier/checks.json` 保存通过数和失败用例，Breakout 的 `verifier/breakout.json` 保存候选字节数和验收详情。用 `-o` 可指定其他输出目录。

## 浏览评测记录

在项目根目录运行 `npm run webui`，然后打开 `http://127.0.0.1:8770/`。用 `PORT` 环境变量可指定其他端口。Web UI 读取本地 `jobs/` 和 `tasks/`，提供运行筛选、日志、验收结果、提交差异，以及按有效奖励统计的模型排行。启动无需安装 npm 依赖。

页面可见时每秒检查本地记录，运行状态和榜单自动更新。模型排行按任务分组，展开模型可查看并跳转到单次实验。

通过验收的 Breakout 运行可在「验收结果」中在线试玩。Web UI 用本机 Docker 和 `tinygamegym-breakout-verifier` 镜像重建提交，并在卡带的字节数和 SHA-256 都与验收记录匹配后加载游戏。验收镜像的构建命令见下节。

在左侧目录删除已结束的运行时，该次运行的目录会移到 `jobs/.trash/`。如需恢复，将里面的运行目录移回原来的 `jobs/<job>/`，再刷新页面。

## 从 Mac 本机调试 Docker

启动 Docker Desktop 或 Colima 后，在项目根目录运行。镜像支持 Linux ARM64 和 AMD64。

```bash
docker context show
docker build -t tinygamegym-breakout-agent tasks/breakout/environment
docker run --rm -it tinygamegym-breakout-agent bash
# 在容器里运行 breakout-check，或用 breakout-check /app/trial.s 检查候选
```

如果已经有一份候选汇编，可直接在本机调用同一验证器。把 `candidate.s` 换成实际文件名。

```bash
docker build -t tinygamegym-breakout-verifier tasks/breakout/tests
mkdir -p jobs/local-breakout
docker run --rm --network none \
  --mount "type=bind,src=$PWD/candidate.s,dst=/app/game.s,readonly" \
  --mount "type=bind,src=$PWD/jobs/local-breakout,dst=/logs/verifier" \
  tinygamegym-breakout-verifier /tests/test.sh
```

## 维护和添加任务

在 `tasks/<id>/` 中提供 `task.toml`、`instruction.md`、`environment/Dockerfile` 和 `tests/test.sh`。独立验证容器还需要 `tests/Dockerfile`。在 `task.toml` 声明需要传给验证器的提交路径。验证器将分数写入 `/logs/verifier/reward.txt`，也可以用 `reward.json` 记录多项指标。用 `solution/solve.sh` 提供可由 Oracle 运行的参考解。两个 Dockerfile 分别使用各自的目录作为构建上下文。 [Harbor 任务格式](https://github.com/harbor-framework/harbor/blob/main/docs-mintlify/tasks/configuration.mdx)

Breakout 的测评源码在 `tasks/breakout/src/`，基线汇编在 `tasks/breakout/environment/game.s`。修改后用 Node.js 22 或更高版本运行以下命令。Harbor 直接使用随任务保存的构建文件。

```bash
npm ci
npm run harbor:sync
npm run harbor:sync -- --check
# 本地评分回归，WASI_SDK_PATH 指向本机安装的 WASI SDK 25.0
WASI_SDK_PATH=/path/to/wasi-sdk-25.0 npm test
```

## 贡献

欢迎参与。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 与[行为准则](CODE_OF_CONDUCT.md)。安全漏洞请按 [SECURITY.md](SECURITY.md) 私密报告，变更记录见 [CHANGELOG.md](CHANGELOG.md)。持续集成会运行 `npm run harbor:sync -- --check` 与 `npm test`。

## 许可证

本项目以 [MIT 许可证](LICENSE) 授权。Web UI 内嵌的 WASM-4 浏览器运行时与卡带编码器来自 `wasm4@2.7.1`，遵循其自身许可条款，见 [webui/wasm4/LICENSE.txt](webui/wasm4/LICENSE.txt)。

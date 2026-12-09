# TinyGameGym Release Guide

The two platforms distribute the same set of 20 Harbor tasks. Each task gives the agent 60 minutes to shrink the WebAssembly program compiled from `/app/game.s` as much as possible, with an independent container checking the original behavior.

| Platform | Upload directory | Contents |
| --- | --- | --- |
| Harbor Hub | [harbor-hub/README.md](harbor-hub/README.md) | Dataset manifest, 20 sibling Harbor tasks, dataset README and license |
| Hugging Face | [huggingface/README.md](huggingface/README.md) | Dataset card with YAML metadata, native Harbor tasks under `tasks/` and license |

Both packages ship Oracle reference solutions and scoring cases, suitable for open evaluation and reproduction. Before publishing, confirm the platform namespace, write access and target visibility. Platform readers can download the scoring cases and reference solutions, so treat published results as an open benchmark.

## Regenerating the release directories

Generate new directories from the project root with Harbor 0.27.0. The default Harbor dataset ID is `infronai/tinygamegym-bench` and the Hugging Face repository ID is `InfronAI/TinyGameGym-Bench`. If the project uses a different publishing account, pass the corresponding IDs when generating. The Harbor organization name applies to the task names in both packages.

```bash
uv run --with harbor==0.27.0 python tools/prepare_release.py --output /tmp/tinygamegym-release \
  --harbor-repo infronai/tinygamegym-bench --hf-repo InfronAI/TinyGameGym-Bench
```

The script uses Harbor's task packager to select the release files and writes a content digest of each member. Project run history, the Web UI, toolchain caches and local environment files stay outside the upload directories. It keeps each standalone task's README, environment, instructions, verifier and reference solution.

## Harbor Hub

Run from the project root. The command below creates a private version. [Harbor Hub](https://hub.harborframework.com/)

```bash
harbor auth login
harbor publish release/harbor-hub --private --tag v0.1.0 --concurrency 4
```

Check the dataset README, task count and version on the Hub. After downloading, verify scoring with `harbor run -d infronai/tinygamegym-bench -a oracle -n 4`.

## Hugging Face

Run from the project root. The dataset release directory is uploaded to the root of the dataset repository. The example below creates a private dataset. [Hugging Face CLI publishing guide](https://huggingface.co/docs/datasets/main/share)

```bash
hf auth login
hf repos create InfronAI/TinyGameGym-Bench --repo-type dataset --private
hf upload InfronAI/TinyGameGym-Bench release/huggingface . --repo-type dataset \
  --commit-message "Release TinyGameGym v0.1.0"
```

After publishing, record the Hugging Face commit SHA and the Harbor Hub content digest. A version of `datasets` with the Harbor builder can read the 20-row task catalog; a full download can be handed straight to Harbor to run. [Native Harbor dataset format](https://huggingface.co/docs/datasets/main/harbor_load)

## Local verification record

- 20 Harbor Oracle trials completed on local Docker on macOS. All 20 tasks scored positive with no run errors.
- The 19 WASI tasks in the release package cover 178 cases in total. Baselines and the Oracle all pass the behavior checks, the baseline scores 0, the shrunken Oracle scores positive, and a submission that fails to compile scores 0.
- Harbor's full-rule lint reported no findings, and the dataset manifest matches the task digests in both packages. The native Hugging Face Harbor loader reads 20 rows locally.

## Official public release

- Harbor Hub `v0.1.0`, revision 1, content digest `sha256:0ba14bae354ecca31b3a778b159253924b1f1a59f6bffe8f5e303eec2ff4c4ea`. The dataset and all 20 member tasks are public. [Harbor Hub dataset](https://hub.harborframework.com/datasets/infronai/tinygamegym-bench)
- Hugging Face `v0.1.0`, commit `b0ece6109d8d5a206974108e6fcd39aa2c9eb4c2`. The dataset is public, no access request needed. [Hugging Face dataset](https://huggingface.co/datasets/InfronAI/TinyGameGym-Bench/tree/v0.1.0)

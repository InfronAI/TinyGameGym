## Load the task catalog

This Hugging Face dataset uses the native Harbor layout. A version of Hugging Face `datasets` that includes the Harbor builder can load one catalog row per task. [Hugging Face Harbor loader](https://huggingface.co/docs/datasets/main/harbor_load)

```python
from datasets import load_dataset

catalog = load_dataset("@HF_DATASET@", split="test")
print(catalog[0]["name"], catalog[0]["description"])
```

## Download and run

The catalog exposes instructions and configuration. Download the full snapshot to build the task images and run the verifiers. Pass `--revision` with a commit SHA to reproduce a specific release.

```bash
hf download @HF_DATASET@ --repo-type dataset --local-dir ./tinygamegym
harbor run -p ./tinygamegym/tasks -a oracle -n 4
harbor run -p ./tinygamegym/tasks/breakout -a oracle
harbor run -p ./tinygamegym/tasks -a codex -m "$MODEL" -k 5 -n 4
```

Start Docker before running Harbor. The package was prepared with Harbor 0.27.0. [Hugging Face Hub CLI](https://huggingface.co/docs/huggingface_hub/en/guides/cli)

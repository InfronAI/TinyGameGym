"""Prepare the two local registry upload directories using Harbor's packager."""

import argparse
from pathlib import Path
import json
import re
import shutil
import tempfile

from harbor.models.dataset.manifest import DatasetFileRef, DatasetInfo, DatasetManifest, DatasetTaskRef
from harbor.publisher.packager import Packager

ROOT = Path(__file__).resolve().parent.parent
TEMPLATES = ROOT / "release"


def validate_task(task, files):
    required = {"task.toml", "instruction.md", "environment/Dockerfile",
                "environment/game.s", "solution/solve.sh", "tests/Dockerfile", "tests/test.sh"}
    paths = {path.relative_to(task).as_posix() for path in files}
    missing = required - paths
    if missing:
        raise ValueError(f"{task.name} is missing {', '.join(sorted(missing))}")
    for path in files:
        relative = path.relative_to(task)
        if (path.is_symlink() or any(part.startswith(".") for part in relative.parts)
                or path.suffix in {".log", ".wasm", ".zip", ".env"}):
            raise ValueError(f"unexpected release file {path}")


def task_packages(harbor_root, hf_tasks, organization, license_text):
    refs = []
    for task in sorted((ROOT / "tasks").iterdir()):
        if not (task / "task.toml").is_file():
            continue
        files = Packager.collect_files(task)
        validate_task(task, files)
        harbor_task = harbor_root / task.name
        for source in files:
            target = harbor_task / source.relative_to(task)
            target.parent.mkdir(exist_ok=True, parents=True)
            shutil.copy2(source, target)
        name = f"{organization}/{task.name}"
        config = harbor_task / "task.toml"
        source = config.read_text()
        source, replaced = re.subn(r'^name = "[^"]+"$', f'name = "{name}"', source, count=1, flags=re.MULTILINE)
        if replaced != 1:
            raise ValueError(f"cannot set package name for {task.name}")
        config.write_text(source)
        task_card = harbor_task / "README.md"
        card = task_card.read_text().rstrip() if task_card.exists() else (
            f"# {task.name}\n\nSee [instruction.md](instruction.md) for the 60-minute optimization task."
        )
        task_card.write_text(f"{card}\n\n## License\n\n{license_text}")
        digest, _ = Packager.compute_content_hash(harbor_task)
        shutil.copytree(harbor_task, hf_tasks / task.name)
        refs.append(DatasetTaskRef(name=name, digest=f"sha256:{digest}"))
    if not refs:
        raise ValueError("no tasks to package")
    return refs


def readme(task_prefix, usage_file, harbor_dataset, hf_dataset, version):
    body = (TEMPLATES / "benchmark-card.md").read_text()
    usage = (TEMPLATES / usage_file).read_text()
    body = body.replace("\n## Verification and scoring", f"\n{usage.rstrip()}\n\n## Verification and scoring", 1)
    return (
        body.replace("@TASK_PREFIX@", task_prefix)
        .replace("@HARBOR_DATASET@", harbor_dataset)
        .replace("@HF_DATASET@", hf_dataset)
        .replace("\n## What it measures", f"\nRelease {version}.\n\n## What it measures", 1)
    )


def prepare(output, harbor_dataset, hf_dataset, version):
    organization = harbor_dataset.split("/", 1)[0]
    output.mkdir(parents=True, exist_ok=True)
    for name in ("harbor-hub", "huggingface"):
        if (output / name).exists():
            raise FileExistsError(f"{output / name} already exists. Choose a fresh --output directory.")
    with tempfile.TemporaryDirectory(prefix=".stage-", dir=output) as directory:
        stage = Path(directory)
        harbor_root = stage / "harbor-hub"
        hf_root = stage / "huggingface"
        (hf_root / "tasks").mkdir(parents=True)
        license_text = (ROOT / "LICENSE").read_text()
        refs = task_packages(harbor_root, hf_root / "tasks", organization, license_text)
        for path in (harbor_root, hf_root):
            shutil.copy2(ROOT / "LICENSE", path / "LICENSE")
        harbor_card = readme("", "harbor-usage.md", harbor_dataset, hf_dataset, version)
        (harbor_root / "README.md").write_text(harbor_card)
        hf_header = """---
language:
- en
license: mit
pretty_name: TinyGameGym
size_categories:
- n<1K
tags:
- harbor
- benchmark
- agents
- webassembly
- assembly
- code-optimization
---
"""
        hf_card = readme("tasks/", "hf-usage.md", harbor_dataset, hf_dataset, version)
        (hf_root / "README.md").write_text(hf_header + "\n" + hf_card)
        files = [DatasetFileRef(path=path, digest="sha256:" + Packager.compute_file_hash(harbor_root / path))
                 for path in ("LICENSE", "README.md")]
        info = DatasetInfo(name=harbor_dataset, version=version,
                           description=f"{len(refs)} independent 60-minute WebAssembly assembly optimization tasks.",
                           authors=[{"name": "InfronAI"}],
                           keywords=["webassembly", "assembly", "games", "agents", "optimization"])
        manifest = DatasetManifest(dataset=info, tasks=refs, files=files)
        (harbor_root / "dataset.toml").write_text('schema_version = "1.0"\n\n' + manifest.to_toml())
        harbor_root.rename(output / harbor_root.name)
        hf_root.rename(output / hf_root.name)
    print(f"Prepared {len(refs)} identical task payloads for {harbor_dataset} and {hf_dataset} in {output}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=TEMPLATES)
    parser.add_argument("--harbor-repo", default="infronai/tinygamegym-bench")
    parser.add_argument("--hf-repo", default="InfronAI/TinyGameGym-Bench")
    parser.add_argument("--version", default=json.loads((ROOT / "package.json").read_text())["version"])
    args = parser.parse_args()
    if not DatasetInfo.is_valid_name_format(args.harbor_repo):
        parser.error("--harbor-repo requires a Harbor organization/dataset ID")
    if not re.fullmatch(r"[\w.-]+/[\w.-]+", args.hf_repo, re.ASCII):
        parser.error("--hf-repo requires an owner/repository ID")
    prepare(args.output.resolve(), args.harbor_repo, args.hf_repo, args.version)


if __name__ == "__main__":
    main()

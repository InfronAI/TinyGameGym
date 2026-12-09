"""Rebuild the shipped WebAssembly assembly and the standalone task runners."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
TASKS = ROOT.parent.parent / "tasks"
COMPILE_FLAGS = ("-std=c++17", "-DNDEBUG", "-fno-exceptions", "-fno-rtti", "-fno-ident")
# LLVM's textual stack checker rejects some compiler-emitted loops. The WASI VM
# validates the linked module before every behavioral check.
LINK_FLAGS = ("-Wa,--no-type-check", "-Wl,--strip-all", "-Wl,-z,stack-size=1048576")


def build(game, compiler, check):
    task = TASKS / game.stem
    source = f'#include "main.cpp"\n#include "games/{game.name}"\n'
    with tempfile.TemporaryDirectory() as directory:
        work = Path(directory)
        outputs = {}
        for level, destination in (("-O2", "environment"), ("-Oz", "solution")):
            assembly = work / "game.s"
            module = work / "game.wasm"
            subprocess.run([str(compiler), level, *COMPILE_FLAGS, "-x", "c++", "-S",
                            "-o", str(assembly), "-"], cwd=ROOT, input=source,
                           text=True, check=True, env=dict(os.environ, CPATH=""))
            subprocess.run([str(compiler), "-x", "assembler", str(assembly), *LINK_FLAGS,
                            "-o", str(module)], check=True)
            outputs[task / destination / "game.s"] = assembly.read_bytes()
            if destination == "environment":
                baseline = module.stat().st_size
            else:
                oracle = module.stat().st_size
        if oracle >= baseline:
            raise ValueError(f"{game.stem} has no improving oracle")
        outputs[task / "tests/baseline.json"] = (json.dumps({"baselineBytes": baseline}) + "\n").encode()
        runner = (ROOT / "runner.mjs").read_bytes()
        outputs[task / "environment/runner.mjs"] = runner
        outputs[task / "tests/runner.mjs"] = runner
    stale = []
    for path, content in outputs.items():
        if path.exists() and path.read_bytes() == content:
            continue
        if check:
            stale.append(str(path.relative_to(TASKS.parent)))
        else:
            path.write_bytes(content)
    print(f"{game.stem} {baseline} -> {oracle}", flush=True)
    return stale


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--sdk", default=os.environ.get("WASI_SDK_PATH"))
    args = parser.parse_args()
    if not args.sdk:
        parser.error("set WASI_SDK_PATH or pass --sdk")
    compiler = Path(args.sdk).resolve() / "bin/clang++"
    if not compiler.is_file():
        parser.error(f"compiler not found at {compiler}")
    games = sorted((ROOT / "games").glob("*.cpp"))
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(lambda game: build(game, compiler, args.check), games))
    stale = [path for paths in results for path in paths]
    if stale:
        parser.exit(1, "Out of sync: " + ", ".join(stale) + "\n")


if __name__ == "__main__":
    main()

import json
import os
from pathlib import Path
import subprocess

def grade(cases):
    path = Path(os.environ.get("APP_DIR", "/app")) / "game.py"
    limits = {"user": 65534, "group": 65534, "extra_groups": []} if os.environ.get("TINYGYM_VERIFIER_CONTAINER") == "1" else {}
    passed = 0
    failures = []
    for case in cases:
        try:
            result = subprocess.run(["python3", "-I", str(path)], cwd=path.parent,
                                    input=json.dumps(case["input"]), text=True,
                                    capture_output=True, timeout=6, **limits)
            if result.returncode != 0:
                raise ValueError("program exited unsuccessfully")
            if json.dumps(json.loads(result.stdout), sort_keys=True) != json.dumps(case["expected"], sort_keys=True):
                raise ValueError("unexpected output")
        except (ValueError, OSError, subprocess.TimeoutExpired) as error:
            failures.append({"case": case["name"], "error": str(error)[:250]})
        else:
            passed += 1
    return {"passed": passed, "total": len(cases), "failures": failures}

if __name__ == "__main__":
    logs = Path(os.environ.get("VERIFIER_LOGS", "/logs/verifier"))
    logs.mkdir(parents=True, exist_ok=True)
    if os.environ.get("TINYGYM_VERIFIER_CONTAINER") == "1":
        logs.chmod(0o700)
    cases = json.loads(Path(__file__).with_name("cases.json").read_text())
    report = grade(cases)
    (logs / "checks.json").write_text(json.dumps(report) + "\n")
    (logs / "reward.txt").write_text("1\n" if report["passed"] == report["total"] and cases else "0\n")
    print(json.dumps(report))

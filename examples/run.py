#!/usr/bin/env python3
"""Runs every example of these docs with a Rattle package and records what it printed.

    python3 examples/run.py PACKAGE            record the output in examples/output/
    python3 examples/run.py PACKAGE --check    compare with the recorded output, change nothing

PACKAGE is the Linux download (rattle-x86_64-linux.tar.xz) or the folder that it unpacks to.
The pages take their code and output from here, so a new release needs this one command.
Needs Linux on x86-64 and Python 3.11. Nothing is fetched.
"""
import argparse
import difflib
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import tomllib
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUTPUT = HERE / "output"


def unpacked(package: Path, into: Path) -> Path:
    if package.is_dir():
        return package.resolve()
    with tarfile.open(package) as archive:
        archive.extractall(into, filter="tar")
    return next(p.parent for p in into.glob("*/rattle"))


def stable(text: str) -> str:
    """What two runs of the same release share: no times, sizes or random names."""
    text = re.sub(r"\b\d+(\.\d+)?( ?)s\b", r"N\2s", text)
    text = re.sub(r"\b\d+(\.\d+)?GiB\b", "NGiB", text)
    text = re.sub(r"\b\d\d:\d\d:\d\d\b", "HH:MM:SS", text)
    return text


def run_project(project: dict, package: Path, version: str, home: Path, only_show: bool) -> dict[str, str]:
    name = project["name"]
    work = home / name
    env = {
        "PATH": f"{package}:/usr/local/bin:/usr/bin:/bin",
        "HOME": str(home),
        "CARGO_RATTLE_HOME": str(home / ".rattle"),
        "NO_COLOR": "1",
        "LANG": "C.UTF-8",
    }

    def shell(command: str, cwd: Path) -> tuple[str, int]:
        done = subprocess.run(["bash", "-c", command], cwd=cwd, env=env, text=True, timeout=1800,
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        out = done.stdout.replace(str(package), f"/home/you/.rattle/versions/{version}").replace(str(home), "/home/you")
        return out, done.returncode

    results = {}
    if project.get("new", True):
        out, code = shell(f"cargo-rattle new {name}", home)
        if code:
            sys.exit(f"{name}: `cargo-rattle new` failed:\n{out}")
        results[f"{name}/new"] = f"$ cargo-rattle new {name}\n{out}"
    else:
        work.mkdir()
    for step in project["step"]:
        for target, source in step.get("files", {}).items():
            (work / target).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(HERE / name / source, work / target)
        for target in step.get("remove", []):
            (work / target).unlink()
        out, code = shell(step["run"], work)
        key = f"{name}/{step['id']}"
        if code != step.get("exit", 0):
            sys.exit(f"{key}: exit status {code}, expected {step.get('exit', 0)}:\n{out}")
        results[key] = f"$ {step.get('show', step['run'])}\n{out}"
        print(f"ran {key} (exit {code})", flush=True)
    return results


def main() -> None:
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("package", type=Path)
    args.add_argument("--check", action="store_true")
    args.add_argument("--only", action="append", help="name of one example; may be given more than once")
    opt = args.parse_args()
    projects = tomllib.loads((HERE / "steps.toml").read_text())["project"]
    if opt.only:
        projects = [p for p in projects if p["name"] in opt.only]
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp).resolve()
        package = unpacked(opt.package, tmp / "package")
        printed = subprocess.run([package / "cargo-rattle", "--version"], text=True, capture_output=True, check=True).stdout
        version = "v" + re.search(r"cargo[ -]rattle ([\w.-]+)", printed)[1]
        results = {"version": printed}
        for project in projects:
            home = tmp / "home" / project["name"]
            home.mkdir(parents=True)
            results.update(run_project(project, package, version, home, False))
    differs = []
    for key, text in results.items():
        file = OUTPUT / f"{key}.txt"
        if opt.check:
            old = file.read_text(encoding="utf-8") if file.exists() else ""
            if stable(old) != stable(text):
                differs.append(key)
                sys.stdout.writelines(difflib.unified_diff(stable(old).splitlines(True), stable(text).splitlines(True),
                                                           f"recorded/{key}", f"{version}/{key}"))
        else:
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text(text, encoding="utf-8", newline="\n")
    if differs:
        sys.exit(f"{len(differs)} of {len(results)} outputs differ: {', '.join(differs)}")
    print(f"{'same as recorded' if opt.check else 'recorded'}: {len(results)} outputs from {version}")


if __name__ == "__main__":
    main()

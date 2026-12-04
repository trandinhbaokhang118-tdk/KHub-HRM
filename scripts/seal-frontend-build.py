"""Bind a host build to captured source checksums, without including credentials."""

from pathlib import Path
import hashlib
import json
import sys
import os
import subprocess
import time

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / ".run/frontend-source-capture.json"


def sources():
    files = [
        p
        for folder in ("frontend/src", "frontend/public")
        for p in (ROOT / folder).rglob("*")
        if p.is_file()
    ]
    files.extend(
        ROOT / "frontend" / name
        for name in (
            "package.json",
            "package-lock.json",
            "vite.config.ts",
            "index.html",
            "tsconfig.json",
            "tsconfig.app.json",
        )
        if (ROOT / "frontend" / name).exists()
    )
    return {
        p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
        for p in sorted(files)
    }


if "--build" in sys.argv:
    SNAPSHOT.parent.mkdir(exist_ok=True)
    receipt = {
        "sources": sources(),
        "captured_at_ns": time.time_ns(),
        "build_exit_code": None,
    }
    SNAPSHOT.write_text(json.dumps(receipt, indent=2), encoding="utf-8")
    env = dict(
        os.environ,
        NODE_OPTIONS="--max-old-space-size=" + os.getenv("NODE_HEAP_MB", "2048"),
    )
    commands = [
        ["node", "node_modules/typescript/bin/tsc", "-b"],
        ["node", "node_modules/vite/bin/vite.js", "build"],
    ]
    for command in commands:
        result = subprocess.call(command, cwd=ROOT / "frontend", env=env)
        receipt["build_exit_code"] = result
        SNAPSHOT.write_text(json.dumps(receipt, indent=2), encoding="utf-8")
        if result:
            raise SystemExit(result)
elif "--seal" not in sys.argv:
    raise SystemExit(
        "Use --build to compile and seal, or --seal after a recorded successful build"
    )


def seal():
    receipt = json.loads(SNAPSHOT.read_text(encoding="utf-8"))
    if receipt.get("build_exit_code") != 0:
        raise SystemExit("No successful build receipt; refusing stale dist")
    before = receipt["sources"]
    if before != sources():
        raise SystemExit("Source changed during build; do not seal this artifact")
    dist = ROOT / "frontend/dist"
    if not (dist / "index.html").exists():
        raise SystemExit("Build artifact missing")
    if (dist / "index.html").stat().st_mtime_ns < receipt["captured_at_ns"]:
        raise SystemExit("Build output predates captured inputs")
    assets = {
        p.relative_to(dist).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
        for p in sorted(dist.rglob("*"))
        if p.is_file() and p.name != "khub-build-manifest.json"
    }
    (dist / "khub-build-manifest.json").write_text(
        json.dumps(
            {
                "host_compiled": True,
                "build_exit_code": 0,
                "sources": before,
                "assets": assets,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    print(
        json.dumps(
            {
                "source_files": len(before),
                "assets": len(assets),
                "source_unchanged": True,
            }
        )
    )


seal()

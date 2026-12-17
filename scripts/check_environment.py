#!/usr/bin/env python3
"""Report available local tools and basic hardware information without changing the system."""
from __future__ import annotations

import importlib.util
import json
import os
import platform
import shutil
import subprocess
import sys
from pathlib import Path


def command_version(command: str, args: list[str]) -> str | None:
    executable = shutil.which(command)
    if not executable:
        return None
    try:
        result = subprocess.run(
            [executable, *args], capture_output=True, text=True, timeout=15, check=False
        )
        output = (result.stdout or result.stderr).strip().splitlines()
        return output[0] if output else f"available ({result.returncode})"
    except (OSError, subprocess.TimeoutExpired) as exc:
        return f"detected, version check failed: {exc}"


def main() -> int:
    try:
        import psutil  # type: ignore[import-not-found]
        memory = {
            "total_gb": round(psutil.virtual_memory().total / 1024**3, 2),
            "available_gb": round(psutil.virtual_memory().available / 1024**3, 2),
        }
    except ImportError:
        memory = {"note": "Install psutil for RAM totals; continuing without it."}

    disk = shutil.disk_usage(Path.cwd())
    report = {
        "platform": platform.platform(),
        "python": sys.version.split()[0],
        "cpu": platform.processor() or platform.machine(),
        "logical_cpu_count": os.cpu_count(),
        "memory": memory,
        "disk_free_gb": round(disk.free / 1024**3, 2),
        "tools": {
            "blender": command_version("blender", ["--version"]),
            "ffmpeg": command_version("ffmpeg", ["-version"]),
            "ffprobe": command_version("ffprobe", ["-version"]),
        },
        "optional_modules": {
            name: importlib.util.find_spec(name) is not None
            for name in ("PIL", "yaml", "numpy", "cv2", "imageio")
        },
    }
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

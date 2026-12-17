#!/usr/bin/env python3
"""Basic repository structure and metadata validation."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
required = ["SKILL.md", "README.md", "LICENSE", "requirements.txt", "config/render_presets.yaml"]
missing = [name for name in required if not (ROOT / name).is_file()]
skill = (ROOT / "SKILL.md").read_text(encoding="utf-8") if (ROOT / "SKILL.md").is_file() else ""
if not re.match(r"^---\nname: [a-z0-9-]+\ndescription: .+\n---\n", skill):
    missing.append("valid SKILL.md YAML frontmatter")
if "## Final handoff checklist" not in skill:
    missing.append("SKILL.md final handoff checklist")
if missing:
    print("VALIDATION FAILED:")
    print("\n".join(f"- {item}" for item in missing))
    sys.exit(1)
print("VALIDATION PASSED")

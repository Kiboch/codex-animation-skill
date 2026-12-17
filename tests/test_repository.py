from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def test_skill_has_codex_metadata():
    text = (ROOT / "SKILL.md").read_text(encoding="utf-8")
    assert re.match(r"^---\nname: codex-animation-skill\ndescription: .+\n---", text)


def test_render_profiles_and_formats_exist():
    config = (ROOT / "config" / "render_presets.yaml").read_text(encoding="utf-8")
    for profile in ("lite:", "standard:", "high:", "ultra:"):
        assert profile in config
    for fmt in ("landscape:", "portrait:", "square:"):
        assert fmt in config


def test_readme_explains_blender_python():
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    assert "bpy" in readme
    assert "Codex" in readme

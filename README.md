# Codex Animation Skill

An adaptive, end-to-end filmmaking skill for OpenAI Codex. It helps plan and produce original 3D animated stories, from script and storyboard through Blender animation, sound design, editing, rendering, and quality checks.

## Highlights

- Original storytelling, scripts, storyboards, and shot planning.
- Blender-based 3D scene creation, character animation, motion, cameras, and lighting.
- Sound cue planning, dialogue/narration workflows, Foley, music, and sound effects.
- Editing and delivery for landscape, portrait, square, and custom formats.
- Hardware-aware Lite, Standard, High, and Ultra workflows.
- Automated checks, bounded error-repair loops, and post-fix retesting.
- Asset provenance and licensing guidance.

## Support this project

If this skill saves you time or helps your creative work, you can support its continued development with a voluntary donation.

[**Donate securely with PayPal**](https://www.paypal.com/ncp/payment/QRYSVU699QSMA)

Donations are optional and do not unlock features or change the MIT licence. Thank you for supporting independent open-source development!

## Install in Codex

Clone this repository and place the skill folder in your Codex skills directory. For a project-local skill, copy the repository folder into:

```text
.codex/skills/codex-animation-skill/
```

For a user-wide skill, use the skills directory supported by your Codex installation. Keep `SKILL.md` at the root of the skill folder. Restart or refresh Codex if the skill list does not update.

You can also ask Codex to read this repository's `SKILL.md` directly.

## Requirements

- Python 3.10+ for the helper scripts (Python 3.11 or 3.12 recommended).
- Blender 4.x recommended for 3D production.
- FFmpeg and ffprobe recommended for video/audio assembly and verification.
- Optional Python dependencies are listed in `requirements.txt`.
- Blender's `bpy` API is provided by Blender's bundled Python; use Blender's executable to run Blender scripts.

This skill is an instruction package, not a bundled rendering engine. Actual render capability depends on installed software, assets, and hardware. Lite workflows are designed to reduce resource use, not guarantee that every complex scene can run on every PC.

## Quick checks

```bash
python scripts/check_environment.py
python scripts/validate_skill.py
python -m pytest
```

## Output formats

- Landscape 16:9 — 1920×1080 or 1280×720
- Portrait 9:16 — 1080×1920 or 720×1280
- Square 1:1 — 1080×1080
- Custom dimensions and frame rates on request

## Repository contents

- `SKILL.md` — main Codex skill instructions.
- `config/render_presets.yaml` — conservative render profiles.
- `scripts/` — environment inspection and validation.
- `tests/` — helper-script tests.
- `assets/branding/logo.svg` — scalable project logo.

## Asset and style policy

Create original characters and stories. Do not copy protected characters, proprietary assets, scripts, or exact shots. Any external audio, model, texture, font, or image used in a film must be recorded in that film's asset manifest with its license. A user-provided reference mascot is not included in this public repository unless the user explicitly confirms redistribution rights.

## License

MIT. See [LICENSE](LICENSE). Third-party assets and software retain their own licenses.

## npm commands

Node.js 18+ and Python 3.10+ are required. npm is used as a cross-platform command runner; the animation pipeline itself remains Python/Blender-based.

```bash
npm ci
npm run validate
npm test
npm run check:environment
npm run check:all
```

The commands call the existing Python validation, test, and environment-check scripts. Install Python dependencies first with `python -m pip install -r requirements.txt pytest` (on Windows, use `py -m pip` if needed). No Node packages are required.

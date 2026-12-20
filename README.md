<div align="center">

# Codex Animation Skill

**Plan, create, and deliver original animated films with Codex.**

</div>

An end-to-end filmmaking skill for OpenAI Codex, covering story development, Blender production, sound, editing, rendering, and quality checks.

## What it helps with

- Scripts, storyboards, shot plans, and original visual direction.
- Blender scenes, characters, cameras, lighting, and motion.
- Dialogue, Foley, music, sound effects, and editorial workflows.
- Landscape, portrait, square, and custom delivery formats.
- Hardware-aware render plans, validation, and asset licensing records.

## Install

Clone this repository and place it in a Codex skills directory. For a project-local install:

```text
.codex/skills/codex-animation-skill/
```

Keep `SKILL.md` at the root of the skill folder. You can also ask Codex to read this repository’s `SKILL.md` directly.

## Requirements

- Python 3.10 or later; Python 3.11 or 3.12 recommended.
- Blender 4.x for 3D production.
- FFmpeg and ffprobe for assembly and media checks.
- Optional Python packages listed in `requirements.txt`.

The skill provides instructions and helper scripts, not a rendering engine. Results depend on installed software, assets, and hardware.

## Validate

```bash
npm ci
npm run check:all
```

Node.js 18+ is used as a command runner; the animation tools remain Python and Blender based. Install the Python dependencies from `requirements.txt` before running checks.

## License and assets

The skill is MIT licensed; see [LICENSE](LICENSE). Third-party software and media keep their own licenses. Use original or properly licensed characters, audio, images, models, and textures, and record external assets in the film’s manifest.

[Support the project with PayPal](https://www.paypal.com/ncp/payment/QRYSVU699QSMA) — donations are optional and do not unlock features.
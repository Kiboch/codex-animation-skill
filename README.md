<div align="center">

<img src="assets/branding/logo.svg" width="96" alt="Codex Animation Skill logo">

# Codex Animation Skill

**Plan, create, and deliver original animated films with Codex.**

</div>

An end-to-end filmmaking workflow for OpenAI Codex: from a story brief and storyboard to Blender scenes, sound, editing, rendering, and final checks.

## Use the skill

1. Clone this repository into your project or user Codex skills directory. For a project-local install, place it at `.codex/skills/codex-animation-skill/`.
2. Open your film project in Codex and ask it to use this skill.
3. Give Codex the subject, duration, aspect ratio, audience, and delivery format. Ask it to inspect the local hardware and tools before creating anything.

Example prompt:

> Use the Codex Animation Skill. Inspect this computer and available assets, then plan an original 6-second 16:9 Blender animation. Render a small preview first, verify the video and audio, and save the project, preview, final export, and QA report under `film-project/`.

Keep `SKILL.md` at the root of the skill folder. You can also ask Codex to read this repository's `SKILL.md` directly.

## Local setup and checks

Requires Python 3.10 or later. Blender 4.x is recommended for production; FFmpeg and ffprobe are used for assembly and media verification. Blender's `bpy` module is included with Blender; run Blender scripts with Blender's own executable.

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
npm ci
npm run check:all
```

On macOS or Linux, activate the environment with `source .venv/bin/activate`. The checks validate the skill files, run the test suite, and report local tools and hardware. They do not render a film. Render ability depends on the Blender install, assets, and computer.

## Motion demo

![Animated three-scene motion study](assets/screenshots/three-scenes-motion.gif)

This short, silent 1280x720 animation was rendered locally from the supplied three-scene image. The reproducible FFmpeg example is `examples/animate_triptych.py`; its source image is in `examples/assets/`.

```powershell
python examples/animate_triptych.py examples/assets/three-scenes.png examples/exports/three-scenes-motion.mp4 --gif assets/screenshots/three-scenes-motion.gif
```

The MP4 is attached to the [v1.2.0 release](https://github.com/Kiboch/codex-animation-skill/releases/download/v1.2.0/three-scenes-motion.mp4).
## What it covers

- Original story, script, storyboard, and shot planning.
- Blender scenes, characters, motion, cameras, lighting, and performance tiers.
- Dialogue, Foley, music, sound effects, editing, and delivery formats.
- Output verification, bounded error repair, and asset-license records.

Each film should keep its brief, assets, Blender project, renders, exports, and QA report together. Follow the project structure and handoff checklist in `SKILL.md`.

## License and support

MIT licensed; see [LICENSE](LICENSE). External media and software retain their own licenses. Use original or properly licensed material and record its source and license in the film's asset manifest.

[Support the project with PayPal](https://www.paypal.com/ncp/payment/QRYSVU699QSMA) - donations are optional and do not unlock features.
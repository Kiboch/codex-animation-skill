---
name: codex-animation-explainer
description: Make animated explainer videos and Shorts as MP4 from code. Styles include stickman, flat 2D cartoon, anime, 3D robot, soft 3D "Pixar-like" character (three.js), globe route, crime dossier, space and product launch, with voice-over and captions. Use when the user asks for an animation, explainer video, character animation or YouTube Short. Not for photorealistic video or editing existing footage.
---

# Codex Animation Explainer

A headless browser draws every frame and FFmpeg builds the MP4. No AI video service is used.
`SKILL_DIR` below means the folder that holds this file.

## First run
1. `cd SKILL_DIR && npm run setup` (downloads packages and Chromium; needs network, so ask for approval).
2. `node SKILL_DIR/scripts/doctor.js` and fix every MISSING line.

If Chromium cannot start inside the sandbox, rerun the same command with approval.

## Make a video
1. Read `references/storyboard.md`.
2. Write `story.json` in the **user's project**, not in SKILL_DIR. Plan 3 to 8 scenes, one idea per scene, 1 to 2 spoken sentences each.
3. `node SKILL_DIR/scripts/make.js story.json --sheet`
4. **Open `sheet.png` and look at it.** Fix wording, style or action problems before the full render.
5. `node SKILL_DIR/scripts/make.js story.json` (add `--no-voice` when offline or if the user wants no voice).
6. Give the user the MP4 path and `captions.srt`. Say so if the video has no sound.

Outputs go to `./out/<title>/` in the current folder.

## Rules
- Check every fact and number before putting it on screen. Distances in `geo-globe` are computed from coordinates; write the narration to match the computed value.
- Characters here are original. "Pixar style" and "anime style" mean a look. Do not recreate studio characters, logos or a real person.
- Say honestly what this is: stylised code-drawn animation, not film-studio 3D. For film-grade 3D with rigged models, use a Blender workflow (such as `codex-animation-skill`) if the user has one.
- Voice-over uses `edge-tts`, an unofficial client of Microsoft's online voices. It needs internet. Tell users to check the terms before monetised use, or to supply their own audio with the scene field `audio`.

## Add a style
Create `engine/styles/<name>.js` that exports `draw(env)` (and `is3d = true` for 3D), then add the name to `STYLES` in `scripts/lib/storyboard.js`.
A frame must depend only on `env` (use `env.t` for time and `hash()` for randomness). Run `node scripts/test.js`.

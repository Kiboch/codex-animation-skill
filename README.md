# codex-animation-explainer 2.0

A Codex skill that turns a short storyboard into an animated MP4, on Windows, macOS or Linux.

Styles: stickman, flat 2D, anime, 3D robot, soft 3D character, space, globe route, crime dossier, product launch.

## Demo

<video controls width="100%">
  <source src="https://raw.githubusercontent.com/Kiboch/codex-animation-skill/main/assets/demo.mp4" type="video/mp4">
  <a href="https://github.com/Kiboch/codex-animation-skill/blob/main/assets/demo.mp4">Download the demo video</a>
</video>

## Needs
Node.js 18+, FFmpeg, and (only for voice-over) Python 3.8+.
FFmpeg: `winget install Gyan.FFmpeg`, `brew install ffmpeg` or `sudo apt install ffmpeg`.

## Install
Unzip the folder to `~/.agents/skills/codex-animation-explainer`
(Windows: `%USERPROFILE%\.agents\skills\codex-animation-explainer`), or into `.agents/skills/` inside one project.

```
cd <that folder>
npm run setup
python -m pip install -r requirements.txt    (voice-over only; use python3 on macOS/Linux)
npm run doctor
npm test
```

Restart Codex, then ask: *Use $codex-animation-explainer to make a 30 second anime Short about study habits.*

## Use without Codex
```
node scripts/make.js examples/showreel.json
node scripts/make.js examples/wifi-explainer.json --sheet
```

## Changed from the earlier explainer README
- One Node command replaces the bash `assemble.sh`, so no Unix shell is needed.
- Render and encode share one frame rate, and no old frame files can leak into a new video.
- Word timings are requested explicitly (edge-tts 7.2+ sends sentence timings by default).
- Captions are drawn by the engine, so FFmpeg does not need subtitle support.
- Video is converted and tagged as BT.709.
- Frames repeat exactly on one computer and browser; different computers may differ slightly (fonts).
- The Lisbon to Singapore distance is about 11,880 km (computed), not 10,780 km.

## What has been tested
Tested on Linux with the built-in 3D renderer. The three.js path, the live edge-tts service, Windows and macOS have not been tested yet. Run `npm test` on your computer. If 3D looks wrong with three.js, add `--renderer lite`.
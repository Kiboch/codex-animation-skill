#!/usr/bin/env python3
"""Animate a three-panel still into a short, cross-faded motion study."""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
from pathlib import Path


def run(args: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(args, check=True, capture_output=True, text=True)


def even(value: float) -> int:
    return max(2, int(value) // 2 * 2)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path, help="Three-panel source image")
    parser.add_argument("output", type=Path, help="Output MP4 path")
    parser.add_argument("--gif", type=Path, help="Optional animated GIF preview path")
    parser.add_argument("--width", type=int, default=1280)
    parser.add_argument("--height", type=int, default=720)
    parser.add_argument("--fps", type=int, default=24)
    parser.add_argument("--seconds-per-scene", type=float, default=3.0)
    args = parser.parse_args()

    ffmpeg = shutil.which("ffmpeg")
    ffprobe = shutil.which("ffprobe")
    if not ffmpeg or not ffprobe:
        parser.error("FFmpeg and ffprobe must be installed and available on PATH.")
    if not args.image.is_file():
        parser.error(f"Source image not found: {args.image}")
    if args.width < 320 or args.height < 180 or args.width % 2 or args.height % 2:
        parser.error("Output dimensions must be even and at least 320x180.")
    if not 12 <= args.fps <= 60:
        parser.error("Frame rate must be between 12 and 60 fps.")
    if args.seconds_per_scene < 1:
        parser.error("Each scene must be at least one second long.")

    probe = run([ffprobe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", str(args.image)])
    streams = json.loads(probe.stdout).get("streams", [])
    if not streams:
        parser.error("The source does not contain a readable image stream.")
    source_width, source_height = streams[0]["width"], streams[0]["height"]

    left_width = min(source_width - 4, even(source_width * 0.516))
    horizontal_gap = max(2, even(source_width * 0.004))
    right_x = left_width + horizontal_gap
    right_width = even(source_width - right_x)
    top_height = even(source_height * 0.502)
    vertical_gap = max(2, even(source_height * 0.009))
    bottom_y = top_height + vertical_gap
    bottom_height = even(source_height - bottom_y)
    if min(left_width, right_width, top_height, bottom_height) < 16:
        parser.error("The source image is too small for the three-panel layout.")

    crops = [
        f"crop={left_width}:{even(source_height)}:0:0",
        f"crop={right_width}:{top_height}:{right_x}:0",
        f"crop={right_width}:{bottom_height}:{right_x}:{bottom_y}",
    ]
    width, height = args.width, args.height
    frames = round(args.seconds_per_scene * args.fps)
    overlap = min(0.7, args.seconds_per_scene / 4)
    sections = []
    for index, crop in enumerate(crops):
        sections.extend([
            f"[0:v]{crop},split=2[b{index}][f{index}]",
            f"[b{index}]scale={width}:{height}:force_original_aspect_ratio=increase,crop={width}:{height},gblur=sigma=22[bg{index}]",
            f"[f{index}]scale={width}:{height}:force_original_aspect_ratio=decrease[fg{index}]",
            f"[bg{index}][fg{index}]overlay=(W-w)/2:(H-h)/2,zoompan=z='min(zoom+0.00065,1.045)':d={frames}:s={width}x{height}:fps={args.fps},setsar=1,format=yuv420p[v{index}]",
        ])
    second_offset = args.seconds_per_scene - overlap
    third_offset = 2 * args.seconds_per_scene - 2 * overlap
    sections.extend([
        f"[v0][v1]xfade=transition=fade:duration={overlap}:offset={second_offset}[mix1]",
        f"[mix1][v2]xfade=transition=fade:duration={overlap}:offset={third_offset},format=yuv420p[outv]",
    ])
    args.output.parent.mkdir(parents=True, exist_ok=True)
    run([ffmpeg, "-y", "-i", str(args.image), "-filter_complex", ";".join(sections), "-map", "[outv]", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-movflags", "+faststart", str(args.output)])

    if args.gif:
        args.gif.parent.mkdir(parents=True, exist_ok=True)
        palette = args.gif.with_name(args.gif.stem + "-palette.png")
        try:
            run([ffmpeg, "-y", "-i", str(args.output), "-vf", "fps=8,scale=480:-1:flags=lanczos,palettegen=max_colors=96:stats_mode=diff", str(palette)])
            run([ffmpeg, "-y", "-i", str(args.output), "-i", str(palette), "-lavfi", "fps=8,scale=480:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4", "-loop", "0", str(args.gif)])
        finally:
            palette.unlink(missing_ok=True)
    print(f"Created {args.output}")
    if args.gif:
        print(f"Created {args.gif}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
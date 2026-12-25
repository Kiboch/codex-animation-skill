#!/usr/bin/env python3
"""Voice-over with word timings using edge-tts (online; an unofficial client of Microsoft Edge's voices).

Usage: python narrate.py job.json result.json
job.json: {"voice": "en-US-AriaNeural", "rate": "+0%", "items": [{"id": 0, "text": "...", "audio": "out/s0.mp3"}]}
"""
import asyncio
import inspect
import json
import os
import sys


async def speak(edge_tts, item, voice, rate):
    kwargs = {"rate": rate}
    # edge-tts 7.2+ sends sentence timings by default; captions need word timings.
    if "boundary" in inspect.signature(edge_tts.Communicate.__init__).parameters:
        kwargs["boundary"] = "WordBoundary"
    words = []
    communicate = edge_tts.Communicate(item["text"], item.get("voice") or voice, **kwargs)
    with open(item["audio"], "wb") as f:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start = chunk["offset"] / 1e7  # units of 100 nanoseconds
                words.append({"start": start, "end": start + chunk["duration"] / 1e7, "text": chunk["text"]})
    if os.path.getsize(item["audio"]) == 0:
        raise RuntimeError("the voice service returned no audio")
    return {"id": item["id"], "words": words}


async def main(job_path, result_path):
    try:
        import edge_tts
    except ImportError:
        print("edge-tts is not installed. Run: python -m pip install edge-tts", file=sys.stderr)
        return 2
    with open(job_path, encoding="utf-8") as f:
        job = json.load(f)
    results = []
    for item in job["items"]:
        for attempt in range(1, 4):
            try:
                results.append(await speak(edge_tts, item, job["voice"], job.get("rate", "+0%")))
                print(f"voice: scene {item['id'] + 1} done")
                break
            except Exception as error:  # network hiccups are common, so retry
                if attempt == 3:
                    print(f"voice failed for scene {item['id'] + 1}: {error}", file=sys.stderr)
                    return 1
                await asyncio.sleep(2 * attempt)
    with open(result_path, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False)
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(__doc__, file=sys.stderr)
        sys.exit(64)
    sys.exit(asyncio.run(main(sys.argv[1], sys.argv[2])))

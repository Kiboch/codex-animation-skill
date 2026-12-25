# Storyboard format

```json
{
  "title": "How Wi-Fi works",
  "size": "1920x1080",
  "fps": 30,
  "style": "stickman",
  "voice": "en-US-AriaNeural",
  "music": "music.mp3",
  "scenes": [
    { "heading": "Data becomes radio", "narration": "Your router turns data into radio waves.",
      "style": "robot-3d", "action": "point", "points": ["Router", "Radio waves", "Phone"] }
  ]
}
```

## Top level
| Field | Meaning | Default |
|---|---|---|
| title | Names the output folder and file | video |
| size | `1920x1080`, `1080x1920` (Shorts), `1080x1080` | 1920x1080 |
| fps | 12 to 60 | 30 |
| style | Style for scenes that do not set one | stickman |
| voice | edge-tts voice name; leave out for silent | none |
| rate | Speech speed, such as `+10%` | +0% |
| music | Your own audio file, lowered under the voice | none |
| captions | Burn captions into the picture | true |
| seed | Changes the random details | 7 |

## Scene
| Field | Meaning |
|---|---|
| style | stickman, cartoon-2d, anime, robot-3d, toon-3d, flat-cosmos, geo-globe, crime-dossier, product-launch |
| heading, subheading | Up to 90 characters |
| narration | Spoken and captioned, up to 800 characters |
| points | Up to 6 short texts, revealed one by one |
| action | Character styles only: idle, wave, point, walk, think, jump, cheer |
| seconds | Minimum length; a voice-over can make the scene longer |
| audio | Your own voice file for this scene (path relative to the storyboard) |
| voice | Different voice for this scene |

## Style extras
- `geo-globe` needs `from` and `to`: `{"name": "Lisbon", "lat": 38.7223, "lon": -9.1393}`.
- `flat-cosmos`: `"visual": "prism"` shows light splitting instead of orbits.
- `product-launch`: `cta` is the button text (up to 40 characters).
- `toon-3d` also answers to `pixar`.

Without real voice timings (silent, or your own audio) caption timing is estimated from word length.

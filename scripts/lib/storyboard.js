'use strict';
// Loads and validates a storyboard, then works out timing. All errors are reported together.
const fs = require('fs');
const path = require('path');

const STYLES = ['stickman', 'cartoon-2d', 'anime', 'robot-3d', 'toon-3d', 'flat-cosmos', 'geo-globe', 'crime-dossier', 'product-launch'];
const ALIASES = { stick: 'stickman', '2d': 'cartoon-2d', cartoon: 'cartoon-2d', robot: 'robot-3d', toon: 'toon-3d', pixar: 'toon-3d', 'pixar-style': 'toon-3d', space: 'flat-cosmos', globe: 'geo-globe', crime: 'crime-dossier', product: 'product-launch' };
const ACTIONS = ['idle', 'wave', 'point', 'walk', 'think', 'jump', 'cheer'];
const LEAD = 0.3, TAIL = 0.5;

function loadFile(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); // Windows editors often add a BOM
  try { return JSON.parse(raw); } catch (e) { throw new Error(`${file} is not valid JSON: ${e.message}`); }
}

const tokens = (s) => String(s || '').split(/\s+/).filter(Boolean);
const isText = (v, max) => typeof v === 'string' && v.length <= max;

function normalize(input, baseDir, overrides = {}) {
  const errors = [];
  const sb = { ...input };
  for (const [k, v] of Object.entries(overrides)) if (v !== undefined) sb[k] = v;
  const m = /^(\d+)x(\d+)$/.exec(sb.size || '1920x1080');
  if (!m) errors.push(`size must look like 1920x1080 (got "${sb.size}")`);
  const width = m ? Number(m[1]) : 1920, height = m ? Number(m[2]) : 1080;
  if (width % 2 || height % 2) errors.push('size: width and height must be even numbers (required by H.264)');
  if (Math.min(width, height) < 240 || Math.max(width, height) > 3840) errors.push('size: each side must be between 240 and 3840');
  const fps = Number(sb.fps ?? 30);
  if (!Number.isInteger(fps) || fps < 12 || fps > 60) errors.push('fps must be a whole number from 12 to 60');
  if (!Array.isArray(sb.scenes) || !sb.scenes.length) errors.push('"scenes" must be a list with at least one scene');

  const resolveFile = (value, label) => {
    if (value === undefined || value === null || value === '') return null;
    const p = path.resolve(baseDir, String(value));
    if (!fs.existsSync(p)) errors.push(`${label}: file not found: ${p}`);
    return p;
  };

  const scenes = (Array.isArray(sb.scenes) ? sb.scenes : []).map((raw, index) => {
    const at = `scene ${index + 1}`;
    const s = raw || {};
    const wanted = String(s.style || sb.style || 'stickman').toLowerCase();
    const style = ALIASES[wanted] || wanted;
    if (!STYLES.includes(style)) errors.push(`${at}: unknown style "${wanted}". Use one of: ${STYLES.join(', ')}`);
    if (s.action && !ACTIONS.includes(s.action)) errors.push(`${at}: unknown action "${s.action}". Use one of: ${ACTIONS.join(', ')}`);
    for (const key of ['heading', 'subheading', 'cta']) if (s[key] !== undefined && !isText(s[key], key === 'cta' ? 40 : 90)) errors.push(`${at}: ${key} must be text of at most ${key === 'cta' ? 40 : 90} characters`);
    if (s.narration !== undefined && !isText(s.narration, 800)) errors.push(`${at}: narration must be text of at most 800 characters (split long scenes)`);
    const points = s.points ?? [];
    if (!Array.isArray(points) || points.length > 6 || !points.every((p) => isText(p, 90))) errors.push(`${at}: points must be a list of at most 6 texts, each at most 90 characters`);
    if (s.seconds !== undefined && !(Number(s.seconds) > 0 && Number(s.seconds) <= 120)) errors.push(`${at}: seconds must be above 0 and at most 120`);
    if (style === 'geo-globe') {
      for (const key of ['from', 'to']) {
        const c = s[key];
        if (!c || typeof c.name !== 'string' || !(Math.abs(c.lat) <= 90) || !(Math.abs(c.lon) <= 180) || typeof c.lat !== 'number' || typeof c.lon !== 'number') errors.push(`${at}: geo-globe needs "${key}": {"name": "...", "lat": number, "lon": number}`);
      }
    }
    return {
      index, style, action: s.action || null, visual: s.visual || null, heading: s.heading || '', subheading: s.subheading || '', cta: s.cta || '',
      narration: s.narration || '', points: Array.isArray(points) ? points : [], seconds: s.seconds ? Number(s.seconds) : 0,
      from: s.from || null, to: s.to || null, voice: s.voice || null, audioFile: resolveFile(s.audio, `${at} audio`), words: [],
    };
  });
  const music = resolveFile(sb.music, 'music');
  if (errors.length) throw new Error(`Storyboard problems:\n  - ${errors.join('\n  - ')}`);

  const title = String(sb.title || 'video');
  const slug = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'video';
  return { title, slug, width, height, fps, seed: Number.isInteger(sb.seed) ? sb.seed : 7, voice: sb.voice || null, rate: sb.rate || '+0%', captions: sb.captions !== false, renderer: sb.renderer || 'auto', music, scenes };
}

// Spread words over a time span, giving longer words more time. Used when there are no real word timings.
function spreadWords(text, start, end) {
  const list = tokens(text);
  const total = list.reduce((s, w) => s + w.length + 2, 0);
  let at = start;
  return list.map((w) => {
    const d = ((end - start) * (w.length + 2)) / total;
    const word = { start: at, end: at + d * 0.92, text: w };
    at += d;
    return word;
  });
}

// Sets frames, startFrame and caption words on every scene. speech[i] = seconds of audio, spoken[i] = TTS word timings.
function timeline(job, speech = [], spoken = []) {
  let start = 0;
  for (const sc of job.scenes) {
    const audio = speech[sc.index] || 0;
    let seconds;
    if (audio) seconds = Math.max(sc.seconds, LEAD + audio + TAIL);
    else if (sc.narration) seconds = sc.seconds || Math.max(2.5, tokens(sc.narration).length / 2.5 + LEAD + TAIL);
    else seconds = sc.seconds || 4;
    sc.frames = Math.max(1, Math.ceil(seconds * job.fps - 1e-6));
    sc.startFrame = start;
    start += sc.frames;
    const boundaries = spoken[sc.index];
    if (boundaries && boundaries.length) {
      const written = tokens(sc.narration); // keep punctuation from the script when the word counts agree
      sc.words = boundaries.map((w, i) => ({ start: w.start + LEAD, end: w.end + LEAD, text: written.length === boundaries.length ? written[i] : w.text }));
    } else if (sc.narration) {
      sc.words = spreadWords(sc.narration, LEAD, audio ? LEAD + audio : sc.frames / job.fps - TAIL);
    } else sc.words = [];
  }
  job.totalFrames = start;
  if (start / job.fps > 600) throw new Error(`The video would be ${Math.round(start / job.fps)} s long. The limit is 600 s; split it into parts.`);
  return job;
}

function toSrt(job) {
  const stamp = (sec) => {
    const ms = Math.round(sec * 1000), p = (n, l = 2) => String(n).padStart(l, '0');
    return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
  };
  const out = [];
  for (const sc of job.scenes) {
    const offset = sc.startFrame / job.fps;
    let group = [];
    const flush = () => {
      if (group.length) out.push(`${out.length + 1}\n${stamp(offset + group[0].start)} --> ${stamp(offset + group[group.length - 1].end)}\n${group.map((w) => w.text).join(' ')}\n`);
      group = [];
    };
    for (const w of sc.words) {
      if (group.length >= 7 || [...group, w].map((x) => x.text).join(' ').length > 42) flush();
      group.push(w);
      if (/[.!?。！？]$/.test(w.text)) flush();
    }
    flush();
  }
  return out.join('\n');
}

module.exports = { STYLES, ALIASES, ACTIONS, LEAD, TAIL, loadFile, normalize, timeline, spreadWords, toSrt };

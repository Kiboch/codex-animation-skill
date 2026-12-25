#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { once } = require('events');
const env = require('./lib/env');
const sb = require('./lib/storyboard');
const audio = require('./lib/audio');
const { ROOT, openStudio, pngBuffer } = require('./lib/studio');

const HELP = `Make an animated explainer video.

  node scripts/make.js <storyboard.json> [options]
  node scripts/make.js --style <name> [--seconds 6]      demo of one style

Styles: ${sb.STYLES.join(', ')}

  --sheet            one picture with thumbnails of every scene (check this first)
  --still <seconds>  one full-size frame
  --preview          half-size, 15 fps draft video
  --no-voice         skip text-to-speech (your own "audio" files are still used)
  --no-captions      no burned-in captions (captions.srt is still written)
  --size WxH         1920x1080 (default), 1080x1920 for Shorts
  --fps N            12 to 60 (default 30)
  --style <name>     with a storyboard: draw every scene in this style
  --renderer <r>     3D engine: auto (default), three, lite (built-in)
  --gpu              use the graphics card (faster, frames may differ between machines)
  --out <folder>     default: ./out/<title>`;

const DEMO = {
  stickman: { heading: 'Meet the stick figure', points: ['Hand-drawn lines', 'Checklist points', 'Talks along'] },
  'cartoon-2d': { heading: 'Flat 2D cartoon', points: ['Bold shapes', 'Bouncy cards', 'Flat presenter'] },
  anime: { heading: 'Anime host', points: ['Cel shading', 'Speed lines', 'Big expressive eyes'] },
  'robot-3d': { heading: 'Robot presenter', points: ['Built in 3D', 'Soft shadows', 'Glowing face'] },
  'toon-3d': { heading: 'Soft 3D character', points: ['Warm light', 'Squash and stretch', 'Round shapes'], action: 'wave' },
  'flat-cosmos': { heading: 'Flat cosmos', points: ['Orbits', 'Star layers', 'Prism option'] },
  'geo-globe': { heading: 'Lisbon to Singapore', from: { name: 'Lisbon', lat: 38.7223, lon: -9.1393 }, to: { name: 'Singapore', lat: 1.3521, lon: 103.8198 } },
  'crime-dossier': { heading: 'The missing hour', points: ['21:40 A van is seen', '22:05 Lights go out', '22:40 The call'] },
  'product-launch': { heading: 'Introducing Orbit', points: ['One tap setup', 'Works offline', 'Private by design'], cta: 'Try it free' },
};

function parseArgs(argv) {
  const o = { _: [] };
  const value = { '--style': 'style', '--seconds': 'seconds', '--fps': 'fps', '--size': 'size', '--out': 'out', '--still': 'still', '--renderer': 'renderer' };
  const flag = { '--sheet': 'sheet', '--preview': 'preview', '--no-voice': 'noVoice', '--no-captions': 'noCaptions', '--gpu': 'gpu', '--help': 'help', '-h': 'help' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (value[a]) { if (argv[i + 1] === undefined) throw new Error(`${a} needs a value`); o[value[a]] = argv[++i]; }
    else if (flag[a]) o[flag[a]] = true;
    else if (a.startsWith('-')) throw new Error(`Unknown option ${a}. Run with --help.`);
    else o._.push(a);
  }
  if (o._.length > 1) throw new Error('Give only one storyboard file.');
  if (o.renderer && !['auto', 'three', 'lite'].includes(o.renderer)) throw new Error('--renderer must be auto, three or lite');
  if (o.still !== undefined && !(Number(o.still) >= 0)) throw new Error('--still needs a time in seconds');
  return o;
}

function loadJob(o) {
  let input, baseDir = process.cwd();
  if (o._.length) {
    const file = path.resolve(o._[0]);
    if (!fs.existsSync(file)) throw new Error(`Storyboard not found: ${file}`);
    input = sb.loadFile(file);
    baseDir = path.dirname(file);
    if (o.style && Array.isArray(input.scenes)) input = { ...input, style: o.style, scenes: input.scenes.map((s) => ({ ...s, style: o.style })) };
  } else {
    const style = o.style.toLowerCase();
    const demo = DEMO[sb.ALIASES[style] || style] || DEMO.stickman;
    input = { title: `${style}-demo`, scenes: [{ ...demo, style, seconds: Number(o.seconds) || 6 }] };
  }
  const job = sb.normalize(input, baseDir, { size: o.size, fps: o.fps === undefined ? undefined : Number(o.fps), renderer: o.renderer });
  if (o.noCaptions) job.burnCaptions = false;
  if (o.preview) { job.width = 2 * Math.round(job.width / 4); job.height = 2 * Math.round(job.height / 4); job.fps = Math.min(job.fps, 15); }
  return job;
}

function voiceOver(job, outDir) {
  const need = job.scenes.filter((s) => s.narration && !s.audioFile);
  const files = {}, words = [];
  if (!job.voice || !need.length) return { files, words };
  const py = env.findPython();
  if (!py || !py.edgeTts) throw new Error(`This storyboard asks for a voice-over, which needs Python 3.8+ with edge-tts:\n  ${py ? [py.cmd, ...py.pre].join(' ') : 'python'} -m pip install -r "${path.join(ROOT, 'requirements.txt')}"\nOr render without a voice: add --no-voice`);
  const dir = path.join(outDir, 'voice');
  fs.mkdirSync(dir, { recursive: true });
  const items = need.map((s) => ({ id: s.index, text: s.narration, voice: s.voice, audio: path.join(dir, `scene-${s.index + 1}.mp3`) }));
  const jobFile = path.join(dir, 'job.json'), resultFile = path.join(dir, 'words.json');
  fs.writeFileSync(jobFile, JSON.stringify({ voice: job.voice, rate: job.rate, items }));
  const r = spawnSync(py.cmd, [...py.pre, path.join(ROOT, 'scripts', 'narrate.py'), jobFile, resultFile], { stdio: 'inherit', windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  if (r.status !== 0) throw new Error('Voice-over failed (see the message above). edge-tts needs internet access. To render without a voice add --no-voice.');
  for (const res of JSON.parse(fs.readFileSync(resultFile, 'utf8'))) words[res.id] = res.words;
  for (const item of items) files[item.id] = item.audio;
  return { files, words };
}

async function encode({ ffmpeg, page, job, wav, outFile }) {
  const part = outFile.replace(/\.mp4$/, '.part.mp4'); // a failed render never leaves a broken .mp4 behind
  const args = ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(job.fps), '-c:v', 'png', '-i', 'pipe:0'];
  if (wav) args.push('-i', wav);
  args.push('-map', '0:v');
  if (wav) args.push('-map', '1:a', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
  args.push('-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', part);
  const proc = spawn(ffmpeg, args, { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
  let log = '', dead = false;
  proc.stderr.on('data', (d) => { log = (log + d).slice(-4000); });
  proc.stdin.on('error', () => { dead = true; });
  const done = new Promise((resolve, reject) => {
    proc.on('error', reject);
    proc.on('close', (code) => { dead = true; if (code === 0) resolve(); else reject(new Error(`FFmpeg failed:\n${log}`)); });
  });
  done.catch(() => {});
  try {
    const step = Math.max(1, Math.floor(job.totalFrames / 10));
    for (let f = 0; f < job.totalFrames && !dead; f++) {
      const url = await page.evaluate((n) => window.__grab(n), f);
      if (!proc.stdin.write(pngBuffer(url))) await Promise.race([once(proc.stdin, 'drain').catch(() => {}), done]);
      if ((f + 1) % step === 0 || f + 1 === job.totalFrames) console.log(`frame ${f + 1}/${job.totalFrames}`);
    }
    proc.stdin.end();
    await done;
    fs.renameSync(part, outFile);
  } catch (error) {
    proc.kill();
    fs.rmSync(part, { force: true });
    throw error;
  }
}

function probeSeconds(ffmpeg, file) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8', windowsHide: true });
  const m = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(r.stderr || '');
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

async function main(argv = process.argv.slice(2)) {
  const o = parseArgs(argv);
  if (o.help || (!o._.length && !o.style)) { console.log(HELP); return null; }
  const job = loadJob(o);
  const picturesOnly = Boolean(o.sheet) || o.still !== undefined;
  const ffmpeg = env.findFfmpeg();
  if (!ffmpeg && !picturesOnly) throw new Error(`FFmpeg was not found. Install it: ${env.ffmpegHelp()}`);
  const outDir = path.resolve(o.out || path.join('out', job.slug));
  fs.mkdirSync(outDir, { recursive: true });

  const tts = o.noVoice || picturesOnly ? { files: {}, words: [] } : voiceOver(job, outDir);
  const clips = [], speech = [];
  for (const s of job.scenes) {
    const file = tts.files[s.index] || s.audioFile;
    if (file && ffmpeg) { clips[s.index] = audio.decode(ffmpeg, file); speech[s.index] = audio.seconds(clips[s.index]); }
  }
  sb.timeline(job, speech, tts.words);

  const pageJob = { width: job.width, height: job.height, fps: job.fps, seed: job.seed, captions: job.captions && job.burnCaptions !== false, renderer: job.renderer, totalFrames: job.totalFrames, scenes: job.scenes };
  const studio = await openStudio(pageJob, { gpu: o.gpu });
  if (studio.info.renderer3d) console.log(`3D: ${studio.info.renderer3d}`);
  try {
    if (o.sheet) {
      const frames = job.scenes.flatMap((s) => [0.25, 0.6, 0.93].map((k) => s.startFrame + Math.floor((s.frames - 1) * k)));
      const url = await studio.page.evaluate(([f, c, w]) => window.__sheet(f, c, w), [frames, 3, job.width >= job.height ? 640 : 360]);
      const file = path.join(outDir, 'sheet.png');
      fs.writeFileSync(file, pngBuffer(url));
      console.log(`contact sheet: ${file}`);
      return { file };
    }
    if (o.still !== undefined) {
      const frame = Math.min(job.totalFrames - 1, Math.round(Number(o.still) * job.fps));
      const file = path.join(outDir, 'still.png');
      fs.writeFileSync(file, pngBuffer(await studio.page.evaluate((n) => window.__grab(n), frame)));
      console.log(`still: ${file}`);
      return { file };
    }
    const duration = job.totalFrames / job.fps;
    let wav = null;
    if (clips.length || job.music) {
      const list = job.scenes.filter((s) => clips[s.index]).map((s) => ({ pcm: clips[s.index], at: s.startFrame / job.fps + sb.LEAD }));
      wav = path.join(outDir, 'audio.wav');
      audio.writeWav(wav, audio.buildTrack({ duration, clips: list, music: job.music ? audio.decode(ffmpeg, job.music) : null }));
    }
    const file = path.join(outDir, `${job.slug}.mp4`);
    console.log(`rendering ${job.totalFrames} frames at ${job.width}x${job.height}, ${job.fps} fps`);
    await encode({ ffmpeg, page: studio.page, job, wav, outFile: file });
    const srt = sb.toSrt(job);
    if (srt) fs.writeFileSync(path.join(outDir, 'captions.srt'), srt);
    const actual = probeSeconds(ffmpeg, file);
    if (actual === null || Math.abs(actual - duration) > 0.25) throw new Error(`Check failed: expected a ${duration.toFixed(2)} s video, FFmpeg reports ${actual}`);
    const report = { title: job.title, file, width: job.width, height: job.height, fps: job.fps, frames: job.totalFrames, seconds: duration, audio: Boolean(wav), renderer3d: studio.info.renderer3d, browser: studio.browserName };
    fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
    console.log(`done: ${file} (${duration.toFixed(1)} s${wav ? '' : ', no sound'})`);
    return report;
  } finally {
    await studio.browser.close();
  }
}

module.exports = { main };
if (require.main === module) main().catch((e) => { console.error(`\nERROR: ${e.message}`); process.exitCode = 1; });

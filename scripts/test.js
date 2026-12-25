#!/usr/bin/env node
'use strict';
// Self-test. Run with: node scripts/test.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const env = require('./lib/env');
const sb = require('./lib/storyboard');
const { ROOT, openStudio } = require('./lib/studio');
const { main } = require('./make');

const lisbon = { name: 'Lisbon', lat: 38.7223, lon: -9.1393 }, singapore = { name: 'Singapore', lat: 1.3521, lon: 103.8198 };
const LONG = 'A very long heading that has to shrink and wrap so it never leaves the frame';

let failed = 0;
async function check(name, fn) {
  try { await fn(); console.log(`PASS  ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${String(e.message).split('\n').join('\n      ')}`); }
}

function stressJob(width, height) {
  const scenes = sb.STYLES.map((style) => ({
    style, heading: LONG, narration: 'Every style shows captions, a heading and six points.', seconds: 3, from: lisbon, to: singapore, cta: 'Try it free',
    points: Array.from({ length: 6 }, (_, i) => `Point ${i + 1} with a fairly long description`),
  }));
  const job = sb.timeline(sb.normalize({ size: `${width}x${height}`, scenes }, ROOT));
  return { ...job, renderer: 'auto' };
}

(async () => {
  await check('example storyboards are valid', () => {
    const dir = path.join(ROOT, 'examples');
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) sb.timeline(sb.normalize(sb.loadFile(path.join(dir, f)), dir));
  });
  await check('bad storyboards are rejected with clear messages', () => {
    assert.throws(() => sb.normalize({ scenes: [{ style: 'nope', points: new Array(9).fill('x') }] }, ROOT), /unknown style[\s\S]*at most 6/);
    assert.throws(() => sb.normalize({ size: '1921x1080', scenes: [{}] }, ROOT), /even numbers/);
    assert.throws(() => sb.normalize({ scenes: [{ style: 'geo-globe' }] }, ROOT), /geo-globe needs/);
  });
  await check('great-circle distance Lisbon to Singapore is about 11,880 km', async () => {
    const core = await import(pathToFileURL(path.join(ROOT, 'engine', 'core.js')).href);
    const km = core.distanceKm(lisbon, singapore);
    assert(km > 11840 && km < 11920, `got ${km.toFixed(0)} km`);
  });
  await check('scene timing is frame-exact and captions stay inside their scene', () => {
    const job = sb.timeline(sb.normalize({ fps: 24, scenes: [{ narration: 'One two three.' }, { seconds: 2.01 }] }, ROOT), [1.5]);
    assert.strictEqual(job.scenes[1].startFrame, job.scenes[0].frames);
    assert.strictEqual(job.totalFrames, job.scenes[0].frames + job.scenes[1].frames);
    assert(job.scenes[0].words.every((w) => w.end <= job.scenes[0].frames / 24));
  });

  for (const [w, h] of [[640, 360], [360, 640]]) {
    const job = stressJob(w, h);
    let studio = null;
    const first = {};
    await check(`engine starts at ${w}x${h}`, async () => { studio = await openStudio(job); });
    if (!studio) continue;
    const grab = (f) => studio.page.evaluate((n) => window.__grab(n), f);
    for (const s of job.scenes) {
      const frame = s.startFrame + Math.floor(s.frames * 0.8);
      await check(`${s.style} ${w}x${h}: draws, and the same frame twice is identical`, async () => {
        const { colours } = await studio.page.evaluate((n) => window.__stats(n), frame);
        assert(colours > 12, `frame looks blank (${colours} colours)`);
        first[s.style] = await grab(frame);
        await grab(s.startFrame);
        assert.strictEqual(await grab(frame), first[s.style], 'frame changed between two renders');
      });
    }
    await studio.browser.close();
    if (w > h) {
      await check('a second browser session gives the same pictures', async () => {
        const again = await openStudio(job);
        try {
          for (const s of job.scenes) {
            const url = await again.page.evaluate((n) => window.__grab(n), s.startFrame + Math.floor(s.frames * 0.8));
            assert.strictEqual(url, first[s.style], `${s.style} differs`);
          }
        } finally { await again.browser.close(); }
      });
    }
  }

  if (env.findFfmpeg()) {
    await check('full render makes an MP4 of the right length, with subtitles', async () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anim test ')); // space in the path on purpose
      const story = path.join(dir, 'story.json');
      fs.writeFileSync(story, '\uFEFF' + JSON.stringify({ title: 'test', size: '426x240', fps: 12, scenes: [{ style: 'stickman', seconds: 1, narration: 'Hello there.' }, { style: 'robot-3d', seconds: 1 }] }));
      const report = await main([story, '--out', path.join(dir, 'out'), '--no-voice']);
      assert.strictEqual(report.frames, 24);
      assert(fs.statSync(report.file).size > 3000);
      assert(fs.readFileSync(path.join(dir, 'out', 'captions.srt'), 'utf8').includes('Hello there.'));
      fs.rmSync(dir, { recursive: true, force: true });
    });
  }
  console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
  process.exitCode = failed ? 1 : 0;
})();

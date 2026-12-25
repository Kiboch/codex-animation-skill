#!/usr/bin/env node
'use strict';
// Says what is installed, what is missing and the command that fixes it.
const { spawnSync } = require('child_process');
const env = require('./lib/env');

(async () => {
  let ok = true;
  const line = (good, name, fix, required = true) => {
    console.log(`${good ? 'OK      ' : required ? 'MISSING ' : 'OPTIONAL'} ${name}${good ? '' : `\n         fix: ${fix}`}`);
    if (!good && required) ok = false;
  };
  line(Number(process.versions.node.split('.')[0]) >= 18, `Node.js ${process.versions.node}`, 'install Node.js 18 or newer');
  try {
    const { browser, name } = await env.launchBrowser();
    const page = await browser.newPage();
    const webgl = await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')));
    await browser.close();
    line(true, `browser: ${name}`);
    line(webgl, 'WebGL2 (needed for the 3D styles)', 'npx playwright install chromium');
  } catch (e) {
    line(false, 'browser', e.message);
  }
  const ffmpeg = env.findFfmpeg();
  line(Boolean(ffmpeg), 'FFmpeg', env.ffmpegHelp());
  if (ffmpeg) {
    const r = spawnSync(ffmpeg, ['-hide_banner', '-encoders'], { encoding: 'utf8' });
    line(/libx264/.test(r.stdout || ''), 'FFmpeg H.264 encoder (libx264)', 'install a full FFmpeg build');
  }
  line(Boolean(env.threeDir()), 'three.js (without it the built-in 3D renderer is used)', 'npm install', false);
  const py = env.findPython();
  line(Boolean(py), 'Python 3.8+ (voice-over only)', 'install Python 3', false);
  line(Boolean(py && py.edgeTts), 'edge-tts (voice-over only)', 'python -m pip install -r requirements.txt', false);
  console.log(ok ? '\nReady to render.' : '\nFix the MISSING items first.');
  process.exitCode = ok ? 0 : 1;
})();

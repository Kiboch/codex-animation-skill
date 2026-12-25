'use strict';
// Finds FFmpeg, Python and a browser on Windows, macOS and Linux. No shell is used, so paths with spaces are safe.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const works = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: 'ignore', windowsHide: true, timeout: 30000 });
  return !r.error && r.status === 0;
};

function findFfmpeg() {
  if (process.env.FFMPEG_PATH) return works(process.env.FFMPEG_PATH, ['-version']) ? process.env.FFMPEG_PATH : null;
  if (works('ffmpeg', ['-version'])) return 'ffmpeg';
  try {
    const p = require('ffmpeg-static'); // optional dependency
    if (p && fs.existsSync(p) && works(p, ['-version'])) return p;
  } catch { /* not installed */ }
  return null;
}

const ffmpegHelp = () => ({ win32: 'winget install Gyan.FFmpeg   (then open a new terminal)', darwin: 'brew install ffmpeg' }[process.platform] || 'sudo apt install ffmpeg');

function findPython() {
  const candidates = process.env.PYTHON ? [[process.env.PYTHON]] : [['python3'], ['python'], ['py', '-3']];
  let fallback = null;
  for (const [cmd, ...pre] of candidates) {
    if (!works(cmd, [...pre, '-c', 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)'])) continue;
    const found = { cmd, pre, edgeTts: works(cmd, [...pre, '-c', 'import edge_tts']) };
    if (found.edgeTts) return found;
    fallback = fallback || found;
  }
  return fallback;
}

function threeDir() {
  try { return path.dirname(path.dirname(require.resolve('three'))); } catch { return null; }
}

async function launchBrowser({ gpu = false } = {}) {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { throw new Error('Playwright is not installed. In the skill folder run: npm install'); }
  const args = ['--force-color-profile=srgb', '--font-render-hinting=none', '--disable-font-subpixel-positioning', '--disable-lcd-antialiasing', '--disable-skia-runtime-opts', '--disable-partial-raster', '--ignore-gpu-blocklist'];
  if (!gpu) args.push('--use-angle=swiftshader', '--enable-unsafe-swiftshader'); // same CPU rendering everywhere
  const attempts = [];
  if (process.env.CHROME_PATH) attempts.push(['CHROME_PATH', { executablePath: process.env.CHROME_PATH }]);
  attempts.push(['Playwright Chromium', {}], ['Google Chrome', { channel: 'chrome' }], ['Microsoft Edge', { channel: 'msedge' }]);
  const errors = [];
  for (const [name, options] of attempts) {
    try { return { browser: await chromium.launch({ ...options, args }), name }; }
    catch (e) { errors.push(`${name}: ${String(e.message).split('\n')[0]}`); }
  }
  throw new Error(`No browser could start.\n  ${errors.join('\n  ')}\nFix: in the skill folder run: npx playwright install chromium\nInside the Codex sandbox, run the command again with approval (the sandbox can block Chromium).`);
}

module.exports = { works, findFfmpeg, ffmpegHelp, findPython, threeDir, launchBrowser };

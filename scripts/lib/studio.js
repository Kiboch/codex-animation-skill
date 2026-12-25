'use strict';
// Opens the engine in headless Chromium. Files are served by intercepting requests, so no network port is
// opened (no firewall prompts, works in sandboxes that forbid listening sockets).
const fs = require('fs');
const path = require('path');
const { launchBrowser, threeDir } = require('./env');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json' };

async function openStudio(job, { gpu = false } = {}) {
  const { browser, name } = await launchBrowser({ gpu });
  const pageErrors = [];
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => pageErrors.push(e.message));
    page.on('console', (m) => { if (m.text().startsWith('[studio]')) console.warn(m.text()); });
    const three = threeDir();
    await page.route('http://studio.local/**', (route) => {
      let rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, '');
      let base = null;
      if (rel.startsWith('node_modules/three/')) { base = three; rel = rel.slice('node_modules/three/'.length); }
      else if (rel.startsWith('engine/')) base = ROOT;
      const file = base && path.resolve(base, rel);
      if (!file || !file.startsWith(path.resolve(base) + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
      return route.fulfill({ status: 200, contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
    });
    await page.goto('http://studio.local/engine/index.html');
    await page.waitForFunction(() => typeof window.__init === 'function', null, { timeout: 30000 });
    const info = await page.evaluate((j) => window.__init(j), { ...job, hasThree: Boolean(three) });
    return { browser, page, info, browserName: name };
  } catch (error) {
    await browser.close();
    if (pageErrors.length) error.message += `\nPage errors: ${pageErrors.join(' | ')}`;
    throw error;
  }
}

const pngBuffer = (dataUrl) => Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');

module.exports = { ROOT, openStudio, pngBuffer };

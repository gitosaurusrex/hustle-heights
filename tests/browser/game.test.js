// Opens the real index.html in headless Chrome. Find things by id or data attribute, not by
// wording or position, so copy and layout changes don't break these tests.
import { test, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const MODULES = fileURLToPath(new URL('./node_modules/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

const CDN = 'https://cdn.jsdelivr.net/npm/';

let server, base, browser, context, page, pageErrors;
let overrides = {}; // path -> replacement body, or null for a 404

// Served here rather than with page.route(), which would switch off the HTTP cache the stale-file test needs.
async function load(file) {
  if (file in overrides) return overrides[file];
  if (file === '/index.html') return (await readFile(join(ROOT, file), 'utf8')).replaceAll(CDN, '/npm/');
  // three.js comes from npm at the version index.html asks for, so its integrity hash is still checked.
  const [, version, asset] = file.match(/^\/npm\/three@([^/]+)\/(.+)$/) || [];
  if (!version) return readFile(join(ROOT, file));
  const pkg = JSON.parse(await readFile(join(MODULES, 'three/package.json'), 'utf8'));
  return version === pkg.version ? readFile(join(MODULES, 'three', asset)) : null;
}

before(async () => {
  server = createServer(async (req, res) => {
    // Serve a second copy from a subfolder, to check that the game's relative paths work at any address.
    const path = new URL(req.url, 'http://localhost').pathname.replace(/^\/hustle-heights\//, '/');
    const file = path === '/' ? '/index.html' : normalize(path);
    try {
      const body = await load(file);
      if (body === null) throw new Error('missing');
      // Vercel makes browsers check every file, but other hosts let them reuse scripts for a while. Test that harder case.
      const cache = extname(file) === '.js' ? 'max-age=600' : 'no-store';
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': cache });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ channel: 'chrome', args: [
    '--enable-unsafe-swiftshader', '--mute-audio',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', // no outside requests, fonts included
  ] });
});

after(async () => {
  await browser?.close();
  server?.close();
});

beforeEach(async () => {
  overrides = {};
  pageErrors = [];
  context = await browser.newContext({ viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' });
  page = await context.newPage();
  page.setDefaultTimeout(60_000); // CI draws the town without a graphics card
  page.on('pageerror', err => pageErrors.push(err.message));
});

afterEach(() => context?.close());

const hoursLeft = async () => parseInt(await page.locator('#hHours').textContent(), 10);

test('the game loads and a full turn can be played', async () => {
  await page.goto(base);
  await page.locator('#tPlay').click();
  await page.locator('#pk1').selectOption('off'); // one human, so the next turn is ours too
  await page.locator('#startBtn').click();
  await page.locator('#goBtn').click();
  assert.equal(await page.locator('#stage canvas').count(), 1);
  const fullWeek = await hoursLeft();
  const firstWeek = await page.locator('#hWeek').textContent();

  // Walk to a neighbouring stop that has something to do.
  await page.locator('#placesBtn').click();
  await page.locator('#locList [data-node]:not(.here)').first().click();
  const action = page.locator('#panel [data-a]:not([disabled])').first();
  await action.waitFor();
  const afterWalk = await hoursLeft();
  assert.ok(afterWalk < fullWeek, `walking costs hours (${fullWeek} -> ${afterWalk})`);

  await action.click();
  await page.locator('#endBtn').click();
  await page.locator('#goBtn').waitFor(); // next week's summary
  assert.notEqual(await page.locator('#hWeek').textContent(), firstWeek);
  assert.equal(await hoursLeft() > afterWalk, true, 'a new week refills the hours');
  assert.deepEqual(pageErrors, []);
});

test('an outdated cached module shows an error, and its reload button recovers', async () => {
  // The browser cached sim.js before a deploy; the new index.html imports something it lacks.
  const current = await readFile(join(ROOT, 'sim.js'), 'utf8');
  overrides['/sim.js'] = current.replace('export function createGameState', 'function createGameState');
  assert.notEqual(overrides['/sim.js'], current);
  await page.goto(base);
  await page.locator('#reloadBtn').waitFor();
  assert.ok(await page.locator('#modalTitle').isVisible());

  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#reloadBtn').isVisible(), 'Escape does not dismiss it to a blank page');

  overrides = {}; // the deploy has finished, but a plain reload still finds the outdated copy in the cache
  await page.reload();
  await page.locator('#reloadBtn').waitFor();
  await page.locator('#reloadBtn').click();
  await page.locator('#tPlay').waitFor();
  assert.equal(await page.locator('#reloadBtn').count(), 0);
});

test('a missing module shows an error', async () => {
  overrides['/shop-scenes.js'] = null;
  await page.goto(base);
  await page.locator('#reloadBtn').waitFor();
});

test('a blocked three.js download shows its own error', async () => {
  const html = await readFile(join(ROOT, 'index.html'), 'utf8');
  overrides['/index.html'] = html.replaceAll(CDN, '/blocked/');
  await page.goto(base);
  await page.locator('#reloadBtn').waitFor();
  assert.match(await page.locator('#mcard').textContent(), /three\.js/i);
});

for (const path of ['', 'hustle-heights/']) {
  test(`Chrome can install the game from /${path}`, async () => {
    await page.goto(base + path);
    const cdp = await context.newCDPSession(page);
    const { url, errors, manifest } = await cdp.send('Page.getAppManifest');
    assert.equal(url, `${base}${path}manifest.json`);
    assert.deepEqual(errors, []);
    assert.equal(manifest.startUrl, base + path);
    assert.equal(manifest.scope, base + path);
    // Test contexts are incognito, where Chrome never installs apps. Anything else is a real problem.
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
    assert.deepEqual(installabilityErrors.map(e => e.errorId).filter(id => id !== 'in-incognito'), []);
    for (const icon of manifest.icons) assert.equal((await page.request.get(icon.url)).status(), 200, icon.url);
  });
}

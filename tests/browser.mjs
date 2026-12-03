// Development-only Chrome verification. The game itself has no dependencies.
// Set PLAYWRIGHT_MODULE to an installed playwright module and CHROME_PATH if needed.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const modulePath = process.env.PLAYWRIGHT_MODULE ?? '/opt/hatch/skills/spaces/ts-runtime/dist/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(modulePath).href);
const executablePath = process.env.CHROME_PATH ?? '/home/hatch/.cache/puppeteer/chrome/linux-156.0.8078.47/chrome-linux64/chrome';
const resultsDir = join(root, 'test-results');
const captureDir = join(resultsDir, 'screenshots');
await mkdir(captureDir, { recursive: true });

const portProbe = createServer();
await new Promise((resolve, reject) => { portProbe.once('error', reject); portProbe.listen(0, '127.0.0.1', resolve); });
const port = portProbe.address().port;
await new Promise((resolve) => portProbe.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(port)], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
let browser;
const errors = [];
const externalRequests = [];
const failedRequests = [];
const captures = [];
const words = ['STAR', 'ROSE', 'SEED', 'SWAN', 'WILD'];

try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Static server did not start')), 10000);
    server.once('error', reject);
    server.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Static server exited: ${code}`)); });
    server.stdout.on('data', (data) => {
      if (data.toString().includes('game/ is on')) { clearTimeout(timer); resolve(); }
    });
  });
  browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(origin + '/') || url.startsWith('data:')) return route.continue();
    externalRequests.push(url);
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => failedRequests.push({ url: request.url(), error: request.failure() }));
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`); });

  async function settled() {
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  async function noOverflow(label) {
    const size = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: innerWidth }));
    assert.ok(size.scroll <= size.viewport, `${label}: horizontal overflow ${size.scroll} > ${size.viewport}`);
  }
  async function capture(name, state) {
    await settled();
    await noOverflow(name);
    const contentBottom = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.game-wrap, .intro-footnote, .how-page, .end-wrap')].map((node) => node.getBoundingClientRect().bottom)));
    assert.ok(contentBottom <= page.viewportSize().height, `${name}: game content runs below the screenshot (${contentBottom}px)`);
    await page.screenshot({ path: join(captureDir, name), type: 'jpeg', quality: 88 });
    const bytes = await readFile(join(captureDir, name));
    const { width, height } = page.viewportSize();
    assert.equal(bytes.readUInt16BE(0), 0xffd8, 'JPEG signature');
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, 'Whole JPEG');
    assert.ok(bytes.length <= 262144, `${name} exceeds 256 KiB`);
    assert.ok(Math.max(width, height) <= 1280 && Math.min(width, height) >= 480);
    captures.push({ file: name, state, width, height, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  async function weave(word) {
    await page.locator('#word-input').fill(word);
    await page.locator('#word-input').press('Enter');
    await settled();
  }
  async function start() {
    await page.getByRole('button', { name: /Start weaving/ }).focus();
    await page.keyboard.press('Enter');
    await settled();
    assert.equal(await page.locator('#word-input').evaluate((node) => node === document.activeElement), true);
  }

  await page.goto(origin, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('.topbar').evaluate((node) => getComputedStyle(node).display), 'flex', 'Header markup and layout');
  await capture('2-intro.jpg', 'Freshly loaded game; rules and start control visible.');
  await page.getByRole('button', { name: 'How to play', exact: true }).click();
  await capture('4-how-to.jpg', 'Help opened with the question-mark button; rules, controls, scoring and twist visible.');
  await page.locator('.word-list summary').click();
  assert.match(await page.locator('.word-list').innerText(), /xenon/);
  await page.keyboard.press('Escape');
  await start();
  await weave('STAR!');
  assert.match(await page.locator('#message-line').innerText(), /without spaces, numbers or punctuation/);
  assert.equal(await page.locator('#word-input').inputValue(), 'STAR!');
  await weave('ZZZ');
  assert.match(await page.locator('#message-line').innerText(), /267-word loom/);
  await weave('TREE');
  assert.match(await page.locator('#message-line').innerText(), /every tile/);
  assert.equal(await page.locator('.score-stack strong').innerText(), '000');
  await weave('STAR');
  await weave('ROSE');
  await weave('ROSE');
  assert.match(await page.locator('#message-line').innerText(), /already woven/);
  assert.equal(await page.locator('.score-stack strong').innerText(), '109');
  await weave('SEED');
  assert.equal(await page.locator('.score-stack strong').innerText(), '183');
  assert.equal(await page.locator('.chain-word').count(), 3);
  await capture('1-play.jpg', 'Real play: STAR → ROSE → SEED, three words woven, 183 points, saved S/E and next draw visible.');

  await page.locator('#word-input').fill('swan');
  await page.getByRole('button', { name: 'How to play', exact: true }).click();
  await page.getByRole('button', { name: /Back to my chain/ }).click();
  assert.equal(await page.locator('#word-input').inputValue(), 'swan');
  assert.equal(await page.locator('.score-stack strong').innerText(), '183');
  await page.getByRole('button', { name: 'How to play', exact: true }).click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#word-input').inputValue(), 'swan');
  await page.getByRole('button', { name: /HINT/ }).click();
  assert.equal(await page.locator('#word-input').inputValue(), 'swan');
  assert.equal(await page.locator('.score-stack strong').innerText(), '183');
  await weave('SWAN');
  await weave('WILD');
  assert.equal(await page.locator('.result-top strong').innerText(), '322');
  assert.equal(await page.locator('.result-chain .chain-word').count(), 5);
  assert.match(await page.locator('.end-hero .eyebrow').innerText(), /chain in bloom/i);
  await capture('3-end.jpg', 'Real completion of STAR → ROSE → SEED → SWAN → WILD; score 322, five-word chain and replay control visible.');
  await page.getByRole('button', { name: 'How to play', exact: true }).click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.result-top strong').innerText(), '322');

  await page.getByRole('button', { name: /Weave another/ }).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.score-stack strong').innerText(), '000');
  for (let move = 0; move < 5 && await page.locator('#word-input').count(); move += 1) {
    const firstSuggestion = page.locator('[data-word]').first();
    const word = await firstSuggestion.getAttribute('data-word');
    await firstSuggestion.click();
    assert.equal(await page.locator('#word-input').inputValue(), word);
    await page.keyboard.press('Enter');
    await settled();
  }
  assert.match(await page.locator('.end-hero .lede').innerText(), /No unused loom word fits/);
  await page.screenshot({ path: join(resultsDir, 'stranded-round.png') });

  for (const viewport of [{ width: 375, height: 812 }, { width: 844, height: 390 }, { width: 768, height: 1024 }, { width: 1280, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto(origin, { waitUntil: 'networkidle' });
    await noOverflow(`${viewport.width}px intro`);
    await start();
    await noOverflow(`${viewport.width}px play`);
    await page.getByRole('button', { name: 'How to play', exact: true }).click();
    await noOverflow(`${viewport.width}px help`);
    await page.keyboard.press('Escape');
    for (const word of words) await weave(word);
    await noOverflow(`${viewport.width}px results`);
    assert.equal(await page.locator('.result-top strong').innerText(), '322');
  }

  assert.deepEqual(errors, [], 'Browser errors');
  assert.deepEqual(externalRequests, [], 'External requests are forbidden');
  assert.deepEqual(failedRequests, [], 'All static resources should load');
  const screenshotDir = join(root, 'screenshots');
  await mkdir(screenshotDir, { recursive: true });
  const names = new Set(captures.map((capture) => capture.file));
  for (const name of await readdir(screenshotDir)) {
    if (['1-intro.png', '2-play.png', '3-end.png', '4-how-to.png'].includes(name) && !names.has(name)) await unlink(join(screenshotDir, name));
  }
  for (const capture of captures) await copyFile(join(captureDir, capture.file), join(screenshotDir, capture.file));
  const report = { game: 'KINSHIP', method: 'Unedited Chrome renders reached only through UI actions; no demo or injected game state.', viewport: { width: 1280, height: 900 }, captures, browserErrors: errors, externalRequests, failedRequests, responsiveWidths: [375, 844, 768, 1280], verified: ['Five-word win', 'Stranded result', 'Replay', 'Input validation', 'Mouse suggestions', 'Keyboard submit', 'Help resume with draft', 'Free hints', 'Complete offline lexicon', 'Reduced motion', 'No horizontal overflow'] };
  await writeFile(join(resultsDir, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(join(root, 'shots.json'), JSON.stringify({ method: report.method, captures }, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  const page = browser?.contexts()[0]?.pages()[0];
  if (page) await page.screenshot({ path: join(resultsDir, 'failure.png') }).catch(() => {});
  throw error;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}

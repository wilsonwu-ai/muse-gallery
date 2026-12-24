import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import library from '../src/prompts.json' with { type: 'json' };
import media from '../src/media.json' with { type: 'json' };
import { configure, weight } from '../src/workflow.js';
const base = process.env.BASE_URL || new URL('../index.html', import.meta.url).href;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1406, height: 820 } });
const page = await ctx.newPage();
page.setDefaultTimeout(base.startsWith('https:') ? 30000 : 6500);
const errors = [];
page.on('pageerror', (err) => errors.push(String(err)));
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
const $ = (selector) => page.locator(selector);
const btn = (name, scope = page) => scope.getByRole('button', { name, exact: true });
const shown = (sel) => $(sel).first().waitFor({ state: 'visible' });
const close = async () => {
  await $('.close').click();
  await $('dialog').waitFor({ state: 'detached' });
};
const fits = async () =>
  assert.ok(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('dialog')].every((el) => el.scrollWidth <= el.clientWidth + 1),
    ),
    page.url() + ' page/dialog width overflow',
  );
const playing = () =>
  page.waitForFunction(() => {
    const v = document.querySelector('video');
    return v && v.readyState >= 2 && !v.paused && v.currentTime > 0;
  });
try {
  await page.goto(base);
  await shown('.card');
  assert.equal(await $('.card').count(), 134);
  await btn('Data guide').click();
  assert.deepEqual(await $('.sources a').evaluateAll((links) => links.map((a) => a.href.split('/').pop())), [
    '2135278409286885596',
    '2135306323135008783',
    '2135019139454620095',
    '2135361389925650705',
  ]);
  await close();
  console.log('PASS  all four X references');
  await fits();
  await $('.card .save').first().click();
  await $('.like').first().click();
  await page.reload();
  await shown('.card');
  assert.equal(await $('.save').first().getAttribute('aria-pressed'), 'true');
  await $('nav button').nth(1).click();
  assert.equal(await $('.card').count(), 1);
  await $('.preview').click();
  await shown('dialog');
  await playing();
  await btn('中文', $('dialog')).click();
  assert.equal((await $('.prompt').textContent()).trim(), library.prompts[81].promptZh.trim());
  await page.evaluate(() => {
    window.copiedText = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => (window.copiedText = text) },
    });
  });
  await $('.heading .primary').click();
  assert.equal(await page.evaluate(() => window.copiedText), library.prompts[81].promptZh);
  await btn('Edit a copy').click();
  await $('form input[type=text]').fill('Local variant');
  await btn('Save prompt').click();
  await $('dialog').waitFor({ state: 'detached' });
  assert.equal(await $('.cardTitle').first().textContent(), 'Local variant');
  await $('.preview').first().click();
  await btn('Edit').click();
  await btn('Delete').click();
  await btn('Confirm delete').click();
  await shown('.empty');
  await btn('Explore').click();
  await $('.locale').click();
  assert.equal(await $('html').getAttribute('lang'), 'zh-CN');
  await $('.locale').click();
  await btn('Collections').click();
  assert.equal(await $('.collection').count(), 28);
  await $('.collection').first().click();
  assert.equal(await $('.card').count(), 14);
  await btn('Clear filters').click();
  await page.keyboard.press('/');
  await shown('#query');
  await $('#query').fill('Breezy White Curtains');
  assert.equal(await $('.card').count(), 1);
  await $('.preview').click();
  await playing();
  assert.equal(await $('video').evaluate((el) => el.videoWidth), 1280);
  await close();
  await $('#query').fill('');
  await $('.filters select').first().selectOption('image');
  assert.equal(await $('.card').count(), 12);
  await $('.preview').first().click();
  await shown('img.result');
  await close();
  await btn('Create prompt').click();
  await $('form input[type=text]').fill('Offline test');
  await $('form textarea').nth(1).fill('公园里的一棵树');
  await btn('Save prompt').click();
  await shown('.card');
  await $('.preview').first().click();
  assert.equal(await $('.prompt').textContent(), '公园里的一棵树');
  await close();
  console.log(
    'PASS  library, collections, filters, copy payload, persistence, editor, languages and playback',
  );
  await btn('Projects').click();
  await $('.menu button').first().click();
  await playing();
  assert.ok((await $('video').getAttribute('src')).includes('new-take'));
  if (base.startsWith('http')) {
    await btn('Copy link').click();
    assert.equal(await page.evaluate(() => window.copiedText), base + '#gym');
  }
  await $('.chapters button').nth(2).click();
  await page.waitForFunction(() => document.querySelector('video').currentTime > 15.57);
  await btn('Reference').click();
  await playing();
  assert.ok(await $('video').evaluate((v) => v.currentTime >= 15.78));
  await $('.chapters button').last().click();
  await page.waitForFunction(() => document.querySelector('video').currentTime > 22.53);
  await fits();
  await close();
  await btn('Projects').click();
  await $('.menu button').nth(1).click();
  await playing();
  if (base.startsWith('http')) {
    await btn('Copy link').click();
    assert.equal(await page.evaluate(() => window.copiedText), base + '#face');
  }
  await btn('Mesh').click();
  await btn('Pause').click();
  await btn('Next frame').click();
  await $('.face select').nth(0).selectOption('512');
  await $('.face select').nth(1).selectOption('2');
  await $('.face select').nth(2).selectOption('cutout');
  const [f] = await Promise.all([page.waitForEvent('download'), btn('Export workflow').click()]);
  const graph = JSON.parse(readFileSync(await f.path(), 'utf8'));
  const settings = (id) => graph.nodes.find((n) => n.id === id).widgets_values;
  assert.equal(settings(901)[0], true);
  assert.equal(settings(994)[4], 'gnm_studio');
  assert.equal(settings(1009)[0], weight(512));
  assert.equal(settings(984)[0], true);
  for (const size of [384, 512])
    for (const guide of ['cutout', 'overlay', 'black'])
      for (const people of [1, 2]) {
        const graph = configure({ size, guide, people, strength: 1, prompt: 'Check' });
        const w = (id) => graph.nodes.find((n) => n.id === id).widgets_values;
        assert.equal(w(979)[0], guide !== 'black');
        assert.equal(w(984)[0], guide === 'cutout');
        assert.equal(w(1009)[0], weight(size));
        assert.equal(w(895)[5], size === 384 ? 'silky_blue' : 'gnm_studio');
        assert.equal(w(994)[24], people);
        assert.equal(w(994)[4], size === 384 ? 'per_person' : 'gnm_studio');
        assert.equal(w(901)[0], people === 2);
      }
  console.log('PASS  gym comparison, timeline seeks, Face Motion player and 12 workflow configurations');
  for (const width of [320, 390, 768, 974, 1200, 1540]) {
    await page.setViewportSize({ width, height: 810 });
    await fits();
  }
  await close();
  await page.setViewportSize({ width: 390, height: 844 });
  await btn('Navigation').click();
  await btn('Explore').click();
  await fits();
  await $('.preview').first().click();
  await playing();
  await fits();
  await page.keyboard.press('Escape');
  await $('dialog').waitFor({ state: 'detached' });
  await page.goto(base + '#gym');
  await playing();
  await fits();
  await close();
  await btn('Search prompts').click();
  await fits();
  console.log('PASS  desktop and mobile layouts, menus and direct links');
  const failed = await page.evaluate(
    async (assets) => {
      const bad = [];
      const check = async ({ file, w, h }) => {
        const isVideo = file.endsWith('.mp4');
        const el = isVideo ? document.createElement('video') : new Image();
        el.preload = 'metadata';
        el.muted = true;
        try {
          await new Promise((ok, err) => {
            const id = setTimeout(() => err('timeout'), 30000);
            el.addEventListener(
              isVideo ? 'loadedmetadata' : 'load',
              () => {
                clearTimeout(id);
                ok();
              },
              { once: true },
            );
            el.onerror = () => {
              clearTimeout(id);
              err('failed');
            };
            el.src = file;
          });
          if (w && ((el.videoWidth || el.naturalWidth) !== w || (el.videoHeight || el.naturalHeight) !== h))
            bad.push(file);
        } catch {
          bad.push(file);
        } finally {
          el.removeAttribute('src');
          if (isVideo) el.load();
        }
      };
      while (assets.length) await Promise.all(assets.splice(0, 6).map(check));
      return bad;
    },
    Object.values(media).flatMap(({ file, w, h, poster }) => [{ file, w, h }, { file: poster }]),
  );
  assert.deepEqual(failed, []);
  assert.deepEqual(errors, []);
  console.log('PASS  132 media files and 132 posters; no browser errors');
} finally {
  await browser.close();
}

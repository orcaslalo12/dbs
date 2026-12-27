// Browser check. Usage: VITE_TEST=1 npx vite build --outDir /tmp/tb && node tests/browser.mjs /tmp/tb [screenshot dir]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import assert from 'node:assert/strict';
const [dir, shots] = process.argv.slice(2);
const server = await preview({ root: process.cwd(), build: { outDir: dir }, preview: { port: 4188 }, logLevel: 'error' });
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const open = async (viewport, locale = 'es-MX', hash = '') => {
  const ctx = await browser.newContext({ viewport, locale });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.stack.slice(0, 500)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:4188/${hash}`);
  if (shots && !hash && viewport.width === 1440 && locale === 'es-MX') { await page.waitForTimeout(1500); await page.screenshot({ path: `${shots}/0-guide.png` }); }
  await page.getByTestId('close').click();
  await page.waitForFunction(() => !document.querySelector('progress'));
  return page;
};
const shot = async (p, n) => { if (shots) { await p.waitForTimeout(1200); await p.screenshot({ path: `${shots}/${n}.png` }); } };
const text = (p, id) => p.getByTestId(id).innerText();
const state = (p) => p.evaluate(() => { const { cursor, slices, side, selectedId, cuts, workspace, lang, observation } = window.atlas.getState(); return { cursor, slices, side, selectedId, cuts, workspace, lang, observation }; });
const check = async (name, f) => { try { await f(); console.log(`ok    ${name}`); } catch (e) { console.log(`FAIL  ${name}: ${e.message.split('\n').slice(0, 4).join(' ')}`); process.exitCode = 1; } };
const menu = (p, v) => p.locator('#menu').selectOption(v);

const p = await open({ width: 1440, height: 900 });
await p.locator('canvas[data-engine]').waitFor();
await shot(p, '1-explore');
await check('selecting a target moves cursor and slices', async () => {
  await p.getByTestId('target-fus-vim-et').click();
  assert.deepEqual((await state(p)).cursor, [-12.4, -17.5, -1.7]);
  assert.match(await text(p, 'slice-axial'), /Z −2/); assert.match(await text(p, 'slice-coronal'), /Y −17/); assert.match(await text(p, 'slice-sagittal'), /X −12/);
  assert.match(await text(p, 'origin'), /Valor publicado/);
});
await check('the other side is mirrored and says so', async () => {
  await p.getByTestId('side-R').click();
  assert.equal((await state(p)).cursor[0], 12.4); assert.match(await text(p, 'origin'), /Reflejado/);
});
await check('radiological click: left of the axial pane is patient right', async () => {
  await p.getByTestId('mri-options').click();
  const c = p.getByTestId('mri-axial'), b = await c.boundingBox();
  await c.click({ position: { x: b.width / 2 - 40, y: b.height / 2 } }); assert.ok((await state(p)).cursor[0] > 0);
  await p.locator('#opt-radiological').uncheck();
  await c.click({ position: { x: b.width / 2 - 40, y: b.height / 2 } }); assert.ok((await state(p)).cursor[0] < 0);
  await p.locator('#opt-radiological').check();
});
await check('marker is drawn at the target pixel in the technique colour', async () => {
  await p.getByTestId('target-dbs-gpi-dyt').click(); await p.waitForTimeout(150);
  const blue = await p.getByTestId('mri-axial').evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, x = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 125) < 12 && Math.abs(d[i + 1] - 176) < 12 && d[i + 2] > 240) { n++; x += (i / 4) % c.width; }
    return { n, side: x / n / c.width };
  });
  assert.ok(blue.n > 20, 'no marker'); assert.ok(blue.side < 0.5, 'right GPi must be on screen left');
});
await check('manual coordinate entry, limits and structure name', async () => {
  for (const [k, v] of [['X', '-10'], ['Y', '-19'], ['Z', '7']]) await p.locator(`#coord-${k}`).fill(v);
  await p.locator('#coord-Z').press('Enter');
  assert.deepEqual((await state(p)).cursor, [-10, -19, 7]); assert.equal(await text(p, 'structure'), 'Tálamo, lado izquierdo');
  await p.locator('#coord-X').fill('400'); await p.locator('#coord-X').press('Enter');
  assert.match(await p.getByRole('alert').innerText(), /Fuera de la plantilla/); assert.equal((await state(p)).cursor[0], -10);
});
await check('unlinked plane scrolls without moving the cursor', async () => {
  await p.locator('#opt-linked').uncheck();
  await p.getByTestId('mri-coronal').hover(); await p.mouse.wheel(0, -100);
  const s = await state(p); assert.equal(s.slices[1], -18); assert.equal(s.cursor[1], -19);
  await p.locator('#opt-linked').check(); await p.getByTestId('mri-options').click();
});
await check('cuts: one plane, wedge, window and close', async () => {
  await p.getByTestId('target-dbs-stn-pd-early').click();
  await p.getByTestId('toggle-axial').click(); assert.match(await text(p, 'cut-axial'), /Z −7/); await shot(p, '2-cut');
  await p.getByTestId('toggle-coronal').click(); assert.deepEqual((await state(p)).cuts.on, [false, true, true]); await shot(p, '3-wedge');
  await p.getByTestId('window').click(); assert.deepEqual((await state(p)).cuts.on, [true, true, true]); await shot(p, '4-window');
  await p.getByTestId('close-cuts').click(); assert.deepEqual((await state(p)).cuts.on, [false, false, false]);
});
await check('3D view: anterior is up and right is right from above, and markers can be clicked', async () => {
  await p.getByTestId('target-fus-vim-et').click();
  await p.locator('#view').selectOption('superior'); await p.waitForTimeout(3000);
  const b = await p.getByTestId('viewer').boundingBox();
  // Expected screen position of the left subcallosal landmark, from its MNI offset to the centred target.
  const from = [-12.4, -17.5, -1.7], to = [-7.35, 23.75, -11.6], far = 490 * Math.max(1, 1.05 / (b.width / b.height));
  const k = b.height / (2 * (far - (to[2] - from[2])) * Math.tan((13 * Math.PI) / 180));
  await p.mouse.click(b.x + b.width / 2 + (to[0] - from[0]) * k, b.y + b.height / 2 - (to[1] - from[1]) * k); await p.waitForTimeout(300);
  const s = await state(p); assert.equal(s.selectedId, 'dbs-scc-trd'); assert.equal(s.side, 'L');
});
await check('unavailable targets show no number', async () => {
  await p.getByTestId('target-fus-ptt-pd').click();
  assert.match(await text(p, 'unavailable'), /no disponible/); assert.equal(await p.getByTestId('target-coords').count(), 0); await shot(p, '5-unavailable');
});
await check('search in Spanish, disease filter and record pages', async () => {
  await p.locator('#search').fill('obsesivo'); assert.equal(await text(p, 'count'), '8 dianas'); await p.locator('#search').fill('');
  await p.getByTestId('disease-et').click(); assert.equal((await state(p)).selectedId.includes('et'), true); await p.getByRole('button', { name: 'Todas', exact: true }).click();
  for (const k of ['anatomy', 'source', 'near']) await p.getByTestId(`page-${k}`).click();
});
await check('compare: both techniques, evidence and distances', async () => {
  await p.getByTestId('ws-compare').click(); await p.getByTestId('disease-et').click();
  const s = await text(p, 'compare'); assert.match(s, /Comparación directa/); assert.match(s, /Ensayo aleatorizado/); assert.match(s, /a \d+\.\d mm/); await shot(p, '6-compare');
  await p.getByTestId('disease-epi').click(); assert.match(await text(p, 'compare'), /no tiene un punto MNI publicado/);
});
await check('variability: spread, hidden sets and selection', async () => {
  await p.getByTestId('ws-variability').click(); assert.match(await text(p, 'spread-tremor-fus'), /5 puntos/); await p.getByTestId('obs-t-blom').click();
  assert.deepEqual((await state(p)).cursor, [-11.8, -17.9, -6.5]); await p.locator('#view').selectOption('close'); await shot(p, '7-variability');
  await p.getByTestId('set-tremor-dbs').uncheck(); assert.equal(await p.getByTestId('obs-t-elias').count(), 0);
  for (const f of ['stn', 'gpi', 'ocd']) await p.locator('#family').selectOption(f);
});
await check('ultrasound: the ratio control changes the reading', async () => {
  await p.getByTestId('ws-ultrasound').click(); await shot(p, '8-ultrasound'); await p.locator('#sdr').fill('0.36'); assert.equal(await text(p, 'sdr-band'), 'Menor de 0.40');
  await p.getByTestId('ultrasound').evaluate((e) => e.scrollTo(0, 900)); await shot(p, '8b-ultrasound');
});
await check('practice: locate a target and answer a case', async () => {
  await p.getByTestId('ws-learn').click(); await shot(p, '9-learn');
  await p.evaluate(() => window.atlas.getState().goTo([13, -15, -6])); await p.getByTestId('check').click();
  assert.equal(await text(p, 'away'), '2.7 mm'); await shot(p, '9b-learn');
  await p.getByTestId('mode-cases').click(); await p.getByTestId('option-1').click(); assert.match(await text(p, 'cases'), /0 de 1 correctas/); await shot(p, '9c-cases');
});
await check('export, sources and reset', async () => {
  await menu(p, 'export'); assert.match(await p.getByTestId('export-text').inputValue(), /fus-vim-et,FUS,Vim/);
  await p.locator('#export-scope').selectOption('points'); assert.match(await p.getByTestId('export-text').inputValue(), /counted_in_dispersion/); await p.getByTestId('close').click();
  await menu(p, 'references'); await p.getByTestId('close').click(); await menu(p, 'sources'); await shot(p, '10-sources'); await p.keyboard.press('Escape');
  await p.getByTestId('ws-explore').click(); await menu(p, 'reset'); assert.equal((await state(p)).selectedId, 'dbs-stn-pd-early');
});
await check('keyboard shortcuts', async () => {
  await p.locator('footer p').click();
  await p.keyboard.press('n'); assert.equal((await state(p)).selectedId, 'dbs-stn-pd-adv'); await p.keyboard.press('2'); assert.equal((await state(p)).cuts.on[1], true); await p.keyboard.press('0');
});
await check('layers menu', async () => { await p.getByTestId('display').click(); await p.locator('#opt-grid').check(); await p.locator('#opt-labels').check(); await p.locator('#opacity').fill('100'); await shot(p, '11-layers'); });
await check('English: no Spanish left in any section, and links open a section', async () => {
  const q = await open({ width: 1440, height: 900 }, 'en-US', '#variability');
  assert.equal((await state(q)).workspace, 'variability'); assert.equal((await state(q)).lang, 'en');
  const words = /\b(diana|núcleo|temblor|enfermedad|de la|del|puntos|cerebro|con|para)\b/i;
  for (const w of ['explore', 'compare', 'variability', 'ultrasound', 'learn']) { await q.getByTestId(`ws-${w}`).click(); const s = await q.locator('main').innerText(); assert.ok(!words.test(s), `${w}: ${s.match(words)?.[0]} … ${s.slice(Math.max(0, s.search(words) - 40), s.search(words) + 40)}`); }
  await q.getByTestId('ws-explore').click(); await shot(q, '12-english'); await q.getByTestId('lang-es').click(); assert.match(await q.locator('main').innerText(), /Núcleo subtalámico/);
});
const overflow = (q) => q.evaluate(() => document.documentElement.scrollWidth - innerWidth);
for (const [n, w, h] of [['tablet', 1024, 768], ['mobile', 390, 844]]) await check(`${n} layout`, async () => {
  const q = await open({ width: w, height: h });
  for (const ws of ['explore', 'compare', 'variability', 'ultrasound', 'learn']) {
    await q.getByTestId(`ws-${ws}`).click(); assert.ok((await overflow(q)) <= 0, `${ws} is wider than the screen: ${await q.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('nav')).slice(0, 4).map((e) => `${e.tagName}.${e.className}`).join(' | '))}`); await shot(q, `${n}-${ws}`);
    if (n === 'mobile' && ws === 'explore') for (const t of ['panel', 'mri', 'detail']) { await q.getByTestId(`tab-${t}`).click(); assert.ok((await overflow(q)) <= 0, t); await shot(q, `mobile-explore-${t}`); }
  }
});
await check('a missing MRI gives a clear error', async () => {
  const ctx = await browser.newContext({ locale: 'es-MX' }); const q = await ctx.newPage(); await q.route('**/mni152_t1*', (r) => r.fulfill({ status: 404 }));
  await q.goto('http://localhost:4188/'); await q.getByText(/No se pudo cargar la resonancia/).waitFor({ timeout: 8000 });
});
await check('no console errors', async () => assert.equal(errors.join(' | ').slice(0, 600), ''));
await browser.close(); await server.close?.(); process.exit();

// Browser check. Usage: VITE_TEST=1 npx vite build --outDir /tmp/tb && node tests/browser.mjs /tmp/tb [screenshot dir]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import assert from 'node:assert/strict';
const [dir, shots] = process.argv.slice(2);
const server = await preview({ root: process.cwd(), build: { outDir: dir }, preview: { port: 4188 }, logLevel: 'error' });
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const open = async (viewport) => {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.stack.slice(0, 500)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://localhost:4188/');
  await page.getByRole('dialog').getByLabel('Close').click();
  await page.locator('canvas[data-engine]').waitFor();
  await page.waitForFunction(() => !document.querySelector('progress'));
  return page;
};
const shot = async (p, n) => { if (shots) { await p.waitForTimeout(1200); await p.screenshot({ path: `${shots}/${n}.png` }); } };
const text = (p, id) => p.getByTestId(id).innerText();
const state = (p) => p.evaluate(() => { const { cursor, slices, side, selectedId, mode, box, compare } = window.atlas.getState(); return { cursor, slices, side, selectedId, mode, box, compare }; });
const check = async (name, f) => { try { await f(); console.log(`ok    ${name}`); } catch (e) { console.log(`FAIL  ${name}: ${e.message.split('\n').slice(0, 4).join(' ')}`); process.exitCode = 1; } };

const p = await open({ width: 1440, height: 900 });
await shot(p, '1-whole');
await check('selecting a target moves cursor and slices', async () => {
  await p.getByTestId('target-fus-vim-et').click();
  assert.deepEqual((await state(p)).cursor, [-12.4, -17.5, -1.7]);
  assert.match(await text(p, 'slice-axial'), /Z −2 mm/); assert.match(await text(p, 'slice-coronal'), /Y −17 mm/); assert.match(await text(p, 'slice-sagittal'), /X −12 mm/);
  assert.match(await text(p, 'origin'), /Published value/);
});
await check('the other side is mirrored and says so', async () => {
  await p.getByTestId('side-R').click();
  assert.equal((await state(p)).cursor[0], 12.4); assert.match(await text(p, 'origin'), /Mirrored/);
});
await check('radiological click: left of the axial pane is patient right', async () => {
  const c = p.getByTestId('mri-axial'), b = await c.boundingBox();
  await c.click({ position: { x: b.width / 2 - 40, y: b.height / 2 } });
  assert.ok((await state(p)).cursor[0] > 0);
  await p.locator('#opt-radiological').uncheck();
  await c.click({ position: { x: b.width / 2 - 40, y: b.height / 2 } });
  assert.ok((await state(p)).cursor[0] < 0);
  await p.locator('#opt-radiological').check();
});
await check('ring is drawn at the target pixel', async () => {
  await p.getByTestId('target-dbs-gpi-dyt').click(); await p.waitForTimeout(150);
  const amber = await p.getByTestId('mri-axial').evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, x = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 235 && Math.abs(d[i + 1] - 184) < 14 && d[i + 2] < 110) { n++; x += (i / 4) % c.width; }
    return { n, side: x / n / c.width };
  });
  assert.ok(amber.n > 20, 'no ring'); assert.ok(amber.side < 0.5, 'right GPi must be on screen left');
});
await check('manual coordinate entry, limits and structure name', async () => {
  for (const [k, v] of [['X', '-10'], ['Y', '-19'], ['Z', '7']]) await p.locator(`#coord-${k}`).fill(v);
  await p.locator('#coord-Z').press('Enter');
  assert.deepEqual((await state(p)).cursor, [-10, -19, 7]); assert.equal(await text(p, 'structure'), 'Left thalamus');
  await p.locator('#coord-X').fill('400'); await p.locator('#coord-X').press('Enter');
  assert.match(await p.getByRole('alert').innerText(), /Outside the template/); assert.equal((await state(p)).cursor[0], -10);
});
await check('unlinked plane scrolls without moving the cursor', async () => {
  await p.locator('#opt-linked').uncheck();
  await p.getByTestId('mri-coronal').hover(); await p.mouse.wheel(0, -100);
  const s = await state(p); assert.equal(s.slices[1], -18); assert.equal(s.cursor[1], -19);
  await p.locator('#opt-linked').check();
});
await check('cuts, flip, hemisphere and crop', async () => {
  await p.getByTestId('target-dbs-stn-pd-early').click();
  await p.getByTestId('mode-axial').click(); assert.match(await text(p, 'cut-depth'), /Z −7 mm/); await shot(p, '2-axial-cut');
  await p.getByTestId('mode-sagittal').click(); await p.getByText('Flip side').click(); await shot(p, '3-sagittal-cut');
  await p.getByTestId('mode-crop').click(); const s = await state(p);
  assert.equal(s.mode, 'crop'); assert.ok(s.box.hi[2] === -7 || s.box.lo[2] === -7); await shot(p, '4-crop');
  await p.getByTestId('mode-whole').click();
});
await check('3D view: anterior is up and right is right from above, and markers can be clicked', async () => {
  await p.getByTestId('target-fus-vim-et').click();
  await p.locator('#view').selectOption('superior'); await p.waitForTimeout(3000);
  const b = await p.getByTestId('viewer').boundingBox();
  // Expected screen position of the left subcallosal landmark, from its MNI offset to the centred target.
  const from = [-12.4, -17.5, -1.7], to = [-7.35, 23.75, -11.6];
  const k = b.height / (2 * (490 - (to[2] - from[2])) * Math.tan((13 * Math.PI) / 180));
  await shot(p, '5-superior');
  await p.mouse.click(b.x + b.width / 2 + (to[0] - from[0]) * k, b.y + b.height / 2 - (to[1] - from[1]) * k); await p.waitForTimeout(300);
  const s = await state(p); assert.equal(s.selectedId, 'dbs-scc-trd'); assert.equal(s.side, 'L');
  await p.getByRole('button', { name: 'Close-up' }).click();
});
await check('unavailable targets show no number', async () => {
  await p.getByTestId('target-fus-ptt-pd').click();
  assert.match(await text(p, 'unavailable'), /unavailable/); assert.equal(await p.getByTestId('target-coords').count(), 0); await shot(p, '6-unavailable');
});
await check('search, technique filter and export', async () => {
  await p.locator('#search').fill('obsessive'); assert.equal(await text(p, 'count'), '8 entries');
  await p.locator('#search').fill(''); await p.getByRole('button', { name: 'Ultrasound', exact: true }).click(); assert.equal(await text(p, 'count'), '8 entries');
  await p.getByRole('button', { name: 'Export' }).click(); assert.match(await p.getByTestId('export-text').inputValue(), /fus-vim-et,FUS,Vim/); await p.getByRole('dialog').getByLabel('Close').click();
  await p.getByRole('button', { name: 'All', exact: true }).click();
});
await check('compare, sources and reset', async () => {
  await p.evaluate(() => { const a = window.atlas.getState(); a.toggleCompare('dbs-vim-et'); a.toggleCompare('fus-vim-et'); a.toggleCompare('fus-vimvop-tdpd'); a.set({ dialog: 'compare' }); });
  assert.match(await p.getByRole('dialog').innerText(), /mm/); await shot(p, '7-compare'); await p.getByRole('dialog').getByLabel('Close', { exact: true }).click();
  await p.getByRole('button', { name: 'Sources & limits' }).click(); await shot(p, '8-sources'); await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Reset' }).click(); assert.equal((await state(p)).selectedId, 'dbs-stn-pd-early');
});
await check('keyboard shortcuts', async () => {
  await p.keyboard.press('n'); assert.equal((await state(p)).selectedId, 'dbs-stn-pd-adv'); await p.keyboard.press('3'); assert.equal((await state(p)).mode, 'coronal'); await p.keyboard.press('1');
});
await check('display menu', async () => { await p.getByRole('button', { name: 'Display' }).click(); await p.locator('#opt-grid').check(); await p.locator('#opt-overlay').check(); await p.locator('#opacity').fill('100'); await shot(p, '9-display'); });
const overflow = (q) => q.evaluate(() => document.documentElement.scrollWidth - innerWidth);
for (const [n, w, h] of [['tablet', 1024, 768], ['mobile', 390, 844]]) await check(`${n} layout`, async () => {
  const q = await open({ width: w, height: h }); assert.ok((await overflow(q)) <= 0, 'page is wider than the screen'); await shot(q, n);
  if (n === 'mobile') for (const t of ['Targets', 'MRI', 'Details']) { await q.getByRole('button', { name: t, exact: true }).click(); assert.ok((await overflow(q)) <= 0); await shot(q, `mobile-${t}`); }
});
await check('a missing MRI gives a clear error', async () => {
  const ctx = await browser.newContext(); const q = await ctx.newPage(); await q.route('**/mni152_t1*', (r) => r.fulfill({ status: 404 }));
  await q.goto('http://localhost:4188/'); await q.getByText(/could not be loaded/).waitFor({ timeout: 8000 });
});
await check('no console errors', async () => assert.equal(errors.join(' | ').slice(0, 600), ''));
await browser.close(); await server.close?.(); process.exit();

// Run: node tests/studio.js (python3 -m http.server 8123 from the repo root). Fake mic: records over karaoke, then plays with effects and saves a WAV.
const { chromium } = require('playwright');
(async () => {
  const errs = [];
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 800, height: 1000 }, permissions: ['microphone'] });
  await ctx.route(/firebasedatabase|translate/, r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8123/index.html'); await p.evaluate(() => localStorage.setItem('k3d-active', 'inaaya')); await p.reload();
  await p.waitForSelector('#homeMark', { state: 'attached' }); await p.click('[data-go=poem]');
  await p.click('#kRec'); await p.waitForTimeout(5000); console.log('btn while rec:', await p.textContent('#kRec'));
  await p.click('#kRec'); await p.waitForSelector('#kStudio .studio', { timeout: 5000 });
  await p.click('#kStudio [data-fxk=echo]'); await p.waitForTimeout(1500);
  console.log('play btn:', await p.textContent('#kStudio [data-sp]'));
  await p.screenshot({ path: '/tmp/t/studio.png' });
  const r = await p.evaluate(async () => { const id = document.querySelector('#kStudio .studio').dataset.sid; const out = {}; for (const fx of ['normal', 'stage', 'hall', 'echo']) { const buf = await STUDIO._render(id, fx); out[fx] = [buf.duration.toFixed(2), STUDIO._wav(buf).size]; } return out; });
  console.log('renders:', JSON.stringify(r));
  console.log('errors:', JSON.stringify(errs)); await b.close();
})();

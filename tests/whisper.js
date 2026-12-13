// Run: node tests/whisper.js (needs playwright and a server: python3 -m http.server 8123 from the repo root).
// Papa sends a whisper from #papa; the tablet shows the teacher card, speaks it and reports back.
const { chromium } = require('playwright');
(async () => {
  const db = {}; const errs = []; const audio = [];
  const getAt = p => p.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), db);
  const setAt = (p, v) => { const ks = p.split('/').filter(Boolean); let o = db; ks.slice(0, -1).forEach(k => { o = o[k] = (o[k] && typeof o[k] === 'object') ? o[k] : {}; }); if (v === null) delete o[ks.at(-1)]; else o[ks.at(-1)] = v; };
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const mk = async () => {
    const ctx = await b.newContext({ viewport: { width: 900, height: 900 } });
    await ctx.route(/firebasedatabase\.app/, async r => {
      const u = new URL(r.request().url()); const p = decodeURIComponent(u.pathname).replace(/\.json$/, '');
      if (r.request().headers().accept === 'text/event-stream') return r.fulfill({ status: 404, body: '' });
      if (r.request().method() === 'PUT') { setAt(p, JSON.parse(r.request().postData())); return r.fulfill({ status: 200, body: 'null', headers: { 'access-control-allow-origin': '*' } }); }
      const v = getAt(p); return r.fulfill({ status: 200, body: JSON.stringify(v === undefined ? null : v), headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' } });
    });
    await ctx.route(/translate/, r => { audio.push('online ' + r.request().url().slice(0, 90)); r.abort(); }); // online voice "fails" like on the tablet
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    p.on('request', q => { if (/audio\/en\/[0-9a-f]+\.mp3/.test(q.url())) audio.push(q.url().split('/').pop()); });
    await p.goto('http://localhost:8123/index.html'); await p.evaluate(() => localStorage.setItem('k3d-active', 'inaaya'));
    return p;
  };
  const tab = await mk(); await tab.reload(); await tab.waitForSelector('#homeMark', { state: 'attached' });
  const papa = await mk(); await papa.goto('http://localhost:8123/index.html#papa'); await papa.reload(); await papa.waitForSelector('.wcard');
  await papa.screenshot({ path: '/tmp/t/w1-papa.png', fullPage: false });
  // 1. A preset (has a saved file)
  await papa.click('[data-wp="0"]'); await papa.waitForTimeout(500);
  console.log('db whisper:', JSON.stringify(getAt('inaaya-k3d-7q4m/whisper')));
  await tab.waitForSelector('#whisper', { timeout: 25000 }); await tab.waitForTimeout(2500);
  await tab.screenshot({ path: '/tmp/t/w2-tablet.png' });
  console.log('card:', await tab.textContent('#whisper .wh-text'));
  await tab.waitForTimeout(6000); console.log('ack1:', JSON.stringify(getAt('inaaya-k3d-7q4m/whisper-ack')));
  await tab.click('[data-wh=ok]'); await tab.waitForTimeout(800);
  console.log('ack1 ok:', JSON.stringify(getAt('inaaya-k3d-7q4m/whisper-ack')));
  await papa.waitForTimeout(21000); console.log('papa status:', await papa.textContent('#wStat'));
  // 2. Custom text: no saved line, online blocked, so device voice or word by word
  audio.length = 0;
  await papa.fill('#wIn', 'Inaaya, please keep your feet on the floor and smile'); await papa.click('#wSend');
  await tab.waitForSelector('#whisper', { timeout: 25000 }); await tab.waitForTimeout(12000);
  console.log('ack2:', JSON.stringify(getAt('inaaya-k3d-7q4m/whisper-ack')));
  console.log('audio2:', audio.slice(0, 14).join(' | '));
  await papa.waitForTimeout(21000); await papa.screenshot({ path: '/tmp/t/w3-papa.png' }); console.log('papa status2:', await papa.textContent('#wStat'));
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();

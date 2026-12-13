// Run: node tests/inbox.js (needs playwright and python3 -m http.server 8123 from the repo root).
// Inaaya writes to the teacher's inbox; Uppa replies on the whisper page; the reply is polished and arrives on the tablet.
// A second question with no reply gets the AI teacher's answer.
const { chromium } = require('playwright');
(async () => {
  const db = {}; const errs = []; const ai = [];
  const getAt = p => p.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), db);
  const setAt = (p, v) => { const ks = p.split('/').filter(Boolean); let o = db; ks.slice(0, -1).forEach(k => { o = o[k] = (o[k] && typeof o[k] === 'object') ? o[k] : {}; }); if (v === null) delete o[ks.at(-1)]; else o[ks.at(-1)] = v; };
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const mk = async url => {
    const ctx = await b.newContext({ viewport: { width: 900, height: 900 } });
    await ctx.addInitScript(() => { window.INBOX_AUTO_MS = 4000; });
    await ctx.route(/firebasedatabase\.app/, async r => {
      const u = new URL(r.request().url()); const p = decodeURIComponent(u.pathname).replace(/\.json$/, '');
      if (r.request().headers().accept === 'text/event-stream') return r.fulfill({ status: 404, body: '' });
      if (r.request().method() === 'PUT') { setAt(p, JSON.parse(r.request().postData())); return r.fulfill({ status: 200, body: 'null', headers: { 'access-control-allow-origin': '*' } }); }
      const v = getAt(p); return r.fulfill({ status: 200, body: JSON.stringify(v === undefined ? null : v), headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' } });
    });
    await ctx.route(/kannada3d-ai-proxy\.vercel\.app/, async r => {
      const q = JSON.parse(r.request().postData() || '{}'); ai.push(q.op);
      const h = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      if (q.op === 'polish_whisper') return r.fulfill({ status: 200, headers: h, body: JSON.stringify({ text: 'Inaaya, kanna, ' + q.text + ' (about: ' + q.about + ')' }) });
      if (q.op === 'ask_teacher') return r.fulfill({ status: 200, headers: h, body: JSON.stringify({ answer: 'A bird is called hakki, very good!', study: true }) });
      if (q.op === 'notify') { ai.push('notify:' + q.title); return r.fulfill({ status: 200, headers: h, body: '{"sent":0}' }); }
      return r.fulfill({ status: 503, headers: h, body: '{"error":"x"}' });
    });
    await ctx.route(/translate/, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8123/index.html'); await p.evaluate(() => localStorage.setItem('k3d-active', 'inaaya'));
    if (url) await p.goto(url); await p.reload();
    return p;
  };
  const tab = await mk(); await tab.waitForSelector('#homeMark', { state: 'attached' });
  const ph = await mk('http://localhost:8123/whisper.html'); await ph.waitForSelector('#inboxP .ib-row');
  await tab.click('#inBtn'); await tab.fill('#inIn', 'Ma\'am what is bird in Kannada?'); await tab.click('#inForm button:not([type=button])');
  await tab.waitForTimeout(800); await tab.screenshot({ path: '/tmp/t/i1-tab.png' });
  await ph.waitForTimeout(21000); await ph.screenshot({ path: '/tmp/t/i2-phone.png', fullPage: true });
  console.log('phone log:', (await ph.textContent('#inboxP .ib-log')).replace(/\s+/g, ' ').slice(0, 200));
  console.log('inbox db:', JSON.stringify(Object.values(getAt('inaaya-k3d-7q4m/inbox') || {}).map(m => [m.from, m.text, m.ai || false])));
  console.log('ai ops:', ai.join(', '));
  // Papa dashboard shows the card too
  const pd = await mk('http://localhost:8123/index.html#papa'); await pd.waitForSelector('#inboxP .ib-row', { timeout: 20000 }).catch(() => {});
  console.log('papa card:', !!(await pd.$('#inboxP .ib-row')));
  // Uppa replies
  await ph.fill('[data-ib-in]', 'ask Roopa mam tomorrow, but its hakki'); await ph.click('[data-ib-send]'); await ph.waitForTimeout(1200);
  console.log('after reply db:', JSON.stringify(Object.values(getAt('inaaya-k3d-7q4m/inbox') || {}).filter(m => m.from === 'teacher').map(m => [m.text, m.raw, m.ai || false])));
  await tab.waitForTimeout(23000); await tab.screenshot({ path: '/tmp/t/i3-tab.png' });
  console.log('tab log:', (await tab.textContent('#inLog')).replace(/\s+/g, ' ').slice(0, 300));
  console.log('heard:', JSON.stringify(Object.values(getAt('inaaya-k3d-7q4m/inbox') || {}).filter(m => m.from === 'teacher').map(m => !!m.heard)));
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();

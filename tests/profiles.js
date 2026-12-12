// Run: node tests/profiles.js  (needs playwright). Fakes the Firebase room in memory and walks through players and PINs.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const db = {}; const errs = [];
  const getAt = p => p.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), db);
  const setAt = (p, v) => { const ks = p.split('/').filter(Boolean); let o = db; ks.slice(0, -1).forEach(k => { o = o[k] = (o[k] && typeof o[k] === 'object') ? o[k] : {}; }); if (v === null) delete o[ks.at(-1)]; else o[ks.at(-1)] = v; };
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/firebasedatabase\.app/, async r => {
    const u = new URL(r.request().url()); const p = decodeURIComponent(u.pathname).replace(/\.json$/, '');
    if (r.request().headers().accept === 'text/event-stream') return r.fulfill({ status: 404, body: '' });
    if (r.request().method() === 'PUT') { setAt(p, JSON.parse(r.request().postData())); return r.fulfill({ status: 200, body: 'null', headers: { 'access-control-allow-origin': '*' } }); }
    const v = getAt(p); return r.fulfill({ status: 200, body: JSON.stringify(v === undefined ? null : v), headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' } });
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  const url = 'file://' + path.resolve(__dirname, '../index.html');
  await p.goto(url);
  // Inaaya's progress from before profiles existed
  await p.evaluate(() => localStorage.setItem('inaaya-kannada-v1', JSON.stringify({ stars: 57, mistakes: {}, firstTry: {}, last: {}, days: {}, help: true })));
  await p.reload(); await p.waitForSelector('.pcard');
  const shot = n => p.screenshot({ path: '/tmp/t/' + n + '.png' });
  await shot('1-picker');
  const pin = async d => { for (const c of d) await p.click(`[data-dg="${c}"]`); await p.waitForTimeout(400); };
  await p.click('[data-pid=inaaya]'); await shot('2-newpin'); await pin('1234'); await pin('1234');
  await p.waitForSelector('#homeMark', { state: 'attached' });
  const st1 = await p.textContent('#starCount'); const hi1 = await p.textContent('.hi b');
  console.log('inaaya:', st1, hi1);
  await shot('3-home-inaaya');
  await p.waitForTimeout(2600); // first sync push
  console.log('cloud inaaya stars:', JSON.parse(getAt('inaaya-k3d-7q4m/progress').P).stars, 'board', JSON.stringify(getAt('inaaya-k3d-7q4m/board/inaaya/kn')).slice(0, 80));
  // new friend
  await p.click('#meBtn'); await p.waitForSelector('#addF'); await shot('4-friends1');
  await p.click('#addF'); await p.waitForSelector('[data-padd]'); await p.click('[data-padd]');
  await p.fill('#pname', 'Anya'); await p.click('[data-av="🐼"]'); await shot('5-add'); await p.click('#pnext');
  await pin('5555'); await pin('5556'); // mismatch
  const back = await p.textContent('.pick h1'); console.log('after mismatch:', back);
  await pin('5555'); await pin('5555'); await p.waitForSelector('#homeMark', { state: 'attached' });
  console.log('anya:', await p.textContent('#starCount'), await p.textContent('.hi b'), await p.textContent('.top .title'));
  // earn a star in a quick game
  await p.click('[data-nav=play]');
  for (let i = 0; i < 4; i++) { if (await p.$('#sh')) { await p.click('#sh'); await p.click('[data-s="0"]'); continue; } const o = await p.$$('.opt'); for (const x of o) { await x.click(); if (await p.$('#nx')) break; } await p.click('#nx'); }
  await p.waitForTimeout(2600);
  await p.click('#meBtn'); await p.waitForTimeout(500); await shot('6-friends2');
  console.log('board text:', (await p.textContent('#fboard')).replace(/\s+/g, ' ').slice(0, 300));
  // switch back to Inaaya: wrong PIN then right
  await p.click('#swUser'); await p.waitForSelector('[data-pid=inaaya]'); await p.click('[data-pid=inaaya]');
  await pin('0000'); console.log('still on pin pad after wrong pin:', !!(await p.$('.pad')));
  await pin('1234'); await p.waitForSelector('#homeMark', { state: 'attached' }); console.log('back to', await p.textContent('.hi b'), await p.textContent('#starCount'));
  // Papa on another device
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push('papa: ' + e.message));
  const anyaId = Object.keys(getAt('inaaya-k3d-7q4m/profiles')).find(k => k !== 'inaaya');
  await q.goto(url + '#papa'); await q.waitForSelector('#kidSel'); await q.waitForTimeout(800);
  console.log('papa kids:', await q.$$eval('#kidSel option', o => o.map(x => x.textContent.trim())));
  await q.selectOption('#kidSel', anyaId); await q.waitForSelector('#kidSel'); await q.waitForTimeout(1200);
  console.log('papa sub:', await q.textContent('.sub'), '| stars chip:', (await q.textContent('.chip')));
  await q.screenshot({ path: '/tmp/t/7-papa-anya.png' });
  await q.click('#kidPin'); await q.waitForTimeout(400); console.log('pin after reset:', getAt('inaaya-k3d-7q4m/profiles/' + anyaId).pin);
  await q.click('#kidDel'); await q.click('#kidDel'); await q.waitForTimeout(1200);
  console.log('after remove:', Object.keys(getAt('inaaya-k3d-7q4m/profiles')), 'users:', JSON.stringify(getAt('inaaya-k3d-7q4m/users') || {}));
  console.log('errors:', errs);
  await b.close();
})();

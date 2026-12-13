// Run: node tests/smoke.js  (needs playwright). Serves files from disk.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts|TUNNEL|firebasedatabase/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => { if (!localStorage.getItem('k3d-active')) localStorage.setItem('k3d-active', 'inaaya'); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  // data checks
  const r = await p.evaluate(() => {
    const out = [];
    const Q = window.__test.bank();
    for (const q of Q) {
      if (q.kind === 'mcq') {
        const pool = q.opts || [...new Set(q.pool.filter(x => x !== q.ans && x !== q.kn))];
        if (pool.length < (q.opts ? 2 : 2)) out.push('few options ' + q.key);
        if (q.opts && !q.opts.includes(q.ans)) out.push('ans missing ' + q.key);
      }
      for (const s of (q.src || [])) if (!SRC[s]) out.push('bad src ' + s + ' in ' + q.key);
    }
    return { n: Q.length, out };
  });
  console.log('questions:', r.n, r.out);
  await p.screenshot({ path: '/tmp/s_home.png' });
  await p.click('[data-go=lesson][data-arg=l8]');
  await p.click('[data-tab=qa]'); await p.click('[data-show]'); await p.click('[data-self="1"]');
  await p.screenshot({ path: '/tmp/s_qa.png' });
  await p.click('[data-tab=words]'); await p.screenshot({ path: '/tmp/s_words.png', fullPage: false });
  await p.click('.w >> nth=0'); await p.click('[data-close]');
  await p.click('#homeBtn'); await p.click('[data-nav=play]');
  for (let i = 0; i < 10; i++) {
    if (await p.$('#sh')) { await p.click('#sh'); await p.click('[data-s="0"]'); continue; }
    await p.click('.opt >> nth=0'); await p.click('#nx');
  }
  await p.screenshot({ path: '/tmp/s_done.png' });
  await p.click('[data-go=mistakes]'); await p.screenshot({ path: '/tmp/s_mist.png' });
  await p.click('#homeBtn'); await p.click('[data-go=poem]');
  await p.screenshot({ path: '/tmp/s_poem.png' });
  await p.click('[data-m=hide]'); await p.click('#hm'); await p.click('#hm');
  await p.click('[data-m=order]'); await p.screenshot({ path: '/tmp/s_order.png' });
  await p.click('[data-m=game]'); await p.click('.opt >> nth=0');
  await p.click('#homeBtn'); await p.click('[data-go=kagunita]'); await p.screenshot({ path: '/tmp/s_kg.png' });
  await p.click('[data-t=game]'); await p.click('.opt >> nth=0');
  await p.click('#homeBtn'); await p.click('[data-go=parent]'); await p.click('[data-src=syl]');
  await p.screenshot({ path: '/tmp/s_parent.png' });
  await p.click('[data-close]');
  await p.click('#homeBtn'); await p.click('.switch');
  await p.click('[data-go=lesson][data-arg=l9]'); await p.click('[data-tab=qa]');
  await p.screenshot({ path: '/tmp/s_nohelp.png' });
  await p.click('#homeBtn'); await p.click('[data-go=progress]'); await p.click('summary >> nth=0'); await p.screenshot({ path: '/tmp/s_prog.png', fullPage: true });
  // round 2: writing, mock, poem audio, nudges
  await p.setViewportSize({ width: 800, height: 1280 });
  await p.click('#homeBtn'); await p.click('.nextup [data-grp] >> nth=0'); await p.click('#homeBtn');
  await p.click('[data-nav=write]'); await p.waitForTimeout(300);
  if (await p.$('#reveal')) await p.click('#reveal');
  const box = await (await p.$('canvas.ink')).boundingBox();
  // scribble along the baseline area
  await p.mouse.move(box.x + 30, box.y + 60); await p.mouse.down();
  for (let x = 30; x < 300; x += 6) await p.mouse.move(box.x + x, box.y + 50 + (x % 30));
  await p.mouse.up();
  await p.mouse.move(box.x + 50, box.y + 100); await p.mouse.down(); await p.mouse.move(box.x + 150, box.y + 110); await p.mouse.up();
  await p.mouse.click(box.x + 200, box.y + 120);
  await p.click('[data-undo]'); await p.screenshot({ path: '/tmp/s_undo.png' });
  const nStrokes = await p.evaluate(() => window.__pad.empty());
  if (nStrokes) throw new Error('undo removed too much');
  await p.screenshot({ path: '/tmp/s_write.png' });
  await p.click('#chk'); await p.screenshot({ path: '/tmp/s_write2.png' });
  await p.click('#nx');
  await p.click('[data-wm=own]'); await p.mouse.move(box.x + 40, box.y + 60); await p.mouse.down(); await p.mouse.move(box.x + 120, box.y + 80); await p.mouse.up();
  await p.click('#chk'); await p.screenshot({ path: '/tmp/s_own.png' }); await p.click('[data-m="1"]');
  if (await p.$('#sk')) await p.click('#sk');
  await p.click('[data-wm=read]'); await p.click('#recb'); await p.screenshot({ path: '/tmp/s_read.png' });
  await p.click('#homeBtn'); await p.click('[data-go=progress]'); await p.click('[data-go=listen]'); await p.waitForTimeout(300);
  await p.click('#homeBtn'); await p.click('[data-go=mockpick]'); await p.click('[data-go=mock][data-arg=l10]'); await p.click('#go');
  for (let i = 0; i < 10; i++) {
    if (await p.$('canvas.ink')) { const bb = await (await p.$('canvas.ink')).boundingBox(); await p.mouse.move(bb.x + 40, bb.y + 60); await p.mouse.down(); await p.mouse.move(bb.x + 140, bb.y + 70); await p.mouse.up(); await p.click('#chk'); await p.click('[data-m="1"]'); continue; }
    await p.click('.opt >> nth=0'); await p.click('#nx');
  }
  await p.screenshot({ path: '/tmp/s_mock.png' });
  await p.click('#homeBtn'); await p.click('[data-go=poem]'); await p.click('#kPlay'); await p.waitForTimeout(500); await p.click('#kStop'); await p.click('[data-m=read]'); await p.click('#playAll'); await p.waitForTimeout(800); await p.screenshot({ path: '/tmp/s_play.png' }); await p.click('#stopAll');
  await p.click('#homeBtn'); await p.click('[data-go=progress]'); await p.screenshot({ path: '/tmp/s_prog2.png' });
  await p.click('#homeBtn'); await p.screenshot({ path: '/tmp/s_home2.png' });
  // desktop
  await p.setViewportSize({ width: 1280, height: 800 }); await p.click('#homeBtn'); await p.screenshot({ path: '/tmp/s_desk.png' });
  console.log('errors:', errs);
  await b.close();
  process.exit(errs.length || r.out.length ? 1 : 0);
})();

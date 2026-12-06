// Run: node tests/smoke.js  (needs playwright). Serves files from disk.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts/.test(m.text())) errs.push(m.text()); });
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
  await p.click('#homeBtn'); await p.click('[data-go=play]');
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
  // desktop
  await p.setViewportSize({ width: 1280, height: 800 }); await p.click('#homeBtn'); await p.screenshot({ path: '/tmp/s_desk.png' });
  console.log('errors:', errs);
  await b.close();
  process.exit(errs.length || r.out.length ? 1 : 0);
})();

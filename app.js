/* Inaaya's Kannada Club: app logic. Plain JS, no build step. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app");
  const STORE = "inaaya-kannada-v1";
  const DAILY_GOAL = 20;

  // ---------- progress ----------
  const dkey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => dkey(new Date());
  let P = load();
  function load() {
    try { return Object.assign({ stars: 0, mistakes: {}, firstTry: {}, last: {}, days: {}, help: true }, JSON.parse(localStorage.getItem(STORE) || "{}")); }
    catch (e) { return { stars: 0, mistakes: {}, firstTry: {}, days: {}, help: true }; }
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(P)); } catch (e) {} }
  function addStar(n = 1) {
    P.stars += n; P.days[today()] = (P.days[today()] || 0) + n; save(); paintStars(true);
  }
  function paintStars(pop) {
    const el = $("#starCount"); el.textContent = "⭐ " + P.stars;
    if (pop) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
  }
  function streak() {
    let n = 0; const d = new Date();
    for (;;) { const k = dkey(d); if (P.days[k]) { n++; d.setDate(d.getDate() - 1); } else break; }
    return n;
  }
  function record(key, ok) {
    if (!(key in P.firstTry)) P.firstTry[key] = ok;
    P.last[key] = ok;
    if (ok) { if (P.mistakes[key]) { P.mistakes[key]--; if (P.mistakes[key] <= 0) delete P.mistakes[key]; } }
    else P.mistakes[key] = (P.mistakes[key] || 0) + 1;
    save();
  }

  // ---------- help toggle ----------
  const helpT = $("#helpToggle");
  function applyHelp() {
    document.body.classList.toggle("help-off", !P.help);
    helpT.checked = P.help;
    $("#helpLabel").textContent = P.help ? "English help is ON (reading + meaning)" : "English help is OFF (Kannada only, exam style)";
  }
  helpT.addEventListener("change", () => { P.help = helpT.checked; save(); applyHelp(); });

  // ---------- speech ----------
  let knVoice = null;
  function findVoice() {
    if (!("speechSynthesis" in window)) return;
    knVoice = speechSynthesis.getVoices().find(v => /^kn/i.test(v.lang)) || null;
  }
  if ("speechSynthesis" in window) { findVoice(); speechSynthesis.onvoiceschanged = findVoice; }
  function speakBtn(text) {
    if (!knVoice) return "";
    return `<button class="speak" data-say="${esc(text)}" aria-label="Listen">🔊</button>`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-say]");
    if (b && knVoice) { const u = new SpeechSynthesisUtterance(b.dataset.say); u.voice = knVoice; u.lang = knVoice.lang; u.rate = 0.8; speechSynthesis.cancel(); speechSynthesis.speak(u); }
  });

  // ---------- helpers ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, n) => shuffle(a).slice(0, n);
  const clean = w => w.replace(/[.,!?;:'"“”‘’()]/g, "");
  function words(kn) {
    return kn.split(/(\s+)/).map(t => /\s+/.test(t) ? t : `<span class="w" tabindex="0" data-w="${esc(t)}">${esc(t)}</span>`).join("");
  }
  // Kannada block: big text + reading + English
  function K(kn, en, opts = {}) {
    return `<div class="kblock"><div class="kn-text">${opts.plain ? esc(kn) : words(kn)}${speakBtn(kn)}</div>
      <div class="rd">${esc(translit(kn))}</div>${en ? `<div class="en-t">${esc(en)}</div>` : ""}</div>`;
  }
  function srcChips(keys) {
    return (keys || []).map(k => SRC[k] ? `<button class="chip" data-src="${k}">📖 ${esc(SRC[k].label)}</button>` : "").join("");
  }
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add("hidden"), 1600); }
  function popup(html) {
    const p = $("#popup"); p.innerHTML = `<div class="box"><button class="btn alt small close" data-close>✕</button>${html}</div>`; p.classList.remove("hidden");
  }
  $("#popup").addEventListener("click", e => { if (e.target.id === "popup" || e.target.closest("[data-close]")) $("#popup").classList.add("hidden"); });
  document.addEventListener("click", e => {
    const s = e.target.closest("[data-src]");
    if (s) { const r = SRC[s.dataset.src]; popup(`<h2>${esc(r.label)}</h2><img src="assets/sources/${r.img}.${r.ext || "jpg"}" alt="${esc(r.label)}"><p class="key">Pinch or open in a new tab to zoom. <a href="assets/sources/${r.img}.${r.ext || "jpg"}" target="_blank" rel="noopener">Open full size</a></p>`); return; }
    const w = e.target.closest(".w");
    if (w) {
      const word = clean(w.dataset.w); const m = GLOSSARY[word];
      popup(`<div class="kn-text">${esc(word)}${speakBtn(word)}</div><div class="rd" style="display:block">${esc(translit(word))}</div>
        <p>${m ? "Meaning: <b>" + esc(m) + "</b>" : "<span class='key'>No single-word meaning saved for this word. See the English line under the sentence.</span>"}</p>`);
    }
  });
  function burst(x, y) {
    for (let i = 0; i < 8; i++) {
      const s = document.createElement("div"); s.className = "burst"; s.textContent = ["⭐", "✨", "🌟", "💜"][i % 4];
      s.style.left = x + "px"; s.style.top = y + "px";
      s.style.setProperty("--dx", (Math.random() * 160 - 80) + "px"); s.style.setProperty("--dy", (Math.random() * -140 - 20) + "px");
      document.body.appendChild(s); setTimeout(() => s.remove(), 1000);
    }
  }
  const CHEERS = ["Super! 🌟", "Shabhash! 🎉", "Wow, Inaaya! ⭐", "Brilliant! 💜", "Yay! You got it! 🥳", "Sooo good! ✨"];
  const OOPS = ["Almost! Look at the right one 👀", "Nice try! We'll practise it again 💪", "Oops! Remember this one 🧠"];

  // ---------- question bank (built from data, nothing copied) ----------
  function bank(lessonIds) {
    const Q = [];
    LESSONS.filter(L => !lessonIds || lessonIds.includes(L.id)).forEach(L => {
      const start = Q.length;
      const allOpp = LESSONS.flatMap(x => x.opposites.map(o => o[1]));
      L.opposites.forEach((o, i) => Q.push({ key: `opp:${L.id}:${i}`, kind: "mcq", prompt: "ವಿರುದ್ಧ ಪದ ಯಾವುದು? (Opposite word)", kn: o[0], en: o[2], ans: o[1], ansEn: o[3], pool: allOpp, src: L.oppSrc }));
      const allMean = LESSONS.flatMap(x => (x.meanings || []).map(m => m[1]));
      (L.meanings || []).forEach((m, i) => Q.push({ key: `mean:${L.id}:${i}`, kind: "mcq", prompt: "ಅರ್ಥ ಏನು? (Meaning)", kn: m[0], en: m[2], ans: m[1], ansEn: m[2], pool: allMean.concat(["ಹೆದರು", "ಸತ್ಯ", "ಮೀನು"]), src: [m[3]] }));
      const allPl = (L.plurals || []).map(p => p[1]);
      (L.plurals || []).forEach((p, i) => Q.push({ key: `pl:${L.id}:${i}`, kind: "mcq", prompt: "ಬಹುವಚನ ಬರೆಯಿರಿ (Plural: many)", kn: p[0], en: p[2], ans: p[1], ansEn: p[3], pool: allPl.concat([p[0] + "ಗಳ", p[0] + "ಗಳನ್ನು"]), src: L.plSrc }));
      (L.birdSounds || []).forEach((b, i) => Q.push({ key: `bird:${i}`, kind: "mcq", prompt: "ಈ ಪಕ್ಷಿಯ ಕೂಗು ಯಾವುದು? (Which sound?)", kn: b[0], en: b[2], ans: b[1], ansEn: b[3], pool: L.birdSounds.map(x => x[1]), src: [L.birdSrc] }));
      (L.birdFill || []).forEach((b, i) => Q.push({ key: `bfill:${i}`, kind: "mcq", prompt: "ಬಿಟ್ಟ ಸ್ಥಳ ತುಂಬಿರಿ (Fill the blank)", kn: b[0] + " ____", en: b[2], ans: b[1], ansEn: b[3], pool: ["ಕೋಗಿಲೆ", "ಗೂಬೆ", "ನವಿಲು", "ಗೀಜಗ", "ಗಿಳಿ"], src: [L.birdFillSrc] }));
      (L.rhymes || []).forEach((r, i) => Q.push({ key: `rhyme:${i}`, kind: "mcq", prompt: "ಪ್ರಾಸ ಪದ ಯಾವುದು? (Rhyming word)", kn: r[0], en: GLOSSARY[r[0]] || "", ans: r[1], ansEn: GLOSSARY[r[1]] || "", pool: L.rhymes.map(x => x[1]).concat(["ಕೊಕ್ಕರೆ", "ಹಕ್ಕಿ"]), src: [L.rhymeSrc] }));
      (L.sayings || []).forEach((s, i) => Q.push({ key: `say:${L.id}:${i}`, kind: "mcq", prompt: "ವಾಕ್ಯ ಪೂರ್ಣಗೊಳಿಸಿ (Complete the saying)", kn: s.blank, en: s.en, ans: s.ans, ansEn: s.full, pool: LESSONS.flatMap(x => (x.sayings || []).map(y => y.ans)).concat(["ಚಿಕ್ಕದು"]), src: [s.src] }));
      (L.fill || []).forEach((f, i) => Q.push({ key: `fill:${L.id}:${i}`, kind: "mcq", prompt: "ಬಿಟ್ಟ ಸ್ಥಳ ತುಂಬಿರಿ (Fill the blank)", kn: f.s, en: f.en, ans: f.a, ansEn: "", pool: L.fill.map(x => x.a).concat(["ತಲೆ"]), src: [f.src] }));
      (L.fix || []).forEach((f, i) => Q.push({ key: `fix:${L.id}:${i}`, kind: "mcq", prompt: "ತಪ್ಪು ಸರಿಪಡಿಸಿ: ಸರಿಯಾದ ವಾಕ್ಯ ಯಾವುದು? (Pick the correct sentence)", kn: f.wrong, en: "Wrong sentence. Find the right one.", ans: f.right, ansEn: f.en, opts: [f.right, f.wrong], src: [L.fixSrc], wide: true }));
      (L.spellFix || []).forEach((f, i) => Q.push({ key: `spell:${i}`, kind: "mcq", prompt: "ಸರಿಯಾದ ಅಕ್ಷರ ಯಾವುದು? (Pick the correct spelling)", kn: f[0], en: "This sentence has spelling mistakes.", ans: f[1], ansEn: f[2], opts: [f[1], f[0]], src: [L.spellSrc], wide: true }));
      if (L.poem) {
        const lines = L.poem.filter(s => s.memorise).flatMap(s => s.lines);
        lines.forEach((ln, i) => { if (i % 4 !== 3) Q.push({ key: `next:${i}`, kind: "mcq", prompt: "ಮುಂದಿನ ಸಾಲು ಯಾವುದು? (What comes next in the poem?)", kn: ln.kn, en: ln.en, ans: lines[i + 1].kn, ansEn: lines[i + 1].en, pool: lines.map(x => x.kn), src: [L.poemSrc], wide: true }); });
        lines.forEach((ln, i) => {
          const ws = ln.kn.split(" "); const wi = ws.reduce((b, w, j) => clean(w).length > clean(ws[b]).length ? j : b, 0);
          const missing = clean(ws[wi]); const shown = ws.map((w, j) => j === wi ? "____" : w).join(" ");
          Q.push({ key: `gap:${i}`, kind: "mcq", prompt: "ಕವಿತೆಯ ಪದ ತುಂಬಿರಿ (Missing poem word)", kn: shown, en: ln.en, ans: missing, ansEn: GLOSSARY[missing] || "", pool: lines.flatMap(x => x.kn.split(" ").map(clean)).filter(w => w.length > 2), src: [L.poemSrc] });
        });
      }
      L.qa.forEach(q => Q.push({ key: `qa:${q.id}`, kind: "self", q, src: q.src }));
      if (L.poem) [0, 1].forEach(si => Q.push({ key: `order:${si}`, kind: "order", label: `Stanza ${si + 1} in order` }));
      for (let k = start; k < Q.length; k++) Q[k].lesson = L.id;
    });
    return Q;
  }
  function options(q) {
    if (q.opts) return shuffle(q.opts);
    const pool = [...new Set(q.pool.filter(x => x !== q.ans && x !== q.kn))];
    return shuffle([q.ans, ...pick(pool, 3)]);
  }

  // ---------- views ----------
  const routes = {};
  function go(name, arg) { window.scrollTo(0, 0); routes[name](arg); }
  $("#homeBtn").addEventListener("click", () => go("home"));

  routes.home = function () {
    const todayStars = P.days[today()] || 0; const pct = Math.min(100, Math.round(todayStars / DAILY_GOAL * 100));
    const mCount = Object.keys(P.mistakes).length; const st = streak();
    app.innerHTML = `
      <h1>Hi Inaaya! 👋</h1>
      <p class="sub">Small games, big stars. Exam: Lessons 8, 9, 10.</p>
      <div class="daily"><span>🎯 Today</span><div class="bar"><i style="width:${pct}%"></i></div><b>${todayStars}/${DAILY_GOAL}</b>${st > 1 ? `<span title="days in a row">🔥${st}</span>` : ""}</div>
      <div class="grid">
        <button class="tile big" data-go="play"><span class="emo">🎮</span><span><b>Quick game (5 min)</b><br><span class="en">10 mixed questions from all lessons</span></span></button>
        ${LESSONS.map(L => `<button class="tile" style="background:${L.color}" data-go="lesson" data-arg="${L.id}"><span class="emo">${L.emoji}</span><span class="kn">${L.kn}</span><span class="en">Lesson ${L.num}: ${esc(L.en)}</span></button>`).join("")}
        <button class="tile" style="background:#fff0c9" data-go="poem"><span class="emo">🎵</span><span class="kn">ಪದ್ಯ</span><span class="en">Poem trainer (stanzas 1 and 2)</span></button>
        <button class="tile" style="background:#ffe1f0" data-go="mistakes"><span class="emo">🩹</span><span class="kn">ತಪ್ಪುಗಳು</span><span class="en">Fix my mistakes ${mCount ? `(${mCount})` : "(none yet)"}</span></button>
        <button class="tile" style="background:#e6e0ff" data-go="kagunita"><span class="emo">🔤</span><span class="kn">ಕಾಗುಣಿತ</span><span class="en">Kagunita ಪ to ಹ</span></button>
        <button class="tile" style="background:#e3f6ff" data-go="progress"><span class="emo">📊</span><span class="kn">My progress</span><span class="en">Learnt, in progress, not started</span></button>
        <button class="tile" style="background:#f2f2f2" data-go="parent"><span class="emo">👨‍👧</span><span class="kn">For Papa</span><span class="en">Reading key, sources, things to check</span></button>
      </div>`;
  };
  app.addEventListener("click", e => {
    const b = e.target.closest("[data-go]"); if (b) go(b.dataset.go, b.dataset.arg);
  });

  // Lesson page with tabs
  routes.lesson = function (id, tab = "story") {
    const L = LESSONS.find(x => x.id === id);
    const tabs = [["story", "📖 Story"], ["qa", "❓ Questions"], ["words", "🔤 Words"], ["play", "🎮 Play"]];
    app.innerHTML = `<h1>${L.emoji} <span class="kn-text" style="font-size:1.4rem">${L.kn}</span></h1><p class="sub">Lesson ${L.num}: ${esc(L.en)}</p>
      <div class="tabs">${tabs.map(t => `<button data-tab="${t[0]}" class="${t[0] === tab ? "on" : ""}">${t[1]}</button>`).join("")}</div><div id="tabBody"></div>`;
    app.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => routes.lesson(id, b.dataset.tab)));
    const body = $("#tabBody");
    if (tab === "story") {
      body.innerHTML = `<div class="card"><div class="lbl">The story in English (for Papa to tell first)</div><ol class="story-en" style="display:block">${L.story.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
        ${L.poem ? `<button class="btn" data-go="poem">🎵 Open the poem</button>` : ""}</div>`;
      body.querySelector(".story-en").classList.remove("story-en"); // always show story text
    }
    if (tab === "qa") body.innerHTML = L.qa.map((q, i) => qaCard(q, i)).join("") + `<p class="key">Tip: Inaaya says or writes the answer on paper first, then taps "Show answer".</p>`;
    if (tab === "words") body.innerHTML = wordsView(L);
    if (tab === "play") { startRound(bank([L.id]), "Lesson " + L.num); return; }
    wireQA(body);
  };
  function qaCard(q, i) {
    return `<div class="card" data-qa="${q.id}">
      <span class="qtype">${esc(q.type)}</span> ${q.status === "check" ? `<span class="chip warn">Check with teacher</span>` : ""}
      <div class="lbl" style="margin-top:6px">Question ${i + 1}</div>${K(q.q, q.qEn)}
      <div class="row"><button class="btn" data-show>👀 Show answer</button></div>
      <div class="answer hidden"><div class="lbl">Answer (from her notebook)</div>${K(q.a, q.aEn)}
        ${q.note ? `<div class="note">📝 ${esc(q.note)}</div>` : ""}
        <div>${srcChips(q.src)}</div>
        <div class="row"><button class="btn ok" data-self="1">⭐ I knew it</button><button class="btn no" data-self="0">🔁 Practise again</button></div></div></div>`;
  }
  function wireQA(root) {
    root.querySelectorAll("[data-qa]").forEach(c => {
      c.querySelector("[data-show]").addEventListener("click", ev => { c.querySelector(".answer").classList.remove("hidden"); ev.target.classList.add("hidden"); });
      c.querySelectorAll("[data-self]").forEach(b => b.addEventListener("click", ev => {
        const ok = b.dataset.self === "1"; record("qa:" + c.dataset.qa, ok);
        if (ok) { addStar(); burst(ev.clientX, ev.clientY); toast(pick(CHEERS, 1)[0]); } else toast("Added to Fix my mistakes 💪");
        c.querySelectorAll("[data-self]").forEach(x => x.disabled = true);
      }));
    });
  }
  function pairTable(title, rows, sep, srcKeys, note) {
    return `<div class="card"><div class="lbl">${title}</div><table class="pairs">${rows.map(r => `<tr><td>${K(r[0], r[2], { plain: true })}</td><td class="x">${sep}</td><td>${K(r[1], r[3], { plain: true })}</td></tr>`).join("")}</table>
      ${note ? `<div class="note">📝 ${esc(note)}</div>` : ""}<div>${srcChips(srcKeys)}</div></div>`;
  }
  function wordsView(L) {
    let h = "";
    if (L.opposites.length) h += pairTable("ವಿರುದ್ಧಾರ್ಥಕ ಪದಗಳು · Opposites", L.opposites, "×", L.oppSrc, L.oppNote);
    if (L.meanings && L.meanings.length) h += pairTable("ಪದಗಳ ಅರ್ಥ · Meanings", L.meanings.map(m => [m[0], m[1], m[2], m[2]]), "=", [...new Set(L.meanings.map(m => m[3]))]);
    if (L.plurals) h += pairTable("ಬಹುವಚನ · Plurals (one → many)", L.plurals, "→", L.plSrc);
    if (L.rhymes) h += pairTable("ಪ್ರಾಸ ಪದಗಳು · Rhyming words", L.rhymes.map(r => [r[0], r[1], GLOSSARY[r[0]] || "", GLOSSARY[r[1]] || ""]), "~", [L.rhymeSrc]);
    if (L.birdSounds) h += pairTable("ಪಕ್ಷಿಗಳ ಕೂಗು · Bird sounds", L.birdSounds, "→", [L.birdSrc]);
    if (L.birdFill) h += pairTable("ಬಿಟ್ಟ ಸ್ಥಳ ತುಂಬಿರಿ · Which bird?", L.birdFill, "→", [L.birdFillSrc]);
    if (L.spellFix) h += pairTable("ಸರಿಯಾದ ಅಕ್ಷರ · Spelling fix (wrong → right)", L.spellFix.map(f => [f[0], f[1], "", f[2]]), "→", [L.spellSrc]);
    if (L.fill) h += `<div class="card"><div class="lbl">ಬಿಟ್ಟ ಸ್ಥಳ ತುಂಬಿರಿ · Fill the blanks</div>${L.fill.map(f => K(f.s.replace("____", f.a), f.en)).join("<hr>")}<div>${srcChips([L.fill[0].src])}</div></div>`;
    if (L.fix) h += `<div class="card"><div class="lbl">ತಪ್ಪು ಸರಿಪಡಿಸಿ · Correct the sentence</div>${L.fix.map(f => `<div class="en-t" style="display:block">❌ ${esc(f.wrong)}</div>${K(f.right, "✅ " + f.en)}${f.check ? `<div class="note">📝 ${esc(f.check)}</div>` : ""}`).join("<hr>")}<div>${srcChips([L.fixSrc])}</div></div>`;
    if (L.sayings) h += `<div class="card"><div class="lbl">ಶುಭನುಡಿ · Sayings</div>${L.sayings.map(s => K(s.full, s.en)).join("<hr>")}<div>${srcChips([...new Set(L.sayings.map(s => s.src))])}</div></div>`;
    if (L.bonusMeanings && L.bonusMeanings.length) h += pairTable("Extra: textbook word box (only if time)", L.bonusMeanings.map(m => [m[0], m[1], m[2], ""]), "=", [L.bonusSrc]);
    return h;
  }

  // ---------- quiz engine ----------
  routes.play = () => startRound(bank(), "Quick game");
  routes.mistakes = function () {
    const keys = Object.keys(P.mistakes);
    if (!keys.length) { app.innerHTML = `<div class="done"><div class="big">🌈</div><h1>No mistakes to fix!</h1><p class="sub">Play a quick game and come back.</p><button class="btn" data-go="play">🎮 Quick game</button></div>`; return; }
    const all = bank(); startRound(all.filter(q => keys.includes(q.key)), "Fix my mistakes", true);
  };
  function startRound(pool, title, isFix) {
    pool = pool.filter(q => q.kind !== "order");
    // Prefer questions she has missed, then unseen ones, then the rest.
    const weight = q => (P.mistakes[q.key] ? 0 : (q.key in P.firstTry ? 2 : 1)) + Math.random();
    const qs = pool.slice().sort((a, b) => weight(a) - weight(b)).slice(0, isFix ? 12 : 10);
    let i = 0, got = 0;
    const next = () => {
      if (i >= qs.length) return finish();
      const q = qs[i];
      app.innerHTML = `<div class="qhead"><span>${esc(title)}</span><span>${i + 1} / ${qs.length}</span></div><div class="progress"><i style="width:${i / qs.length * 100}%"></i></div><div class="card" id="qcard"></div>`;
      (q.kind === "self" ? selfQ : mcqQ)(q, $("#qcard"), ok => { if (ok) got++; i++; next(); });
    };
    const finish = () => {
      const msg = got === qs.length ? "PERFECT! 🏆" : got >= qs.length * 0.7 ? "Great job! 🎉" : "Good practice! 💪";
      app.innerHTML = `<div class="done"><div class="big">${got === qs.length ? "🏆" : "🌟"}</div><h1>${msg}</h1><p class="sub">You got ${got} out of ${qs.length}. Stars today: ${P.days[today()] || 0}</p>
        <div class="row" style="justify-content:center"><button class="btn" id="again">🔁 Play again</button>${Object.keys(P.mistakes).length ? `<button class="btn no" data-go="mistakes">🩹 Fix mistakes</button>` : ""}<button class="btn alt" data-go="home">🏠 Home</button></div></div>`;
      $("#again").addEventListener("click", () => startRound(pool, title, isFix));
    };
    next();
  }
  function mcqQ(q, el, done) {
    const opts = options(q);
    el.innerHTML = `<div class="prompt">${esc(q.prompt)}</div>${K(q.kn, q.en, { plain: true })}
      <div class="opts ${q.wide ? "" : "two"}">${opts.map((o, j) => `<button class="opt" data-o="${j}"><div class="kn-text">${esc(o)}</div><div class="rd">${esc(translit(o))}</div></button>`).join("")}</div>
      <div id="fb"></div>`;
    el.querySelectorAll(".opt").forEach(b => b.addEventListener("click", ev => {
      const chosen = opts[+b.dataset.o]; const ok = chosen === q.ans;
      el.querySelectorAll(".opt").forEach(x => { x.disabled = true; if (opts[+x.dataset.o] === q.ans) x.classList.add("right"); });
      if (!ok) b.classList.add("wrong");
      record(q.key, ok);
      if (ok) { addStar(); burst(ev.clientX, ev.clientY); }
      $("#fb").innerHTML = `<div class="cheer ${ok ? "good" : "oops"}">${ok ? pick(CHEERS, 1)[0] : pick(OOPS, 1)[0]}</div>
        ${q.ansEn ? `<div class="en-t">✅ ${esc(q.ansEn)}</div>` : ""}<div>${srcChips(q.src)}</div>
        <div class="row"><button class="btn" id="nx">Next ➜</button></div>`;
      $("#nx").addEventListener("click", () => done(ok));
    }));
  }
  function selfQ(q, el, done) {
    const Q = q.q;
    el.innerHTML = `<div class="prompt">✏️ Say it or write it on paper, then check!</div><span class="qtype">${esc(Q.type)}</span>${K(Q.q, Q.qEn)}
      <div class="row"><button class="btn" id="sh">👀 Show answer</button></div><div id="ans" class="answer hidden">${K(Q.a, Q.aEn)}<div>${srcChips(Q.src)}</div>
      <div class="row"><button class="btn ok" data-s="1">⭐ I got it right</button><button class="btn no" data-s="0">🔁 Not yet</button></div></div>`;
    $("#sh").addEventListener("click", ev => { $("#ans").classList.remove("hidden"); ev.target.classList.add("hidden"); });
    el.querySelectorAll("[data-s]").forEach(b => b.addEventListener("click", ev => {
      const ok = b.dataset.s === "1"; record(q.key, ok); if (ok) { addStar(); burst(ev.clientX, ev.clientY); }
      done(ok);
    }));
  }

  // ---------- poem trainer ----------
  routes.poem = function (mode = "read") {
    const L = LESSONS.find(x => x.poem);
    const modes = [["read", "📖 Read"], ["hide", "🙈 Hide & say"], ["order", "🧩 Put in order"], ["game", "🎮 Poem game"]];
    app.innerHTML = `<h1>🎵 <span class="kn-text" style="font-size:1.4rem">${L.kn}</span></h1><p class="sub">${L.poet} · Learn stanzas 1 and 2 by heart.</p>
      <div class="tabs">${modes.map(m => `<button data-m="${m[0]}" class="${m[0] === mode ? "on" : ""}">${m[1]}</button>`).join("")}</div><div id="pb"></div>`;
    app.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => routes.poem(b.dataset.m)));
    const pb = $("#pb");
    const mem = L.poem.filter(s => s.memorise);
    if (mode === "read") {
      pb.innerHTML = L.poem.map((s, si) => `<div class="card"><div class="lbl">Stanza ${si + 1} ${s.memorise ? "⭐ learn by heart" : "· read and understand"}</div>
        ${s.lines.map((ln, li) => `<div class="pline"><span class="n">${li + 1}</span><div class="body">${K(ln.kn, ln.en)}</div></div>`).join("")}</div>`).join("")
        + `<div class="note">📝 ${esc(L.poemNote)}</div><div>${srcChips([L.poemSrc])}</div>`;
    }
    if (mode === "hide") {
      pb.innerHTML = `<p class="key">Say each line from memory. Tap a line to peek. Tap "Hide more" to make it harder.</p>` +
        mem.map((s, si) => `<div class="card"><div class="lbl">Stanza ${si + 1}</div>${s.lines.map((ln, li) => `<div class="pline peek" data-l="${si}-${li}"><span class="n">${li + 1}</span><div class="body">${K(ln.kn, ln.en, { plain: true })}</div></div>`).join("")}</div>`).join("")
        + `<div class="row"><button class="btn" id="hm">🙈 Hide more</button><button class="btn alt" id="sa">👀 Show all</button><button class="btn ok" id="done">⭐ I said it all!</button></div>`;
      let level = 0; const lines = [...pb.querySelectorAll(".peek")];
      const apply = () => lines.forEach((p, k) => p.classList.toggle("blur", level >= 3 || (level === 1 && k % 2 === 1) || (level === 2 && k % 4 !== 0)));
      lines.forEach(p => p.addEventListener("click", () => p.classList.toggle("blur")));
      $("#hm").addEventListener("click", () => { level = Math.min(3, level + 1); apply(); toast(["", "Every 2nd line hidden", "Only first lines shown", "All hidden! 💪"][level]); });
      $("#sa").addEventListener("click", () => { level = 0; apply(); });
      $("#done").addEventListener("click", ev => { record("say:poem", true); addStar(3); burst(ev.clientX, ev.clientY); toast("3 stars! Poem star! 🌟"); });
    }
    if (mode === "order") {
      let si = 0;
      const run = () => {
        const s = mem[si]; const sh = shuffle(s.lines.map((l, k) => k)); const picked = [];
        pb.innerHTML = `<div class="card"><div class="lbl">Stanza ${si + 1}: tap the lines in the right order</div><div class="order-picked" id="op"></div><div class="opts order-list" id="ol">${sh.map(k => `<button class="opt" data-k="${k}"><div class="kn-text">${esc(s.lines[k].kn)}</div><div class="rd">${esc(translit(s.lines[k].kn))}</div></button>`).join("")}</div><div id="fb"></div></div>`;
        pb.querySelectorAll("#ol .opt").forEach(b => b.addEventListener("click", ev => {
          const k = +b.dataset.k;
          if (k === picked.length) { picked.push(k); b.classList.add("right"); b.disabled = true; $("#op").innerHTML += `<div class="pline"><span class="n">${k + 1}</span><div class="body kn-text" style="font-size:1.2rem">${esc(s.lines[k].kn)}</div></div>`; }
          else { b.classList.add("wrong"); setTimeout(() => b.classList.remove("wrong"), 500); record(`order:${si}`, false); }
          if (picked.length === 4) { record(`order:${si}`, true); addStar(2); burst(ev.clientX, ev.clientY); $("#fb").innerHTML = `<div class="cheer good">Stanza ${si + 1} done! +2 ⭐</div><div class="row"><button class="btn" id="nx">${si === 0 ? "Stanza 2 ➜" : "Again 🔁"}</button></div>`; $("#nx").addEventListener("click", () => { si = (si + 1) % mem.length; run(); }); }
        }));
      };
      run();
    }
    if (mode === "game") { startRound(bank(["l9"]).filter(q => /^(next|gap|rhyme):/.test(q.key)), "Poem game"); }
  };

  // ---------- kagunita ----------
  routes.kagunita = function (c = "ಪ", tab = "chart") {
    const K2 = KAGUNITA;
    app.innerHTML = `<h1>🔤 ಕಾಗುಣಿತ</h1><p class="sub">Kagunita ಪ to ಹ. Pick a letter.</p>
      <div class="cons">${K2.consonants.map(x => `<button data-c="${x}" class="${x === c ? "on" : ""}">${x}</button>`).join("")}</div>
      <div class="tabs"><button data-t="chart" class="${tab === "chart" ? "on" : ""}">📋 Chart</button><button data-t="game" class="${tab === "game" ? "on" : ""}">🎮 Game</button></div><div id="kb"></div>
      <div class="note">📝 ${esc(K2.note)}</div>`;
    app.querySelectorAll("[data-c]").forEach(b => b.addEventListener("click", () => routes.kagunita(b.dataset.c, tab)));
    app.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => routes.kagunita(c, b.dataset.t)));
    const letters = K2.signs.map(s => c + s);
    if (tab === "chart") {
      $("#kb").innerHTML = `<div class="card"><div class="kg">${letters.map(l => `<button data-say="${l}"><div class="kn-text">${l}</div><small>${esc(translit(l))}</small></button>`).join("")}</div></div>`;
    } else {
      let n = 0;
      const round = () => {
        const all = K2.consonants.flatMap(x => K2.signs.map(s => x + s));
        const target = Math.random() < 0.6 ? pick(letters, 1)[0] : pick(all, 1)[0];
        const opts = shuffle([target, ...pick(all.filter(x => x !== target && (x[0] === target[0] || Math.random() < 0.3)), 3)]);
        $("#kb").innerHTML = `<div class="card"><div class="prompt">Which letter says “${esc(translit(target))}”?</div><div class="opts two">${opts.map(o => `<button class="opt" data-o="${o}"><div class="kn-text" style="font-size:2rem">${o}</div></button>`).join("")}</div><div id="fb"></div></div>`;
        $("#kb").querySelectorAll(".opt").forEach(b => b.addEventListener("click", ev => {
          const ok = b.dataset.o === target;
          $("#kb").querySelectorAll(".opt").forEach(x => { x.disabled = true; if (x.dataset.o === target) x.classList.add("right"); });
          if (!ok) b.classList.add("wrong"); else { addStar(); burst(ev.clientX, ev.clientY); }
          record(`kg:${target}`, ok); n++; $("#fb").innerHTML = `<div class="cheer ${ok ? "good" : "oops"}">${ok ? pick(CHEERS, 1)[0] : "It is " + target}</div><div class="row"><button class="btn" id="nx">Next ➜</button></div>`;
          $("#nx").addEventListener("click", round);
        }));
      };
      round();
    }
  };

  // ---------- progress ----------
  const GROUPS = [
    ["qa", "❓ Questions & answers"], ["opp", "↔️ Opposites"], ["mean", "📘 Meanings"], ["pl", "➕ Plurals"],
    ["next", "🎵 Poem: next line"], ["gap", "🎵 Poem: missing word"], ["order", "🧩 Poem: line order"], ["rhyme", "🎶 Rhyming words"],
    ["bird", "🐦 Bird sounds"], ["bfill", "🐦 Which bird?"], ["say", "💬 Sayings"], ["fill", "✏️ Fill the blanks"], ["fix", "🛠️ Correct the sentence"], ["spell", "🛠️ Spelling fix"],
  ];
  function state(keys) {
    const done = keys.filter(k => P.last[k] === true).length, tried = keys.filter(k => k in P.last).length;
    const st = done === keys.length ? "done" : tried ? "prog" : "todo";
    return { done, tried, total: keys.length, st };
  }
  const PILL = { done: "✅ Learnt", prog: "🟡 In progress", todo: "⚪ Not started" };
  const PILLC = { done: "#e9f9ef", prog: "#fff4d1", todo: "#f2f2f2" };
  function itemName(q) {
    if (q.kind === "self") return q.q.q;
    if (q.kind === "order") return q.label;
    return q.kn.replace("____", "…");
  }
  routes.progress = function (open) {
    const Q = bank(); const sum = { done: 0, prog: 0, todo: 0 };
    let h = `<h1>📊 What Inaaya has studied</h1><p class="sub">✅ Learnt = right the last time she tried. 🟡 = tried, still practising. ⚪ = not tried yet. Tap a row to see the items.</p>`;
    const lessonBlocks = LESSONS.map(L => {
      const lq = Q.filter(q => q.lesson === L.id);
      const ls = state(lq.map(q => q.key));
      const rows = GROUPS.map(([g, name]) => {
        const gq = lq.filter(q => q.key.split(":")[0] === g); if (!gq.length) return "";
        const s = state(gq.map(q => q.key)); sum[s.st]++;
        const id = L.id + "-" + g;
        const items = gq.map(q => { const v = P.last[q.key]; return `<li>${v === true ? "✅" : v === false ? "🟡" : "⚪"} <span class="kn-text" style="font-size:1.05rem">${esc(itemName(q))}</span></li>`; }).join("");
        return `<details ${open === id ? "open" : ""} style="border-bottom:1px solid var(--line);padding:8px 0"><summary style="display:flex;justify-content:space-between;gap:8px;cursor:pointer"><span>${name}</span><span style="background:${PILLC[s.st]};border-radius:99px;padding:2px 10px;white-space:nowrap">${PILL[s.st]} ${s.done}/${s.total}</span></summary><ul style="list-style:none;padding-left:4px;margin:8px 0">${items}</ul></details>`;
      }).join("");
      return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b>${L.emoji} Lesson ${L.num}: <span class="kn-text" style="font-size:1.1rem">${L.kn}</span></b><span>${Math.round(ls.done / ls.total * 100)}%</span></div>
        <div class="progress"><i style="width:${ls.done / ls.total * 100}%"></i></div>${rows}
        <div class="row"><button class="btn small" data-go="lesson" data-arg="${L.id}">Open lesson</button></div></div>`;
    }).join("");
    const kg = KAGUNITA.consonants.map(c => { const keys = KAGUNITA.signs.map(s => "kg:" + c + s); const s = state(keys); sum[s.st]++; return `<span class="chip" style="background:${PILLC[s.st]}"><span class="kn-text" style="font-size:1.1rem">${c}</span> ${s.done}/${s.total}</span>`; }).join("");
    const poemSaid = P.last["say:poem"] ? "✅ She has said stanzas 1 and 2 from memory (Hide & say)." : "⚪ Not yet said from memory in Hide & say.";
    h += `<div class="daily" style="justify-content:space-around"><span>Sections: ✅ ${sum.done} learnt</span><span>🟡 ${sum.prog} in progress</span><span>⚪ ${sum.todo} not started</span></div>`;
    h += lessonBlocks + `<div class="card"><b>🎵 Poem by heart</b><p class="key">${poemSaid}</p><b>🔤 Kagunita (letters right in the game)</b><div>${kg}</div></div>`;
    app.innerHTML = h;
  };

  // ---------- parent page ----------
  routes.parent = function () {
    const ft = Object.entries(P.firstTry); const firstOk = ft.filter(x => x[1]).length;
    const checks = [];
    LESSONS.forEach(L => {
      L.qa.filter(q => q.status === "check" || q.note).forEach(q => checks.push(`Lesson ${L.num}: ${q.qEn} ${q.note || ""}`));
      if (L.oppNote) checks.push(`Lesson ${L.num}: ${L.oppNote}`);
      (L.fix || []).filter(f => f.check).forEach(f => checks.push(`Lesson ${L.num}: ${f.check}`));
      if (L.poemNote) checks.push(`Poem: ${L.poemNote}`);
    });
    checks.push("Kagunita: " + KAGUNITA.note);
    app.innerHTML = `<h1>👨‍👧 For Papa</h1>
      <div class="card"><div class="lbl">How to read the English letters</div><div class="key">
        Read it like English, slowly. <b>aa ee oo</b> are long sounds (b<b>aa</b>, s<b>ee</b>, f<b>oo</b>d). <b>ē ō</b> are long e and o (like "they", "go"). Short <b>a</b> sounds like the "u" in "cup".<br>
        <b>Capital T D N L</b> = curl the tongue back (hard sound, like Indian English "T" in "table"). Small <b>t d n l</b> = tongue touches the teeth (soft, like "th" in "thin" but sharp).<br>
        <b>LL</b> in beLLooru is a long curled L. Double letters (kk, tt, ll) are held a little longer.<br>
        Tap any Kannada word to see it alone with its meaning. ${knVoice ? "🔊 buttons use this device's Kannada voice." : "This device has no Kannada voice, so there are no sound buttons (no fake English-voice audio)."}</div></div>
      <div class="card"><div class="lbl">Daily plan (about 15 minutes)</div><ol class="key">
        <li>Read one lesson's Story tab to her in English.</li>
        <li>Questions tab with English help ON. Then switch it OFF and do them again.</li>
        <li>One Quick game, then Fix my mistakes.</li>
        <li>Poem: Hide & say, 2 times a day until stanzas 1 and 2 are perfect.</li>
        <li>Last day: English help OFF for everything (exam style), and she writes 3 answers on paper.</li></ol></div>
      <div class="card"><div class="lbl">Progress</div><p>⭐ ${P.stars} stars · First-try correct: ${firstOk} of ${ft.length} questions tried · Mistakes to fix: ${Object.keys(P.mistakes).length}</p>
        <button class="btn alt small" id="reset">Reset all progress</button></div>
      <div class="card"><div class="lbl">Please check these with the teacher or notebook</div><ul class="key">${checks.map(c => `<li>${esc(c)}</li>`).join("")}</ul></div>
      <div class="card"><div class="lbl">Original photos</div>${Object.keys(SRC).map(k => `<button class="chip" data-src="${k}">📖 ${esc(SRC[k].label)}</button>`).join("")}
        <p class="key">All answers come from her notebook, the textbook and the November worksheet. The reading (English letters) is made by the app from the Kannada, so it always matches the Kannada exactly.</p></div>`;
    $("#reset").addEventListener("click", ev => { if (ev.target.dataset.sure !== "1") { ev.target.dataset.sure = "1"; ev.target.textContent = "Tap again to really reset"; return; } { P = Object.assign(load(), { stars: 0, mistakes: {}, firstTry: {}, days: {} }); save(); paintStars(); routes.parent(); } });
  };

  // ---------- start ----------
  applyHelp(); paintStars(); go("home");
  window.__test = { bank, translit, LESSONS };
})();

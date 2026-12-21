/* Inaaya's Kannada Club: app logic. Plain JS, no build step. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app");
  // The player (profiles.js). No player yet means the "Who is studying?" screen is showing, so the app waits.
  const ME = window.PROFILE; if (!ME) return;
  const NAME = ME.name;
  // What this child calls their parent: Inaaya says "Uppa"; each friend picks their own word on their profile.
  const PA = (ME.parent || "").trim() || (ME.id === "inaaya" ? "Uppa" : "Papa");
  // Subject: "kn" (Kannada) or "hi" (Hindi). subject.js has already loaded the right LESSONS before this runs.
  const HI = window.SUBJECT === "hi";
  const LNAME = HI ? "Hindi" : "Kannada";
  const LCODE = HI ? "hi" : "kn";
  const POEM_KEY = HI ? "poemAudio-hi" : "poemAudio";
  const STORE = PROF.storeKey(HI ? "hi" : "kn", ME.id);
  const HAS_KG = !HI && typeof KAGUNITA !== "undefined";
  const HAS_POEM = () => LESSONS.some(L => L.poem);
  const PENDING = HI ? (window.HI_DATA.PENDING || []) : [];
  // Section and game labels in the subject's own language (English in brackets for Papa)
  const T = HI ? {
    opp: "विलोम शब्द क्या है? (Opposite word)", mean: "अर्थ क्या है? (Meaning)", pl: "बहुवचन लिखो (Plural: many)",
    next: "अगली पंक्ति कौन-सी है? (What comes next in the poem?)", gap: "कविता का शब्द भरो (Missing poem word)",
    say: "वाक्य पूरा करो (Complete the sentence)", fill: "रिक्त स्थान भरो (Fill the blank)", fix: "सही वाक्य कौन-सा है? (Pick the correct sentence)", spell: "सही वर्तनी कौन-सी है? (Pick the correct spelling)",
    hOpp: "विलोम शब्द · Opposites", hMean: "शब्द-अर्थ · Meanings", hPl: "वचन · Plurals (one → many)", hFill: "रिक्त स्थान भरो · Fill the blanks", hFix: "सही वाक्य · Correct the sentence",
    poem: "कविता", mistakes: "गलतियाँ", test: "परीक्षा", firstLine: n => `कविता ${n}: पहली पंक्ति ?`, hello: ME.id === "inaaya" ? "नमस्ते, इनाया" : "नमस्ते, " + NAME,
  } : {
    opp: "ವಿರುದ್ಧ ಪದ ಯಾವುದು? (Opposite word)", mean: "ಅರ್ಥ ಏನು? (Meaning)", pl: "ಬಹುವಚನ ಬರೆಯಿರಿ (Plural: many)",
    next: "ಮುಂದಿನ ಸಾಲು ಯಾವುದು? (What comes next in the poem?)", gap: "ಕವಿತೆಯ ಪದ ತುಂಬಿರಿ (Missing poem word)",
    say: "ವಾಕ್ಯ ಪೂರ್ಣಗೊಳಿಸಿ (Complete the saying)", fill: "ಬಿಟ್ಟ ಸ್ಥಳ ತುಂಬಿರಿ (Fill the blank)", fix: "ತಪ್ಪು ಸರಿಪಡಿಸಿ: ಸರಿಯಾದ ವಾಕ್ಯ ಯಾವುದು? (Pick the correct sentence)", spell: "ಸರಿಯಾದ ಅಕ್ಷರ ಯಾವುದು? (Pick the correct spelling)",
    hOpp: "ವಿರುದ್ಧಾರ್ಥಕ ಪದಗಳು · Opposites", hMean: "ಪದಗಳ ಅರ್ಥ · Meanings", hPl: "ಬಹುವಚನ · Plurals (one → many)", hFill: "ಬಿಟ್ಟ ಸ್ಥಳ ತುಂಬಿರಿ · Fill the blanks", hFix: "ತಪ್ಪು ಸರಿಪಡಿಸಿ · Correct the sentence",
    poem: "ಪದ್ಯ", mistakes: "ತಪ್ಪುಗಳು", test: "ಪರೀಕ್ಷೆ", firstLine: n => `ಪದ್ಯ ${n}: ಮೊದಲ ಸಾಲು ?`, hello: ME.id === "inaaya" ? "ನಮಸ್ಕಾರ, ಇನಾಯಾ" : "ನಮಸ್ಕಾರ, " + NAME,
  };
  const DAILY_GOAL = 60;

  // ---------- progress ----------
  const dkey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => dkey(new Date());
  let P = load();
  function load() {
    try { return Object.assign({ stars: 0, mistakes: {}, firstTry: {}, last: {}, days: {}, help: true }, JSON.parse(localStorage.getItem(STORE) || "{}")); }
    catch (e) { return { stars: 0, mistakes: {}, firstTry: {}, days: {}, help: true }; }
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(P)); } catch (e) {} if (typeof pushSoon === "function") pushSoon(); }
  function dstat() { P.dstat = P.dstat || {}; const k = today(); const d = (P.dstat[k] = P.dstat[k] || { n: 0, ok: 0, miss: [], nudges: 0, idle: 0, active: 0 }); d.miss = d.miss || []; return d; }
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
  function record(key, ok, picked) {
    try { const lid = lessonOf(key); if (lid) { const now = Date.now(), gap = Math.min(180, Math.max(0, (now - (record.t || now)) / 1000)); P.time = P.time || {}; P.time[lid] = Math.round((P.time[lid] || 0) + gap); const d = today() + ":" + lid; P.time[d] = Math.round((P.time[d] || 0) + gap); record.t = now; } } catch (e) {}
    if (!(key in P.firstTry)) P.firstTry[key] = ok;
    P.last[key] = ok;
    { const d = dstat(); d.n++; if (ok) d.ok++; else if (!d.miss.includes(key)) d.miss = d.miss.concat([key]).slice(-10); }
    P.log = (P.log || []).concat([Object.assign({ t: Date.now(), k: key, ok }, !ok && picked ? { w: picked } : {})]).slice(-80);
    P.run = P.run || {}; P.run[key] = ok ? (P.run[key] || 0) + 1 : 0;
    if (!ok && picked) { P.wrong = P.wrong || {}; const arr = (P.wrong[key] = P.wrong[key] || []); arr.push(picked); if (arr.length > 5) arr.shift(); }
    if (ok) { if (P.mistakes[key]) { P.mistakes[key]--; if (P.mistakes[key] <= 0) delete P.mistakes[key]; } }
    else P.mistakes[key] = (P.mistakes[key] || 0) + 1;
    save();
  }

  // ---------- help toggle ----------
  const helpT = $("#helpToggle");
  function applyHelp() {
    document.body.classList.toggle("help-off", !P.help);
    helpT.checked = P.help;
    $("#helpLabel").textContent = P.help ? "English help is ON (reading + meaning)" : `English help is OFF (${LNAME} only, exam style)`;
  }
  helpT.addEventListener("change", () => { P.help = helpT.checked; save(); applyHelp(); });

  // ---------- speech ----------
  let knVoice = null;
  function findVoice() {
    if (!("speechSynthesis" in window)) return;
    knVoice = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith(LCODE)) || null;
  }
  if ("speechSynthesis" in window) { findVoice(); speechSynthesis.onvoiceschanged = findVoice; }
  function speakBtn(text) {
    return `<button class="speak" data-say="${esc(text)}" aria-label="Listen">🔊</button>`;
  }
  // Kannada speech: device voice if Chrome lists one, else Google's online voice (no key), else ask the system engine by language.
  let curAud = null;
  function stopSpeak() { try { speechSynthesis.cancel(); } catch (e) {} try { if (teacherSay.src) { teacherSay.src.onended = null; teacherSay.src.stop(); teacherSay.src = null; } } catch (e) {} if (curAud) { curAud.onended = curAud.onerror = null; curAud.pause(); curAud = null; } }
  function chunks(t) { const out = []; String(t).split(/(?<=[.!?।,;:\n])\s*/).forEach(p => { while (p.length > 180) { const k = p.lastIndexOf(" ", 180); out.push(p.slice(0, k > 0 ? k : 180)); p = p.slice(k > 0 ? k + 1 : 180); } if (p.trim()) out.push(p); }); return out; }
  // Device voice. Android Chrome often lists a voice (Hindi especially) that then stays silent, so a watchdog
  // gives up after 2.5 s without "start" and reports failure, and the caller moves on to the next way.
  function sysSpeak(text, rate, onend) {
    if (!("speechSynthesis" in window)) { onend && onend(false); return; }
    let done = false; const fin = ok => { if (done) return; done = true; clearTimeout(dog); onend && onend(ok); };
    const u = new SpeechSynthesisUtterance(text); if (knVoice) u.voice = knVoice; u.lang = knVoice ? knVoice.lang : LCODE + "-IN"; u.rate = rate;
    let started = false; u.onstart = () => { started = true; };
    u.onend = () => fin(started); u.onerror = () => fin(false);
    const dog = setTimeout(() => { if (!started) { try { speechSynthesis.cancel(); } catch (e) {} fin(false); } }, 2500);
    setTimeout(() => speechSynthesis.speak(u), 60); // a short gap after cancel(): Chrome on Android drops an utterance spoken right after cancel()
  }
  // Order: Google's online voice first (this is what works on Inaaya's tablet for Kannada), then the device voice.
  // If the device voice failed once, remember it for this visit and skip it.
  let sysBad = false;
  // Saved MP3s (audio/<lang>/<key>.mp3, made by tools/) play first: they work on any tablet, even offline once heard.
  const SAVED = {}; const CK = window.CALLS;
  if (location.protocol !== "file:") [LCODE, "en"].forEach(l => fetch(`audio/${l}/have.json`).then(r => r.ok ? r.json() : []).then(a => { SAVED[l] = new Set(a); }).catch(() => {}));
  function playSaved(lang, text, rate, onok, onfail) {
    const k = CK && CK.audioKey(text); if (!k || !SAVED[lang] || !SAVED[lang].has(k)) return false;
    const a = new Audio(`audio/${lang}/${k}.mp3`); a.playbackRate = rate && rate < 0.8 ? 0.9 : 1; curAud = a;
    a.onended = () => { curAud = null; onok && onok(); };
    a.onerror = () => { a.onerror = null; curAud = null; onfail && onfail(); };
    a.play().catch(() => { if (a.onerror) a.onerror(); });
    return true;
  }
  const TTS = [(tl, sp, q) => `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=${tl}&ttsspeed=${sp}&q=${encodeURIComponent(q)}`,
               (tl, sp, q) => `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&ttsspeed=${sp}&q=${encodeURIComponent(q)}`];
  let ttsI = 0; // the online voice that worked last
  function playOnline(tl, sp, parts, onok, onfail) {
    let i = 0, tried = 0, h = ttsI;
    const next = () => {
      if (i >= parts.length) { curAud = null; onok && onok(); return; }
      const a = new Audio(TTS[h](tl, sp, parts[i])); curAud = a;
      a.onended = () => { i++; tried = 0; next(); };
      a.onerror = () => { a.onerror = null; curAud = null; if (++tried < TTS.length) { h = (h + 1) % TTS.length; ttsI = h; next(); } else onfail && onfail(i); };
      a.play().catch(() => { if (a.onerror) a.onerror(); });
    };
    next();
  }
  // AI teacher voice (Gemini, through our Vercel helper). Each line is made once and kept on this tablet.
  // If the helper is busy or over its daily limit, we skip it for a while and use the other voices.
  let aiVoiceRest = 0;
  // opt.force (whispers): try even while resting. aiVoice.why keeps the last reason it did not play, for Papa's page.
  async function aiVoice(text, lang, onok, onfail, opt) {
    const fail = why => { aiVoice.why = why; onfail && onfail(); };
    const force = opt && opt.force;
    if (!window.AI_URL) return fail("off");
    if (String(text).length > 240) return fail("long");
    if (!force && (!navigator.onLine || Date.now() < aiVoiceRest)) return fail("rest");
    const key = "https://ai-voice.local/v2/" + lang + "/" + (CK ? CK.audioKey(text) : encodeURIComponent(text));
    let blob = null;
    try { const c = await caches.open("ai-voice"); const hit = await c.match(key); if (hit) blob = await hit.blob(); } catch (e) {}
    if (!blob) {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 25000);
      try {
        const r = await fetch(String(window.AI_URL).replace(/\/+$/, "") + "/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal, body: JSON.stringify({ op: "speak", lang, text }) });
        const j = await r.json().catch(() => null); clearTimeout(t);
        if (!r.ok || !j || !/^data:audio\/wav;base64,/.test(j.audio || "")) {
          aiVoiceRest = Date.now() + (r.status === 429 ? 600000 : 60000);
          return fail("http " + r.status + (j && j.detail ? " " + j.detail : ""));
        }
        blob = await (await fetch(j.audio)).blob();
        try { const c = await caches.open("ai-voice"); await c.put(key, new Response(blob, { headers: { "Content-Type": "audio/wav" } })); } catch (e) {}
      } catch (e) { clearTimeout(t); aiVoiceRest = Date.now() + 60000; return fail(e && e.name === "AbortError" ? "timeout" : "network"); }
    }
    aiVoice.why = "";
    // Play through an <audio> tag; if the tablet blocks that, play the same clip through Web Audio.
    const viaCtx = async () => {
      try {
        const ctx = teacherSay.ctx || (teacherSay.ctx = new (window.AudioContext || window.webkitAudioContext)());
        if (ctx.state === "suspended") { try { await ctx.resume(); } catch (e) {} }
        if (ctx.state !== "running") return fail("play blocked");
        const buf = await new Promise((ok, no) => ctx.decodeAudioData(clipBuf, ok, no));
        const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); teacherSay.src = src;
        src.onended = () => { teacherSay.src = null; onok && onok(); }; src.start();
      } catch (e) { fail("play " + (e && e.name || "error")); }
    };
    let clipBuf = null;
    try { clipBuf = await blob.arrayBuffer(); } catch (e) {}
    stopSpeak(); const a = new Audio(URL.createObjectURL(blob)); curAud = a;
    a.onended = () => { curAud = null; onok && onok(); };
    a.onerror = () => { a.onerror = null; curAud = null; clipBuf ? viaCtx() : fail("play error"); };
    a.play().catch(() => { if (a.onerror) a.onerror(); });
  }
  function speak(text, opt) {
    opt = opt || {}; const rate = opt.rate || 0.8, onend = opt.onend;
    stopSpeak();
    const parts = chunks(text);
    const viaSystem = from => sysBad ? (onend && onend(false), soundHelp()) : sysSpeak(parts.slice(from).join(" "), rate, ok => { if (!ok) { sysBad = true; soundHelp(); } onend && onend(ok); });
    const viaAI = from => aiVoice(parts.slice(from || 0).join(" "), LCODE, () => onend && onend(true), () => viaSystem(from || 0));
    const online = () => navigator.onLine ? playOnline(LCODE, rate < 0.8 ? "0.6" : "0.9", parts, () => onend && onend(true), viaAI) : viaSystem(0);
    if (playSaved(LCODE, text, rate, () => onend && onend(true), online)) return;
    // A sentence without its own file: say it word by word from saved files if every word has one.
    const words = String(text).split(/\s+/).map(clean).filter(Boolean);
    if (words.length > 1 && words.length <= 12 && words.every(w => SAVED[LCODE] && SAVED[LCODE].has(CK.audioKey(w)))) {
      let j = 0; const step = () => { if (j >= words.length) return onend && onend(true); playSaved(LCODE, words[j++], rate, step, online); }; return step();
    }
    online();
  }
  function soundHelp() { if (soundHelp.t && Date.now() - soundHelp.t < 60000) return; soundHelp.t = Date.now(); toast(`🔇 No ${LNAME} sound right now. Check the internet, then tap 🔊 again.`); }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-say]"); if (!b) return;
    if (!knVoice) findVoice();
    speak(b.dataset.say, { rate: 0.8 });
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
      const s = document.createElement("div"); s.className = "burst"; s.textContent = ["❤️", "✨", "⭐", "💖"][i % 4];
      s.style.left = x + "px"; s.style.top = y + "px";
      s.style.setProperty("--dx", (Math.random() * 160 - 80) + "px"); s.style.setProperty("--dy", (Math.random() * -140 - 20) + "px");
      document.body.appendChild(s); setTimeout(() => s.remove(), 1000);
    }
  }
  const CHEERS = ["Super! 🌟", "Shabhash! 🎉", "Wow, " + NAME + "! ⭐", "Brilliant! 💜", "Yay! You got it! 🥳", "Sooo good! ✨"];
  const OOPS = ["Almost! Look at the right one 👀", "Nice try! We'll practise it again 💪", "Oops! Remember this one 🧠"];

  // ---------- question bank (built from data, nothing copied) ----------
  function bank(lessonIds) {
    const Q = [];
    LESSONS.filter(L => !lessonIds || lessonIds.includes(L.id)).forEach(L => {
      const start = Q.length;
      const allOpp = LESSONS.flatMap(x => (x.opposites || []).map(o => o[1]));
      (L.opposites || []).forEach((o, i) => Q.push({ key: `opp:${L.id}:${i}`, kind: "mcq", prompt: T.opp, kn: o[0], en: o[2], ans: o[1], ansEn: o[3], pool: allOpp, src: L.oppSrc }));
      const allMean = LESSONS.flatMap(x => (x.meanings || []).map(m => m[1]));
      (L.meanings || []).forEach((m, i) => Q.push({ key: `mean:${L.id}:${i}`, kind: "mcq", prompt: T.mean, kn: m[0], en: m[2], ans: m[1], ansEn: m[2], pool: allMean.concat(HI ? [] : ["ಹೆದರು", "ಸತ್ಯ", "ಮೀನು"]), src: [m[3]] }));
      const allPl = (L.plurals || []).map(p => p[1]);
      (L.plurals || []).forEach((p, i) => Q.push({ key: `pl:${L.id}:${i}`, kind: "mcq", prompt: T.pl, kn: p[0], en: p[2], ans: p[1], ansEn: p[3], pool: allPl.concat(HI ? [] : [p[0] + "ಗಳ", p[0] + "ಗಳನ್ನು"]), src: L.plSrc }));
      (L.birdSounds || []).forEach((b, i) => Q.push({ key: `bird:${i}`, kind: "mcq", prompt: "ಈ ಪಕ್ಷಿಯ ಕೂಗು ಯಾವುದು? (Which sound?)", kn: b[0], en: b[2], ans: b[1], ansEn: b[3], pool: L.birdSounds.map(x => x[1]), src: [L.birdSrc] }));
      (L.birdFill || []).forEach((b, i) => Q.push({ key: `bfill:${i}`, kind: "mcq", prompt: "ಬಿಟ್ಟ ಸ್ಥಳ ತುಂಬಿರಿ (Fill the blank)", kn: b[0] + " ____", en: b[2], ans: b[1], ansEn: b[3], pool: ["ಕೋಗಿಲೆ", "ಗೂಬೆ", "ನವಿಲು", "ಗೀಜಗ", "ಗಿಳಿ"], src: [L.birdFillSrc] }));
      (L.rhymes || []).forEach((r, i) => Q.push({ key: `rhyme:${i}`, kind: "mcq", prompt: "ಪ್ರಾಸ ಪದ ಯಾವುದು? (Rhyming word)", kn: r[0], en: GLOSSARY[r[0]] || "", ans: r[1], ansEn: GLOSSARY[r[1]] || "", pool: L.rhymes.map(x => x[1]).concat(["ಕೊಕ್ಕರೆ", "ಹಕ್ಕಿ"]), src: [L.rhymeSrc] }));
      (L.sayings || []).forEach((s, i) => Q.push({ key: `say:${L.id}:${i}`, kind: "mcq", prompt: T.say, kn: s.blank, en: s.en, ans: s.ans, ansEn: s.full, pool: LESSONS.flatMap(x => (x.sayings || []).map(y => y.ans)).concat(["ಚಿಕ್ಕದು"]), src: [s.src] }));
      (L.fill || []).forEach((f, i) => Q.push({ key: `fill:${L.id}:${i}`, kind: "mcq", prompt: T.fill, kn: f.s, en: f.en, ans: f.a, ansEn: "", pool: L.fill.map(x => x.a).concat(HI ? [] : ["ತಲೆ"]), src: [f.src] }));
      (L.fix || []).forEach((f, i) => Q.push({ key: `fix:${L.id}:${i}`, kind: "mcq", prompt: T.fix, kn: f.wrong, en: "Wrong sentence. Find the right one.", ans: f.right, ansEn: f.en, opts: [f.right, f.wrong], src: [L.fixSrc], wide: true }));
      (L.spellFix || []).forEach((f, i) => Q.push({ key: `spell:${i}`, kind: "mcq", prompt: T.spell, kn: f[0], en: "This sentence has spelling mistakes.", ans: f[1], ansEn: f[2], opts: [f[1], f[0]], src: [L.spellSrc], wide: true }));
      if (L.poem) {
        const lines = L.poem.filter(s => s.memorise).flatMap(s => s.lines);
        lines.forEach((ln, i) => { if (i % 4 !== 3) Q.push({ key: `next:${i}`, kind: "mcq", prompt: T.next, kn: ln.kn, en: ln.en, ans: lines[i + 1].kn, ansEn: lines[i + 1].en, pool: lines.map(x => x.kn), src: [L.poemSrc], wide: true }); });
        lines.forEach((ln, i) => {
          const ws = ln.kn.split(" "); const wi = ws.reduce((b, w, j) => clean(w).length > clean(ws[b]).length ? j : b, 0);
          const missing = clean(ws[wi]); const shown = ws.map((w, j) => j === wi ? "____" : w).join(" ");
          Q.push({ key: `gap:${i}`, kind: "mcq", prompt: T.gap, kn: shown, en: ln.en, ans: missing, ansEn: GLOSSARY[missing] || "", pool: lines.flatMap(x => x.kn.split(" ").map(clean)).filter(w => w.length > 2), src: [L.poemSrc] });
        });
      }
      (L.pairSets || []).forEach(ps => {
        const pool = LESSONS.flatMap(x => (x.pairSets || []).filter(y => y.id === ps.id).flatMap(y => y.rows.map(r => r[1])));
        ps.rows.forEach((r, i) => Q.push({ key: `${ps.id}:${L.id}:${i}`, kind: "mcq", prompt: ps.prompt, kn: r[0], en: r[2] || "", ans: r[1], ansEn: r[3] || "", pool, src: ps.src }));
      });
      (L.picks || []).forEach((p, i) => Q.push({ key: `pick:${L.id}:${i}`, kind: "mcq", prompt: p.prompt, kn: p.s, en: p.en || "", ans: p.a, ansEn: p.aEn || "", opts: p.opts.includes(p.a) ? p.opts : p.opts.concat([p.a]), src: [p.src], wide: p.wide }));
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
  let cur = "home", curLesson = null;
  const NAMES = { home: "Home", play: "Quick game", lesson: "Lesson", poem: "Poem trainer", kagunita: "Kagunita", parent: "For " + PA + "", progress: "My progress", mistakes: "Fix mistakes", write: "Writing practice", drill: "Master the answers", mock: "Mock test", mockpick: "Mock tests", listen: "" + PA + " listens", papa: "" + PA + " dashboard", books: "My books", page: "Book page", pagelearn: "Learning a book page", friends: "Friends board", surprise: "Surprise test" };
  function go(name, arg) {
    window.scrollTo(0, 0); cur = name; if (LESSONS.some(x => x.id === arg)) curLesson = arg; routes[name](arg);
    if (typeof setNow === "function" && name !== "papa") { const L = LESSONS.find(x => x.id === arg); setNow((NAMES[name] || name) + (L ? " · Lesson " + L.num : "")); }
  }
  $("#homeBtn").addEventListener("click", () => go("home"));

  // ---------- answer mastery drill: read, trace, write from memory, rewrite misses ----------
  // An answer is mastered after 3 correct written recalls, at least 3 minutes apart (was 10: too slow to finish a lesson in one sitting).
  const GAP = 3 * 60000;
  function drillWait(L) { const left = L.qa.filter(q => drillLvl(q.id) < 3); if (!left.length || left.some(q => drillDue(q.id))) return 0; return Math.max(1, Math.ceil(Math.min(...left.map(q => GAP - (Date.now() - P.drill[q.id].at))) / 60000)); }
  function drillLvl(id, src) { return (((src || P).drill || {})[id] || {}).lvl || 0; }
  function drillDue(id) { const d = (P.drill || {})[id]; return !d || !d.lvl || Date.now() - d.at >= GAP; }
  routes.drill = function (lid) {
    const L = LESSONS.find(x => x.id === lid) || LESSONS[0]; P.drill = P.drill || {};
    const items = writeItems(L).filter(w => w.key.startsWith("write:qa:"));
    const qid = w => w.key.split(":")[2];
    const board = () => `<div class="card"><div class="lbl">🔁 Master Lesson ${L.num} answers</div>${L.qa.map((q, i) => { const lv = drillLvl(q.id); const d = P.drill[q.id]; const wait = lv && lv < 3 && !drillDue(q.id) ? Math.ceil((GAP - (Date.now() - d.at)) / 60000) : 0; return `<div class="pline"><div class="body"><b>Q${i + 1}</b> <span class="kn-text" style="font-size:1rem">${esc(q.q)}</span><div class="key">${lv >= 3 ? "🏆 Mastered" : "⭐".repeat(lv) + "☆".repeat(3 - lv)}${wait ? ` · next level in ${wait} min` : ""}</div></div></div>`; }).join("")}</div>`;
    const queue = items.filter(w => drillLvl(qid(w)) < 3).sort((a, b) => (drillDue(qid(b)) - drillDue(qid(a))) || drillLvl(qid(a)) - drillLvl(qid(b)) || ((P.mistakes[b.key] || 0) - (P.mistakes[a.key] || 0)));
    const todo = queue.filter(w => drillDue(qid(w))).slice(0, 3);
    if (!todo.length) {
      app.innerHTML = `<h1>🔁 Master the answers</h1>${board()}<div class="card"><b>${queue.length ? `⏳ Great work! The next level opens in ${drillWait(L) || 1} min. Do another step of the path, then come back.` : "🏆 Every Lesson " + L.num + " answer is mastered!"}</b>${queue.length ? `<div class="row"><button class="btn" data-go="path" data-arg="${L.id}">🗺️ Back to the lesson path</button></div>` : ""}</div>`;
      return;
    }
    let i = 0;
    app.innerHTML = `<h1>🔁 Master the answers</h1><p class="sub">Read it, trace it, then write it from memory. 3 ⭐ = mastered.</p><div id="dr"></div>${board()}`;
    const host = $("#dr");
    const level = w => {
      const id = qid(w); const d = P.drill[id] || { lvl: 0, at: 0 };
      if (!d.lvl || Date.now() - d.at >= GAP) { d.lvl = Math.min(3, d.lvl + 1); d.at = Date.now(); P.drill[id] = d; P.last["drill:" + id] = d.lvl >= 3; save(); }
      return d.lvl;
    };
    const step = () => {
      if (i >= todo.length) return routes.drill(lid);
      const w = todo[i]; const lv = drillLvl(qid(w));
      const write = () => writeTask(w, host, "own", ok => {
        if (ok) { const n = level(w); toast(n >= 3 ? "🏆 Mastered! You know this answer by heart!" : `⭐ Level ${n} of 3! It comes back in 3 minutes.`); i++; step(); }
        else { P.drill[qid(w)] = { lvl: Math.max(0, lv - 1), at: Date.now() }; P.last["drill:" + qid(w)] = false; save(); toast("Let's trace it once, then write it again 💪"); trace(write); }
      }, { noTimer: true });
      const trace = then => writeTask(Object.assign({}, w, { key: "drilltrace:" + qid(w) }), host, "trace", () => then(), { noTimer: true });
      if (lv === 0) {
        host.innerHTML = `<div class="card"><div class="qhead"><span>📖 Read and listen · ${i + 1} / ${todo.length}</span></div>${K(w.prompt, w.promptEn, { plain: true })}<div class="answer">${K(w.model, w.modelEn, { plain: true })}</div><p class="key">Read the answer aloud 2 times. Then trace it.</p><button class="btn" id="drGo">✏️ Now trace it</button></div>`;
        speak(w.model, { rate: 0.75 });
        $("#drGo").addEventListener("click", () => trace(write));
      } else write();
    };
    step();
  };

  // ---------- study timer (Pomodoro) + today's journey ----------
  const POMO = { focus: 20, brk: 5 };
  const PH = { focus: "🍅 Focus time", brk: "☕ Break time", lunch: "🍱 Lunch break", idle: "Ready to start" };
  function pomo() { P.pomo = P.pomo || { phase: "idle", end: 0, at: 0, done: {} }; P.pomo.done = P.pomo.done || {}; return P.pomo; }
  function setPomo(phase, mins) { const t = pomo(); t.phase = phase; t.end = mins ? Date.now() + mins * 60000 : 0; t.at = Date.now(); save(); paintPomo(); if (app.querySelector("#pomoCard")) app.querySelector("#pomoCard").outerHTML = pomoCard(); }
  const mmss = ms => { const x = Math.max(0, Math.round(ms / 1000)); return Math.floor(x / 60) + ":" + String(x % 60).padStart(2, "0"); };
  function beep() { try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, 0.35, 0.7].forEach(d => { const o = a.createOscillator(); const g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0.25, a.currentTime + d); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + d + 0.3); o.start(a.currentTime + d); o.stop(a.currentTime + d + 0.3); }); } catch (e) {} }
  // When the break ends, call her back warmly by name: a chime, a spoken English call, and a friendly card.
  // If the card is still open after a minute, call once more.
  function sayEn(text) {
    stopSpeak();
    const viaDevice = () => { try { const u = new SpeechSynthesisUtterance(text); u.lang = "en-IN"; u.rate = 0.9; u.pitch = 1.15; const v = speechSynthesis.getVoices().find(x => /^en[-_]IN/i.test(x.lang)) || speechSynthesis.getVoices().find(x => /^en/i.test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {} };
    const online = () => navigator.onLine ? playOnline("en-IN", "1", chunks(text), null, viaDevice) : viaDevice();
    if (!playSaved("en", text, 1, null, online)) online();
  }
  // Indian school bell: a brass bell struck by a hammer. "long" = fast ringing for break time, "back" = three slow dings, back to class.
  // Returns how long it rings, in ms.
  function schoolBell(kind) {
    try {
      const a = schoolBell.a || (schoolBell.a = new (window.AudioContext || window.webkitAudioContext)()); if (a.state === "suspended") a.resume();
      const out = a.createDynamicsCompressor(); const mg = a.createGain(); mg.gain.value = 0.5; out.connect(mg); mg.connect(a.destination);
      const P2 = [[1, 1, 1.5], [1.51, 0.55, 1.0], [2.02, 0.45, 0.85], [2.74, 0.32, 0.6], [3.43, 0.22, 0.45], [4.21, 0.14, 0.3], [5.4, 0.08, 0.18]];
      const f0 = 1180, noise = a.createBuffer(1, Math.round(a.sampleRate * 0.03), a.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
      const strike = (t, vel) => {
        P2.forEach(([r, amp, dec]) => [0, 2.5].forEach((det, j) => { // two slightly detuned copies make the brass "shimmer"
          const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f0 * r + det * r; o.connect(g); g.connect(out);
          const v = amp * vel * (j ? 0.5 : 1) * 0.22; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
          o.start(t); o.stop(t + dec + 0.05);
        }));
        const n = a.createBufferSource(), hp = a.createBiquadFilter(), ng = a.createGain(); n.buffer = noise; hp.type = "highpass"; hp.frequency.value = 2500; ng.gain.value = 0.35 * vel; n.connect(hp); hp.connect(ng); ng.connect(out); n.start(t);
      };
      const t0 = a.currentTime + 0.05;
      if (kind === "long") { for (let i = 0; i < 18; i++) strike(t0 + i * 0.16 + Math.random() * 0.02, 0.75 + Math.random() * 0.25); return 3300; }
      [0, 0.75, 1.5].forEach(d => strike(t0 + d, 1)); return 2800;
    } catch (e) { beep(); return 1300; }
  }
  function callBack() {
    const n = NAME, line = CK.back[Math.floor(Math.random() * CK.back.length)](n, LNAME);
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
    const ring = schoolBell("back"); setTimeout(() => sayEn(line), ring + 200); // after the school bell
    popup(`<div class="done" id="callBack"><div class="big">🤗</div><h1>Come back, ${esc(n)}!</h1><p class="sub">${esc(line)}</p><p class="sub">💧 Had some water? 🙆 Stretched? Great!</p><button class="btn" data-pomo="focus">▶️ I'm back! Start 20 minutes</button></div>`);
    clearTimeout(callBack.t); callBack.t = setTimeout(() => { if (document.getElementById("callBack") && pomo().phase === "idle") { beep(); setTimeout(() => sayEn(CK.waiting(n)), 1300); } }, 60000);
  }
  // While the Surprise Test runs, the 20 minute focus timer, its break cover and the nudges stay off, so nothing interrupts the exam.
  window.__mochiNoDoodle = () => spLive() || cur === "notebook";
  function spLive() { try { return SPS.some(p => { const x = P.surprise && P.surprise[p.id]; return !!(x && x.start && !x.done); }); } catch (e) { return false; } }
  function pomoTick() {
    const t = pomo();
    if (spLive() && (t.phase === "focus" || t.phase === "brk")) { setPomo("idle"); return; }
    if ((t.phase === "focus" || t.phase === "brk") && t.end && Date.now() >= t.end) {
      if (t.phase === "focus") schoolBell("long");
      if (t.phase === "focus") { t.done[today()] = (t.done[today()] || 0) + 1; addStar(3); setPomo("brk", POMO.brk); popup(`<div class="done"><div class="big">🍅</div><h1>Focus round done! +3 ⭐</h1><p class="sub">Take a 5 minute break. Drink water, stretch, look outside.</p><button class="btn" data-close>OK</button></div>`); }
      else { setPomo("idle"); callBack(); }
    }
    paintPomo();
    const el = app.querySelector("#pomoLeft"); if (el) el.textContent = t.end ? mmss(t.end - Date.now()) : (t.phase === "lunch" ? "Enjoy!" : POMO.focus + ":00");
  }
  function paintPomo() {
    const t = pomo(); let pill = $("#pomoPill");
    if (!pill) { pill = document.createElement("button"); pill.id = "pomoPill"; pill.className = "pomo-pill"; $("#starCount").before(pill); pill.addEventListener("click", () => go("home")); }
    pill.textContent = t.phase === "focus" ? "🍅 " + mmss(t.end - Date.now()) : t.phase === "brk" ? "☕ " + mmss(t.end - Date.now()) : t.phase === "lunch" ? "🍱" : "";
    pill.style.display = pill.textContent ? "" : "none"; pill.classList.toggle("brk", t.phase !== "focus"); pill.classList.toggle("warn", t.phase === "focus" && t.end - Date.now() < 120000);
  }
  function pomoCard() {
    const t = pomo(); const n = t.done[today()] || 0;
    const btns = t.phase === "focus" ? `<button class="btn alt small" data-pomo="stop">⏹ Stop</button><button class="btn alt small" data-pomo="lunch">🍱 Lunch</button>`
      : t.phase === "brk" ? `<button class="btn small" data-pomo="focus">▶️ Skip break</button><button class="btn alt small" data-pomo="lunch">🍱 Lunch</button>`
      : t.phase === "lunch" ? `<button class="btn" data-pomo="focus">▶️ Back from lunch: start 20 min</button>`
      : `<button class="btn" data-pomo="focus">▶️ Start 20 minute focus</button><button class="btn alt small" data-pomo="lunch">🍱 Lunch</button>`;
    return `<div class="card pomo ${t.phase}" id="pomoCard"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div><div class="lbl">${PH[t.phase]}</div><div class="pomo-big" id="pomoLeft">${t.end ? mmss(t.end - Date.now()) : t.phase === "lunch" ? "Enjoy!" : POMO.focus + ":00"}</div></div>
      <div style="text-align:right"><div class="key">Focus rounds today</div><div style="font-size:1.5rem">${n ? "🍅".repeat(Math.min(n, 12)) : "none yet"}</div></div></div><div class="row">${btns}</div>${journey()}</div>`;
  }
  // Today's journey: the lessons in exam order with breaks and lunch between them.
  function journey() {
    const order = (HI ? LESSONS.map(L => L.id) : ["l8", "l10", "l9"]).filter(id => LESSONS.some(L => L.id === id));
    const done = id => { const L = LESSONS.find(x => x.id === id); return pathSteps(L).every(x => x.s.st === "done"); };
    const f = focusId(); const t = pomo();
    const stops = [];
    order.forEach((id, i) => { const L = LESSONS.find(x => x.id === id); stops.push({ ic: L.emoji, name: "Lesson " + L.num, st: done(id) ? "done" : f === id ? "now" : "todo" }); if (i === 0) stops.push({ ic: "☕", name: "Break", st: t.phase === "brk" ? "now" : done(order[0]) ? "done" : "todo" }); if (i === 1) stops.push({ ic: "🍱", name: "Lunch", st: t.phase === "lunch" ? "now" : done(order[1]) ? "done" : "todo" }); });
    stops.push({ ic: "🌙", name: "Revision", st: order.every(done) ? "now" : "todo" });
    return `<div class="journey">${stops.map(x => `<div class="stop ${x.st}"><span>${x.st === "done" ? "✅" : x.ic}</span><small>${esc(x.name)}</small></div>`).join('<i class="rail"></i>')}</div>`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-pomo]"); if (!b) return; const a = b.dataset.pomo;
    if (a === "focus") setPomo("focus", POMO.focus); else if (a === "lunch") setPomo("lunch"); else setPomo("idle");
    const pp = $("#popup"); if (pp && !pp.classList.contains("hidden") && b.closest("#popup")) pp.classList.add("hidden");
  });
  setInterval(() => { if (!isPapa()) pomoTick(); }, 1000);

  // ---------- focus mode: one lesson, one path ----------
  function focusId() { return (SY.planData && SY.planData.focus) || ""; }
  function pathSteps(L) {
    const Q = bank([L.id]); const grp = gs => Q.filter(q => gs.includes(q.key.split(":")[0]));
    const st = [];
    const add = (id, icon, name, keys, start) => { if (keys.length) st.push({ id, icon, name, keys, start }); };
    const round = (gs, name) => () => startRound(weakFirst(grp(gs)), `Lesson ${L.num}: ${name}`);
    add("mean", "📘", "Meanings", grp(["mean"]).map(q => q.key), round(["mean"], "Meanings"));
    const WG = ["opp", "pl", "syn", "gen"], WN = HI ? "Word pairs (opposite, plural, same meaning, gender)" : "Opposites and plurals";
    add("opp", "↔️", WN, grp(WG).map(q => q.key), round(WG, WN));
    add("poem", "🎵", "Poem by heart", grp(["next", "gap", "order"]).map(q => q.key), () => go("poem"));
    add("more", "🧩", "Other exercises", grp(["say", "fill", "fix", "spell", "bird", "bfill", "rhyme", "tuk", "pick"]).map(q => q.key), round(["say", "fill", "fix", "spell", "bird", "bfill", "rhyme", "tuk", "pick"], "Other exercises"));
    add("qa", "❓", "Questions and answers", grp(["qa"]).map(q => q.key), () => { cur = "lesson"; routes.lesson(L.id, "qa"); });
    add("write", "✍️", "Write the answers (most ⭐)", writeItems(L).map(w => w.key), () => go("write", L.id));
    add("drill", "🔁", "Master the answers (write 3 times, spaced)", L.qa.map(q => "drill:" + q.id), () => go("drill", L.id));
    st.push({ id: "mock", icon: "📝", name: "Mini mock test", keys: [], start: () => go("mock", L.id), mock: true });
    st.forEach(x => {
      if (x.mock) { const v = (P.mock || {})[L.id]; x.s = { done: v != null ? 1 : 0, total: 1, st: v != null ? "done" : "todo", label: v != null ? v + " marks" : "not taken" }; }
      else { x.s = state(x.keys); x.s.label = x.s.done + "/" + x.s.total; if (x.id === "drill" && x.s.st !== "done") { const w = drillWait(L); if (w) { x.s.label += ` · ⏳ ${w} min`; x.s.wait = true; } } }
    });
    return st;
  }
  function weakFirst(qs) {
    const rank = q => (q.key in P.mistakes ? 0 : !(q.key in P.last) ? 1 : P.last[q.key] === false ? 0 : ((P.run || {})[q.key] || 0) >= 3 ? 3 : 2);
    return shuffle(qs).sort((a, b) => rank(a) - rank(b));
  }
  // Papa: each question's status and the weakest items per lesson
  function qStatusHTML(R) {
    const last = R.last || {}, mis = R.mistakes || {};
    const tag = { mastered: ["🏆", "mastered"], written: ["✍️", "written"], practised: ["🟡", "practised"], unseen: ["⚪", "not seen"] };
    return LESSONS.map(L => {
      const rows = L.qa.map(q => {
        const k = "qa:" + q.id, w = "write:qa:" + q.id;
        const st = last[k] === true && last[w] === true ? "mastered" : last[w] === true ? "written" : (k in last || w in last) ? "practised" : "unseen";
        const dl = drillLvl(q.id, R);
        return `<li>${tag[st][0]} <span class="kn-text" style="font-size:1rem">${esc(q.q)}</span> <span class="key">${esc(q.qEn || "")} · ${tag[st][1]} · written from memory ${dl >= 3 ? "🏆 3/3" : dl + "/3"}${mis[k] || mis[w] ? " · ❌ " + ((mis[k] || 0) + (mis[w] || 0)) : ""}</span></li>`;
      }).join("");
      const keys = new Set(bank([L.id]).map(q => q.key).concat(writeItems(L).flatMap(x => [x.key, x.readKey])));
      const weak = Object.entries(mis).filter(([k]) => keys.has(k)).sort((a, b) => b[1] - a[1]).slice(0, 5);
      return `<details style="border-bottom:1px solid var(--line);padding:8px 0"><summary style="cursor:pointer"><b>${L.emoji} Lesson ${L.num}</b> · ${L.qa.filter(q => last["qa:" + q.id] === true && last["write:qa:" + q.id] === true).length}/${L.qa.length} questions mastered${weak.length ? ` · ${weak.length} weak spots` : ""}</summary>
        <ul style="list-style:none;padding-left:4px">${rows}</ul>${weak.length ? `<div class="lbl">Weakest (most mistakes)</div><ul class="key">${weak.map(([k, n]) => `<li><span class="kn-text" style="font-size:1rem">${esc(labelFor(k))}</span> · ${n}×</li>`).join("")}</ul>` : ""}</details>`;
    }).join("");
  }
  let KEYMAP = null;
  function lessonOf(key) {
    if (!KEYMAP) { KEYMAP = {}; LESSONS.forEach(L => { bank([L.id]).forEach(q => { KEYMAP[q.key] = L.id; }); writeItems(L).forEach(w => { KEYMAP[w.key] = L.id; KEYMAP[w.readKey] = L.id; }); }); }
    if (key.startsWith("mock:")) return key.split(":")[1];
    return KEYMAP[key] || null;
  }
  function coverage() {
    return LESSONS.map(L => {
      const keys = bank([L.id]).map(q => q.key).concat(writeItems(L).map(w => w.key));
      const done = keys.filter(k => P.last[k] === true).length;
      return { L, pct: Math.round(done / keys.length * 100), min: Math.round(((P.time || {})[today() + ":" + L.id] || 0) / 60) };
    });
  }
  // One gentle, encouraging line about balance between chapters.
  function nudge() {
    const c = coverage(); const lo = c.reduce((a, b) => b.pct < a.pct ? b : a), hi = c.reduce((a, b) => b.pct > a.pct ? b : a);
    const f = LESSONS.find(x => x.id === focusId());
    if (f) { const me = c.find(x => x.L.id === f.id); return me.pct >= 80 ? `🌟 Super! Lesson ${f.num} is ${me.pct}% done. Almost there!` : me.pct ? `💪 Lesson ${f.num} is ${me.pct}% done. Keep going!` : `🚀 Let's start Lesson ${f.num}!`; }
    if (hi.pct - lo.pct >= 30) return `📣 Lesson ${lo.L.num} is waiting for you. Only ${lo.pct}% done! Lesson ${hi.L.num} is already ${hi.pct}% 🌟`;
    const most = c.reduce((a, b) => b.min > a.min ? b : a);
    if (most.min >= 40 && c.some(x => x !== most && x.min < most.min / 3)) return `⏰ You spent ${most.min} min on Lesson ${most.L.num} today. Great! Try another lesson next.`;
    return hi.pct ? `🌟 Lesson ${hi.L.num} is ${hi.pct}% done. Well done!` : "🚀 Pick a lesson and start earning stars!";
  }
  function balanceCard() {
    return `<div class="card"><div class="lbl">📚 My chapters</div>${coverage().map(x => `<div class="chap"><span>${x.L.emoji} Lesson ${x.L.num}</span><div class="bar"><i style="width:${x.pct}%;background:${x.L.color}"></i></div><b>${x.pct}%</b><small>${x.min} min today</small></div>`).join("")}${PENDING.map(x => `<div class="chap" data-soonpart="1" style="opacity:.6"><span>${x.emoji} ${esc(x.short || x.en)}</span><div class="bar"><i style="width:0"></i></div><b>📸</b><small>pages coming</small></div>`).join("")}<div class="nudge">${esc(nudge())}</div></div>`;
  }
  // ---------- insights for Papa: simple rules over her answers ----------
  const SKILL = { qa: "Questions & answers", opp: "Opposites", mean: "Meanings", pl: "Plurals", next: "Poem lines", gap: "Poem words", order: "Poem order", rhyme: "Rhyming words", bird: "Bird sounds", bfill: "Which bird", say: "Sayings", fill: "Fill the blanks", fix: "Correct the sentence", spell: "Spelling", syn: "Same-meaning words", gen: "Gender (ling)", tuk: "Rhyming words", pick: "Pick the right answer", dict: "Dictation", kg: "Kagunita (reading)", kgw: "Kagunita (writing)", kgrow: "Kagunita rows", write: "Writing answers", read: "Reading aloud", kgt: "Kagunita tracing" };
  const skillOf = k => k.startsWith("write:") ? "write" : k.split(":")[0];
  const PAIRS = [["ಿ", "ೀ"], ["ು", "ೂ"], ["ೆ", "ೇ"], ["ೊ", "ೋ"], ["", "ಾ"], ["ಡ", "ದ"], ["ಳ", "ಲ"], ["ಟ", "ತ"], ["ಣ", "ನ"], ["ಶ", "ಷ"], ["ಷ", "ಸ"], ["ಶ", "ಸ"], ["ಬ", "ಭ"], ["ಪ", "ಫ"], ["ದ", "ಧ"], ["ಗ", "ಘ"], ["ಕ", "ಖ"]];
  if (HI) PAIRS.splice(0, PAIRS.length, ["ि", "ी"], ["ु", "ू"], ["े", "ै"], ["ो", "ौ"], ["", "ा"], ["ं", "ँ"], ["ड", "ड़"], ["ट", "त"], ["ड", "द"], ["ष", "श"], ["श", "स"], ["ब", "भ"], ["ग", "घ"], ["क", "ख"], ["छ", "च"]);
  function confusion(a, b) {
    // which known pair turns the right answer into what she picked, if any
    for (const [x, y] of PAIRS) {
      if (x === "") { const AA = HI ? /ा/g : /ಾ/g; if (a.replace(AA, "") === b.replace(AA, "") && a !== b) return `long and short ‘a’ (${HI ? "ा" : "ಾ"})`; continue; }
      if (a.split(x).join(y) === b || a.split(y).join(x) === b) return /[ಿೀುೂೆೇೊೋिीुूेैोौ]/.test(x) ? `long and short vowel signs (${x}/${y})` : `look-alike letters ${x} and ${y}`;
    }
    return null;
  }
  function insights(src) {
    const R = Object.assign({ last: {}, mistakes: {}, firstTry: {}, log: [], wrong: {}, run: {}, drill: {} }, src);
    const out = []; const ans = {}; bank().forEach(q => { ans[q.key] = q.ans || (q.kind === "self" ? q.q.a : ""); }); if (HAS_KG) KAGUNITA.consonants.forEach(c => KAGUNITA.signs.forEach(x => { ans["kg:" + c + x] = c + x; }));
    // 1) letter and vowel-sign confusions from what she picked
    const conf = {}; let picks = 0;
    Object.entries(R.wrong || {}).forEach(([k, arr]) => arr.forEach(w => { picks++; const c = ans[k] ? confusion(ans[k], w) : null; if (c) (conf[c] = conf[c] || []).push(k); }));
    Object.entries(conf).sort((a, b) => b[1].length - a[1].length).slice(0, 2).forEach(([c, ks]) => {
      const kgRows = [...new Set(ks.filter(k => k.startsWith("kg:")).map(k => k[3]))];
      out.push(`🔤 She mixes up ${c} in ${ks.length} of ${picks} wrong picks.${kgRows.length ? ` Try the Kagunita ✍️ Write tab for rows ${kgRows.join(" ")}.` : " Say both sounds aloud together and let her hear the difference."}`);
    });
    // 2) skill type with the most misses
    const bySkill = {}; Object.entries(R.mistakes).forEach(([k, n]) => { const sk = skillOf(k); bySkill[sk] = (bySkill[sk] || 0) + n; });
    const totalMiss = Object.values(bySkill).reduce((a, b) => a + b, 0);
    const topSkill = Object.entries(bySkill).sort((a, b) => b[1] - a[1])[0];
    if (topSkill && totalMiss >= 3) out.push(`🎯 Most open mistakes are in ${SKILL[topSkill[0]] || topSkill[0]} (${topSkill[1]} of ${totalMiss}). Do one round of just that next.`);
    // 3) the same item missed again and again
    const rep = Object.entries(R.mistakes).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (rep.length) out.push(`🔁 Missed more than once: ${rep.map(([k, n]) => `“${labelFor(k)}” (${n}×)`).join(", ")}. Sit with her for these: read, say, then write once.`);
    // 4) writing from memory
    const wr = Object.keys(R.last).filter(k => k.startsWith("write:qa:")); const wrNo = wr.filter(k => R.last[k] === false).length;
    if (wr.length >= 3 && wrNo / wr.length >= 0.4) out.push(`✍️ Writing full answers from memory is hard right now (${wrNo} of ${wr.length} marked “not yet”). Let her trace the answer once, then write it alone.`);
    // 5) first-try accuracy by skill: strong areas
    const ft = {}; Object.entries(R.firstTry).forEach(([k, v]) => { const sk = skillOf(k); ft[sk] = ft[sk] || [0, 0]; ft[sk][1]++; if (v) ft[sk][0]++; });
    const strong = Object.entries(ft).filter(([, [r, n]]) => n >= 4 && r / n >= 0.85).map(([sk]) => SKILL[sk] || sk);
    if (strong.length) out.push(`💪 Strong: ${strong.join(", ")} (right first time 85% or more). These now come up less often.`);
    if (!out.length) out.push("Not enough answers yet for patterns. Check back after a few rounds.");
    return out;
  }
  function lessonAreas(L, src) {
    const R = Object.assign({ last: {}, mistakes: {}, firstTry: {} }, src);
    const keys = bank([L.id]).map(q => q.key).concat(writeItems(L).map(w => w.key));
    const g = {}; keys.forEach(k => { const sk = skillOf(k); g[sk] = g[sk] || { n: 0, ok: 0, tried: 0, miss: 0 }; g[sk].n++; if (R.last[k] === true) g[sk].ok++; if (k in R.last) g[sk].tried++; g[sk].miss += R.mistakes[k] || 0; });
    const strong = Object.entries(g).filter(([, x]) => x.tried && x.ok === x.n && !x.miss).map(([k]) => SKILL[k] || k);
    const weak = Object.entries(g).filter(([, x]) => x.miss || (x.tried && x.ok < x.tried)).sort((a, b) => b[1].miss - a[1].miss).map(([k]) => SKILL[k] || k);
    const notyet = Object.entries(g).filter(([, x]) => !x.tried).map(([k]) => SKILL[k] || k);
    const mid = Object.entries(g).filter(([k, x]) => x.tried && !strong.includes(SKILL[k] || k) && !weak.includes(SKILL[k] || k)).map(([k]) => SKILL[k] || k);
    return `<div style="margin:6px 0"><b>${L.emoji} Lesson ${L.num}</b><div class="key">💪 Strong: ${strong.length ? esc(strong.join(", ")) : "none yet"}<br>🩹 Weak: ${weak.length ? esc(weak.join(", ")) : "none"}${mid.length ? "<br>🟡 Going well, not finished: " + esc(mid.join(", ")) : ""}<br>⚪ Not started: ${notyet.length ? esc(notyet.join(", ")) : "none"}</div></div>`;
  }

  // ---------- certificates, badges and timed challenges ----------
  function certList(src) {
    const saved = P; if (src) P = Object.assign({ stars: 0, mistakes: {}, firstTry: {}, last: {}, days: {}, mock: {}, log: [] }, src);
    try {
      const out = LESSONS.map(L => { const st = pathSteps(L); return { id: "cert:" + L.id, icon: L.emoji, title: `Lesson ${L.num} Champion`, sub: L.kn, frac: st.reduce((a, x) => a + (x.s.total ? x.s.done / x.s.total : 0), 0) / st.length }; });
      const pL = LESSONS.find(L => L.poem);
      const pk = bank().filter(q => /^(next|gap|order):/.test(q.key)).map(q => q.key).concat(["say:poem"]);
      if (pL) out.push({ id: "cert:poem", icon: "🎵", title: "Poem Star", sub: pL.kn, frac: pk.filter(k => P.last[k] === true).length / pk.length });
      const m = HAS_KG ? kgMastery() : null; if (m) out.push({ id: "cert:kg", icon: "🔤", title: "Kagunita Master", sub: "ಪ to ಹ", frac: m.reduce((a, x) => a + Math.min(1, x.ok / 12) * 0.85 + (x.row === true ? 0.15 : 0), 0) / m.length });
      out.forEach(c => { c.frac = Math.min(1, c.frac); c.got = (P.certs || {})[c.id]; });
      return out;
    } finally { P = saved; }
  }
  function checkCerts() {
    P.certs = P.certs || {}; let fresh = null;
    certList().forEach(c => { if (c.frac >= 1 && !P.certs[c.id]) { const ch = P.chal; const gold = !!(ch && ch.cert === c.id && Date.now() <= ch.end); P.certs[c.id] = { date: today(), gold }; if (gold) P.chal = null; fresh = Object.assign(c, { got: P.certs[c.id] }); } });
    if (fresh) { save(); addStar(fresh.got.gold ? 20 : 10); setTimeout(() => showCert(fresh, true), 400); }
  }
  function drawCert(c) {
    const W = 1200, H = 850, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, "#fff8ef"); grd.addColorStop(1, "#ffe9f3"); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.strokeStyle = c.got && c.got.gold ? "#e0a800" : "#7c5cff"; g.lineWidth = 18; g.strokeRect(30, 30, W - 60, H - 60); g.lineWidth = 4; g.strokeRect(60, 60, W - 120, H - 120);
    g.textAlign = "center"; g.fillStyle = "#2b2140";
    g.font = "800 40px Nunito, sans-serif"; g.fillText("CERTIFICATE OF ACHIEVEMENT", W / 2, 150);
    g.font = "110px serif"; g.fillText(c.icon, W / 2, 290);
    g.font = "800 64px Nunito, sans-serif"; g.fillStyle = "#7c5cff"; g.fillText(c.title, W / 2, 390);
    g.font = "700 40px 'Noto Sans Kannada', 'Noto Sans Devanagari', sans-serif"; g.fillStyle = "#6b6280"; g.fillText(c.sub, W / 2, 450);
    g.font = "700 34px Nunito, sans-serif"; g.fillStyle = "#2b2140"; g.fillText("proudly awarded to", W / 2, 530);
    g.font = "800 76px Nunito, sans-serif"; g.fillStyle = "#d6336c"; g.fillText(NAME, W / 2, 615);
    const d = c.got ? new Date(c.got.date + "T12:00:00") : new Date();
    g.font = "700 30px Nunito, sans-serif"; g.fillStyle = "#6b6280"; g.fillText(NAME + "'s Study Club · " + d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }), W / 2, 700);
    // stamp
    const sx = W - 210, sy = H - 200; g.save(); g.translate(sx, sy); g.rotate(-0.25);
    g.fillStyle = c.got && c.got.gold ? "#ffc93c" : "#c9b8ff"; g.beginPath(); for (let i = 0; i < 24; i++) { const r = i % 2 ? 78 : 92, a = i * Math.PI / 12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
    g.fillStyle = "#fff"; g.font = "800 26px Nunito, sans-serif"; g.fillText(c.got && c.got.gold ? "GOLD" : "WELL", 0, -4); g.fillText(c.got && c.got.gold ? "⭐⭐⭐" : "DONE!", 0, 28); g.restore();
    g.font = "60px serif"; g.fillText("⭐", 170, H - 150);
    return cv;
  }
  function showCert(c, fresh) {
    const url = drawCert(c).toDataURL("image/png");
    popup(`<div class="done">${fresh ? `<h1>🎉 You earned a certificate!</h1>${c.got.gold ? `<p class="sub">🥇 Gold, because you beat the challenge clock!</p>` : ""}` : ""}<img src="${url}" alt="Certificate" style="width:100%;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.12)">
      <div class="row" style="justify-content:center"><button class="btn" id="cShare">📤 Share / save</button><button class="btn alt" data-close>Close</button></div>${fresh ? `<div class="nudge">${esc(nextTease())}</div>` : ""}</div>`);
    $("#cShare").addEventListener("click", async () => {
      try { const blob = await (await fetch(url)).blob(); const f = new File([blob], c.title.replace(/\s+/g, "-") + ".png", { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: c.title }); return; } } catch (e) {}
      const a = document.createElement("a"); a.href = url; a.download = c.title.replace(/\s+/g, "-") + ".png"; document.body.appendChild(a); a.click(); a.remove(); toast("Saved the picture 🎉");
    });
  }
  function nextTease() {
    const n = certList().filter(c => !c.got).sort((a, b) => b.frac - a.frac)[0];
    return n ? `Next: ${n.icon} ${n.title} is ${Math.round(n.frac * 100)}% there!` : "👑 You have every certificate!";
  }
  function shelfCard() {
    const cs = certList();
    return `<div class="card"><div class="lbl">🏅 My certificates</div><div class="shelf">${cs.map((c, i) => `<button class="cert ${c.got ? (c.got.gold ? "gold" : "got") : ""}" data-cert="${i}"><span class="ring" style="--p:${Math.round(c.frac * 100)}"><span>${c.got ? (c.got.gold ? "🥇" : c.icon) : "🔒"}</span></span><b>${esc(c.title)}</b><small>${c.got ? "Tap to see" : c.frac >= 0.6 ? `Almost there! ${Math.round(c.frac * 100)}%` : Math.round(c.frac * 100) + "%"}</small></button>`).join("")}</div>${chalHTML()}</div>`;
  }
  // Timed challenge: finish a lesson path before the clock runs out for a Gold certificate. Missing it costs nothing.
  function chalHTML() {
    const ch = P.chal;
    if (ch && Date.now() <= ch.end) { const c = certList().find(x => x.id === ch.cert); return `<div class="chal"><b>⚡ Challenge: ${esc(c ? c.title : "")} for 🥇 Gold</b><div class="pomo-big" id="chalLeft" style="font-size:1.8rem">${mmss(ch.end - Date.now())}</div><div class="key">${c ? Math.round(c.frac * 100) : 0}% done. You can do it!</div></div>`; }
    const f = LESSONS.find(x => x.id === focusId()); const target = certList().find(c => !c.got && (!f || c.id === "cert:" + f.id)) || certList().find(c => !c.got);
    if (!target) return "";
    return `<div class="chal">${ch ? `<div class="key">⏰ The clock ran out, but your work is saved. Try a new challenge! 💪</div>` : ""}<button class="btn" data-chal="${target.id}">⚡ Challenge: ${esc(target.title)} in 40 minutes for 🥇 Gold</button></div>`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-cert]"); if (b) { const c = certList()[+b.dataset.cert]; if (c.got) showCert(c); else toast(`${c.icon} ${c.title}: ${Math.round(c.frac * 100)}% there. Keep going!`); }
    const ch = e.target.closest("[data-chal]"); if (ch) { P.chal = { cert: ch.dataset.chal, end: Date.now() + 40 * 60000, at: Date.now() }; save(); toast("⚡ Challenge started! 40 minutes. Go go go!"); routes.home(); }
  });
  setInterval(() => { const el = app.querySelector("#chalLeft"); if (el && P.chal) el.textContent = mmss(P.chal.end - Date.now()); }, 1000);
  function pointsBar() {
    const t = P.days[today()] || 0; const lvl = Math.floor(t / 20) + 1; const into = t % 20;
    const medal = ["🐣", "🥉", "🥈", "🥇", "🏆", "👑"][Math.min(5, lvl - 1)];
    return `<div class="card pbar"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:1.25rem">${medal} Level ${lvl}</b><b style="font-size:1.25rem">⭐ ${t} today</b></div>
      <div class="bar big"><i style="width:${Math.round(into / 20 * 100)}%"></i></div><div class="key">${20 - into} more ⭐ to Level ${lvl + 1}. ✍️ Writing answers gives the most stars!</div></div>`;
  }
  function pathCard(L) {
    const steps = pathSteps(L); const nextI0 = steps.findIndex(x => x.s.st !== "done" && !x.s.wait); const nextI = nextI0 >= 0 ? nextI0 : steps.findIndex(x => x.s.st !== "done");
    const mine = Object.keys(P.mistakes).filter(k => bank([L.id]).some(q => q.key === k)).length;
    return `<div class="card" data-path="${L.id}"><div class="lbl">🗺️ ${L.emoji} Lesson ${L.num} path · <span class="kn-text" style="font-size:1rem">${L.kn}</span></div>
        ${steps.map((x, i) => `<button class="btn ${x.s.st === "done" ? "ok" : i === nextI ? "" : "alt"}" style="width:100%;margin-top:8px;text-align:left${i === nextI ? ";font-size:1.15rem;padding:14px" : ""}" data-step="${L.id}|${i}">${x.s.st === "done" ? "✅" : i === nextI ? "▶️" : x.s.st === "prog" ? "🟡" : "⚪"} ${x.icon} ${esc(x.name)} <span style="float:right">${esc(x.s.label)}</span></button>`).join("")}
        ${nextI < 0 ? `<p><b>🏆 Lesson ${L.num} is finished! Tell ${PA}.</b></p>` : ""}
        ${mine ? `<button class="btn no" style="width:100%;margin-top:8px" data-fixl="${L.id}">🩹 Fix my mistakes in this lesson (${mine})</button>` : ""}</div>`;
  }
  app.addEventListener("click", e => {
    const st = e.target.closest("[data-step]"); if (st) { const [lid, i] = st.dataset.step.split("|"); const L = LESSONS.find(x => x.id === lid); window.scrollTo(0, 0); pathSteps(L)[+i].start(); return; }
    const fx = e.target.closest("[data-fixl]"); if (fx) { const L = LESSONS.find(x => x.id === fx.dataset.fixl); startRound(bank([L.id]).filter(q => q.key in P.mistakes), `Lesson ${L.num}: fix mistakes`, true); }
  });
  // ---------- today's mission, beat the clock, gentle nudges, finish treat ----------
  // Mission = every step of every lesson path (the per-question gold timer already gives the beat-the-clock feel).
  // Gentle spoken nudge by name after 60 s with no taps during focus time (at most 3 in a row).
  // Finishing every step unlocks a celebration and the treat Papa wrote.
  function missionOrder() { const pref = HI ? [] : ["l8", "l10", "l9"]; return pref.filter(id => LESSONS.some(L => L.id === id)).concat(LESSONS.map(L => L.id).filter(id => !pref.includes(id))).map(id => LESSONS.find(L => L.id === id)); }
  function missionSteps() { return missionOrder().flatMap(L => pathSteps(L).map((x, i) => ({ L, i, x }))); }
  function missionNext(ms) { return ms.find(m => m.x.s.st !== "done" && !m.x.s.wait) || ms.find(m => m.x.s.st !== "done"); }
  function treatText() { return ((SY.planData && SY.planData.treat) || P.treat || "").trim(); }
  async function setTreat(v) { P.treat = v; save(); try { if (SY.plan) { const nd = Object.assign({}, SY.planData || {}, { treat: v, at: Date.now() }); await SY.plan.set(nd); SY.planData = nd; } } catch (e) {} }
  // Mini goals, like checking the distance every 5 minutes on a run: 5 right answers at a time, celebrated each time.
  const MINI = 5;
  function itemsDone(ms) { return (ms || missionSteps()).reduce((a, m) => a + (m.x.mock ? 0 : m.x.s.done), 0); }
  function itemsTotal(ms) { return (ms || missionSteps()).reduce((a, m) => a + (m.x.mock ? 0 : m.x.s.total), 0); }
  function mini(ms) {
    const n = itemsDone(ms); P.mini = P.mini || { day: today(), base: n, won: 0 };
    if (P.mini.day !== today() || P.mini.base > n) P.mini = { day: today(), base: n, won: 0 };
    return { got: Math.min(MINI, n - P.mini.base), won: P.mini.won, n };
  }
  function miniPill() {
    let pill = $("#miniPill"); if (!pill) { pill = document.createElement("button"); pill.id = "miniPill"; pill.className = "pomo-pill mini-pill"; $("#starCount").before(pill); pill.addEventListener("click", () => toast(`🎯 Mini goal: ${MINI - mini().got} more right answers!`)); }
    if (isPapa() || app.querySelector("#homeMark")) { pill.style.display = "none"; return; }
    const m = mini(); pill.style.display = ""; pill.innerHTML = `🎯 ${"●".repeat(m.got)}${"○".repeat(MINI - m.got)}`;
  }
  function miniCheck() {
    const ms = missionSteps(), m = mini(ms); if (m.got < MINI) return miniPill();
    P.mini.base = m.n; P.mini.won++; save(); addStar(1); beep();
    const left = itemsTotal(ms) - m.n, lines = ["Mini goal done! 🎯", "Checkpoint reached! 🚩", "Another one done! 💪", "You're flying! 🦋", "Super fast! ⚡"];
    toast(`${lines[P.mini.won % lines.length]} +1 ⭐ · ${P.mini.won} today · next: ${MINI} more`);
    sayEn(CK.mini(NAME, P.mini.won, left > 0));
    burst(innerWidth - 120, 40); miniPill();
  }
  function todayMission() {
    const ms = missionSteps(), done = ms.filter(m => m.x.s.st === "done").length, tot = ms.length, nx = missionNext(ms), tr = treatText();
    const pct = tot ? Math.round(done / tot * 100) : 0, fin = done >= tot && tot, mg = mini(ms), it = itemsTotal(ms);
    return `<div class="card tmission"><div class="lbl">🎯 Mini goal ${mg.won + 1} · ${mg.won} done today</div>
      ${fin ? "" : `<div class="tm-row"><b class="tm-big">${MINI - mg.got} more right answer${MINI - mg.got === 1 ? "" : "s"}!</b><span class="mini-dots">${"🟢".repeat(mg.got)}${"⚪".repeat(MINI - mg.got)}</span></div>`}
      <div class="key" style="margin-top:6px">🏁 Whole ${LNAME} mission: ${done} of ${tot} steps · ${mg.n} of ${it} answers</div>
      <div class="tm-track small"><i style="width:${pct}%"></i><span class="tm-me" style="left:${Math.min(96, Math.max(3, pct))}%">${esc(ME.avatar || "🦋")}</span></div>
      ${fin ? `<p><b>🎉 Mission finished! ${tr ? "Your treat: " + esc(tr) : "Tell " + PA + "!"}</b></p>` : `${tr ? `<div class="key">🎁 Finish line treat: <b>${esc(tr)}</b></div>` : ""}
      ${nx ? `<button class="btn" style="width:100%;margin-top:10px;text-align:left" data-step="${nx.L.id}|${nx.i}">▶️ Next: Lesson ${nx.L.num} · ${nx.x.icon} ${esc(nx.x.name)} <span style="float:right">${esc(nx.x.s.label)}</span></button>` : ""}`}</div>`;
  }
  function missionCheck() {
    const ms = missionSteps(); if (!ms.length || ms.some(m => m.x.s.st !== "done")) return;
    P.finished = P.finished || {}; if (P.finished[today()]) return; P.finished[today()] = Date.now(); addStar(10);
    const tr = treatText();
    popup(`<div class="done"><div class="big">🏆</div><h1>Mission finished, ${esc(NAME)}!</h1><p class="sub">You finished all your ${LNAME} today. +10 ⭐</p>${kidReport()}${tr ? `<div class="treat">🎁 Your treat: <b>${esc(tr)}</b></div>` : `<p class="sub">Go and tell ${PA}! 🥳</p>`}<button class="btn" data-close>Yay! 🎉</button></div>`);
    for (let k = 0; k < 6; k++) setTimeout(() => burst(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * (0.3 + Math.random() * 0.4)), k * 250);
    setTimeout(() => sayEn(CK.finish(NAME, LNAME)), 600);
  }
  // ---------- Today's Study Report: for Papa (dashboard + For Papa) and a short kid version ----------
  function reportData(src) {
    const s2 = P; P = Object.assign({ stars: 0, mistakes: {}, firstTry: {}, last: {}, days: {}, mock: {}, log: [] }, src || P);
    try {
      const k = today(), d = Object.assign({ n: 0, ok: 0, miss: [], nudges: 0, idle: 0, active: 0 }, (P.dstat || {})[k]);
      const ms = missionSteps(), done = ms.filter(m => m.x.s.st === "done").length;
      const mins = LESSONS.map(L => ({ L, m: Math.round(((P.time || {})[k + ":" + L.id] || 0) / 60) }));
      const med = Object.entries(P.medals || {}).filter(([, v]) => v.at && dkey(new Date(v.at)) === k);
      return { d, done, total: ms.length, fin: !!(P.finished || {})[k], stars: P.days[k] || 0, rounds: ((P.pomo || {}).done || {})[k] || 0, mins, study: mins.reduce((a, x) => a + x.m, 0),
        gold: med.filter(([, v]) => v.m === "gold").length, medals: med.length, weak: d.miss.slice(-6).map(labelFor), mis: Object.keys(P.mistakes || {}).length };
    } finally { P = s2; }
  }
  function reportHTML(src) {
    const r = reportData(src), d = r.d, pct = d.n ? Math.round(d.ok / d.n * 100) : 0, foc = d.active + d.idle, fpct = foc ? Math.round(d.active / foc * 100) : 0;
    return `<div class="card report"><div class="lbl">📋 Today's Study Report · ${new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })}</div>
      <div class="rgrid">
        <div><b>${r.done}/${r.total}</b><small>mission steps${r.fin ? " 🏆" : ""}</small></div>
        <div><b>${r.study} min</b><small>studying</small></div>
        <div><b>${r.rounds} 🍅</b><small>focus rounds</small></div>
        <div><b>⭐ ${r.stars}</b><small>stars today</small></div>
        <div><b>${d.n}</b><small>answers (${pct}% right)</small></div>
        <div><b>🥇 ${r.gold}</b><small>gold races (${r.medals} medals)</small></div>
      </div>
      ${foc >= 60 ? `<div class="key" style="margin-top:8px">⏱️ During focus time: <b>${Math.round(d.active / 60)} min busy</b>, ${Math.round(d.idle / 60)} min stopped (${fpct}% focused) · 👋 ${d.nudges} nudge${d.nudges === 1 ? "" : "s"}</div><div class="bar"><i style="width:${fpct}%;background:#2fbf71"></i></div>` : `<div class="key" style="margin-top:8px">⏱️ Focused vs stopped time shows once she uses the 20 minute focus timer.</div>`}
      ${d.checks ? `<div class="key" style="margin-top:6px">💬 Her check-ins: 😊 going well ${d.checks.well} · 🤔 hard ${d.checks.hard} · 🙋 needs help ${d.checks.help}${d.lastCheck ? ` · last: ${{ well: "😊 going well", hard: "🤔 this is hard", help: "🙋 I need help" }[d.lastCheck.a]} ${ago(d.lastCheck.at)}` : ""}</div>` : ""}
      ${d.lastCheck && d.lastCheck.a === "help" && Date.now() - d.lastCheck.at < 15 * 60000 ? `<div class="nudge" style="font-weight:800">🙋 She asked for help ${ago(d.lastCheck.at)}. Please check on her.</div>` : ""}
      <div class="key" style="margin-top:6px">📚 ${r.mins.map(x => `Lesson ${x.L.num}: ${x.m} min`).join(" · ")}</div>
      ${r.weak.length ? `<div class="key" style="margin-top:6px">🩹 Missed today: <span class="kn-text" style="font-size:1rem">${r.weak.map(esc).join(" · ")}</span></div>` : ""}
      <div class="key" style="margin-top:6px">${r.mis ? `🩹 ${r.mis} items waiting in Fix my mistakes.` : "✅ No mistakes waiting."}</div></div>`;
  }
  function kidReport() {
    const r = reportData(), d = r.d;
    const lines = [`⭐ ${r.stars} stars today`, `✅ ${d.ok} right answers`, `🗺️ ${r.done} of ${r.total} mission steps`].concat(r.gold ? [`🥇 ${r.gold} gold race${r.gold > 1 ? "s" : ""}`] : []).concat(r.rounds ? [`🍅 ${r.rounds} focus round${r.rounds > 1 ? "s" : ""}`] : []);
    return `<div class="card kidrep"><div class="lbl">🌈 My day</div><div class="kr">${lines.map(x => `<span>${esc(x)}</span>`).join("")}</div><div class="key">${r.fin ? "You finished everything today. Superstar! 🏆" : r.total - r.done <= 3 ? "Almost at the finish line! 🏁" : "Every step brings you closer to the 🏁!"}</div></div>`;
  }
  let lastAct = Date.now(), nudges = 0;
  ["pointerdown", "pointermove", "keydown", "input", "scroll", "wheel", "touchmove"].forEach(ev => document.addEventListener(ev, () => { lastAct = Date.now(); nudges = 0; }, { capture: true, passive: true }));
  // Warm calls by name. During a page race (big clock on screen) she is called after 20 s idle, again every 20 s, with the time left;
  // otherwise during focus time after 45 s. Lines rotate so she never hears the same one twice in a row.
  const NUDGES = CK.nudge, AFTER = CK.after;
  let nI = 0, rI = 0;
  function nudgeLine() {
    const r = startRound.race && document.querySelector(".bigclock") ? startRound.race : null, n = NAME;
    if (r) { const sec = (Date.now() - r.t0) / 1000, left = Math.ceil(r.gold - sec);
      if (left > 3) { const d = CK.dur(left), k = rI++; return { line: d && k % 3 !== 2 ? CK.race[k % CK.race.length](n, d) : CK.raceAny[k % CK.raceAny.length](n), wait: 20000, cap: 8 }; }
      return { line: AFTER[rI++ % AFTER.length](n), wait: 25000, cap: 8 }; }
    if (pomo().phase !== "focus" && !document.querySelector(".timer #tnum")) return null;
    return { line: NUDGES[nI++ % NUDGES.length](n, PA), wait: 45000, cap: 5 };
  }
  // After a call, ask how it is going instead of only pushing. Her answer pauses the calls for 3 minutes.
  let quietUntil = 0;
  function checkIn(line) {
    if ($("#checkIn")) return;
    const c = document.createElement("div"); c.id = "checkIn";
    c.innerHTML = `<div class="ci-box"><div class="ci-line">${esc(line)}</div><b>How's it going, ${esc(NAME)}?</b>
      <div class="ci-row"><button data-ci="well">😊<span>Going well!</span></button><button data-ci="hard">🤔<span>This is hard</span></button><button data-ci="help">🙋<span>I need help</span></button></div></div>`;
    document.body.appendChild(c);
    c.addEventListener("click", e => {
      const b = e.target.closest("[data-ci]"); if (!b) return; const a = b.dataset.ci, d = dstat();
      d.checks = d.checks || { well: 0, hard: 0, help: 0 }; d.checks[a]++; d.lastCheck = { a, at: Date.now() }; save();
      quietUntil = Date.now() + 3 * 60000; nudges = 0; lastAct = Date.now(); c.remove();
      if (a === "well") { toast("Yay! Take your time and do it nicely 🌟"); burst(innerWidth / 2, innerHeight - 120); }
      else if (a === "hard") { if (!P.help) { P.help = true; save(); applyHelp(); } toast("That's okay! English help is ON. Tap any word to see its meaning 💜"); }
      else { toast("🙋 " + PA + " can see you asked for help. Show him this screen!"); beep(); }
    });
  }
  function nudgeTick() {
    if (isPapa() || P.nudge === false || document.hidden || $("#checkIn") || Date.now() < quietUntil || spLive()) return;
    const racing = startRound.race && document.querySelector(".bigclock"); const ph = pomo().phase;
    const writing = !!document.querySelector(".timer #tnum") && +document.querySelector("#tnum").textContent > 0;
    if (!racing && !writing && ph !== "focus") return;
    if (ph === "focus") { const d = dstat(); if (Date.now() - lastAct >= 45000) d.idle++; else d.active++; if ((d.idle + d.active) % 30 === 0) save(); }
    const busy = (curAud && !curAud.paused) || ("speechSynthesis" in window && speechSynthesis.speaking); if (busy) { lastAct = Date.now(); return; }
    const wait = racing || writing ? 20000 : 45000, cap = racing || writing ? 8 : 5;
    if (nudges >= cap || Date.now() - lastAct < wait) return;
    const nl = nudgeLine(); if (!nl) return;
    lastAct = Date.now(); nudges++; dstat().nudges++; save(); sayEn(nl.line); checkIn(nl.line);
  }
  setInterval(() => { if (isPapa()) return; nudgeTick(); breakCover(); balloon(); if (Date.now() % 3000 < 1000) { miniCheck(); if (!P.finished?.[today()]) missionCheck(); } }, 1000);
  // Focus balloon: a big floating balloon with the minutes left that slowly shrinks as the focus round runs out.
  function pfft() { try { const a = new (window.AudioContext || window.webkitAudioContext)(), n = a.sampleRate * 1.4, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); src.buffer = buf; f.type = "bandpass"; f.Q.value = 3; f.frequency.setValueAtTime(1800, a.currentTime); f.frequency.exponentialRampToValueAtTime(350, a.currentTime + 1.4);
    g.gain.setValueAtTime(0.5, a.currentTime); g.gain.exponentialRampToValueAtTime(0.01, a.currentTime + 1.4); src.connect(f); f.connect(g); g.connect(a.destination); src.start(); } catch (e) {} }
  function balloon() {
    const t = pomo(); let b = $("#balloon"); const on = t.phase === "focus" && t.end > Date.now() && !isPapa() && !$("#boardGlass") && !spLive();
    if (!on) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "balloon"; b.innerHTML = `<div class="bl-air"><div class="bl-b"></div><div class="bl-k"></div><div class="bl-s"></div></div><div class="bl-t"><b id="blT"></b> 🍅</div>`; document.body.appendChild(b); }
    const left = t.end - Date.now(), frac = Math.max(0, Math.min(1, left / (POMO.focus * 60000)));
    $("#blT").textContent = mmss(left);
    const air = b.querySelector(".bl-air");
    if (left <= 3000) { if (!b.classList.contains("fly")) { b.classList.add("fly"); pfft(); } return; } // last seconds: the air rushes out and it zigzags away
    air.style.transform = `scale(${(0.2 + 0.8 * frac).toFixed(3)})`; // shrinks in step with the time left
    b.querySelector(".bl-b").style.opacity = (0.45 + 0.55 * frac).toFixed(2); b.classList.toggle("low", left < 120000);
  }
  // A proper break: while the break counter runs, a calm cover hides the app. Papa can end it early by holding the small button for 2 s.
  function breakCover() {
    const t = pomo(); let c = $("#breakCover"); const on = t.phase === "brk" && t.end > Date.now() && !isPapa() && !spLive();
    if (!on) { if (c) c.remove(); return; }
    if (!c) {
      c = document.createElement("div"); c.id = "breakCover";
      const ideas = ["💧 Drink some water", "🙆 Stretch up high like a tree", "👀 Look out of the window, far away", "🚶 Walk around the room", "🤸 Do 5 jumping jacks", "😮‍💨 Take 3 big slow breaths"];
      c.innerHTML = `<div class="bc-in"><div class="bc-emo">☕</div><h1>Break time, ${esc(NAME)}!</h1><div class="bc-time" id="bcTime"></div><ul>${ideas.sort(() => Math.random() - .5).slice(0, 3).map(x => `<li>${x}</li>`).join("")}</ul><p class="bc-sub">The tablet is resting too. I'll call you when it's time! 🤗</p><button class="bc-papa" id="bcPapa">${PA}: hold 2 s to end the break</button></div>`;
      document.body.appendChild(c);
      let h = null; const b = $("#bcPapa");
      b.addEventListener("pointerdown", () => { h = setTimeout(() => { setPomo("idle"); breakCover(); toast("Break ended by " + PA + ""); }, 2000); });
      ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, () => clearTimeout(h)));
      stopSpeak();
    }
    $("#bcTime").textContent = mmss(t.end - Date.now());
  }
  routes.path = function (lid) { const L = LESSONS.find(x => x.id === lid) || LESSONS[0]; app.innerHTML = `<h1>${L.emoji} Lesson ${L.num}</h1><p class="sub"><span class="kn-text" style="font-size:1.2rem">${L.kn}</span> · ${esc(L.en)}</p>${pathCard(L)}<div class="row"><button class="btn alt small" data-go="lesson" data-arg="${L.id}">📖 Open the full lesson (story, words, mock)</button></div>`; };

  // Story rings: one per lesson, the poem and Kagunita, filled by progress.
  function ringsHTML() {
    const f = focusId(); const cs = certList();
    const items = LESSONS.map((L, i) => ({ ic: L.emoji, name: "Lesson " + L.num, frac: cs[i].frac, got: cs[i].got, act: `path|${L.id}`, lock: f && f !== L.id }))
      .concat(cs.slice(LESSONS.length).map(c => c.id === "cert:poem" ? { ic: "🎵", name: "Poem", frac: c.frac, got: c.got, act: "poem|" } : { ic: "🔤", name: "Kagunita", frac: c.frac, got: c.got, act: "kagunita|" }))
      .concat(PENDING.map(x => ({ ic: x.emoji, name: x.short || x.en, frac: 0, act: "soon|", soon: true })));
    return `<div class="stories">${items.map(x => `<button class="story ${x.lock ? "lock" : ""} ${x.got ? "got" : ""}" data-story="${x.act}" data-lock="${x.lock ? 1 : ""}"><span class="ring" style="--p:${Math.round(x.frac * 100)}"><span>${x.ic}</span></span><small>${esc(x.name)}</small></button>`).join("")}</div>`;
  }
  app.addEventListener("click", e => {
    const b = e.target.closest("[data-story]"); if (!b) return;
    if (b.dataset.lock) { const L = LESSONS.find(x => x.id === focusId()); toast(`🎯 ${PA} picked Lesson ${L.num} for now. Finish it first!`); return; }
    const [r, arg] = b.dataset.story.split("|"); if (r === "soon") return soonPopup(); go(r, arg || undefined);
  });
  function moreTiles() {
    const mCount = Object.keys(P.mistakes).length; const f = focusId();
    return `<div class="grid">
        ${f ? "" : LESSONS.map(L => `<button class="tile" style="background:${L.color}" data-go="lesson" data-arg="${L.id}"><span class="emo">${L.emoji}</span><span class="kn">${L.kn}</span><span class="en">Lesson ${L.num}: ${esc(L.en)}</span></button>`).join("")}
        ${f ? "" : PENDING.map(x => `<button class="tile soon" style="background:#f4f1fa" data-soonpart="1"><span class="emo">${x.emoji}</span><span class="kn">${esc(x.hi)}</span><span class="en">${esc(x.en)} · waiting for the pages</span></button>`).join("")}
        ${HAS_POEM() ? `<button class="tile" style="background:#fff0c9" data-go="poem"><span class="emo">🎵</span><span class="kn">${T.poem}</span><span class="en">Poem trainer</span></button>` : ""}
        <button class="tile" style="background:#dff6ea" data-go="friends"><span class="emo">👫</span><span class="kn">${HI ? "मेरे दोस्त" : "ನನ್ನ ಗೆಳೆಯರು"}</span><span class="en">Friends: see everyone's stars</span></button>
        <button class="tile" style="background:#ffe1e8" data-go="books"><span class="emo">📚</span><span class="kn">${HI ? "मेरी किताबें" : "ನನ್ನ ಪುಸ್ತಕಗಳು"}</span><span class="en">My books: learn page by page</span></button>
        <button class="tile" style="background:#ffe1f0" data-go="mistakes"><span class="emo">🩹</span><span class="kn">${T.mistakes}</span><span class="en">Fix my mistakes ${mCount ? `(${mCount})` : "(none yet)"}</span></button>
        ${HAS_KG ? `<button class="tile" style="background:#e6e0ff" data-go="kagunita"><span class="emo">🔤</span><span class="kn">ಕಾಗುಣಿತ</span><span class="en">Kagunita ಪ to ಹ</span></button>` : ""}
        <button class="tile" style="background:#e3f1ff" data-go="notebook"><span class="emo">📓</span><span class="kn">${HI ? "कॉपी में लिखो" : "ಪುಸ್ತಕದಲ್ಲಿ ಬರೆ"}</span><span class="en">Notebook time · write on paper</span></button>
        ${SP ? `<button class="tile" style="background:#fff3c4" data-go="surprise"><span class="emo">🎁</span><span class="kn">${esc(SP.title)}</span><span class="en">${esc(SP.titleEn)} · ${esc(spLabel(SP))} on paper</span></button>` : ""}
        <button class="tile" style="background:#ffe9d6" data-go="mockpick"><span class="emo">📝</span><span class="kn">${T.test}</span><span class="en">Mock tests</span></button>
        <button class="tile" style="background:#e3f6ff" data-go="progress"><span class="emo">📊</span><span class="kn">My progress</span><span class="en">Learnt, in progress, not started</span></button>
        <button class="tile" style="background:#f2f2f2" data-go="parent"><span class="emo">👨‍👧</span><span class="kn">For ${PA}</span><span class="en">Reading key, sources, things to check</span></button>
      </div>`;
  }
  let homePanel = 0;
  routes.home = function () {
    checkCerts(); missionCheck();
    const fL = LESSONS.find(x => x.id === focusId());
    const n = nextUp().slice(0, 2);
    const todayP = fL ? pathCard(fL) : (n.length ? `<div class="card nextup"><div class="lbl">🧭 Next up</div>${n.map(x => `<button class="btn alt" style="width:100%;margin-top:8px;text-align:left" data-grp="${x.L.id}|${x.g}">${x.L.emoji} Lesson ${x.L.num} · ${x.name} <span style="float:right">${x.s.done}/${x.s.total} ➜</span></button>`).join("")}</div>` : `<div class="card nextup"><b>🏆 Everything is learnt! Do a mock test to stay sharp.</b></div>`);
    const panels = [
      ["☀️ Today", `${nbCard()}${surpriseCard()}${todayMission()}${pomoCard()}${missionCard()}${booksCard()}${todayP}${installCard()}`],
      ["📚 Chapters", `${balanceCard()}`],
      ["🏅 Certificates", `${shelfCard()}`],
      ["⭐ Stars", `${kidReport()}${pointsBar()}${streak() > 1 ? `<div class="card"><b style="font-size:1.2rem">🔥 ${streak()} days in a row!</b></div>` : ""}`],
      ["🧩 More", moreTiles()],
    ];
    app.innerHTML = `<i id="homeMark" hidden></i>
      <div class="hi"><b>Hi ${esc(NAME)}! ${esc(ME.avatar || "👋")}</b>${fL ? `<span class="chip">🎯 Lesson ${fL.num} today</span>` : ""}</div>
      ${ringsHTML()}
      <div class="ptabs">${panels.map((x, i) => `<button data-pt="${i}" class="${i === homePanel ? "on" : ""}">${x[0]}</button>`).join("")}</div>
      <div class="panels" id="panels">${panels.map(x => `<section class="panel">${x[1]}</section>`).join("")}</div>
      <div class="dots">${panels.map((_, i) => `<i class="${i === homePanel ? "on" : ""}"></i>`).join("")}</div>`;
    const box = $("#panels");
    const fit = () => { const pn = box.children[homePanel]; if (pn) box.style.height = pn.scrollHeight + "px"; };
    const mark = i => { homePanel = i; fit(); app.querySelectorAll(".ptabs button").forEach((b, j) => b.classList.toggle("on", j === i)); app.querySelectorAll(".dots i").forEach((d, j) => d.classList.toggle("on", j === i)); };
    requestAnimationFrame(() => { box.scrollLeft = homePanel * box.clientWidth; fit(); });
    if (window.ResizeObserver) { const ro = new ResizeObserver(fit); [...box.children].forEach(c => ro.observe(c)); }
    let t = null; box.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(() => mark(Math.round(box.scrollLeft / box.clientWidth)), 80); });
    app.querySelectorAll("[data-pt]").forEach(b => b.addEventListener("click", () => { const i = +b.dataset.pt; box.scrollTo({ left: i * box.clientWidth, behavior: "smooth" }); mark(i); }));
  };
  window.showPanel = i => { homePanel = i; go("home"); };
  app.addEventListener("click", e => {
    const b = e.target.closest("[data-go]"); if (b) go(b.dataset.go, b.dataset.arg);
  });

  // Lesson page with tabs
  routes.lesson = function (id, tab = "story") {
    const L = LESSONS.find(x => x.id === id);
    const tabs = [["story", "📖 Story"], ["qa", "❓ Questions"], ["words", "🔤 Words"], ["play", "🎮 Play"], ["write", "✍️ Write"], ["mock", "📝 Mock test"]];
    app.innerHTML = `<h1>${L.emoji} <span class="kn-text" style="font-size:1.4rem">${L.kn}</span></h1><p class="sub">Lesson ${L.num}: ${esc(L.en)}</p>
      <div class="tabs">${tabs.map(t => `<button data-tab="${t[0]}" class="${t[0] === tab ? "on" : ""}">${t[1]}</button>`).join("")}</div><div id="tabBody"></div>`;
    app.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => routes.lesson(id, b.dataset.tab)));
    const body = $("#tabBody");
    if (tab === "story") {
      body.innerHTML = `<div class="card"><div class="lbl">The story in English (for ${PA} to tell first)</div><ol class="story-en" style="display:block">${L.story.map(s => `<li>${esc(s)}</li>`).join("")}</ol>${L.storyNote ? `<div class="note">📝 ${esc(L.storyNote)}</div>` : ""}
        ${L.poem ? `<button class="btn" data-go="poem">🎵 Open the poem</button>` : ""}</div>`;
      body.querySelector(".story-en").classList.remove("story-en"); // always show story text
    }
    if (tab === "qa") body.innerHTML = L.qa.map((q, i) => qaCard(q, i)).join("") + `<p class="key">Tip: ${esc(NAME)} says or writes the answer on paper first, then taps "Show answer".</p>`;
    if (tab === "words") body.innerHTML = wordsView(L);
    if (tab === "play") { startRound(bank([L.id]), "Lesson " + L.num); return; }
    if (tab === "write") { routes.write(L.id); return; }
    if (tab === "mock") { routes.mock(L.id); return; }
    wireQA(body);
  };
  function qaCard(q, i) {
    return `<div class="card" data-qa="${q.id}">
      <span class="qtype">${esc(q.type)}</span> ${q.status === "check" ? `<span class="chip warn">Check with teacher</span>` : ""}
      <div class="lbl" style="margin-top:6px">Question ${i + 1}</div>${K(q.q, q.qEn)}
      <div class="row"><button class="btn" data-show>👀 Show answer</button></div>
      <div class="answer hidden"><div class="lbl">Answer (${q.src && q.src.some(k => /^hn/.test(k)) ? "from the school notes" : HI && q.status === "check" ? "made from the textbook story" : "from her notebook"})</div>${K(q.a, q.aEn)}
        ${q.note ? `<div class="note">📝 ${esc(q.note)}</div>` : ""}
        ${recBox("read:qa:" + q.id, q.a)}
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
    if ((L.opposites || []).length) h += pairTable(T.hOpp, L.opposites, "×", L.oppSrc, L.oppNote);
    if (L.meanings && L.meanings.length) h += pairTable(T.hMean, L.meanings.map(m => [m[0], m[1], m[2], m[2]]), "=", [...new Set(L.meanings.map(m => m[3]))]);
    if (L.plurals) h += pairTable(T.hPl, L.plurals, "→", L.plSrc);
    (L.pairSets || []).forEach(ps => { h += pairTable(ps.title, ps.rows.map(r => [r[0], r[1], r[2] || "", r[3] || ""]), ps.sep, ps.src, ps.note); });
    if (L.picks && L.picks.length) h += `<div class="card"><div class="lbl">✅ Pick the right answer (from the book)</div>${L.picks.map(p => `<div class="key" style="margin-top:6px">${esc(p.prompt)}</div>${K(p.s, p.en || "", { plain: true })}<div>✅ <span class="kn-text" style="font-size:1.15rem">${esc(p.a)}</span>${p.aEn ? ` <span class="en-t">${esc(p.aEn)}</span>` : ""}</div>`).join("<hr>")}<div>${srcChips([...new Set(L.picks.map(p => p.src))])}</div></div>`;
    if (L.dictation && L.dictation.length) h += `<div class="card"><div class="lbl">श्रुतलेख · Dictation words</div><div>${L.dictation.map(d => `<button class="chip" data-say="${esc(d[0])}"><span class="kn-text" style="font-size:1.15rem">${esc(d[0])}</span> <span class="rd">${esc(translit(d[0]))}</span> · ${esc(d[1])}</button>`).join(" ")}</div><div>${srcChips(L.dictSrc)}</div></div>`;
    (L.rules || []).forEach(r => { h += `<div class="card"><div class="lbl">📘 ${esc(r.title)}</div>${K(r.kn, r.en)}${r.note ? `<div class="note">📝 ${esc(r.note)}</div>` : ""}<div>${srcChips([r.src])}</div></div>`; });
    if (L.rhymes) h += pairTable("ಪ್ರಾಸ ಪದಗಳು · Rhyming words", L.rhymes.map(r => [r[0], r[1], GLOSSARY[r[0]] || "", GLOSSARY[r[1]] || ""]), "~", [L.rhymeSrc]);
    if (L.birdSounds) h += pairTable("ಪಕ್ಷಿಗಳ ಕೂಗು · Bird sounds", L.birdSounds, "→", [L.birdSrc]);
    if (L.birdFill) h += pairTable("ಬಿಟ್ಟ ಸ್ಥಳ ತುಂಬಿರಿ · Which bird?", L.birdFill, "→", [L.birdFillSrc]);
    if (L.spellFix) h += pairTable("ಸರಿಯಾದ ಅಕ್ಷರ · Spelling fix (wrong → right)", L.spellFix.map(f => [f[0], f[1], "", f[2]]), "→", [L.spellSrc]);
    if (L.fill) h += `<div class="card"><div class="lbl">${T.hFill}</div>${L.fill.map(f => K(f.s.replace("____", f.a), f.en)).join("<hr>")}<div>${srcChips([L.fill[0].src])}</div></div>`;
    if (L.fix) h += `<div class="card"><div class="lbl">${T.hFix}</div>${L.fix.map(f => `<div class="en-t" style="display:block">❌ ${esc(f.wrong)}</div>${K(f.right, "✅ " + f.en)}${f.check ? `<div class="note">📝 ${esc(f.check)}</div>` : ""}`).join("<hr>")}<div>${srcChips([L.fixSrc])}</div></div>`;
    if (L.sayings) h += `<div class="card"><div class="lbl">ಶುಭನುಡಿ · Sayings</div>${L.sayings.map(s => K(s.full, s.en)).join("<hr>")}<div>${srcChips([...new Set(L.sayings.map(s => s.src))])}</div></div>`;
    if (L.bonusMeanings && L.bonusMeanings.length) h += pairTable("Extra: textbook word box (only if time)", L.bonusMeanings.map(m => [m[0], m[1], m[2], ""]), "=", [L.bonusSrc]);
    return h;
  }

  // ---------- quiz engine ----------
  routes.play = () => startRound(bank(), "Quick game");
  routes.mistakes = function () {
    const keys = Object.keys(P.mistakes);
    if (!keys.length) { app.innerHTML = `<div class="done"><div class="big">🌈</div><h1>No mistakes to fix!</h1><p class="sub">Play a quick game and come back.</p><button class="btn" data-go="play">🎮 Quick game</button></div>`; return; }
    const all = bank(); const pool = all.filter(q => keys.includes(q.key));
    const reads = keys.filter(k => k.startsWith("read:"));
    if (!pool.length) { app.innerHTML = `<h1>🩹 Fix my mistakes</h1><div class="card"><div class="lbl">🎤 Reading to practise</div><ul>${reads.map(k => `<li class="kn-text" style="font-size:1.05rem">${esc(labelFor(k))}</li>`).join("")}</ul>
      <p class="key">Read each one aloud again in ✍️ Writing practice, then ask the AI teacher to listen. A clean reading clears it.</p><button class="btn" data-go="write">✍️ Writing practice</button></div>`; return; }
    startRound(pool, "Fix my mistakes", true);
  };
  function startRound(pool, title, isFix, opts = {}) {
    pool = pool.filter(q => q.kind !== "order");
    // Prefer questions she has missed, then unseen ones, then the rest.
    const run = k => (P.run || {})[k] || 0;
    const weight = q => (P.mistakes[q.key] ? 0 : run(q.key) >= 3 ? 4 : (q.key in P.firstTry ? 2 : 1)) + Math.random();
    const qs = pool.slice().sort((a, b) => weight(a) - weight(b)).slice(0, isFix ? 12 : 10);
    let i = 0, got = 0;
    // Timed rounds (page races): a gold time from the number and kind of questions; the clock shows on every question.
    const gold = opts.timed ? goldTime(qs) : 0; const t0 = Date.now(); clearInterval(startRound.clk); startRound.race = gold ? { gold, t0 } : null;
    if (gold) startRound.clk = setInterval(() => {
      const el = $("#rclock"); if (!el) return clearInterval(startRound.clk); const sec = (Date.now() - t0) / 1000, md = medalFor(sec, gold);
      el.textContent = mmss(sec * 1000);
      const left = md === "gold" ? gold - sec : md === "silver" ? gold * 1.5 - sec : 0, span = md === "gold" ? gold : gold * 0.5;
      const warn = md !== "bronze" && left <= Math.min(15, span * 0.25);
      el.closest(".bigclock").className = "bigclock " + md + (warn ? " warn" : "");
      $("#bcbar").style.width = (md === "bronze" ? 100 : Math.max(0, left / span * 100)) + "%";
      $("#bcgoal").textContent = md === "gold" ? (warn ? `🥇 Hurry! ${Math.ceil(left)} s left for gold!` : `🥇 Gold: ${mmss(left * 1000)} left`) : md === "silver" ? (warn ? `🥈 Quick! ${Math.ceil(left)} s for silver!` : `🥈 Silver: ${mmss(left * 1000)} left`) : "🥉 Finish strong, you can do it!";
    }, 250);
    const next = () => {
      if (i >= qs.length) return finish();
      const q = qs[i];
      app.innerHTML = `<div class="qhead"><span>${esc(title)}</span><span>${i + 1} / ${qs.length}</span></div>${gold ? `<div class="bigclock gold${i === 0 ? " enter" : ""}"><span class="bc-ic">⏱️</span><b id="rclock">${mmss(Date.now() - t0)}</b><div class="bc-mid"><div class="bc-goal" id="bcgoal">🥇 Gold: ${mmss(Math.max(0, gold * 1000 - (Date.now() - t0)))} left</div><div class="bc-bar"><i id="bcbar" style="width:100%"></i></div></div></div>` : ""}<div class="progress"><i style="width:${i / qs.length * 100}%"></i></div><div class="card" id="qcard"></div>`;
      (q.kind === "self" ? selfQ : mcqQ)(q, $("#qcard"), ok => { if (ok) got++; i++; next(); });
    };
    const finish = () => {
      const msg = got === qs.length ? "PERFECT! 🏆" : got >= qs.length * 0.7 ? "Great job! 🎉" : "Good practice! 💪";
      clearInterval(startRound.clk);
      const extra = opts.onFinish ? opts.onFinish(got, qs.length, Math.round((Date.now() - t0) / 1000), gold) : "";
      app.innerHTML = `<div class="done"><div class="big">${got === qs.length ? "🏆" : "🌟"}</div><h1>${msg}</h1><p class="sub">You got ${got} out of ${qs.length}. Stars today: ${P.days[today()] || 0}</p>${extra ? `<div class="nudge" style="font-weight:800">${esc(extra)}</div>` : `<div class="nudge">${esc(nudge())}</div>`}<div class="key" style="margin-top:6px">🏅 ${esc(nextTease())}</div>
        <div class="row" style="justify-content:center"><button class="btn" id="again">🔁 Play again</button>${Object.keys(P.mistakes).length ? `<button class="btn no" data-go="mistakes">🩹 Fix mistakes</button>` : ""}${opts.back ? `<button class="btn alt" data-go="${opts.back[0]}" data-arg="${esc(opts.back[1])}">📄 Back to the page</button>` : ""}<button class="btn alt" data-go="home">🏠 Home</button></div></div>`;
      $("#again").addEventListener("click", () => startRound(pool, title, isFix, opts));
      if (opts.afterFinish) opts.afterFinish();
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
      record(q.key, ok, chosen);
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
      <div class="row"><button class="btn" id="sh">👀 Show answer</button></div><div id="ans" class="answer hidden">${K(Q.a, Q.aEn)}${recBox("read:qa:" + Q.id, Q.a)}<div>${srcChips(Q.src)}</div>
      <div class="row"><button class="btn ok" data-s="1">⭐ I got it right</button><button class="btn no" data-s="0">🔁 Not yet</button></div></div>`;
    $("#sh").addEventListener("click", ev => { $("#ans").classList.remove("hidden"); ev.target.classList.add("hidden"); });
    el.querySelectorAll("[data-s]").forEach(b => b.addEventListener("click", ev => {
      const ok = b.dataset.s === "1"; record(q.key, ok); if (ok) { addStar(); burst(ev.clientX, ev.clientY); }
      done(ok);
    }));
  }

  // ---------- poem trainer ----------
  routes.poem = function (mode = "kara") {
    poemStop(); poemStop = () => {};
    const L = LESSONS.find(x => x.poem);
    const modes = [["kara", "🎤 Karaoke"], ["read", "📖 Read"], ["hide", "🙈 Hide & say"], ["order", "🧩 Put in order"], ["game", "🎮 Poem game"]];
    app.innerHTML = `<h1>🎵 <span class="kn-text" style="font-size:1.4rem">${L.kn}</span></h1><p class="sub">${L.poet ? L.poet + " · " : ""}${esc(L.poemGoal || "Learn stanzas 1 and 2 by heart.")}</p>
      <div class="tabs">${modes.map(m => `<button data-m="${m[0]}" class="${m[0] === mode ? "on" : ""}">${m[1]}</button>`).join("")}</div><div id="pb"></div>`;
    app.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => routes.poem(b.dataset.m)));
    const pb = $("#pb");
    const mem = L.poem.filter(s => s.memorise);
    if (mode === "kara") return karaoke(L, pb, mem.flatMap(s => s.lines));
    if (mode === "read") {
      let n = 0;
      pb.innerHTML = `<div class="card"><div class="lbl">🎧 Listen and read along</div>
        <div class="row"><button class="btn" id="playAll">▶️ Play full poem</button><button class="btn alt" id="stopAll">⏹ Stop</button><button class="btn alt" id="rec">🎤 ${PA} records</button></div>
        <p class="key" id="voiceNote">${localGet(POEM_KEY) ? "Playing " + PA + "'s recording." : `Using Google's ${LNAME} voice (needs internet). Or tap 🎤 and record yourself reading it.`}</p></div>`
        + L.poem.map((s, si) => `<div class="card"><div class="lbl">${esc(s.label || "Stanza " + (si + 1))} ${s.memorise ? "⭐ learn by heart" : "· read and understand"}</div>
        ${s.lines.map((ln, li) => `<div class="pline" data-pl="${n++}"><span class="n">${li + 1}</span><div class="body">${K(ln.kn, ln.en)}</div></div>`).join("")}</div>`).join("")
        + `${L.poemNote ? `<div class="note">📝 ${esc(L.poemNote)}</div>` : ""}<div>${srcChips([L.poemSrc])}</div>`;
      wirePoemAudio(L, pb);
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

  // ---------- poem karaoke: only the lines to learn by heart, big words that fill with colour as they are sung ----------
  function karaoke(L, pb, lines) {
    const K2 = P.kara = Object.assign({ level: 0, rd: true, en: false, slow: false, solo: false }, P.kara || {});
    const words = t => t.split(/\s+/).filter(Boolean);
    pb.innerHTML = `<div class="row kara-ctl"><button class="btn" id="kPlay">▶️ Sing along</button><button class="btn alt" id="kStop">⏹ Stop</button><button class="btn alt" id="kRec">🎙️ Sing &amp; record</button><button class="btn alt" id="kSolo"></button><button class="btn alt" id="kSlow"></button><button class="btn alt" id="kRd"></button><button class="btn alt" id="kEn"></button></div>
      <div class="kara" id="kara">
        <div class="kara-top"><span>🎤 ${lines.length} lines to learn by heart</span><span class="kara-lvl" id="kLvl"></span></div>
        <div class="kara-lines" id="kLines">${lines.map((ln, i) => `<div class="kl" data-k="${i}"><div class="kl-w">${words(ln.kn).map(w => `<span class="kw" data-len="${w.length}">${esc(w)}</span>`).join(" ")}</div><div class="kl-hid">${words(ln.kn).map(w => esc([...w][0]) + "…").join(" ")}</div><div class="kl-rd">${esc(translit(ln.kn))}</div><div class="kl-en">${esc(ln.en)}</div></div>`).join("")}</div>
      </div>
      <div id="kStudio"></div>
      <div class="card"><div class="lbl">🧠 Learn by heart</div><p class="key">Sing it, then hide one line at a time. Say the hidden lines from memory while the music plays.</p>
        <div class="row"><button class="btn" id="kMore">🙈 I can say it! Hide one more</button><button class="btn alt" id="kLess">👀 Show one back</button><button class="btn alt" id="kAll">Show all</button></div></div>`;
    const box = $("#kara"), els = [...pb.querySelectorAll(".kl")];
    const paint = () => {
      box.classList.toggle("no-rd", !K2.rd); box.classList.toggle("no-en", !K2.en);
      els.forEach((e, i) => e.classList.toggle("hid", i < K2.level));
      $("#kLvl").textContent = K2.level ? `🙈 ${K2.level} of ${lines.length} hidden` : "";
      $("#kRd").textContent = (K2.rd ? "✅" : "⬜") + " Reading"; $("#kEn").textContent = (K2.en ? "✅" : "⬜") + " Meaning"; $("#kSlow").textContent = K2.slow ? "🐢 Slow" : "🐇 Normal"; $("#kSolo").textContent = K2.solo ? "🎤 Sing alone (no voice)" : "🗣️ Teacher sings too";
    };
    let alive = false, raf = 0, aud = null;
    const fill = (i, p) => { // p: 0..1 of this line sung; words fill by their length
      const ws = [...els[i].querySelectorAll(".kw")], tot = ws.reduce((a, w) => a + +w.dataset.len + 1, 0); let acc = 0;
      ws.forEach(w => { const len = +w.dataset.len + 1, f = Math.max(0, Math.min(1, (p * tot - acc) / len)); acc += len; w.style.setProperty("--f", (f * 100).toFixed(1) + "%"); w.classList.toggle("done", f >= 1); });
    };
    const focus = i => { els.forEach((e, j) => { e.classList.toggle("now", j === i); e.classList.toggle("past", j < i); }); if (els[i]) els[i].scrollIntoView({ block: "center", behavior: "smooth" }); };
    const stop = () => { alive = false; cancelAnimationFrame(raf); if (aud) { aud.onended = aud.onerror = null; aud.pause(); aud = null; } stopSpeak(); };
    poemStop = stop;
    const singLine = (i, next) => {
      if (!alive) return; focus(i); fill(i, 0);
      const t = lines[i].kn, k = CK && CK.audioKey(t), has = k && SAVED[LCODE] && SAVED[LCODE].has(k);
      const est = () => { const t0 = performance.now(), d = words(t).length * (K2.slow ? 900 : 650); const tick = () => { if (!alive) return; const p = (performance.now() - t0) / d; fill(i, p); if (p < 1) raf = requestAnimationFrame(tick); else setTimeout(next, 500); }; tick(); };
      if (!has) { if (!K2.solo) speak(t, { rate: K2.slow ? 0.6 : 0.8 }); return est(); }
      // Sing alone: the teacher's track still plays silently, so the words light up at the same speed.
      aud = new Audio(`audio/${LCODE}/${k}.mp3`); aud.playbackRate = K2.slow ? 0.8 : 1; aud.muted = !!K2.solo; curAud = aud;
      const tick = () => { if (!alive || !aud) return; const d = aud.duration; if (d && isFinite(d)) fill(i, (aud.currentTime - 0.15) / Math.max(0.3, d - 0.45)); raf = requestAnimationFrame(tick); };
      aud.onended = () => { cancelAnimationFrame(raf); fill(i, 1); aud = null; setTimeout(next, 450); };
      aud.onerror = () => { aud = null; est(); };
      aud.play().then(tick).catch(() => { if (aud && aud.onerror) aud.onerror(); });
    };
    // Sing & record: the mic records her singing over the music; afterwards she hears it with Hall, Echo or Stage.
    let krec = null;
    const recStop = () => { if (krec) { const r = krec; krec = null; try { r.mr.stop(); } catch (e) {} } };
    $("#kRec").addEventListener("click", async () => {
      if (krec) { stop(); focus(-1); return recStop(); }
      let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: MIC }); }
      catch (e) { return toast("🎤 The microphone isn't allowed here. Open the GitHub Pages link and allow the mic."); }
      const ch = [], mr = new MediaRecorder(st); mr.ondataavailable = e => ch.push(e.data);
      mr.onstop = () => {
        st.getTracks().forEach(t => t.stop()); $("#kRec").textContent = "🎙️ Sing & record"; $("#kRec").classList.remove("no");
        const blob = new Blob(ch, { type: ch[0] ? ch[0].type : "audio/webm" }); if (blob.size < 2000) return;
        DB.put("kara:" + L.id, { blob, model: lines.map(l => l.kn).join("\n"), kind: "Poem song", at: Date.now() });
        $("#kStudio").innerHTML = `<div class="card"><div class="lbl">🌟 ${esc(NAME)}'s song</div>${STUDIO.html(blob, { name: NAME + "-song", fx: "hall" })}</div>`;
        $("#kStudio").scrollIntoView({ block: "center", behavior: "smooth" }); addStar(1); STUDIO.applause(3); toast("👏 Lovely singing! +1 ⭐ Try Hall or Echo");
      };
      if (!K2.solo) { K2.solo = true; save(); paint(); } // recording = her voice only; she can turn the teacher back on
      krec = { mr }; mr.start(); $("#kRec").textContent = "⏹ Stop recording"; $("#kRec").classList.add("no");
      stop(); alive = true; poemStop = () => { stop(); recStop(); }; els.forEach((_, i) => fill(i, 0)); singFrom(0);
    });
    const singFrom = i => { if (!alive) return; if (i >= lines.length) { alive = false; focus(-1); if (krec) setTimeout(recStop, 1200); addStar(1); toast(K2.level ? `🎉 You sang it with ${K2.level} lines hidden! +1 ⭐` : "🎉 Song done! +1 ⭐ Now hide a line and try"); return; } singLine(i, () => singFrom(i + 1)); };
    $("#kPlay").addEventListener("click", () => { stop(); alive = true; poemStop = stop; els.forEach((_, i) => fill(i, 0)); singFrom(0); });
    $("#kStop").addEventListener("click", () => { stop(); focus(-1); recStop(); });
    els.forEach((e, i) => e.addEventListener("click", () => { stop(); alive = true; singLine(i, () => { alive = false; }); }));
    $("#kSlow").addEventListener("click", () => { K2.slow = !K2.slow; save(); paint(); });
    $("#kSolo").addEventListener("click", () => { K2.solo = !K2.solo; if (aud) aud.muted = K2.solo; save(); paint(); toast(K2.solo ? "🎤 Your turn! Only you sing. The words still light up" : "🗣️ The teacher sings with you"); });
    $("#kRd").addEventListener("click", () => { K2.rd = !K2.rd; save(); paint(); });
    $("#kEn").addEventListener("click", () => { K2.en = !K2.en; save(); paint(); });
    $("#kMore").addEventListener("click", ev => { if (K2.level < lines.length) { K2.level++; save(); paint(); burst(ev.clientX, ev.clientY); if (K2.level === lines.length) { record("say:poem", true); addStar(3); toast("🏆 All lines hidden! You know the poem by heart! +3 ⭐"); } else toast(`🙈 ${K2.level} hidden. Sing along from memory!`); } });
    $("#kLess").addEventListener("click", () => { K2.level = Math.max(0, K2.level - 1); save(); paint(); });
    $("#kAll").addEventListener("click", () => { K2.level = 0; save(); paint(); });
    paint();
  }
  function localGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  let poemStop = () => {};
  function wirePoemAudio(L, pb) {
    const lines = L.poem.flatMap(s => s.lines.map(l => l.kn));
    const els = [...pb.querySelectorAll("[data-pl]")];
    const lit = i => { els.forEach((e, j) => e.classList.toggle("lit", j === i)); if (els[i]) els[i].scrollIntoView({ block: "center", behavior: "smooth" }); };
    const stop = () => { poemStop(); poemStop = () => {}; lit(-1); };
    $("#stopAll").addEventListener("click", stop);
    $("#playAll").addEventListener("click", () => {
      stop(); let alive = true; poemStop = () => { alive = false; if ("speechSynthesis" in window) speechSynthesis.cancel(); if (window.__aud) window.__aud.pause(); };
      const rec = localGet(POEM_KEY);
      if (!rec) {
        poemStop = () => { alive = false; stopSpeak(); };
        const sayLine = i => { if (!alive || i >= lines.length) { if (alive) { lit(-1); addStar(); toast("Poem done! ⭐"); } return; } lit(i); speak(lines[i], { rate: 0.75, onend: () => { if (alive) setTimeout(() => sayLine(i + 1), 350); } }); };
        sayLine(0);
      } else if (rec) {
        const a = new Audio(rec); window.__aud = a;
        a.ontimeupdate = () => { if (a.duration && isFinite(a.duration)) lit(Math.min(lines.length - 1, Math.floor(a.currentTime / a.duration * lines.length))); };
        a.onended = () => { lit(-1); addStar(); toast("Poem done! ⭐"); }; a.play().catch(() => toast("Tap ▶️ again to play"));
      } else {
        let i = 0; lit(0); const t = setInterval(() => { if (!alive) return clearInterval(t); i++; if (i >= lines.length) { clearInterval(t); lit(-1); addStar(); toast("You read the whole poem! ⭐"); } else lit(i); }, 3500);
      }
    });
    let mr = null;
    $("#rec").addEventListener("click", async ev => {
      const b = ev.target;
      if (mr) { mr.stop(); return; }
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: MIC }); const chunks = [];
        mr = new MediaRecorder(st); mr.ondataavailable = e => chunks.push(e.data);
        mr.onstop = () => { st.getTracks().forEach(t => t.stop()); const r = new FileReader(); r.onload = () => { try { localStorage.setItem(POEM_KEY, r.result); toast("Saved! Tap ▶️ to hear it"); } catch (e) { toast("Recording too long to save. Try a shorter one."); } routes.poem("read"); }; r.readAsDataURL(new Blob(chunks, { type: mr.mimeType })); mr = null; };
        mr.start(); b.textContent = "⏺ Recording… tap to stop"; toast("Read all 12 lines slowly");
      } catch (e) { toast("Recording isn't allowed here. Open the GitHub Pages link to record."); }
    });
  }
  // ---------- kagunita ----------
  routes.kagunita = function (c = "ಪ", tab = "chart") {
    const K2 = KAGUNITA;
    app.innerHTML = `<h1>🔤 ಕಾಗುಣಿತ</h1><p class="sub">Kagunita ಪ to ಹ. Pick a letter.</p>
      <div class="cons">${K2.consonants.map(x => `<button data-c="${x}" class="${x === c ? "on" : ""}">${x}</button>`).join("")}</div>
      <div class="tabs"><button data-t="chart" class="${tab === "chart" ? "on" : ""}">📋 Chart</button><button data-t="game" class="${tab === "game" ? "on" : ""}">🎮 Game</button><button data-t="write" class="${tab === "write" ? "on" : ""}">✍️ Write</button></div><div id="kb"></div>
      <div class="note">📝 ${esc(K2.note)}</div>`;
    app.querySelectorAll("[data-c]").forEach(b => b.addEventListener("click", () => routes.kagunita(b.dataset.c, tab)));
    app.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => routes.kagunita(c, b.dataset.t)));
    const letters = K2.signs.map(s => c + s);
    if (tab === "write") return kgWrite(c, letters);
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
          record(`kg:${target}`, ok, b.dataset.o); n++; $("#fb").innerHTML = `<div class="cheer ${ok ? "good" : "oops"}">${ok ? pick(CHEERS, 1)[0] : "It is " + target}</div><div class="row"><button class="btn" id="nx">Next ➜</button></div>`;
          $("#nx").addEventListener("click", round);
        }));
      };
      round();
    }
  };

  // Kagunita writing: the whole row in order, single letters from sound, and the missing letter in a row.
  function kgWrite(c, letters) {
    const weak = l => ("kgw:" + l) in P.mistakes ? 0 : P.last["kgw:" + l] === true ? 2 : 1;
    const pickW = (n, avoid) => shuffle(letters.filter(l => l !== avoid)).sort((a, b) => weak(a) - weak(b)).slice(0, n);
    const tasks = [];
    if (P.last["kgrow:" + c] !== true || Math.random() < 0.3) tasks.push({ t: "row" });
    pickW(2).forEach(l => tasks.push({ t: "sound", l }));
    pickW(2).forEach(l => tasks.push({ t: "gap", l }));
    while (tasks.length < 5) tasks.push({ t: "sound", l: pickW(1)[0] });
    let i = 0, got = 0;
    const next = () => {
      if (i >= tasks.length) { $("#kb").innerHTML = `<div class="card done"><div class="big">🏅</div><h1>${got} of ${tasks.length} right!</h1><div class="nudge">${esc(kgNudge())}</div><div class="row" style="justify-content:center"><button class="btn" id="kgm">✍️ 5 more</button></div></div>`; $("#kgm").addEventListener("click", () => kgWrite(c, letters)); return; }
      const k = tasks[i++]; const host = document.createElement("div"); host.className = "card"; $("#kb").innerHTML = `<div class="qhead"><span>✍️ ${c} row</span><span>${i} / ${tasks.length}</span></div>`; $("#kb").appendChild(host);
      let item, opts = { noTimer: true };
      if (k.t === "row") {
        item = { key: "kgrow:" + c, kind: "Whole row", prompt: c + " …", promptEn: "", model: letters.join(" "), modelEn: "" };
        opts.promptHTML = `<div class="prompt">Write the whole Kagunita row of <span class="kn-text" style="font-size:2rem">${c}</span> in order, from memory.</div><div class="key">${esc(translit(c))} … 15 letters</div>`;
      } else if (k.t === "sound") {
        item = { key: "kgw:" + k.l, kind: "Letter from sound", prompt: k.l, promptEn: "", model: k.l, modelEn: translit(k.l) };
        opts.promptHTML = `<div class="prompt">Listen and write this letter: <b style="font-size:1.6rem">“${esc(translit(k.l))}”</b> <button class="speak" data-say="${esc(k.l)}">🔊</button></div>`;
        setTimeout(() => speak(k.l, { rate: 0.7 }), 300);
      } else {
        const j = letters.indexOf(k.l); const from = Math.max(0, Math.min(j - 2, letters.length - 5));
        const row = letters.slice(from, from + 5).map(x => x === k.l ? "____" : x).join("  ");
        item = { key: "kgw:" + k.l, kind: "Missing letter", prompt: row, promptEn: "", model: k.l, modelEn: translit(k.l) };
        opts.promptHTML = `<div class="prompt">Which letter is missing? Write it.</div><div class="kn-text" style="font-size:2rem;letter-spacing:.05em">${esc(row)}</div>`;
      }
      writeTask(item, host, "own", ok => { if (ok) got++; if (!ok && k.t !== "row") kgTrace(item, host, next); else next(); }, opts);
    };
    next();
  }
  // After a miss, she traces the right letter once before moving on.
  function kgTrace(item, host, done) { writeTask(Object.assign({}, item, { key: "kgt:" + item.model }), host, "trace", () => done(), { noTimer: true }); }
  function kgMastery(src) {
    src = src || P; const last = src.last || {};
    return KAGUNITA.consonants.map(c => { const ls = KAGUNITA.signs.map(s => c + s); return { c, ok: ls.filter(l => last["kgw:" + l] === true).length, tried: ls.filter(l => ("kgw:" + l) in last).length, total: ls.length, row: last["kgrow:" + c], weak: ls.filter(l => last["kgw:" + l] === false) }; });
  }
  function kgNudge() {
    const m = kgMastery(); const todo = m.find(x => !x.tried);
    const done = m.filter(x => x.ok === x.total && x.row === true).length;
    return done === m.length ? "👑 You know all the Kagunita rows!" : todo ? `📣 Try the ${todo.c} row next! ${done} of ${m.length} rows mastered.` : `💪 ${done} of ${m.length} rows mastered. Keep going!`;
  }

  // ---------- progress ----------
  const GROUPS = [
    ["qa", "❓ Questions & answers"], ["opp", "↔️ Opposites"], ["mean", "📘 Meanings"], ["pl", "➕ Plurals"],
    ["next", "🎵 Poem: next line"], ["gap", "🎵 Poem: missing word"], ["order", "🧩 Poem: line order"], ["rhyme", "🎶 Rhyming words"],
    ["syn", "🔁 Same meaning"], ["gen", "🚻 Gender (लिंग)"], ["tuk", "🎶 Rhyming words"], ["pick", "✅ Pick the right answer"], ["bird", "🐦 Bird sounds"], ["bfill", "🐦 Which bird?"], ["say", "💬 Sayings"], ["fill", "✏️ Fill the blanks"], ["fix", "🛠️ Correct the sentence"], ["spell", "🛠️ Spelling fix"],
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
  routes.progress = function (open) { app.innerHTML = progressHTML(open); };
  function progressHTML(open) {
    const Q = bank(); const sum = { done: 0, prog: 0, todo: 0 };
    let h = `<h1>📊 What ${esc(NAME)} has studied</h1><p class="sub">✅ Learnt = right the last time she tried. 🟡 = tried, still practising. ⚪ = not tried yet. Tap a row to see the items.</p>`;
    const lessonBlocks = LESSONS.map(L => {
      const lq = Q.filter(q => q.lesson === L.id);
      const ls = state(lq.map(q => q.key));
      const rows = GROUPS.map(([g, name]) => {
        const gq = lq.filter(q => q.key.split(":")[0] === g); if (!gq.length) return "";
        const s = state(gq.map(q => q.key)); sum[s.st]++;
        const id = L.id + "-" + g;
        const items = gq.map(q => { const v = P.last[q.key]; return `<li>${v === true ? "✅" : v === false ? "🟡" : "⚪"} <span class="kn-text" style="font-size:1.05rem">${esc(itemName(q))}</span></li>`; }).join("");
        return `<details ${open === id ? "open" : ""} style="border-bottom:1px solid var(--line);padding:8px 0"><summary style="display:flex;justify-content:space-between;gap:8px;cursor:pointer"><span>${name}</span><span style="background:${PILLC[s.st]};border-radius:99px;padding:2px 10px;white-space:nowrap">${PILL[s.st]} ${s.done}/${s.total}</span></summary><ul style="list-style:none;padding-left:4px;margin:8px 0">${items}</ul>${g === "order" ? `<button class="btn small" data-go="poem">Practise</button>` : `<button class="btn small" data-grp="${L.id}|${g}">Practise this</button>`}</details>`;
      }).join("");
      const wk = writeItems(L); const ws = state(wk.map(w => w.key)); sum[ws.st]++;
      const wrow = `<details style="border-bottom:1px solid var(--line);padding:8px 0"><summary style="display:flex;justify-content:space-between;gap:8px;cursor:pointer"><span>✍️ Writing with the pen</span><span style="background:${PILLC[ws.st]};border-radius:99px;padding:2px 10px;white-space:nowrap">${PILL[ws.st]} ${ws.done}/${ws.total}</span></summary><ul style="list-style:none;padding-left:4px;margin:8px 0">${wk.map(w => `<li>${P.last[w.key] === true ? "✅" : P.last[w.key] === false ? "🟡" : "⚪"} <span class="kn-text" style="font-size:1.05rem">${esc(w.model)}</span></li>`).join("")}</ul><button class="btn small" data-grp="${L.id}|write">Practise this</button></details>`;
      const rs = state(wk.map(w => w.readKey)); sum[rs.st]++;
      const rrow = `<div style="display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid var(--line);padding:8px 0"><span>🎤 Reading aloud</span><span style="background:${PILLC[rs.st]};border-radius:99px;padding:2px 10px;white-space:nowrap">${PILL[rs.st]} ${rs.done}/${rs.total}</span></div>`;
      const mk = (P.mock || {})[L.id];
      return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b>${L.emoji} Lesson ${L.num}: <span class="kn-text" style="font-size:1.1rem">${L.kn}</span></b><span>${Math.round(ls.done / ls.total * 100)}%</span></div>
        <div class="progress"><i style="width:${ls.done / ls.total * 100}%"></i></div>${rows}${wrow}${rrow}
        <p class="key">📝 Best mock test: ${mk != null ? mk + " marks" : "not taken yet"}</p>
        <div class="row"><button class="btn small" data-go="lesson" data-arg="${L.id}">Open lesson</button><button class="btn small alt" data-go="mock" data-arg="${L.id}">📝 Mock test</button></div></div>`;
    }).join("");
    const kg = !HAS_KG ? "" : KAGUNITA.consonants.map(c => { const keys = KAGUNITA.signs.map(s => "kg:" + c + s); const s = state(keys); sum[s.st]++; return `<span class="chip" style="background:${PILLC[s.st]}"><span class="kn-text" style="font-size:1.1rem">${c}</span> ${s.done}/${s.total}</span>`; }).join("");
    const poemSaid = P.last["say:poem"] ? "✅ She has said stanzas 1 and 2 from memory (Hide & say)." : "⚪ Not yet said from memory in Hide & say.";
    h += `<div class="daily" style="justify-content:space-around"><span>Sections: ✅ ${sum.done} learnt</span><span>🟡 ${sum.prog} in progress</span><span>⚪ ${sum.todo} not started</span></div>`;
    h += `<div class="row"><button class="btn alt" data-go="listen">🎧 ${PA} listens to her recordings</button></div>`;
    h += lessonBlocks + (HAS_POEM() || HAS_KG ? `<div class="card">${HAS_POEM() ? `<b>🎵 Poem by heart</b><p class="key">${poemSaid}</p>` : ""}${HAS_KG ? `<b>🔤 Kagunita (letters right in the game)</b><div>${kg}</div>` : ""}</div>` : "");
    if (PENDING.length) h += `<div class="card"><b>⏳ Also in the exam, waiting for the pages</b><ul class="key">${PENDING.map(x => `<li>${x.emoji} <span class="kn-text" style="font-size:1rem">${esc(x.hi)}</span> · ${esc(x.en)}</li>`).join("")}</ul></div>`;
    return h;
  }

  // ---------- parent page ----------
  routes.parent = function () {
    const ft = Object.entries(P.firstTry); const firstOk = ft.filter(x => x[1]).length;
    const checks = [];
    LESSONS.forEach(L => {
      if (!HI) L.qa.filter(q => q.status === "check" || q.note).forEach(q => checks.push(`Lesson ${L.num}: ${q.qEn} ${q.note || ""}`));
      if (L.oppNote) checks.push(`Lesson ${L.num}: ${L.oppNote}`);
      (L.fix || []).filter(f => f.check).forEach(f => checks.push(`Lesson ${L.num}: ${f.check}`));
      if (L.poemNote) checks.push(`Poem: ${L.poemNote}`);
    });
    if (HAS_KG) checks.push("Kagunita: " + KAGUNITA.note);
    LESSONS.forEach(L => { if (L.storyNote) checks.push(`Lesson ${L.num}: ${L.storyNote}`); if (L.skipNote) checks.push(`Lesson ${L.num}: ${L.skipNote}`); (L.rules || []).filter(r => r.note).forEach(r => checks.push(`Lesson ${L.num}: ${r.note}`)); const nC = L.qa.filter(q => q.status === "check").length; if (nC && HI) checks.push(`Lesson ${L.num}: ${nC} answers were written from the textbook story (no class answer was sent). They are marked “Check with teacher”; compare them with her notebook.`); });
    PENDING.forEach(x => checks.push(`Not in the app yet (please send photos of the textbook and notebook pages): ${x.en}.`));
    app.innerHTML = `<h1>👨‍👧 For ${PA}</h1>
      <div class="card"><b>📡 Live dashboard for your laptop</b><p class="key">Open the same link on your laptop with <b>#papa</b> at the end. You'll see what she is doing, what is done and pending, and you can send her missions.</p><button class="btn" id="toPapa">Open ${PA}'s dashboard</button></div>
      <div class="card"><div class="lbl">How to read the English letters</div><div class="key">
        Read it like English, slowly. <b>aa ee oo</b> are long sounds (b<b>aa</b>, s<b>ee</b>, f<b>oo</b>d). <b>ē ō</b> are long e and o (like "they", "go"). Short <b>a</b> sounds like the "u" in "cup".<br>
        <b>Capital T D N L</b> = curl the tongue back (hard sound, like Indian English "T" in "table"). Small <b>t d n l</b> = tongue touches the teeth (soft, like "th" in "thin" but sharp).<br>
        <b>LL</b> in beLLooru is a long curled L. Double letters (kk, tt, ll) are held a little longer.<br>
        ${HI ? "<b>R</b> is the flapped sound in कुल्हड़ (kulhaR). A word's last silent “a” is left out, the way it is spoken (उपहार = upahaar).<br>" : ""}Tap any ${LNAME} word to see it alone with its meaning. 🔊 buttons use Google's ${LNAME} voice over the internet${knVoice ? ", and this device's own voice if that fails" : ""}.</div></div>
      ${reportHTML()}
      <div class="card"><div class="lbl">🏁 Mission treat and hurry-up</div>
        <div class="row"><input id="treatIn" maxlength="60" placeholder="Treat when she finishes today's mission" value="${esc(treatText())}" style="flex:1;min-width:200px;font-size:16px;padding:8px;border-radius:10px;border:1px solid var(--line)"><button class="btn small" id="treatSave">🎁 Save treat</button></div>
        <label style="display:flex;gap:10px;align-items:center;margin-top:10px"><input type="checkbox" id="nudgeOn" ${P.nudge === false ? "" : "checked"} style="width:22px;height:22px"> <span>Gentle nudge: if she stops for 1 minute during focus time, the app calls her by name ("Inaaya, the next one is waiting!"). In a page race it calls after 20 seconds with the gold time left ("only 30 seconds for gold!").</span></label></div>
      <div class="card"><div class="lbl">✏️ Pen help</div><label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="penHold" ${P.penHold === false ? "" : "checked"} style="width:22px;height:22px"> <span>When English help is OFF, holding the pen on a word for 3 seconds shows its reading and meaning and says it (answer options too).</span></label><p class="key">With English help ON, the help shows as soon as the pen is over a word.</p></div>
      <div class="card"><div class="lbl">🔊 Sound check</div><p class="key" id="sndInfo">${"speechSynthesis" in window ? speechSynthesis.getVoices().length + ` voices on this device, ${LNAME}: ` + (knVoice ? esc(knVoice.name) + " (used only if the internet voice fails)" : "not listed") + `. The app plays Google's online ${LNAME} voice first, so the internet must be on.` : "No speech engine in this browser"}</p><button class="btn small" data-say="${T.hello}">🔊 Test ${LNAME} sound</button></div>
      <div class="card"><div class="lbl">Daily plan (about 15 minutes)${HI ? " · the switch at the top changes between ಕನ್ನಡ and हिंदी" : ""}</div><ol class="key">
        <li>Read one lesson's Story tab to her in English.</li>
        <li>Questions tab with English help ON. Then switch it OFF and do them again.</li>
        <li>One Quick game, then Fix my mistakes.</li>
        <li>Poem: Hide & say, 2 times a day until stanzas 1 and 2 are perfect.</li>
        <li>Last day: English help OFF for everything (exam style), and she writes 3 answers on paper.</li></ol></div>
      <div class="card"><div class="lbl">Progress</div><p>⭐ ${P.stars} stars · First-try correct: ${firstOk} of ${ft.length} questions tried · Mistakes to fix: ${Object.keys(P.mistakes).length}</p>
        <button class="btn alt small" id="reset">Reset all progress</button></div>
      <div class="card"><div class="lbl">🔁 Move her progress to another link</div><p class="key"><b>On the old link:</b> tap Copy. <b>On the new link:</b> open For ${PA}, paste into the box, tap Bring it in. Nothing is lost; stars and answers are combined.</p>
        <button class="btn small" id="mvCopy">📋 Copy my progress</button>
        <textarea id="mvBox" rows="3" style="width:100%;margin-top:8px;font-size:16px" placeholder="Paste progress code here"></textarea>
        <button class="btn small" id="mvIn">⬇️ Bring it in</button></div>
      <div class="card"><div class="lbl">Please check these with the teacher or notebook</div><ul class="key">${checks.map(c => `<li>${esc(c)}</li>`).join("")}</ul></div>
      <div class="card"><div class="lbl">Original photos</div>${Object.keys(SRC).map(k => `<button class="chip" data-src="${k}">📖 ${esc(SRC[k].label)}</button>`).join("")}
        <p class="key">${HI ? "All answers come from the school's notes sheet and the exam portions sheet." : "All answers come from her notebook, the textbook and the November worksheet."} The reading (English letters) is made by the app from the ${LNAME}, so it always matches the ${LNAME} exactly.</p></div>`;
    $("#toPapa").addEventListener("click", () => { location.hash = "papa"; });
    $("#treatSave").addEventListener("click", async () => { await setTreat($("#treatIn").value.trim()); toast("Treat saved 🎁"); });
    $("#nudgeOn").addEventListener("change", e => { P.nudge = e.target.checked; save(); toast(e.target.checked ? "Gentle nudge is ON 👋" : "Gentle nudge is OFF"); });
    $("#penHold").addEventListener("change", e => { P.penHold = e.target.checked; save(); toast(e.target.checked ? "Pen hold help is ON ✏️" : "Pen hold help is OFF"); });
    $("#mvCopy").addEventListener("click", async () => {
      const code = "IKC1:" + btoa(unescape(encodeURIComponent(JSON.stringify(P))));
      const box = $("#mvBox"); box.value = code; box.select();
      try { await navigator.clipboard.writeText(code); toast("Copied ✅ Now paste it on the new link"); } catch (e) { toast("Select the code in the box and copy it"); }
    });
    $("#mvIn").addEventListener("click", () => {
      const v = $("#mvBox").value.trim().replace(/^IKC1:/, "");
      let R = null; try { R = JSON.parse(decodeURIComponent(escape(atob(v)))); } catch (e) {}
      if (!R || typeof R !== "object") return toast("That code didn't work. Copy it again.");
      ["mistakes", "firstTry", "last", "days", "mock"].forEach(f => { P[f] = P[f] || {}; }); P.log = P.log || [];
      mergeRemote(R); save(); paintStars(true); toast("Progress brought in ⭐"); routes.parent();
    });
    $("#reset").addEventListener("click", ev => { if (ev.target.dataset.sure !== "1") { ev.target.dataset.sure = "1"; ev.target.textContent = "Tap again to really reset"; return; } { P = Object.assign(load(), { stars: 0, mistakes: {}, firstTry: {}, days: {} }); save(); paintStars(); routes.parent(); } });
  };

  // ---------- writing pad (pen / finger) ----------
  function writeItems(L) {
    const it = [];
    L.qa.forEach(q => it.push({ key: `write:qa:${q.id}`, kind: "Answer", prompt: q.q, promptEn: q.qEn, model: q.a, modelEn: q.aEn, long: true }));
    (L.opposites || []).forEach((o, i) => it.push({ key: `write:opp:${L.id}:${i}`, kind: "Opposite", prompt: o[0] + "  ×  ?", promptEn: `Opposite of "${o[2]}"`, model: o[1], modelEn: o[3] }));
    (L.plurals || []).forEach((p, i) => it.push({ key: `write:pl:${L.id}:${i}`, kind: "Plural", prompt: p[0] + "  →  ?", promptEn: `Many: ${p[3]}`, model: p[1], modelEn: p[3] }));
    (L.pairSets || []).forEach(ps => ps.rows.forEach((r, i) => it.push({ key: `write:${ps.id}:${L.id}:${i}`, kind: ps.kind, prompt: r[0] + "  " + ps.sep + "  ?", promptEn: ps.kind + (r[2] ? ` of "${r[2]}"` : ""), model: r[1], modelEn: r[3] || "" })));
    (L.dictation || []).forEach((d, i) => it.push({ key: `write:dict:${L.id}:${i}`, kind: "Dictation (श्रुतलेख)", prompt: d[0], promptEn: d[1], model: d[0], modelEn: d[1], promptHTML: `<div class="prompt">🎧 Listen and write the word <button class="speak" data-say="${esc(d[0])}">🔊</button></div><div class="key">Hint: it means “${esc(d[1])}”. ${PA} can say it too.</div>` }));
    (L.meanings || []).forEach((m, i) => it.push({ key: `write:mean:${L.id}:${i}`, kind: "Meaning", prompt: m[0] + "  =  ?", promptEn: `Meaning of "${m[2]}"`, model: m[1], modelEn: m[2] }));
    (L.birdFill || []).forEach((b, i) => it.push({ key: `write:bfill:${i}`, kind: "Fill the blank", prompt: b[0] + " ____", promptEn: b[2], model: b[1], modelEn: b[3] }));
    (L.fill || []).forEach((f, i) => it.push({ key: `write:fill:${L.id}:${i}`, kind: "Fill the blank", prompt: f.s, promptEn: f.en, model: f.a, modelEn: "" }));
    (L.sayings || []).forEach((s, i) => it.push({ key: `write:say:${L.id}:${i}`, kind: "Saying", prompt: s.blank, promptEn: s.en, model: s.full, modelEn: s.en, long: true }));
    if (L.poem) L.poem.filter(s => s.memorise).forEach((s, si) => s.lines.forEach((ln, li) => it.push({ key: `write:poem:${si}:${li}`, kind: `Poem stanza ${si + 1}, line ${li + 1}`, prompt: li ? s.lines[li - 1].kn + "  ➜ ?" : T.firstLine(si + 1), promptEn: li ? "Write the next line" : "Write the first line of this stanza", model: ln.kn, modelEn: ln.en, long: true })));
    it.forEach(x => x.readKey = x.key.replace(/^write:/, "read:"));
    return it;
  }
  const FONT = 'bold {S}px "Noto Sans Kannada", "Noto Sans Devanagari", "Tunga", sans-serif';
  function wrapLines(ctx, text, maxW) {
    const ws = text.split(" "); const out = []; let cur = "";
    ws.forEach(w => { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; });
    if (cur) out.push(cur); return out;
  }
  // Pad: guide lines, optional faint model to trace, pen ink, coverage score.
  function makePad(host, model, trace) {
    const W = Math.min(host.clientWidth, 900); const S = W < 500 ? 40 : 54; const LH = Math.round(S * 1.9);
    const meas = document.createElement("canvas").getContext("2d"); meas.font = FONT.replace("{S}", S);
    const lines = wrapLines(meas, model, W - 40); const H = Math.max(2, lines.length + (trace ? 0 : 1)) * LH + 20;
    host.innerHTML = `<div class="padwrap" style="height:${H}px"><canvas class="bg"></canvas><canvas class="ink"></canvas></div>
      <div class="row"><button class="btn alt small" data-undo>↩️ Undo</button><button class="btn alt small" data-clear>🧽 Clear</button></div>`;
    const [bg, ink] = host.querySelectorAll("canvas"); const dpr = window.devicePixelRatio || 1;
    [bg, ink].forEach(c => { c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px"; c.getContext("2d").scale(dpr, dpr); });
    const b = bg.getContext("2d"), k = ink.getContext("2d");
    const lineY = i => 10 + LH * i + LH * 0.68; // baseline
    const drawBg = () => {
      b.clearRect(0, 0, W, H);
      const rows = Math.round((H - 20) / LH);
      for (let i = 0; i < rows; i++) {
        const y = lineY(i); b.strokeStyle = "#c9bff5"; b.lineWidth = 1.5; b.setLineDash([]);
        b.beginPath(); b.moveTo(10, y); b.lineTo(W - 10, y); b.stroke();
        b.strokeStyle = "#eadff9"; b.setLineDash([6, 6]); b.beginPath(); b.moveTo(10, y - S * 0.75); b.lineTo(W - 10, y - S * 0.75); b.stroke(); b.setLineDash([]);
      }
      if (trace) { b.font = FONT.replace("{S}", S); b.fillStyle = "rgba(124,92,255,.18)"; lines.forEach((t, i) => b.fillText(t, 20, lineY(i))); }
    };
    drawBg();
    const strokes = []; let cur = null, penSeen = false;
    const redraw = () => {
      k.clearRect(0, 0, W, H); k.lineCap = "round"; k.lineJoin = "round"; k.strokeStyle = "#2b2140";
      strokes.forEach(s => { for (let i = 1; i < s.length; i++) { k.lineWidth = 2 + 4 * (s[i].p || 0.5); k.beginPath(); k.moveTo(s[i - 1].x, s[i - 1].y); k.lineTo(s[i].x, s[i].y); k.stroke(); } if (s.length === 1) { k.beginPath(); k.arc(s[0].x, s[0].y, 2.5, 0, 7); k.fill(); } });
    };
    const pt = e => { const r = ink.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, p: e.pressure || 0.5 }; };
    // One pen/finger at a time; ignore palms (big contact) and second touches.
    let curId = null;
    ink.addEventListener("pointerdown", e => {
      if (e.pointerType === "pen") penSeen = true;
      if (penSeen && e.pointerType === "touch") return;
      if (curId !== null) return;
      if (e.pointerType === "touch" && (e.width > 40 || e.height > 40)) return;
      curId = e.pointerId; try { ink.setPointerCapture(e.pointerId); } catch (x) {}
      cur = [pt(e)]; strokes.push(cur); redraw(); e.preventDefault();
    });
    ink.addEventListener("pointermove", e => { if (!cur || e.pointerId !== curId) return; (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => cur.push(pt(ev))); redraw(); e.preventDefault(); });
    const end = e => { if (e.pointerId !== curId) return; curId = null; cur = null; };
    ink.addEventListener("pointerup", end); ink.addEventListener("pointercancel", end); ink.addEventListener("lostpointercapture", end);
    ["touchstart", "touchmove"].forEach(t => ink.addEventListener(t, e => e.preventDefault(), { passive: false }));
    // Undo: drop tiny accidental dots first, then the last real stroke.
    host.querySelector("[data-undo]").addEventListener("click", () => {
      cur = null; curId = null;
      const tiny = st => { const xs = st.map(q => q.x), ys = st.map(q => q.y); return Math.max(...xs) - Math.min(...xs) < 5 && Math.max(...ys) - Math.min(...ys) < 5; };
      while (strokes.length > 1 && tiny(strokes[strokes.length - 1])) strokes.pop();
      strokes.pop(); redraw();
      if (!strokes.length) toast("All clear ✨");
    });
    host.querySelector("[data-clear]").addEventListener("click", () => { strokes.length = 0; redraw(); });
    return {
      empty: () => !strokes.length,
      // Her ink only, cropped, on white: what the AI checker looks at.
      image() {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        strokes.forEach(st => st.forEach(q => { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }));
        x0 = Math.max(0, x0 - 16); y0 = Math.max(0, y0 - 16); x1 = Math.min(W, x1 + 16); y1 = Math.min(H, y1 + 16);
        const s = Math.min(1, 1000 / Math.max(1, x1 - x0)); const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round((x1 - x0) * s)); c.height = Math.max(1, Math.round((y1 - y0) * s));
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
        g.scale(s, s); g.translate(-x0, -y0); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#111"; g.lineWidth = 5;
        strokes.forEach(st => { g.beginPath(); st.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); if (st.length === 1) g.lineTo(st[0].x + 1, st[0].y); g.stroke(); });
        return c.toDataURL("image/jpeg", 0.85);
      },
      _set(st) { strokes.length = 0; st.forEach(x => strokes.push(x)); redraw(); },
      _model() { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.font = FONT.replace("{S}", S); lines.forEach((t, i) => g.fillText(t, 20, lineY(i))); return { d: g.getImageData(0, 0, W, H).data, W, H }; },
      showModel() { trace = true; drawBg(); },
      // Score: how much of the faint model she covered, and how much of her ink stayed on it.
      // Score on a grid of small cells: cells with model letters vs cells with her ink (overlap / union).
      score() {
        const C = 10, cw = Math.ceil(W / C), ch = Math.ceil(H / C);
        const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c.getContext("2d"); };
        const mc = mk(); mc.font = FONT.replace("{S}", S); mc.fillStyle = "#000"; lines.forEach((t, i) => mc.fillText(t, 20, lineY(i)));
        const ic = mk(); ic.lineCap = "round"; ic.lineJoin = "round"; ic.lineWidth = 5; ic.strokeStyle = "#000";
        strokes.forEach(st => { ic.beginPath(); st.forEach((q, i) => i ? ic.lineTo(q.x, q.y) : ic.moveTo(q.x, q.y)); if (st.length === 1) ic.lineTo(st[0].x + 1, st[0].y); ic.stroke(); });
        const A = mc.getImageData(0, 0, W, H).data, I = ic.getImageData(0, 0, W, H).data;
        const cellsOf = (D, min) => { const n = new Uint16Array(cw * ch); for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (D[(y * W + x) * 4 + 3] > 100) n[Math.floor(y / C) * cw + Math.floor(x / C)]++; return n.map(v => v >= min ? 1 : 0); };
        const m = cellsOf(A, 2), k2 = cellsOf(I, 1);
        let inter = 0, mT = 0, kT = 0; for (let j = 0; j < m.length; j++) { mT += m[j]; kT += k2[j]; if (m[j] && k2[j]) inter++; }
        const cover = mT ? inter / mT : 0, stay = kT ? inter / kT : 0; const iou = inter / Math.max(1, mT + kT - inter);
        return { cover, stay, total: iou };
      },
    };
  }
  function ring(sec) { return `<div class="timer"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="t-bg"/><circle cx="18" cy="18" r="15" class="t-fg" id="tfg" style="stroke-dasharray:94.2;stroke-dashoffset:0"/></svg><span id="tnum">${sec}</span></div>`; }
  function runTimer(sec, onEnd) {
    let left = sec; const fg = $("#tfg"), num = $("#tnum");
    const t = setInterval(() => { left--; if (!fg || !document.body.contains(fg)) return clearInterval(t); num.textContent = Math.max(0, left); fg.style.strokeDashoffset = 94.2 * (1 - left / sec); fg.closest(".timer").classList.toggle("warn", left <= 10 && left > 0); if (left <= 0) { clearInterval(t); onEnd(); } }, 1000);
    return { stop: () => clearInterval(t), left: () => left };
  }
  // One writing task. mode: "trace" | "own". cb(ok)
  function writeTask(item, el, mode, cb, opts = {}) {
    const sec = item.long ? 150 : 60;
    el.innerHTML = `<div class="qhead"><span class="qtype">✍️ ${esc(item.kind)}</span>${opts.noTimer ? "" : ring(sec)}</div>
      ${opts.promptHTML || item.promptHTML || K(item.prompt, item.promptEn, { plain: true })}
      <div class="prompt" style="margin-top:8px">${mode === "trace" ? "Trace over the light letters with your pen ✏️" : "Write the answer with your pen ✏️"}</div>
      ${mode === "trace" ? `<div id="think" class="think"><b>🤔 What is the answer?</b><div class="key">Say it aloud first. Then check.</div><button class="btn" id="reveal">👀 Show the answer</button></div><div id="ansLine" class="answer hidden"><div class="lbl">Answer</div>${K(item.model, item.modelEn, { plain: true })}</div>` : ""}
      <div id="pad"${mode === "trace" ? ' class="hidden"' : ""}></div><div id="wfb"></div>
      <div class="row"><button class="btn" id="chk">✅ Check</button>${mode === "own" ? `<button class="btn alt" id="hint">💡 Peek</button>` : ""}</div>`;
    if (mode === "trace") $("#pad").classList.remove("hidden");
    const pad = makePad($("#pad"), item.model, mode === "trace"); window.__pad = pad;
    if (mode === "trace") {
      $("#pad").classList.add("hidden"); $("#chk").parentElement.classList.add("hidden");
      $("#reveal").addEventListener("click", () => { $("#think").classList.add("hidden"); $("#ansLine").classList.remove("hidden"); $("#pad").classList.remove("hidden"); $("#chk").parentElement.classList.remove("hidden"); speak(item.model, { rate: 0.8 }); });
    }
    let timer = null, beat = true;
    if (!opts.noTimer) timer = runTimer(sec, () => { beat = false; toast("⏰ Time! Finish your line and tap Check"); });
    const hint = $("#hint"); if (hint) hint.addEventListener("click", () => { pad.showModel(); beat = false; hint.disabled = true; });
    $("#chk").addEventListener("click", ev => {
      if (pad.empty()) { toast("Write something first ✏️"); return; }
      if (timer) timer.stop(); $("#chk").parentElement.classList.add("hidden");
      if (mode === "trace") {
        const s = pad.score(); const stars = s.total >= 0.55 ? 3 : s.total >= 0.38 ? 2 : 1;
        const msg = stars === 3 ? "Beautiful writing! 🌟" : stars === 2 ? "Good! A little neater next time ✨" : "Nice try! Go slowly over the light letters 🐢";
        const ok = stars >= 2; record(item.key, ok); addStar(stars + (ok ? Math.floor(item.model.length / 30) : 0) + (beat && ok ? 1 : 0)); if (ok) burst(ev.clientX, ev.clientY);
        $("#wfb").innerHTML = `<div class="cheer ${ok ? "good" : "oops"}">${"⭐".repeat(stars)} ${msg}${beat && ok ? " +1 ⏱️ bonus" : ""}</div><div class="key">You covered ${Math.round(s.cover * 100)}% of the letters, and ${Math.round(s.stay * 100)}% of your ink was on them.</div>
          <div class="row">${ok ? "" : `<button class="btn alt" id="again">🔁 Try again</button>`}<button class="btn" id="nx">Next ➜</button></div>`;
        if (!ok) $("#again").addEventListener("click", () => writeTask(item, el, mode, cb, opts));
        $("#nx").addEventListener("click", () => cb(ok));
      } else {
        $("#wfb").innerHTML = `<div class="answer"><div class="lbl">Model answer: does yours match? (${PA} can check) · worth ${writePts(item)} ⭐</div>${K(item.model, item.modelEn, { plain: true })}${item.long ? recBox(item.readKey, item.model, item.kind) : ""}
          ${window.AI_URL ? `<div id="aiBox" class="aibox"><button class="btn alt" id="aiChk">🤖 Ask the AI teacher to check</button></div>` : ""}
          <div class="row"><button class="btn ok" data-m="1">⭐ Yes, it matches!</button><button class="btn no" data-m="0">🔁 Not yet</button></div></div>`;
        const aiB = $("#aiChk"); if (aiB) aiB.addEventListener("click", () => aiCheck(item, pad, $("#aiBox")));
        el.querySelectorAll("[data-m]").forEach(bn => bn.addEventListener("click", e2 => {
          const ok = bn.dataset.m === "1"; record(item.key, ok);
          const pts = writePts(item) + (beat ? 1 : 0);
          if (ok) { addStar(pts); burst(e2.clientX, e2.clientY); toast(pick(CHEERS, 1)[0] + " +" + pts + " ⭐"); } else { addStar(1); toast("+1 ⭐ for writing. We'll practise it again 💪"); }
          cb(ok);
        }));
      }
    });
  }
  // AI teacher: our own helper on Vercel holds the Gemini key; the app only sends her ink or voice and the expected words.
  async function aiCall(payload, ms) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms || 30000);
      const r = await fetch(String(window.AI_URL).replace(/\/+$/, "") + "/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal, body: JSON.stringify(payload) });
      clearTimeout(t); const j = await r.json().catch(() => null); return r.ok ? j : Object.assign({ verdict: "err" }, j || {}, { status: r.status });
    } catch (e) { return { verdict: "err" }; }
  }
  function aiShow(box, j, V) {
    if (!j || !V[j.verdict]) {
      box.innerHTML = `<div class="key">${j && j.status === 429 ? "🤖 The AI teacher needs a little rest. Try again in a minute." : "🤖 The AI teacher can't be reached right now. Ask " + PA + " to check."}</div>`;
      return;
    }
    const [cls, head] = V[j.verdict];
    const slips = (j.slips || []).filter(Boolean);
    box.innerHTML = `<div class="cheer ${cls}">${head}</div>
      ${slips.length && j.verdict !== "yes" ? `<div class="key">Look at: ${slips.map(x => `<b class="kn">${esc(x)}</b>`).join(" · ")}</div>` : ""}
      ${j.tip ? `<div class="key">${esc(j.tip)}</div>` : ""}
      <div class="key" style="opacity:.7">The AI can make mistakes.</div>`;
    if (j.tip) { try { sayEn(j.tip); } catch (e) {} }
  }
  async function aiCheck(item, pad, box) {
    box.innerHTML = `<div class="key">🤖 The AI teacher is looking… 👀</div>`;
    const j = await aiCall({ op: "check_writing", lang: LCODE, target: item.model, image: pad.image() });
    aiShow(box, j, { yes: ["good", "🌟 The AI teacher says: it all matches!"], almost: ["oops", "✨ Almost! Just a tiny slip."], no: ["oops", "🙂 Not yet. Let's look again."], unsure: ["oops", "🤔 The AI teacher wasn't sure. Ask " + PA + " to check."] });
  }
  // Her recording -> 16 kHz mono WAV (a format Gemini always accepts), max 45 seconds.
  async function toWav(blob) {
    const AC = window.AudioContext || window.webkitAudioContext; const ac = new AC();
    const buf = await ac.decodeAudioData(await blob.arrayBuffer()); try { ac.close(); } catch (e) {}
    const rate = 16000, len = Math.min(Math.floor(buf.duration * rate), rate * 45);
    const off = new OfflineAudioContext(1, Math.max(1, len), rate); const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
    const d = (await off.startRendering()).getChannelData(0);
    let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); const g = peak > 0.01 ? 0.9 / peak : 1;
    const ab = new ArrayBuffer(44 + d.length * 2), v = new DataView(ab); const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF"); v.setUint32(4, 36 + d.length * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, d.length * 2, true);
    for (let i = 0; i < d.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i] * g)) * 32767, true);
    return await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(new Blob([ab], { type: "audio/wav" })); });
  }
  async function aiListen(blob, model, box, key) {
    box.innerHTML = `<div class="key">🤖 The AI teacher is listening… 👂</div>`;
    let audio; try { audio = await toWav(blob); } catch (e) { box.innerHTML = `<div class="key">🤖 Couldn't open the recording on this device. Ask ${PA} to listen.</div>`; return; }
    const j = await aiCall({ op: "check_reading", lang: LCODE, target: model, audio }, 40000);
    // Reading slips go into "Mistakes to fix" (and Papa's dashboard) with the words she misread; a clean reading clears them.
    if (key && j && ["yes", "almost", "no"].includes(j.verdict)) {
      P.readSlips = P.readSlips || {};
      if (j.verdict === "yes") { delete P.readSlips[key]; if (P.mistakes[key]) { delete P.mistakes[key]; save(); } }
      else { P.readSlips[key] = { w: (j.slips || []).filter(Boolean).slice(0, 4), at: Date.now() }; record(key, false); }
    }
    aiShow(box, j, { yes: ["good", "🌟 The AI teacher says: every word was right!"], almost: ["oops", "✨ Almost! Just a word or two to practise."], no: ["oops", "🙂 Let's practise it once more, slowly."], unsure: ["oops", "🤔 The AI teacher couldn't hear clearly. Try again a bit louder, near the tablet."] });
  }
  const aiListenBtn = () => window.AI_URL ? `<div class="aibox" data-aibox><button class="btn alt small" data-ailisten>🤖 Ask the AI teacher to listen</button></div>` : "";

  // ---------- Ask Teacher: a small chat on the right side, grounded in the lesson on screen ----------
  (function askTeacher() {
    if (!window.AI_URL) return;
    const btn = document.createElement("button"); btn.id = "askBtn"; btn.innerHTML = "🙋<span>Ask<br>Teacher</span>";
    const pane = document.createElement("div"); pane.id = "askPane"; pane.className = "hidden";
    pane.innerHTML = `<div class="ask-head"><span>👩‍🏫 Ask Teacher</span><button data-ask-close aria-label="Close">✕</button></div>
      <div class="ask-log" id="askLog"><div class="ask-msg t">Hello ${esc(NAME)}! Ask me anything about your ${LNAME} lesson on the screen 🙂</div></div>
      <div class="ask-sugg">${["What does this mean?", "How do I say this?", "Explain this answer", "Give me a hint"].map(x => `<button data-ask-s>${x}</button>`).join("")}</div>
      <form class="ask-row" id="askForm"><input id="askIn" maxlength="300" placeholder="Type your question…" autocomplete="off"><button class="btn small">Ask</button></form>`;
    document.body.append(btn, pane);
    const log = pane.querySelector("#askLog"), inp = pane.querySelector("#askIn"); const hist = [];
    const open = on => { pane.classList.toggle("hidden", !on); btn.classList.toggle("hidden", on); if (on) setTimeout(() => inp.focus(), 50); };
    btn.addEventListener("click", () => open(true));
    pane.querySelector("[data-ask-close]").addEventListener("click", () => { stopSpeak(); open(false); });
    pane.querySelectorAll("[data-ask-s]").forEach(b => b.addEventListener("click", () => ask(b.textContent)));
    pane.querySelector("#askForm").addEventListener("submit", e => { e.preventDefault(); ask(inp.value); });
    // What she calls her father: Inaaya says "Uppa"; other children keep their own word from their profile.
    const parentWord = () => (typeof window.parentWord === "function" && window.parentWord()) || ME.parent || ME.parentWord || (ME.id === "inaaya" ? "Uppa" : "Papa");
    const lessonText = () => {
      const L = LESSONS.find(x => x.id === curLesson);
      const drop = new Set(["color", "emoji", "src", "img", "status", "ext"]);
      if (L) return JSON.stringify(L, (k, v) => drop.has(k) ? undefined : v).slice(0, 14000);
      return JSON.stringify(LESSONS, (k, v) => drop.has(k) ? undefined : v).slice(0, 14000);
    };
    const screenText = () => { const a = $("#app"); return a ? a.innerText.replace(/\s+\n/g, "\n").replace(/[ \t]+/g, " ").slice(0, 2500) : ""; };
    let busy = false;
    async function ask(q) {
      q = String(q || "").trim(); if (!q || busy) return; busy = true; inp.value = "";
      log.insertAdjacentHTML("beforeend", `<div class="ask-msg k">${esc(q)}</div><div class="ask-msg t wait">🤔 Thinking…</div>`); log.scrollTop = log.scrollHeight;
      const j = await aiCall({ op: "ask_teacher", lang: LCODE, kid: NAME, parent: parentWord(), time: new Date().toTimeString().slice(0, 5), question: q, history: hist.slice(-6), lesson: lessonText(), screen: screenText() }, 30000);
      const w = log.querySelector(".wait"); busy = false;
      if (!j || !j.answer) { w.classList.remove("wait"); w.textContent = j && j.status === 429 ? "Teacher needs a little rest. Ask again in a minute 🙂" : "Teacher can't hear you right now. Try again soon 🙂"; return; }
      hist.push({ who: "kid", text: q }, { who: "t", text: j.answer });
      w.classList.remove("wait");
      w.innerHTML = `${esc(j.answer)} <button class="speak" data-ask-say aria-label="Listen">🔊</button>${j.script ? K(j.script, j.meaning || "") : ""}`;
      const ml = /#mallu/i.test(q) || /[\u0D00-\u0D7F]/.test(j.answer);
      const sayIt = () => aiVoice(j.answer, ml ? "ml" : "en", null, () => { try { ml ? playOnline("ml", "0.9", chunks(j.answer), null, null) : sayEn(j.answer); } catch (e) {} });
      w.querySelector("[data-ask-say]").addEventListener("click", sayIt); sayIt();
      log.scrollTop = log.scrollHeight;
    }
  })();

  // ---------- Teacher's inbox: she writes or speaks to the teacher; replies arrive in the teacher's voice ----------
  (function teacherInbox() {
    const IB = window.INBOX; if (!IB || !window.SYNC_URL) return;
    const pre = ME.id === "inaaya" ? "" : "users/" + ME.id + "/";
    const papaView = () => /^#papa(\/|$)/.test(location.hash);
    const btn = document.createElement("button"); btn.id = "inBtn"; btn.innerHTML = "📬<span>Inbox</span><b class=\"in-badge hidden\">0</b>";
    const pane = document.createElement("div"); pane.id = "inPane"; pane.className = "hidden";
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    pane.innerHTML = `<div class="ask-head"><span>📬 Teacher's inbox</span><button data-in-close aria-label="Close">✕</button></div>
      <div class="ask-log" id="inLog"></div>
      <form class="ask-row" id="inForm"><input id="inIn" maxlength="300" placeholder="Write to your teacher…" autocomplete="off">${SR ? `<button type="button" class="btn alt small" id="inMic" aria-label="Speak">🎤</button>` : ""}<button class="btn small">Send</button></form>`;
    document.body.append(btn, pane);
    const log = pane.querySelector("#inLog"), inp = pane.querySelector("#inIn"), badge = btn.querySelector(".in-badge");
    const showBtn = () => btn.classList.toggle("hidden", papaView() || !pane.classList.contains("hidden"));
    window.addEventListener("hashchange", () => { if (papaView()) pane.classList.add("hidden"); showBtn(); });
    let msgs = [], first = true; const said = new Set();
    const tm = x => new Date(x).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    function paint() {
      log.innerHTML = `<div class="ask-msg t">Hello ${esc(NAME)}! Write to me here any time. I will reply soon 💌</div>` + msgs.slice(-30).map(m => m.from === "kid"
        ? `<div class="ask-msg k">${esc(m.text)}<small class="in-t">${tm(m.at)}</small></div>`
        : `<div class="ask-msg t">${esc(m.text)} <button class="speak" data-in-say="${esc(m.id)}" aria-label="Listen">🔊</button><small class="in-t">${tm(m.at)}</small></div>`).join("");
      log.querySelectorAll("[data-in-say]").forEach(b => b.addEventListener("click", () => { const m = msgs.find(x => x.id === b.dataset.inSay); if (m) say(m); }));
      log.scrollTop = log.scrollHeight;
      const unheard = papaView() ? 0 : msgs.filter(m => m.from === "teacher" && !m.heard).length;
      badge.textContent = unheard; badge.classList.toggle("hidden", !unheard);
    }
    function say(m) {
      teacherSay(m.text, () => { if (!m.heard) { m.heard = Date.now(); IB.fb.put(pre + "inbox/" + m.id + "/heard", m.heard).catch(() => {}); paint(); } }, m.lang);
    }
    const open = on => { pane.classList.toggle("hidden", !on); showBtn(); if (on) { paint(); const u = msgs.filter(m => m.from === "teacher" && !m.heard); if (u.length) say(u[u.length - 1]); } };
    btn.addEventListener("click", () => open(true));
    pane.querySelector("[data-in-close]").addEventListener("click", () => { stopSpeak(); open(false); });
    IB.watch(pre, list => {
      msgs = list; paint();
      if (papaView()) return;
      // A fresh teacher reply (last 15 minutes, not heard yet): chime, open the inbox and say it.
      const fresh = list.filter(m => m.from === "teacher" && !m.heard && !said.has(m.id) && Date.now() - m.at < 15 * 60000);
      list.forEach(m => said.add(m.id));
      if (!first && fresh.length) { quietUntil = Math.max(quietUntil, Date.now() + 60000); lastAct = Date.now(); chime(); pane.classList.remove("hidden"); showBtn(); paint(); setTimeout(() => say(fresh[fresh.length - 1]), 900); }
      else if (first && fresh.length) { chime(); }
      first = false;
    });
    // If no one has replied in 3 minutes and the app is still open, the AI teacher answers simple study questions.
    function autoAnswer(km) {
      setTimeout(async () => {
        if (msgs.some(m => m.from === "teacher" && m.at > km.at)) return;
        const L = LESSONS.find(x => x.id === curLesson); const drop = new Set(["color", "emoji", "src", "img", "status", "ext"]);
        const j = await aiCall({ op: "ask_teacher", inbox: true, lang: LCODE, kid: NAME, parent: PA, time: new Date().toTimeString().slice(0, 5), question: km.text,
          history: msgs.slice(-6).map(m => ({ who: m.from === "kid" ? "kid" : "t", text: m.text })), lesson: JSON.stringify(L || LESSONS, (k, v) => drop.has(k) ? undefined : v).slice(0, 14000), screen: "" }, 30000);
        if (!j || !j.answer || !j.study || msgs.some(m => m.from === "teacher" && m.at > km.at)) return;
        try { await IB.add(pre, Object.assign({ from: "teacher", text: j.answer, ai: true }, /[\u0D00-\u0D7F]/.test(j.answer) ? { lang: "ml" } : {})); } catch (e) { return; }
        IB.notify(`🤖 The AI teacher answered ${NAME}`, `${NAME}: ${km.text}\nTeacher: ${j.answer}`);
      }, window.INBOX_AUTO_MS || 3 * 60000);
    }
    let sending = false;
    pane.querySelector("#inForm").addEventListener("submit", async e => {
      e.preventDefault(); const text = inp.value.trim(); if (!text || sending) return;
      sending = true;
      try { const km = await IB.add(pre, { from: "kid", text }); inp.value = ""; msgs.push(km); paint(); toast("💌 Sent to your teacher!"); IB.notify(`📬 ${NAME} wrote to the teacher`, text); autoAnswer(km); }
      catch (err) { toast("Could not send. Try again."); }
      sending = false;
    });
    const mic = pane.querySelector("#inMic");
    if (mic) mic.addEventListener("click", () => {
      try {
        const r = new SR(); r.lang = "en-IN"; r.interimResults = true; r.maxAlternatives = 1;
        mic.textContent = "👂"; r.onresult = ev => { inp.value = [...ev.results].map(x => x[0].transcript).join(" "); };
        r.onend = r.onerror = () => { mic.textContent = "🎤"; }; r.start();
      } catch (err) { mic.textContent = "🎤"; }
    });
    showBtn();
  })();
  // Longer answers earn more: writing is what gets marks in the exam.
  function writePts(item) { return 2 + Math.min(8, Math.floor(String(item.model).length / 12)); }
  routes.write = function (id, mode = "trace", opts = {}) {
    const L = (LESSONS.find(x => x.id === id) || LESSONS[0]);
    const items = writeItems(L);
    const wt = items.map(i => mode === "read" ? i.readKey : i.key); const s = state(wt);
    app.innerHTML = `<h1>✍️ Writing practice</h1><p class="sub">Use the pen. Short rounds of 5. Stars for neat writing!</p>
      <div class="tabs">${LESSONS.map(x => `<button data-l="${x.id}" class="${x.id === L.id ? "on" : ""}">${x.emoji} Lesson ${x.num}</button>`).join("")}</div>
      <div class="tabs"><button data-wm="trace" class="${mode === "trace" ? "on" : ""}">✏️ Trace (easy)</button><button data-wm="own" class="${mode === "own" ? "on" : ""}">🖊️ Write on my own</button><button data-wm="read" class="${mode === "read" ? "on" : ""}">🎤 Read aloud</button></div>
      <div class="daily"><span>${PILL[s.st]}</span><div class="bar"><i style="width:${s.done / s.total * 100}%"></i></div><b>${s.done}/${s.total}</b></div>
      <div class="card" id="wcard"></div>`;
    app.querySelectorAll("[data-l]").forEach(b => b.addEventListener("click", () => routes.write(b.dataset.l, mode)));
    app.querySelectorAll("[data-wm]").forEach(b => b.addEventListener("click", () => routes.write(L.id, b.dataset.wm)));
    // Not-done items first, so every item gets covered.
    const kOf = x => mode === "read" ? x.readKey : x.key;
    // Weakest first: mistakes, then not done, then the rest; items right 3 times in a row last.
    const rank = x => (kOf(x) in P.mistakes ? 0 : P.last[kOf(x)] !== true ? 1 : ((P.run || {})[kOf(x)] || 0) >= 3 ? 3 : 2);
    const order = (opts.only || items.slice().sort((a, b) => rank(a) - rank(b) || (Math.random() - 0.5)).slice(0, 5));
    let i = 0, got = 0; const missed = [];
    const next = () => {
      if (i >= order.length) {
        const tricky = missed.length ? missed : order;
        $("#wcard").innerHTML = `<div class="done"><div class="big">🏅</div><h1>You wrote ${order.length}! ${got === order.length ? "All perfect! 🌟" : got + " perfect."}</h1>
          <h2 style="margin:10px 0">Did you learn them? 🤔</h2>
          <div class="row" style="justify-content:center;flex-direction:column;gap:10px">
            ${mode === "trace" ? `<button class="btn ok" id="know" style="font-size:1.15rem;padding:14px">😎 Yes, I know them! Test me (write without tracing)</button>
            <button class="btn alt" id="notyet" style="font-size:1.1rem;padding:12px">🙂 Not yet, let me trace them again</button>`
            : `<button class="btn ok" id="more" style="font-size:1.15rem;padding:14px">😎 Yes! Give me 5 new ones</button>
            <button class="btn alt" id="notyet" style="font-size:1.1rem;padding:12px">🙂 Not yet, let me trace ${missed.length ? "the tricky ones" : "them"} again</button>`}
            ${mode === "trace" ? `<button class="btn alt" id="more">✍️ Write 5 more new lines</button>` : ""}
            <button class="btn alt small" data-go="home">Not now 🏠</button></div></div>`;
        $("#more").addEventListener("click", () => routes.write(L.id, mode));
        if ($("#know")) $("#know").addEventListener("click", () => routes.write(L.id, "own", { only: order }));
        $("#notyet").addEventListener("click", () => routes.write(L.id, "trace", { only: mode === "trace" ? order : tricky }));
        return;
      }
      const after = ok => { if (ok) got++; else missed.push(order[i]); i++; next(); };
      if (mode === "read") readTask(order[i], $("#wcard"), after);
      else writeTask(order[i], $("#wcard"), mode, ok => {
        if (mode === "own" && order[i].long) return after(ok); // already had a record button
        // After writing, invite her to read the same answer aloud.
        $("#wcard").innerHTML = `<div class="done"><div class="big">🗣️</div><h2>Now read it aloud!</h2><div class="row" style="justify-content:center"><button class="btn" id="rd">🎤 Read it</button><button class="btn alt" id="sk">Skip ➜</button></div></div>`;
        $("#rd").addEventListener("click", () => readTask(order[i], $("#wcard"), () => after(ok)));
        $("#sk").addEventListener("click", () => after(ok));
      });
    };
    next();
  };

  routes.mockpick = function () {
    app.innerHTML = `<h1>📝 Mock tests</h1><p class="sub">Pick a chapter. 10 questions, 1 mark each, with 2 written answers.</p><div class="grid">${LESSONS.map(L => `<button class="tile" style="background:${L.color}" data-go="mock" data-arg="${L.id}"><span class="emo">${L.emoji}</span><span class="kn">${L.kn}</span><span class="en">Lesson ${L.num} · best: ${(P.mock || {})[L.id] != null ? P.mock[L.id] + " marks" : "not taken"}</span></button>`).join("")}</div>`;
  };
  // ---------- read aloud (listen, echo, record, play back) ----------
  const DB = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open("inaaya-voice", 1); r.onupgradeneeded = () => r.result.createObjectStore("rec"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    const tx = (mode, fn) => open().then(db => new Promise((res, rej) => { const t = db.transaction("rec", mode); const st = t.objectStore("rec"); const out = fn(st); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }));
    return {
      put: (k, v) => tx("readwrite", st => st.put(v, k)).catch(() => {}),
      all: () => open().then(db => new Promise(res => { const out = []; const c = db.transaction("rec").objectStore("rec").openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out.push([cur.key, cur.value]); cur.continue(); } else res(out); }; c.onerror = () => res([]); })).catch(() => []),
    };
  })();
  // Clean microphone: the tablet's own noise cancellation, echo cancellation and level control.
  const MIC = { noiseSuppression: true, echoCancellation: true, autoGainControl: true, channelCount: 1 };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function sayKn(text, onend) {
    speak(text, { rate: 0.75, onend: () => onend && onend() }); return true;
  }
  function soundsLike(heard, model) {
    const norm = t => clean(t).replace(/[್ಂಃ्ंँः]/g, "").split(/\s+/).filter(Boolean);
    const m = norm(model), h = norm(heard).join(" ");
    if (!m.length) return 0;
    return m.filter(w => h.includes(w) || h.includes(w.slice(0, Math.max(2, w.length - 2)))).length / m.length;
  }
  function readTask(item, el, cb) {
    el.innerHTML = `<div class="qhead"><span class="qtype">🎤 Read aloud · ${esc(item.kind)}</span></div>
      <div class="prompt">1. Listen 👂 &nbsp; 2. Read it aloud 🗣️ &nbsp; 3. Hear yourself 🎧</div>
      ${K(item.model, item.modelEn)}
      <div class="row"><button class="btn alt" id="lis">🔊 Listen</button><button class="btn" id="recb">🎤 Read it aloud</button></div>
      <div id="rfb"></div><div class="row"><button class="btn alt small" id="skip">Skip ➜</button></div>`;
    $("#lis").addEventListener("click", () => { if (!sayKn(item.model)) toast(localGet(POEM_KEY) && /Poem/.test(item.kind) ? "Use ▶️ in the poem page for " + PA + "'s recording" : `No ${LNAME} voice here. ${PA}, read it to her first 🙂`); });
    $("#skip").addEventListener("click", () => cb(false));
    let mr = null, rec = null, heard = "", stream = null;
    $("#recb").addEventListener("click", async ev => {
      const b = ev.target;
      if (mr) { mr.stop(); if (rec) try { rec.stop(); } catch (e) {} return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: MIC }); }
      catch (e) {
        $("#rfb").innerHTML = `<div class="note">🎤 The microphone isn't allowed on this page. Open the GitHub Pages link on the tablet and allow the mic. For now: read it aloud to ${PA}, and ${PA} taps ⭐.</div><div class="row"><button class="btn ok" id="papaOk">⭐ ${PA} heard her read it</button></div>`;
        $("#papaOk").addEventListener("click", e2 => { record(item.readKey, true); addStar(2); burst(e2.clientX, e2.clientY); cb(true); });
        return;
      }
      const chunks = []; mr = new MediaRecorder(stream); mr.ondataavailable = e => chunks.push(e.data);
      if (SR) { try { rec = new SR(); rec.lang = LCODE + "-IN"; rec.interimResults = false; rec.maxAlternatives = 3; rec.onresult = e => { heard = [...e.results].map(r => [...r].map(a => a.transcript).join(" ")).join(" "); }; rec.onerror = () => {}; rec.start(); } catch (e) { rec = null; } }
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop()); STUDIO.applause(1.6); mr = null; b.textContent = "🎤 Read it aloud"; b.classList.remove("no"); $("#skip").parentElement.classList.add("hidden");
        const blob = new Blob(chunks, { type: chunks[0] ? chunks[0].type : "audio/webm" }); const url = URL.createObjectURL(blob);
        DB.put(item.readKey, { blob, model: item.model, kind: item.kind, at: Date.now() });
        setTimeout(() => {
          const match = heard ? soundsLike(heard, item.model) : null;
          const bonus = match != null && match >= 0.6;
          record(item.readKey, true); addStar(1 + (bonus ? 2 : 0));
          $("#rfb").innerHTML = `<div class="cheer good">🎉 Well read! +1 ⭐${bonus ? " · 🎯 Sounds right! +2 ⭐" : ""}</div>
            ${match != null && !bonus ? `<div class="key">The tablet understood ${Math.round(match * 100)}% of the words. Try once more, slowly and loudly!</div>` : ""}
            ${match == null && SR ? "" : ""}
            ${STUDIO.html(blob, { name: NAME, fx: "stage" })}
            ${aiListenBtn()}
            <div class="row"><button class="btn alt" id="again">🔁 Read again</button><button class="btn" id="nx">Next ➜</button></div>`;
          const al = $("#rfb [data-ailisten]"); if (al) al.addEventListener("click", () => aiListen(blob, item.model, al.parentElement, item.readKey));
          $("#again").addEventListener("click", () => readTask(item, el, cb));
          $("#nx").addEventListener("click", () => cb(true));
        }, SR ? 700 : 0);
      };
      mr.start(); b.textContent = "⏹ Stop"; b.classList.add("no"); toast("Read it aloud now 🗣️");
    });
  }

  // Small record-and-play-back control for any Kannada answer.
  function recBox(key, model, kind) {
    return `<div class="recbox" data-reckey="${esc(key)}" data-recmodel="${esc(model)}" data-reckind="${esc(kind || "Answer")}"><button class="btn alt small" data-recbtn>🎤 Read the answer aloud</button><div class="recout"></div></div>`;
  }
  let liveRec = null;
  document.addEventListener("click", async ev => {
    const b = ev.target.closest("[data-recbtn]"); if (!b) return;
    const box = b.closest(".recbox"); const key = box.dataset.reckey, model = box.dataset.recmodel, out = box.querySelector(".recout");
    if (liveRec && liveRec.box === box) { liveRec.mr.stop(); if (liveRec.sr) try { liveRec.sr.stop(); } catch (e) {} return; }
    if (liveRec) return toast("Stop the other recording first");
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: MIC }); }
    catch (e) { out.innerHTML = `<div class="note">🎤 Mic not allowed here. Use the GitHub Pages link. Or read it to ${PA}:</div><button class="btn ok small" data-papaok>⭐ ${PA} heard her</button>`; out.querySelector("[data-papaok]").addEventListener("click", e2 => { record(key, true); addStar(2); burst(e2.clientX, e2.clientY); e2.target.disabled = true; }); return; }
    const chunks = []; const mr = new MediaRecorder(stream); let heard = "", sr = null;
    mr.ondataavailable = e => chunks.push(e.data);
    if (SR) { try { sr = new SR(); sr.lang = LCODE + "-IN"; sr.maxAlternatives = 3; sr.onresult = e => { heard = [...e.results].map(r => [...r].map(a => a.transcript).join(" ")).join(" "); }; sr.onerror = () => {}; sr.start(); } catch (e) { sr = null; } }
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop()); STUDIO.applause(1.6); liveRec = null; b.textContent = "🔁 Record again"; b.classList.remove("no");
      const blob = new Blob(chunks, { type: chunks[0] ? chunks[0].type : "audio/webm" });
      DB.put(key, { blob, model, kind: box.dataset.reckind, at: Date.now() });
      setTimeout(() => {
        const match = heard ? soundsLike(heard, model) : null; const bonus = match != null && match >= 0.6;
        record(key, true); addStar(1 + (bonus ? 2 : 0));
        out.innerHTML = `<div class="cheer good" style="font-size:1rem">🎉 Well read! +1 ⭐${bonus ? " · 🎯 Sounds right! +2 ⭐" : ""}</div>${match != null && !bonus ? `<div class="key">The tablet understood ${Math.round(match * 100)}% of the words. Try again slowly and loudly!</div>` : ""}${STUDIO.html(blob, { name: NAME, fx: "stage" })}${aiListenBtn()}`;
        const al = out.querySelector("[data-ailisten]"); if (al) al.addEventListener("click", () => aiListen(blob, model, al.parentElement, key));
      }, SR ? 700 : 0);
    };
    mr.start(); liveRec = { box, mr, sr }; b.textContent = "⏹ Stop recording"; b.classList.add("no"); out.innerHTML = `<div class="key">🔴 Recording… read the answer aloud</div>`;
  });
  routes.listen = async function () {
    const all = (await DB.all()).sort((a, b) => b[1].at - a[1].at);
    app.innerHTML = `<h1>🎧 ${PA} listens</h1><p class="sub">${esc(NAME)}'s latest recording for each line. Saved on this tablet only.</p>` +
      (all.length ? all.map(([k, v]) => `<div class="card">${K(v.model, "", { plain: true })}<div class="key">${esc(v.kind)} · ${new Date(v.at).toLocaleString()}</div>${STUDIO.html(v.blob, { name: NAME, fx: /song/i.test(v.kind || "") ? "hall" : "normal" })}</div>`).join("")
        : `<div class="card">No recordings yet. Open ✍️ Writing practice › 🎤 Read aloud on the GitHub Pages link.</div>`);
  };

  // ---------- surprise test: a school-style question paper on the tablet, answered in her notebook, opened from a gift, with Mochi the plush buddy ----------
  // A series of papers for each subject, so the whole syllabus gets covered: one per lesson, a whole-syllabus paper, then a second set of each.
  // Hindi Lesson 7 is the hand-made HI_DATA.SURPRISE; the rest are built here from the lessons in the app (only work done in class).
  // She works through them in order: when she has finished one and taps "Next surprise test", the next gift appears.
  // The answer key opens only with its PIN and locks again when she leaves the page.
  const LB = HI ? { subj: "हिंदी", title: "आकस्मिक परीक्षा", full: "अभ्यास परीक्षा", fullScope: "पूरा पाठ्यक्रम", lesson: "पाठ", cls: "कक्षा", marks: "पूर्णांक", name: "नाम", roll: "अनुक्रमांक", time: "समय", min: "मिनट", date: "दिनांक", got: "प्राप्तांक", rules: "सामान्य निर्देश", q: "प्रश्न", ans: "उत्तर", key: "उत्तर कुंजी", tsig: "शिक्षक के हस्ताक्षर", psig: "अभिभावक के हस्ताक्षर", luck: "शुभकामनाएँ!", subjLbl: "विषय", tline: "यह परीक्षा अपनी <b>हिंदी कॉपी</b> में लिखो।", nos: ["क", "ख", "ग", "घ", "ङ", "च", "छ", "ज", "झ", "ञ"],
      hMcq: "सही उत्तर पर ✓ लगाओ।", hMean: "शब्दों के अर्थ लिखो।", hOpp: "उलटे अर्थ वाले शब्द लिखो।", hQa: "प्रश्नों के उत्तर लिखो।", qMean: w => `‘${w}’ का सही अर्थ क्या है?`, qOpp: w => `‘${w}’ का उलटा शब्द कौन-सा है?` }
    : { subj: "ಕನ್ನಡ", title: "ಅನಿರೀಕ್ಷಿತ ಪರೀಕ್ಷೆ", full: "ಅಭ್ಯಾಸ ಪರೀಕ್ಷೆ", fullScope: "ಸಂಪೂರ್ಣ ಪಠ್ಯ", lesson: "ಪಾಠ", cls: "ತರಗತಿ", marks: "ಒಟ್ಟು ಅಂಕ", name: "ಹೆಸರು", roll: "ಹಾಜರಿ ಸಂಖ್ಯೆ", time: "ಸಮಯ", min: "ನಿಮಿಷ", date: "ದಿನಾಂಕ", got: "ಪಡೆದ ಅಂಕ", rules: "ಸಾಮಾನ್ಯ ಸೂಚನೆಗಳು", q: "ಪ್ರಶ್ನೆ", ans: "ಉತ್ತರ", key: "ಉತ್ತರ ಸೂಚಿ", tsig: "ಶಿಕ್ಷಕರ ಸಹಿ", psig: "ಪೋಷಕರ ಸಹಿ", luck: "ಶುಭವಾಗಲಿ!", subjLbl: "ವಿಷಯ", tline: "ಈ ಪರೀಕ್ಷೆಯನ್ನು ನಿನ್ನ <b>ಕನ್ನಡ ನೋಟ್‌ಬುಕ್‌ನಲ್ಲಿ</b> ಬರೆ.", nos: ["ಅ", "ಆ", "ಇ", "ಈ", "ಉ", "ಊ", "ಋ", "ಎ", "ಏ", "ಐ"],
      hMcq: "ಸರಿಯಾದ ಉತ್ತರಕ್ಕೆ ✓ ಹಾಕು.", hMean: "ಪದಗಳ ಅರ್ಥ ಬರೆ.", hOpp: "ವಿರುದ್ಧಾರ್ಥಕ ಪದಗಳನ್ನು ಬರೆ.", hQa: "ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರ ಬರೆ.", qMean: w => `‘${w}’ ಪದದ ಸರಿಯಾದ ಅರ್ಥ ಯಾವುದು?`, qOpp: w => `‘${w}’ ಪದದ ವಿರುದ್ಧಾರ್ಥಕ ಪದ ಯಾವುದು?` };
  const KN_RULES = [["ಈ ಪರೀಕ್ಷೆಯನ್ನು ನಿನ್ನ ಕನ್ನಡ ನೋಟ್‌ಬುಕ್‌ನಲ್ಲಿ ಬರೆ.", "Write this test in your Kannada notebook."], ["ಪ್ರಶ್ನೆಯ ಸಂಖ್ಯೆ ಬರೆದು ಉತ್ತರವನ್ನು ಅಂದವಾಗಿ ಬರೆ.", "Write the question number, then the answer, neatly."],
    ["ಕಾಗುಣಿತ ಮತ್ತು ಒತ್ತಕ್ಷರಗಳನ್ನು ಗಮನಿಸು.", "Take care with vowel signs and joined letters."], ["ಮುಗಿದ ಮೇಲೆ ಪ್ರತಿ ಪುಟದ ಫೋಟೋ ತೆಗೆ.", "When you finish, take a photo of every page."]];
  function spRand(seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  function spGen(id, lessons, setNo, full) {
    const rnd = spRand(id), mix = a => a.map(x => [rnd(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
    const take = (arr, n) => { const a = arr.slice(); const k = a.length ? (setNo * n) % a.length : 0; return a.slice(k).concat(a.slice(0, k)).slice(0, n); };
    const per = (fn, n) => full ? lessons.flatMap(L => take(fn(L), n)) : take(fn(lessons[0]), n);
    const mean = L => (L.meanings || []).map(m => ({ q: m[0], a: m[1], qEn: m[2], aEn: "" })), opp = L => (L.opposites || []).map(o => ({ q: o[0], a: o[1], qEn: o[2], aEn: o[3] }));
    const allMean = LESSONS.flatMap(mean), allOpp = LESSONS.flatMap(opp);
    let means = per(mean, full ? 3 : 6), opps = per(opp, full ? 2 : 6);
    const mcqFromMean = means.length >= 5; const mcqSrc = mcqFromMean ? means.splice(0, full ? 3 : 2) : opps.length >= 5 ? opps.splice(0, 2) : [];
    means = means.slice(0, full ? 5 : 4); const seen = new Set(means.map(x => x.q).concat(mcqSrc.map(x => x.q))); opps = opps.filter(x => !seen.has(x.q)).slice(0, full ? 5 : 4);
    const qa = per(L => (L.qa || []).filter(x => x.a && x.a.length <= 170), full ? 2 : 3);
    const mcq = mcqSrc.map(x => { const pool = (mcqFromMean ? allMean : allOpp).map(y => y.a).filter((v, i, a) => v !== x.a && a.indexOf(v) === i);
      return { q: (mcqFromMean ? LB.qMean : LB.qOpp)(x.q), qEn: `${mcqFromMean ? "Meaning" : "Opposite"} of ${x.q} (${x.qEn})?`, opts: mix([x.a].concat(mix(pool).slice(0, 2))), a: x.a }; });
    const secs = [];
    if (mcq.length) secs.push({ h: LB.hMcq, hEn: "Tick ✓ the right answer.", each: 1, type: "mcq", items: mcq });
    if (means.length >= 2) secs.push({ h: LB.hMean, hEn: "Write the meanings of the words.", each: 1, type: "pairs", items: means });
    if (opps.length >= 2) secs.push({ h: LB.hOpp, hEn: "Write the opposite words.", each: 1, type: "pairs", sep: "×", items: opps });
    if (qa.length) secs.push({ h: LB.hQa, hEn: "Answer the questions.", each: 2, type: "qa", lines: 3, items: qa.map(x => ({ q: x.q, qEn: x.qEn, a: x.a, aEn: x.aEn })) });
    secs.forEach((S, i) => { S.no = LB.nos[i]; });
    const marks = secs.reduce((t, S) => t + S.each * S.items.length, 0);
    const base = HI ? window.HI_DATA.SURPRISE : { school: "Clarence Public School", place: "J.P. Nagar", year: "2026-27", pin: "1234" };
    return { id, lesson: full ? null : lessons[0].id, full, set: setNo + 1, title: full ? LB.full : LB.title, titleEn: full ? "Practice Exam: whole syllabus" : "Surprise Test", year: base.year, school: base.school, place: base.place,
      subject: LB.subj, subjectEn: LNAME, marks, minutes: marks <= 15 ? 30 : marks <= 22 ? 40 : 45, pin: base.pin || "1234", rules: HI ? base.rules : KN_RULES, sections: secs,
      scope: full ? `${LB.fullScope} (${LB.lesson} ${lessons.map(L => L.num).join(", ")})` : "" };
  }
  // Kannada chapter tests: one paper per lesson with EVERY question of that lesson that she did in class (all answers,
  // opposites, meanings, plurals, blanks, sentence fixes, poem by heart, rhymes, bird sounds, sayings), then a Kagunita paper.
  // They come first in the Kannada series, so the next gift she opens is the Lesson 8 chapter test.
  function spChapter(L) {
    const secs = [], add = (h, hEn, each, type, items, extra) => { if (items && items.length) secs.push(Object.assign({ h, hEn, each, type, items }, extra || {})); };
    const pair = a => ({ q: a[0], a: a[1], qEn: a[2] || "", aEn: a[3] || "" });
    const memo = (L.poem || []).filter(st => st.memorise).flatMap(st => st.lines);
    if (memo.length) add(`ಪದ್ಯದ ಮೊದಲ ${memo.length} ಸಾಲುಗಳನ್ನು ಬಾಯಿಪಾಠದಿಂದ ಬರೆ.`, `Write the first ${memo.length} lines of the poem from memory.`, 4, "qa",
      [{ q: `${L.kn} (${L.poet || ""})`, qEn: L.en, a: memo.map(x => x.kn).join(" / "), aEn: memo.map(x => x.en).join(" / "), lines: memo.length }]);
    const qa = (L.qa || []).filter(x => x.a), two = x => /two/i.test(x.type || "");
    add("ಒಂದು ವಾಕ್ಯದಲ್ಲಿ ಉತ್ತರಿಸು.", "Answer in one sentence.", 1, "qa", qa.filter(x => !two(x)).map(x => ({ q: x.q, qEn: x.qEn, a: x.a, aEn: x.aEn, lines: 2 })));
    add("ಎರಡು ವಾಕ್ಯಗಳಲ್ಲಿ ಉತ್ತರಿಸು.", "Answer in two sentences.", 2, "qa", qa.filter(two).map(x => ({ q: x.q, qEn: x.qEn, a: x.a, aEn: x.aEn, lines: 3 })));
    add("ಬಿಟ್ಟ ಸ್ಥಳ ತುಂಬಿರಿ.", "Fill in the blanks.", 1, "qa", (L.fill || []).map(f => ({ q: f.s, qEn: f.en, a: f.a, aEn: "", lines: 1 }))
      .concat((L.birdFill || []).map(b => ({ q: b[0] + " ____", qEn: b[2], a: b[1], aEn: b[3], lines: 1 }))));
    add("ತಪ್ಪು ವಾಕ್ಯಗಳನ್ನು ಸರಿಪಡಿಸಿ ಬರೆ.", "Correct the wrong sentences and write them.", 1, "qa", (L.fix || []).map(f => ({ q: f.wrong, qEn: "Wrong sentence", a: f.right, aEn: f.en, lines: 2 })));
    add("ತಪ್ಪಿಲ್ಲದೆ ಸರಿಯಾದ ಅಕ್ಷರಗಳಿಂದ ಬರೆ.", "Write the sentence again with the right spelling.", 1, "qa", (L.spellFix || []).map(f => ({ q: f[0], qEn: "Spelling mistakes", a: f[1], aEn: f[2], lines: 2 })));
    add(LB.hMean, "Write the meanings of the words.", 1, "pairs", (L.meanings || []).map(m => ({ q: m[0], a: m[1], qEn: m[2], aEn: "" })));
    add(LB.hOpp, "Write the opposite words.", 1, "pairs", (L.opposites || []).map(pair), { sep: "×" });
    add("ಬಹುವಚನ ರೂಪ ಬರೆ.", "Write the plural (one → many).", 1, "pairs", (L.plurals || []).map(pair), { sep: "→" });
    add("ಪ್ರಾಸ ಪದಗಳನ್ನು ಬರೆ.", "Write the rhyming words.", 1, "pairs", (L.rhymes || []).map(r => ({ q: r[0], a: r[1], qEn: GLOSSARY[r[0]] || "", aEn: GLOSSARY[r[1]] || "" })), { sep: "~" });
    add("ಪಕ್ಷಿಗಳ ಕೂಗು ಬರೆ.", "Write how each bird calls.", 1, "pairs", (L.birdSounds || []).map(pair), { sep: "→" });
    add("ಶುಭನುಡಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸು.", "Complete the sayings.", 1, "qa", (L.sayings || []).map(x => ({ q: x.blank, qEn: x.en, a: x.full, aEn: x.en, lines: 1 })));
    return spWrap(`c-${L.id}`, L, secs, `Lesson ${L.num} · all questions`);
  }
  function spKagunita() {
    const K2 = KAGUNITA; const items = K2.consonants.map(c => ({ q: c, qEn: "", a: K2.signs.map(x => c + x).join(" "), aEn: "", lines: 2 }));
    return spWrap("c-kagunita", null, [{ h: "ಈ ಅಕ್ಷರಗಳ ಕಾಗುಣಿತ ಬರೆ.", hEn: "Write the kagunita of each letter.", each: 1, type: "qa", items }], "Kagunita ಪ to ಹ", "ಕಾಗುಣಿತ (ಪ ರಿಂದ ಹ ವರೆಗೆ)");
  }
  function spWrap(id, L, secs, label, scope) {
    secs.forEach((S, i) => { S.no = LB.nos[i] || String(i + 1); });
    const marks = secs.reduce((t, S) => t + S.each * S.items.length, 0);
    return { id, lesson: L ? L.id : null, full: false, chapter: true, label, set: 1, title: LB.title, titleEn: "Chapter Test", year: "2026-27", school: "Clarence Public School", place: "J.P. Nagar",
      subject: LB.subj, subjectEn: LNAME, marks, minutes: marks <= 15 ? 30 : marks <= 22 ? 40 : marks <= 32 ? 45 : 60, pin: "1234", rules: KN_RULES, sections: secs, scope: scope || "" };
  }
  const SPS = (() => {
    const order = HI ? LESSONS : ["l8", "l9", "l10"].map(id => LESSONS.find(L => L.id === id)).filter(Boolean).concat(LESSONS.filter(L => !["l8", "l9", "l10"].includes(L.id)));
    const out = HI ? [] : order.map(spChapter).concat(HAS_KG ? [spKagunita()] : []);
    [0, 1].forEach(set => {
      order.forEach(L => { if (HI && set === 0 && L.id === "h7" && window.HI_DATA.SURPRISE) out.push(Object.assign({ set: 1 }, window.HI_DATA.SURPRISE)); else out.push(spGen(`s-${L.id}-${set + 1}`, [L], set, false)); });
      out.push(spGen(`s-${SUBJECT}-all-${set + 1}`, order, set, true));
    });
    return out.filter(p => p.sections && p.sections.length);
  })();
  let spSel = null;
  const spCurrent = () => { const st = P.surprise || {}; return SPS.find(p => !(st[p.id] && st[p.id].next)) || SPS[SPS.length - 1]; };
  let SP = SPS.length ? spCurrent() : null;
  const spLabel = p => p.label || (p.full ? `${p.titleEn} ${p.set}` : `Lesson ${(LESSONS.find(L => L.id === p.lesson) || {}).num} · set ${p.set}`);
  // Mochi: an original round plush bunny drawn here (no outside image). Tap Mochi for a new cheer.
  function mochiSVG(cls) {
    return `<svg class="mochi-svg ${cls || ""}" viewBox="0 -2 140 158" aria-hidden="true">
      <g class="m-ears"><ellipse cx="44" cy="40" rx="14" ry="34" transform="rotate(-14 44 40)" fill="#fff6ef" stroke="#f0c4b4" stroke-width="3"/><ellipse cx="44" cy="44" rx="6.5" ry="22" transform="rotate(-14 44 44)" fill="#ffc9d6"/>
      <ellipse cx="96" cy="40" rx="14" ry="34" transform="rotate(14 96 40)" fill="#fff6ef" stroke="#f0c4b4" stroke-width="3"/><ellipse cx="96" cy="44" rx="6.5" ry="22" transform="rotate(14 96 44)" fill="#ffc9d6"/>
      <ellipse cx="91" cy="19" rx="9" ry="5.5" transform="rotate(-24 91 19)" fill="#ff8fb1"/><ellipse cx="109" cy="13" rx="9" ry="5.5" transform="rotate(-24 109 13)" fill="#ff8fb1"/><circle cx="100" cy="16" r="4.5" fill="#ff5c8d"/></g>
      <ellipse cx="70" cy="100" rx="54" ry="46" fill="#fff6ef" stroke="#f0c4b4" stroke-width="3"/>
      <ellipse cx="70" cy="124" rx="26" ry="15" fill="#ffeef3"/>
      <g class="m-eyes"><ellipse cx="50" cy="92" rx="6" ry="7.5" fill="#3a2b3f"/><ellipse cx="90" cy="92" rx="6" ry="7.5" fill="#3a2b3f"/><circle cx="52.5" cy="89" r="2.3" fill="#fff"/><circle cx="92.5" cy="89" r="2.3" fill="#fff"/></g>
      <ellipse cx="38" cy="106" rx="9" ry="5.5" fill="#ffb3c6" opacity=".85"/><ellipse cx="102" cy="106" rx="9" ry="5.5" fill="#ffb3c6" opacity=".85"/>
      <path d="M62 104 q4 5 8 0 q4 5 8 0" fill="none" stroke="#3a2b3f" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse class="m-paw" cx="20" cy="112" rx="11" ry="9" fill="#fff6ef" stroke="#f0c4b4" stroke-width="3"/>
      <g class="m-pencil" transform="rotate(24 118 108)"><rect x="114" y="74" width="8" height="7" rx="2" fill="#ff8fb1"/><rect x="114" y="80" width="8" height="28" fill="#ffd166"/><polygon points="114,108 122,108 118,119" fill="#f6c08f"/><polygon points="116.4,114 119.6,114 118,119" fill="#3a2b3f"/></g>
      <ellipse cx="118" cy="114" rx="11" ry="9" fill="#fff6ef" stroke="#f0c4b4" stroke-width="3"/>
      <ellipse cx="50" cy="143" rx="15" ry="6" fill="#ffeef3" stroke="#f0c4b4" stroke-width="2.5"/><ellipse cx="90" cy="143" rx="15" ry="6" fill="#ffeef3" stroke="#f0c4b4" stroke-width="2.5"/>
    </svg>`;
  }
  // Mochi's cheers: Hindi line (no he/she verb forms, so it fits every child) and the English meaning.
  const MOCHI = {
    gift: ["मेरे पास तुम्हारे लिए एक सरप्राइज़ है!", "I have a surprise for you! Tap the gift 3 times."],
    open: ["तुमसे हो जाएगा, " + NAME + "!", "You can do it, " + NAME + "! I'm right here with you."],
    cheer: [["धीरे-धीरे, साफ़ लिखो।", "Slowly and neatly. Beautiful writing gets full marks!"], ["पहले प्रश्न ध्यान से पढ़ो।", "Read each question carefully first."],
      ["मात्राएँ मत भूलना!", "Don't forget the vowel signs on top and below!"], ["हिम्मत रखो, बहुत बढ़िया चल रहा है!", "Keep going, it's going really well!"],
      ["हम दोनों पक्के दोस्त हैं!", "You and me, we're a team!"], ["आखिर में एक बार सब देख लो।", "At the end, check everything once."]],
    half: ["आधा समय हो गया। शाबाश!", "Half the time is over. You're doing super!"],
    five: ["बस 5 मिनट बचे हैं!", "Only 5 minutes left. Finish the last answer and check your work!"],
    done: ["शाबाश! बहुत बढ़िया!", "Hooray! You finished! Give your paper to " + PA + " to check."],
  };
  let mochiI = 0;
  function mochi(line, small) {
    return `<div class="mochi ${small ? "small" : ""}" data-mochi><div class="m-bubble"><small class="m-who">🐰 Mochi says</small>${HI ? `<b class="hi-text">${esc(line[0])}</b>` : ""}<span>${esc(line[1])}</span></div>${mochiSVG()}</div>`;
  }
  function mochiSay(line) {
    const m = app.querySelector("[data-mochi]"); if (!m) return;
    m.querySelector(".m-bubble").innerHTML = `<small class="m-who">🐰 Mochi says</small>${HI ? `<b class="hi-text">${esc(line[0])}</b>` : ""}<span>${esc(line[1])}</span>`;
    m.classList.remove("jump"); void m.offsetWidth; m.classList.add("jump");
    mochiVoice(line[1]);
    if (window.Mochi3D) Mochi3D.say(line);
  }
  app.addEventListener("click", e => {
    if (!e.target.closest("[data-mochi]")) return;
    const c = MOCHI.cheer[mochiI++ % MOCHI.cheer.length]; if (window.MochiSfx) MochiSfx.squeak(); mochiSay(c);
  });
  function spState() { P.surprise = P.surprise || {}; return (P.surprise[SP.id] = P.surprise[SP.id] || {}); }
  function surpriseCard() {
    if (!SP) return ""; SP = spCurrent(); const s = spState(); const L = LESSONS.find(x => x.id === SP.lesson);
    return `<button class="card sp-card ${s.opened ? "" : "wrapped"}" data-go="surprise">${mochiSVG("tiny")}<span><b>${s.opened ? (s.done ? `✅ ${esc(SP.titleEn)} done!` : `📝 Your ${esc(SP.titleEn)}`) : SPS.indexOf(SP) ? "🎁 A new surprise is waiting for you!" : "🎁 A surprise is waiting for you!"}</b><br><span class="key">${s.opened ? `${LNAME} · ${esc(spLabel(SP))} · ${SP.marks} marks` : "Tap to open it"}</span></span></button>`;
  }
  const spHelp = () => P.spHelp !== false;
  // The paper, A4 school style. withKey fills in the answers (for the answer key).
  function spPaper(withKey) {
    const L = LESSONS.find(x => x.id === SP.lesson); const help = spHelp();
    const rd = (t, en) => help ? `<div class="sp-help">${esc(translit(t))}${en ? " · " + esc(en) : ""}</div>` : "";
    const cls = ME.id === "inaaya" ? "III-D" : "III";
    let qn = 0;
    const secs = SP.sections.map((S, si) => {
      const tot = S.each * S.items.length;
      const items = S.items.map((it, i) => {
        if (S.type === "mcq") return `<li><div class="sp-q">${esc(it.q)}</div>${rd(it.q, it.qEn)}<div class="sp-opts">${it.opts.map(o => `<span class="${withKey && o === it.a ? "sp-tick" : ""}">${withKey && o === it.a ? "☑" : "☐"} ${esc(o)}${help ? ` <i>(${esc(translit(o))})</i>` : ""}</span>`).join("")}</div></li>`;
        if (S.type === "pairs") return `<li class="sp-pair"><span class="sp-q">${esc(it.q)}</span> <span class="sp-sep">${S.sep || "—"}</span> ${withKey ? `<span class="sp-ans">${esc(it.a)}</span>` : `<span class="sp-blank"></span>`}${help ? `<div class="sp-help">${esc(translit(it.q))} · ${esc(it.qEn)}${withKey ? ` → ${esc(translit(it.a))} · ${esc(it.aEn)}` : ""}</div>` : ""}</li>`;
        return `<li><div class="sp-q">${esc(it.q)}</div>${rd(it.q, it.qEn)}${withKey ? `<div class="sp-ans">${LB.ans}: ${esc(it.a)}</div>${help ? `<div class="sp-help">${esc(translit(it.a))} · ${esc(it.aEn)}</div>` : ""}` : `<div class="sp-lines">${"<i></i>".repeat(it.lines || S.lines || 3)}</div>`}</li>`;
      }).join("");
      return `<section class="sp-sec"><div class="sp-sh"><b>${LB.q} ${si + 1} (${esc(S.no)}) ${esc(S.h)}</b><span class="sp-mk">${S.each} × ${S.items.length} = ${tot}</span></div>${help ? `<div class="sp-help">${esc(S.hEn)}</div>` : ""}<ol class="sp-list ${S.type}">${items}</ol></section>`;
    }).join("");
    return `<div class="sp-paper">
      <div class="sp-top"><div class="sp-logo">${mochiSVG("paper")}</div><div><div class="sp-school">${esc(SP.school.toUpperCase())}</div><div class="sp-place">${esc(SP.place)}</div>
      <div class="sp-exam">${esc(SP.title)} · ${esc(SP.titleEn)}${withKey ? ` · ${LB.key} (Answer key)` : ""} · ${esc(SP.year)}</div></div></div>
      <table class="sp-meta"><tr><td>${LB.subjLbl}: <b>${esc(SP.subject)} (${esc(SP.subjectEn)})</b></td><td>${LB.cls}: <b>${cls}</b></td><td>${LB.marks}: <b>${SP.marks}</b></td></tr>
        <tr><td>${LB.name}: <span class="sp-fill"></span></td><td>${LB.roll}: <span class="sp-fill s"></span></td><td>${LB.time}: <b>${SP.minutes} ${LB.min}</b></td></tr>
        <tr><td>${L ? `${LB.lesson} ${L.num}: <b>${esc(L.kn)}</b>` : `<b>${esc(SP.scope || "")}</b>`}</td><td>${LB.date}: <span class="sp-fill s"></span></td><td>${LB.got}: <span class="sp-fill s"></span> / ${SP.marks}</td></tr></table>
      <div class="sp-rules"><b>${LB.rules} (General instructions):</b><ol>${SP.rules.map(r => `<li>${esc(r[0])}${help ? ` <i>(${esc(r[1])})</i>` : ""}</li>`).join("")}</ol></div>
      ${secs}
      <div class="sp-foot"><span>${LB.tsig} <span class="sp-fill"></span></span><span>${LB.psig} <span class="sp-fill"></span></span></div>
      <div class="sp-end">★ ${LB.luck} All the best! ★</div></div>`;
  }
  let spKeyOpen = false, spTick = null;
  function spPin() {
    let code = "";
    popup(`<div class="sp-pin"><div class="big">🔒</div><h2>Answer key · for ${esc(PA)}</h2><p class="sub">Type the 4-number code</p><div class="sp-dots">${"<i></i>".repeat(4)}</div>
      <div class="sp-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map(k => k === "" ? "<span></span>" : `<button class="btn alt" data-pk="${k}">${k}</button>`).join("")}</div></div>`);
    const box = $("#popup .sp-pin");
    box.addEventListener("click", e => {
      const b = e.target.closest("[data-pk]"); if (!b) return;
      const k = b.dataset.pk; code = k === "⌫" ? code.slice(0, -1) : (code + k).slice(0, 4);
      box.querySelectorAll(".sp-dots i").forEach((d, i) => d.classList.toggle("on", i < code.length));
      if (code.length < 4) return;
      if (code === String(SP.pin)) { $("#popup").classList.add("hidden"); spKeyOpen = true; routes.surprise("key"); }
      else { box.classList.remove("no"); void box.offsetWidth; box.classList.add("no"); code = ""; setTimeout(() => box.querySelectorAll(".sp-dots i").forEach(d => d.classList.remove("on")), 300); toast("Wrong code 🙈"); }
    });
  }
  // All the tests in order: done ones can be opened again to see the paper and marks; the rest stay wrapped.
  function spListHTML() {
    const cur = spCurrent(); const st = P.surprise || {};
    return `<details class="card sp-all"><summary><b>📚 All my tests</b> <span class="key">(${SPS.filter(p => st[p.id] && st[p.id].done).length} of ${SPS.length} done)</span></summary><ol class="sp-alllist">${SPS.map(p => {
      const x = st[p.id] || {}, open = x.next || x.opened || p === cur; const sc = x.ai ? x.ai.items.reduce((t, i) => t + (i.marks || 0), 0) : null;
      return `<li class="${p === SP ? "on" : ""}">${open ? `<button class="btn alt small" data-sp="pick" data-id="${p.id}">${x.done ? "✅" : "📝"} ${esc(spLabel(p))}</button>` : `<span class="sp-locked">🎁 ${esc(spLabel(p))}</span>`} <span class="key">${p.marks} marks${sc != null ? ` · scored ${sc}` : ""}</span></li>`; }).join("")}</ol></details>`;
  }
  function spTimerHTML(s) {
    if (!s.start) return `<button class="btn ok big-btn" data-sp="start">⏱️ Start my ${SP.minutes} minutes</button>`;
    if (s.pause && !s.done) return `<div class="card sp-timer sp-break"><div class="lbl">☕ Break time · the test clock is paused</div><div class="sp-clock" id="spClock">--:--</div>
      <p class="sub" style="margin:4px 0">Drink some water, stretch, get a hug from ${esc(PA)} 💗</p><button class="btn ok" data-sp="resume" style="width:100%">▶️ Back to my test</button></div>`;
    return `<div class="card sp-timer"><div class="lbl">⏱️ Time left</div><div class="sp-clock" id="spClock">--:--</div><div class="tm-track small"><i id="spBar" style="width:0%"></i></div>
      ${s.done ? "" : `<button class="btn ok" data-sp="done" style="width:100%;margin-top:10px">✅ I finished my paper!</button><button class="btn alt small" data-sp="break" style="width:100%;margin-top:8px">☕ Take a 5 minute break</button>`}</div>`;
  }
  function spRun() {
    clearInterval(spTick); const s = spState(); const said = s.said || (s.said = {});
    if (!s.start || s.done) return paintClock();
    spTick = setInterval(() => { if (cur !== "surprise" || !$("#spClock")) { clearInterval(spTick); return; } paintClock(); }, 1000); paintClock();
    function paintClock() {
      const el = $("#spClock"); if (!el) return;
      if (s.pause && !s.done) { const b = Math.max(0, 5 * 60000 - (Date.now() - s.pause)); el.textContent = `${String(Math.floor(b / 60000)).padStart(2, "0")}:${String(Math.floor(b / 1000) % 60).padStart(2, "0")}`; if (!b && !s.breakSaid) { s.breakSaid = 1; save(); mochiSay(["ब्रेक खत्म! चलो फिर से?", "Break is over! Ready when you are. Tap Back to my test."]); } return; }
      const total = SP.minutes * 60000, used = (s.done || Date.now()) - s.start, left = Math.max(0, total - used);
      el.textContent = s.done ? "Done ✅" : `${String(Math.floor(left / 60000)).padStart(2, "0")}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}`;
      const bar = $("#spBar"); if (bar) bar.style.width = Math.min(100, used / total * 100) + "%";
      if (s.done) return;
      const key = left <= 0 ? "up" : left <= 5 * 60000 ? "five" : used >= total / 2 ? "half" : "";
      if (key && !said[key]) { said[key] = 1; save(); if (key === "up") { mochiSay(["समय पूरा हुआ!", "Time is up! Put your pencil down and give the paper to " + PA + "."]); beep(); } else mochiSay(MOCHI[key]); }
    }
  }
  // Mochi's own voice: Gemini's voice played faster and higher, so it sounds small and cute. Each line is kept on the tablet
  // after the first time. The tablet's own reading voice is never used for Mochi: until a line is saved, Mochi only squeaks
  // and shows the words in the bubble, and the clip is fetched quietly for next time.
  const MV = { ctx: null, src: null, q: [], busy: false };
  const mvKey = t => "https://mochi-voice.local/v1/" + encodeURIComponent(t);
  async function mvFetch(text) {
    if (!window.AI_URL || !navigator.onLine) return null;
    try { const c = await caches.open("mochi-voice"); if (await c.match(mvKey(text))) return "hit"; } catch (e) { return null; }
    const j = await aiCall({ op: "speak", lang: "en-IN", text }, 20000);
    if (!j || !/^data:audio\/wav;base64,/.test(j.audio || "")) return null;
    try { const blob = await (await fetch(j.audio)).blob(); const c = await caches.open("mochi-voice"); await c.put(mvKey(text), new Response(blob, { headers: { "Content-Type": "audio/wav" } })); return true; } catch (e) { return null; }
  }
  async function mochiVoice(text) {
    text = String(text || "").replace(/\s+/g, " ").trim().slice(0, 200); if (!text) return;
    stopSpeak(); if (MV.src) { try { MV.src.stop(); } catch (e) {} MV.src = null; }
    let buf = null;
    try { const c = await caches.open("mochi-voice"); const hit = await c.match(mvKey(text)); if (hit) buf = await hit.arrayBuffer(); } catch (e) {}
    if (!buf) { mvFetch(text); return; }
    mvPlay(buf);
  }
  async function mvPlay(buf) {
    try {
      const ctx = MV.ctx || (MV.ctx = new (window.AudioContext || window.webkitAudioContext)()); if (ctx.state === "suspended") await ctx.resume();
      const ab = await new Promise((ok, no) => ctx.decodeAudioData(buf, ok, no));
      if (MV.src) { try { MV.src.stop(); } catch (e) {} }
      const src = ctx.createBufferSource(); src.buffer = ab; src.playbackRate.value = 1.45; src.connect(ctx.destination); src.start(); MV.src = src;
    } catch (e) {}
  }
  // Save Mochi's lines once per device, slowly, so the helper's per-minute limit is never hit.
  function mvWarm() {
    if (!window.AI_URL || !SP || localStorage.getItem("mochi-voice-warm") === "4") return;
    const lines = [...new Set([].concat((window.Mochi3D && Mochi3D.lines) ? Mochi3D.lines() : [], HUGS, MOCHI.cheer, [MOCHI.half, MOCHI.five, MOCHI.open, MOCHI.done]).map(l => l[1]))];
    let i = 0, miss = 0; const next = async () => {
      if (i >= lines.length) { if (!miss) try { localStorage.setItem("mochi-voice-warm", "4"); } catch (e) {} return; }
      const r = await mvFetch(lines[i++]); if (!r) miss++; setTimeout(next, r === "hit" ? 50 : 7000); };
    setTimeout(next, 3000);
  }
  // Mochi on/off for this subject. Mochi and Kiki start off; the PIN button turns them on.
  // One time on each tablet (Uppa, 2026-12-19): switch them off for now, whatever was set before.
  try { if (!localStorage.getItem("mochi-off-1219")) { P.mochi = {}; localStorage.setItem(STORE, JSON.stringify(P)); localStorage.setItem("mochi-off-1219", "1"); } } catch (e) {}
  function mochiOn() { const m = P.mochi || {}; return m[SUBJECT] != null ? !!m[SUBJECT] : false; }
  function setMochi(on) { P.mochi = P.mochi || {}; P.mochi[SUBJECT] = on; save(); window.__mochiWant = on && cur !== "papa"; paintMochiBtn(); if (window.Mochi3D) { if (window.__mochiWant) { Mochi3D.show(); if (!mvWarmed) { mvWarmed = true; mvWarm(); } } else Mochi3D.hide(); } }
  function paintMochiBtn() { const b = $("#mochiBtn"); if (!b) return; const on = mochiOn(); b.textContent = on ? "🐰" : "💤"; b.title = on ? "Mochi is on: tap to turn off" : "Mochi is off: PIN to turn on"; b.classList.toggle("off", !on); b.style.display = isPapa() ? "none" : ""; }
  // A 4-number keypad, the same one the answer key uses.
  function pinPad(title, pin, ok) {
    let code = "";
    popup(`<div class="sp-pin"><div class="big">🔒</div><h2>${esc(title)} · for ${esc(PA)}</h2><p class="sub">Type the 4-number code</p><div class="sp-dots">${"<i></i>".repeat(4)}</div>
      <div class="sp-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map(k => k === "" ? "<span></span>" : `<button class="btn alt" data-pk="${k}">${k}</button>`).join("")}</div></div>`);
    const box = $("#popup .sp-pin");
    box.addEventListener("click", e => {
      const b = e.target.closest("[data-pk]"); if (!b) return;
      const k = b.dataset.pk; code = k === "⌫" ? code.slice(0, -1) : (code + k).slice(0, 4);
      box.querySelectorAll(".sp-dots i").forEach((d, i) => d.classList.toggle("on", i < code.length));
      if (code.length < 4) return;
      if (code === pin) { $("#popup").classList.add("hidden"); ok(); }
      else { box.classList.remove("no"); void box.offsetWidth; box.classList.add("no"); code = ""; setTimeout(() => box.querySelectorAll(".sp-dots i").forEach(d => d.classList.remove("on")), 300); toast("Wrong code 🙈"); }
    });
  }
  // Mochi explains the page, only when asked: from the 🐰 button on the tablet, or from the "Ask Mochi" button on Papa's dashboard.
  // Mochi reads the words on the page she has open (no photo of the screen; only the page's own text goes to the AI helper)
  // and says one short, helpful thing: explains a word or an answer, or cheers her to practise it. Never during tests, drills or Notebook time.
  let coachBusy = false;
  async function coachNow() {
    if (coachBusy) return "busy";
    if (!window.AI_URL || !window.Mochi3D || !Mochi3D.ok || !navigator.onLine) return "off";
    if (spLive() || spKeyOpen || ["notebook", "surprise", "mock", "drill", "papa", "parent"].includes(cur)) return "test";
    const text = String(app.innerText != null ? app.innerText : app.textContent || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 1800);
    if (text.length < 20) return "empty";
    coachBusy = true; Mochi3D.say(["", "Hmm, let me look…"], 4000);
    try {
      const j = await aiCall({ op: "coach", lang: HI ? "hi" : "kn", route: cur, name: NAME, screen: text }, 20000);
      if (!j || !j.say || !Mochi3D.ok) return "fail";
      Mochi3D.say([esc(j.line || ""), esc(j.say)], 9000);
      const v = await aiCall({ op: "speak", lang: "en-IN", text: j.say }, 20000);
      if (v && /^data:audio\/wav;base64,/.test(v.audio || "")) { stopSpeak(); mvPlay(await (await fetch(v.audio)).arrayBuffer()); }
      return "ok";
    } catch (e) { return "fail"; } finally { coachBusy = false; }
  }
  // Papa's dashboard asks by writing a time stamp to the sync database; the tablet listens and Mochi explains once per ask.
  const mochiAskName = () => "mochi-ask-" + ME.id;
  let lastAsk = Date.now();
  setTimeout(() => { if (!window.SYNC_URL || isPapa() || typeof fbDoc !== "function") return;
    fbDoc(mochiAskName()).onSnapshot(d => { const v = d && d.exists ? d.data() : null; if (!v || !v.at || v.at <= lastAsk || Date.now() - v.at > 120000) return; lastAsk = v.at;
      coachNow().then(r => { if (r !== "ok") toast(r === "test" ? "🐰 Mochi stays quiet during tests." : r === "off" ? "🐰 Mochi is off. Turn Mochi on first." : "🐰 Mochi couldn't look just now."); }); }); }, 4000);
  // Hug Mochi: comfort when she is sad. Hearts, a happy dance, kind words, a joke and an optional 5 minute break.
  const HUGS = [["कोई बात नहीं, मैं हूँ ना!", "It's okay. I'm right here with you."], ["मुझे तुमसे बहुत प्यार है!", "I love you sooo much! You are my best friend."],
    ["गलतियों से ही तो हम सीखते हैं।", "Mistakes are how we learn. Even Mochi makes mistakes!"], ["एक गहरी साँस लो… और एक बड़ी मुस्कान!", "Take a big breath in… and out. Now show me a big smile!"],
    ["एक मज़ेदार बात सुनो!", "Why did the bunny bring a pencil to bed? To draw sweet dreams! Hee hee!"], ["तुम बहुत बहादुर हो!", "You are so brave. One small step at a time, together."],
    ["रोना ठीक है, फिर हम खेलेंगे!", "It's okay to cry. Then we will smile again, together."]];
  let hugI = 0, hugT = null;
  function hearts(n) {
    for (let k = 0; k < (n || 14); k++) setTimeout(() => { const h = document.createElement("div"); h.className = "hug-heart"; h.textContent = ["💗", "💖", "💕", "🌸", "⭐", "🫶"][k % 6];
      h.style.left = (5 + Math.random() * 90) + "vw"; h.style.setProperty("--dx", (Math.random() * 80 - 40) + "px"); h.style.animationDuration = (2.2 + Math.random() * 1.6) + "s";
      document.body.appendChild(h); setTimeout(() => h.remove(), 4200); }, k * 90);
  }
  function hugMochi() {
    let o = document.getElementById("hugBox");
    if (!o) { o = document.createElement("div"); o.id = "hugBox"; o.className = "hug-box"; document.body.appendChild(o); }
    const line = HUGS[hugI++ % HUGS.length]; const s = SP ? spState() : {};
    o.innerHTML = `<div class="hug-card"><div class="hug-mochi">${mochiSVG()}</div>
      <div class="hug-line"><b class="hi-text">${esc(line[0])}</b><span>${esc(line[1])}</span></div>
      <div class="hug-btns"><button class="btn" data-hug="again">💗 Hug again</button>
      ${SP && s.start && !s.done && !s.pause ? `<button class="btn alt" data-hug="break">☕ 5 minute break</button>` : ""}
      <button class="btn ok" data-hug="ok">😊 I feel better</button></div></div>`;
    o.classList.remove("hidden"); hearts(16); if (window.MochiSfx) MochiSfx.giggle();
    mochiVoice(line[1]);
    if (window.Mochi3D) { Mochi3D.say(line, 5000); if (Mochi3D.dance) Mochi3D.dance(); }
    o.onclick = e => {
      const b = e.target.closest("[data-hug]"); if (!b) return;
      if (b.dataset.hug === "again") return hugMochi();
      if (b.dataset.hug === "break") { s.pause = Date.now(); s.breakSaid = 0; save(); o.classList.add("hidden"); if (cur === "surprise") routes.surprise(); mochiSay(["आराम करो, मैं यहीं हूँ।", "Rest a little. I'll wait right here for you."]); return; }
      o.classList.add("hidden"); addStar(2); if (window.MochiSfx) MochiSfx.yay(); for (let k = 0; k < 5; k++) setTimeout(() => burst(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * (0.3 + Math.random() * 0.4)), k * 150);
      mochiSay(["यह हुई ना बात! शाबाश!", "Yay! That's my brave friend! +2 stars for that smile!"]);
    };
  }
  addEventListener("mochi-react", e => { const d = e.detail || {}; if (d.line) mochiVoice(d.line[1]); });
  let mvWarmed = false;
  // Notebook photo check: she photographs her test pages, Gemini (ai-proxy op check_test) marks them against the key.
  let spPhotos = [];
  function spItems() {
    return SP.sections.flatMap(S => S.items.map((it, i) => ({ id: S.no + (i + 1), sec: S.no, kind: S.hEn,
      q: S.type === "mcq" ? `${it.q} (options: ${it.opts.join(" / ")})` : S.type === "pairs" ? `${S.h} ${it.q}` : it.q, a: it.a, max: S.each, it })));
  }
  function spShrink(file) {
    return new Promise(res => {
      const url = URL.createObjectURL(file); const im = new Image();
      im.onload = () => {
        let side = 1600, q = 0.72, out = "";
        for (let k = 0; k < 4; k++) {
          const sc = Math.min(1, side / Math.max(im.width, im.height)); const c = document.createElement("canvas");
          c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
          out = c.toDataURL("image/jpeg", q); if (out.length < 1000000) break; side -= 250; q -= 0.08;
        }
        URL.revokeObjectURL(url); res(out);
      };
      im.onerror = () => { URL.revokeObjectURL(url); res(""); };
      im.src = url;
    });
  }
  function spResultHTML(r) {
    if (!r) return "";
    const items = spItems(); const by = Object.fromEntries((r.items || []).map(x => [x.id, x]));
    const got = items.reduce((t, x) => t + ((by[x.id] || {}).marks || 0), 0);
    const rows = items.map(x => { const m = by[x.id]; const v = m ? m.marks : 0; const full = v >= x.max;
      return `<tr class="${full ? "ok" : v > 0 ? "half" : "miss"}"><td>${esc(x.id)}</td><td><span class="hi-text">${esc(x.it.q)}</span>${m && m.read_as ? `<div class="key">She wrote: <span class="hi-text">${esc(m.read_as)}</span></div>` : ""}${m && m.note ? `<div class="key">💡 ${esc(m.note)}</div>` : ""}</td><td class="sp-m">${full ? "✅" : v > 0 ? "🟡" : "❌"} ${v}/${x.max}</td></tr>`; }).join("");
    return `<div class="sp-score"><div class="big">${got} / ${SP.marks}</div><div class="key">Checked by the AI teacher (Gemini) · ${new Date(r.at).toLocaleString()}</div></div>
      ${r.tip ? `<p class="cheer good" style="font-size:1rem">${esc(r.tip)}</p>` : ""}
      <table class="sp-rtab">${rows}</table><div class="key" style="opacity:.75">The AI can make mistakes. ${esc(PA)} has the final say with the answer key.</div>`;
  }
  function spCheckCard(s) {
    if (!window.AI_URL) return "";
    return `<div class="card sp-check"><div class="lbl">📸 Teacher check (Gemini)</div>
      <p class="sub" style="margin:4px 0 8px">Finished writing? Take a clear photo of every page of your test (up to 4), then ask the teacher to check.</p>
      <label class="btn" for="spCam">📸 Add a page photo</label><input type="file" id="spCam" accept="image/*" capture="environment" multiple hidden>
      <div class="sp-thumbs" id="spThumbs"></div>
      <button class="btn ok" id="spCheck" style="width:100%;margin-top:10px" ${spPhotos.length ? "" : "disabled"}>✅ Ask the teacher to check my test</button>
      <div id="spRes">${spResultHTML(s.ai)}</div></div>`;
  }
  function spWireCheck(s) {
    const cam = $("#spCam"); if (!cam) return;
    const paint = () => {
      $("#spThumbs").innerHTML = spPhotos.map((u, i) => `<span class="sp-th"><img src="${u}" alt="Page ${i + 1}"><button data-rm="${i}" aria-label="Remove page ${i + 1}">✕</button><b>${i + 1}</b></span>`).join("");
      $("#spCheck").disabled = !spPhotos.length;
    };
    paint();
    $("#spThumbs").addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { spPhotos.splice(+b.dataset.rm, 1); paint(); } });
    cam.addEventListener("change", async () => {
      for (const f of [...cam.files]) { if (spPhotos.length >= 4) { toast("4 pages at most 🙂"); break; } const u = await spShrink(f); if (u) spPhotos.push(u); }
      cam.value = ""; paint();
    });
    $("#spCheck").addEventListener("click", async () => {
      const btn = $("#spCheck"); btn.disabled = true; btn.textContent = "⏳ The teacher is checking…";
      $("#spRes").innerHTML = `<div class="key">This can take up to half a minute. Stay here!</div>`; mochiSay(["टीचर जाँच रही हैं…", "The teacher is checking your test. Fingers crossed!"]);
      const j = await aiCall({ op: "check_test", lang: HI ? "hi" : "kn", images: spPhotos, items: spItems().map(x => ({ id: x.id, kind: x.kind, q: x.q, a: x.a, max: x.max })) }, 34000);
      btn.textContent = "✅ Ask the teacher to check my test"; btn.disabled = false;
      if (!j || !Array.isArray(j.items)) {
        $("#spRes").innerHTML = `<div class="key">${j && j.status === 429 ? "🤖 The teacher needs a little rest. Try again in a minute." : j && j.status === 400 ? "🤖 The photos were too big or unclear. Take them again, one page per photo." : "🤖 The teacher can't be reached right now. Try again, or ask " + PA + " to check with the answer key."}</div>`;
        return;
      }
      const first = !s.ai; s.ai = { at: Date.now(), items: j.items, tip: j.tip }; save();
      const got = j.items.reduce((t, x) => t + (x.marks || 0), 0);
      if (first) addStar(Math.max(1, Math.round(got / 5)));
      $("#spRes").innerHTML = spResultHTML(s.ai);
      mochiSay(got >= SP.marks * 0.8 ? ["वाह! बहुत बढ़िया!", `Wow! ${got} out of ${SP.marks}! I'm so proud of you!`] : ["अच्छी कोशिश!", `Good try! ${got} out of ${SP.marks}. Let's fix the red ones together.`]);
      for (let k = 0; k < 4; k++) setTimeout(() => burst(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * 0.4), k * 200);
    });
  }
  routes.surprise = function (view, pick) {
    if (!SPS.length) return go("home");
    if (pick && SPS.some(p => p.id === pick)) spSel = pick; else if (!view) spSel = null;
    SP = (spSel && SPS.find(p => p.id === spSel)) || spCurrent();
    const s = spState(); const L = LESSONS.find(x => x.id === SP.lesson);
    if (view !== "key") spKeyOpen = false;
    if (!s.opened) {
      let taps = 0;
      app.innerHTML = `<h1>🎁 Surprise!</h1>${mochi(MOCHI.gift)}<button class="sp-gift" id="spGift" aria-label="Open the gift">🎁</button><p class="sub" style="text-align:center">Tap the gift <b id="spLeft">3</b> times to open it!</p>${SPS.some(p => (P.surprise || {})[p.id] && P.surprise[p.id].done) ? spListHTML() : ""}`;
      app.querySelectorAll('[data-sp="pick"]').forEach(b => b.addEventListener("click", () => { spKeyOpen = false; spPhotos = []; routes.surprise("open", b.dataset.id); scrollTo(0, 0); }));
      $("#spGift").addEventListener("click", e => {
        taps++; const g = e.currentTarget; if (window.MochiSfx) (taps < 3 ? MochiSfx.squeak() : MochiSfx.yay()); g.classList.remove("wob"); void g.offsetWidth; g.classList.add("wob"); burst(e.clientX, e.clientY);
        $("#spLeft").textContent = Math.max(0, 3 - taps);
        if (taps < 3) return;
        s.opened = Date.now(); save(); addStar(3);
        for (let k = 0; k < 6; k++) setTimeout(() => burst(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * (0.25 + Math.random() * 0.4)), k * 180);
        setTimeout(() => { routes.surprise("open"); mochiSay(MOCHI.open); }, 500);
      });
      return;
    }
    app.innerHTML = `<h1>📝 ${esc(SP.titleEn)}!</h1>
      <div class="card sp-hero"><div class="lbl">${LB.subj} · ${esc(spLabel(SP))}</div><div class="kn-text" style="font-size:1.5rem;font-weight:800">${esc(L ? L.kn : SP.scope)}</div>
        <div><span class="chip">💯 ${SP.marks} marks</span><span class="chip">⏱️ ${SP.minutes} minutes</span><span class="chip">📓 In your notebook</span></div></div>
      ${mochi(s.done ? MOCHI.done : MOCHI.open)}
      <button class="btn hug-btn" data-sp="hug">🤗 Hug Mochi</button><div class="key" style="text-align:center;margin-bottom:6px">Pat Mochi's head, tickle the tummy, or press and hold Mochi for a hug!</div>
      <div class="card sp-teacher"><div class="lbl">👩‍🏫 Teacher's instructions</div>
        <div class="kn-text sp-tline">${LB.tline}</div><div class="key">Write this test in your <b>${LNAME} notebook</b>, not on the tablet.</div>
        <ol class="sp-steps"><li>📓 On a new page write: <b>${esc(SP.title)} · ${L ? `${LB.lesson} ${L.num}` : esc(SP.chapter ? SP.scope : LB.fullScope)}</b> and today's date.</li><li>📄 Read the questions on this tablet, below.</li><li>⏱️ Start the timer, then write the question number and your answer for each one.</li><li>📸 When you finish, take a photo of every page below. The teacher checks it and gives your marks.</li></ol></div>
      ${spTimerHTML(s)}
      ${spCheckCard(s)}
      ${s.done && !s.next && SP === spCurrent() && SPS.indexOf(SP) < SPS.length - 1 ? `<button class="btn ok" data-sp="next" style="width:100%;margin:10px 0">🎁 Next surprise test</button><div class="key" style="text-align:center">Check this one with the teacher first, then open the next one.</div>` : ""}
      ${spListHTML()}
      <div class="row sp-btns"><button class="btn" data-sp="see">📄 My question paper</button><button class="btn alt" data-sp="key">${spKeyOpen ? "🔓 Hide answer key" : "🔒 Answer key"}</button></div>
      <label class="sp-opt"><input type="checkbox" id="spHelp" ${spHelp() ? "checked" : ""}> English reading and meaning on the paper</label>
      <div id="spView">${view === "key" && spKeyOpen ? `<div class="card sp-keycard"><b>🔓 Answer key (for ${esc(PA)})</b>${spPaper(true)}</div>` : ""}</div>`;
    $("#spHelp").addEventListener("change", e => { P.spHelp = e.target.checked; save(); const v = $("#spView"); if (v.innerHTML) routes.surprise(spKeyOpen ? "key" : "see"); });
    const paperCard = () => `<div class="card sp-prev sp-onscreen"><div class="sp-write">✏️ Write your answers in your <b>${LNAME} notebook</b>, not here.</div>${spPaper(false)}</div>`;
    if (view === "see" || ((!view || view === "open") && s.start && !s.done && !spKeyOpen)) $("#spView").innerHTML = paperCard();
    app.querySelectorAll("[data-sp]").forEach(b => b.addEventListener("click", e => {
      const a = b.dataset.sp;
      if (a === "hug") { if (!(window.Mochi3D && Mochi3D.react && Mochi3D.react("hug"))) hugMochi(); return; }
      if (a === "break") { s.pause = Date.now(); s.breakSaid = 0; save(); routes.surprise("open"); mochiSay(["आराम करो, मैं यहीं हूँ।", "Rest a little. I will wait right here for you."]); return; }
      if (a === "resume") { if (s.pause) { s.start += Date.now() - s.pause; s.pause = 0; save(); } routes.surprise("open"); mochiSay(["चलो, फिर से शुरू करते हैं!", "Welcome back! Let's do it together, one question at a time."]); return; }
      if (a === "start") { s.start = Date.now(); s.said = {}; save(); routes.surprise("open"); mochiSay(MOCHI.cheer[0]); const v = $("#spView"); if (v && v.scrollIntoView) v.scrollIntoView({ behavior: "smooth" }); }
      else if (a === "done") { s.done = Date.now(); save(); addStar(5); for (let k = 0; k < 6; k++) setTimeout(() => burst(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * (0.3 + Math.random() * 0.4)), k * 200); routes.surprise("open"); mochiSay(MOCHI.done); }
      else if (a === "see") { const v = $("#spView"); v.innerHTML = v.querySelector(".sp-prev") ? "" : paperCard(); if (v.innerHTML && v.scrollIntoView) v.scrollIntoView({ behavior: "smooth" }); }
      else if (a === "key") { if (spKeyOpen) { spKeyOpen = false; routes.surprise("open"); } else spPin(); }
      else if (a === "next") { s.next = Date.now(); save(); spSel = null; spKeyOpen = false; spPhotos = []; routes.surprise("open"); scrollTo(0, 0); }
      else if (a === "pick") { spKeyOpen = false; spPhotos = []; routes.surprise("open", b.dataset.id); scrollTo(0, 0); }
    }));
    spWireCheck(s);
    spRun();
    if (!mvWarmed) { mvWarmed = true; mvWarm(); }
  };

  // ---------- Notebook time: daily writing on paper ----------
  // She copies word pairs, writes words she hears, copies one exam answer, all in her notebook. Then a photo goes to the AI teacher.
  // Works for Kannada and Hindi alike, from the lessons already in the app (only work done in class).
  function nbState() { P.nb = P.nb || { sets: {}, done: {}, ai: {} }; ["sets", "done", "ai"].forEach(k => P.nb[k] = P.nb[k] || {}); return P.nb; }
  function nbLesson() { const n = nbState(); return LESSONS.find(L => L.id === n.lesson) || LESSONS[0]; }
  function nbPick(arr, k, seed) { if (!arr.length) return []; const out = []; for (let i = 0; i < Math.min(k, arr.length); i++) out.push(arr[(seed + i) % arr.length]); return out; }
  function nbSet(L) {
    const n = nbState(); const setNo = n.sets[L.id] || 0; const seed = setNo * 4;
    const means = (L.meanings || []).map(m => ({ w: m[0], m: m[1], en: m[2] }));
    const opps = (L.opposites || []).map(o => ({ w: o[0], m: o[1], en: o[2] + " / " + o[3], opp: true }));
    const copy = nbPick(means.length >= 4 ? means : means.concat(opps), 4, seed);
    const used = new Set(copy.flatMap(x => [x.w, x.m]));
    const pool = [].concat(means.map(x => x.w), means.map(x => x.m), opps.map(x => x.w), opps.map(x => x.m)).filter((w, i, a) => w && !used.has(w) && a.indexOf(w) === i && w.length <= 14);
    const dict = nbPick(pool, 4, setNo * 5);
    const qa = (L.qa || []).filter(q => q.a && q.a.length <= 140); const ans = qa.length ? qa[setNo % qa.length] : null;
    return { key: L.id + "#" + setNo, copy, dict, ans };
  }
  function nbItems(S) {
    return [].concat(
      S.copy.map((x, i) => ({ id: "A" + (i + 1), kind: x.opp ? "Copied an opposite pair from the tablet" : "Copied a word and its meaning from the tablet", q: `${x.w} - ${x.m}`, a: `${x.w} - ${x.m}`, max: 1 })),
      S.dict.map((w, i) => ({ id: "B" + (i + 1), kind: "Dictation: wrote the word she heard (she did not see it)", q: "Word " + (i + 1), a: w, max: 1 })),
      S.ans ? [{ id: "C1", kind: "Copied a written answer from the tablet (question number and full answer sentence)", q: S.ans.q, a: S.ans.a, max: 2 }] : []);
  }
  function nbCard() {
    const n = nbState(); const d = n.done[today()] || 0;
    return `<button class="card nb-card" data-go="notebook"><span class="nb-emo">📓</span><span><b>${d ? `✅ Notebook time done${d > 1 ? " × " + d : ""}!` : "📓 Notebook time: write on paper!"}</b><br><span class="key">${d ? "Want one more page? Tap for a new set." : `10 minutes in your ${HI ? "Hindi" : "Kannada"} notebook`}</span></span></button>`;
  }
  let nbPhotos = [];
  function nbResultHTML(S, r) {
    if (!r) return ""; const items = nbItems(S); const by = Object.fromEntries((r.items || []).map(x => [x.id, x]));
    const max = items.reduce((t, x) => t + x.max, 0), got = items.reduce((t, x) => t + ((by[x.id] || {}).marks || 0), 0);
    const rows = items.map(x => { const m = by[x.id]; const v = m ? m.marks : 0; const full = v >= x.max;
      return `<tr class="${full ? "ok" : v > 0 ? "half" : "miss"}"><td>${esc(x.id)}</td><td><span class="kn-text" style="font-size:1rem">${esc(x.id[0] === "B" ? x.a : x.q)}</span>${m && m.read_as ? `<div class="key">She wrote: <span class="kn-text" style="font-size:1rem">${esc(m.read_as)}</span></div>` : ""}${m && m.note ? `<div class="key">💡 ${esc(m.note)}</div>` : ""}</td><td class="sp-m">${full ? "✅" : v > 0 ? "🟡" : "❌"} ${v}/${x.max}</td></tr>`; }).join("");
    return `<div class="sp-score"><div class="big">${got} / ${max}</div><div class="key">Checked by the AI teacher (Gemini)</div></div>${r.tip ? `<p class="cheer good" style="font-size:1rem">${esc(r.tip)}</p>` : ""}
      <table class="sp-rtab">${rows}</table><div class="key">❌ and 🟡 words: write each one 3 more times in your notebook. The AI can make mistakes; ${esc(PA)} has the final say.</div>`;
  }
  function nbCheer(t) { if (HI && typeof mochiSay === "function") mochiSay(t); else toast(t[1]); }
  routes.notebook = function () {
    const n = nbState(); const L = nbLesson(); const S = nbSet(L); const res = n.ai[S.key];
    const sayW = w => `<button class="btn alt nb-say" data-say="${esc(w)}">🔊</button>`;
    app.innerHTML = `<h1>📓 Notebook time</h1>
      <p class="sub">Write everything in your ${HI ? "Hindi" : "Kannada"} notebook with a pencil, not on the tablet. Take your time and write neatly. 🐢</p>
      <div class="nb-chips">${LESSONS.map(x => `<button class="chip ${x.id === L.id ? "on" : ""}" data-nbl="${x.id}">${x.emoji} Lesson ${x.num}</button>`).join("")}</div>
      <div class="card nb-step"><div class="lbl">1️⃣ First, on a new page</div><p>Write today's date, then <span class="kn-text" style="font-size:1.1rem">${esc(L.kn)}</span> as the heading.</p></div>
      <div class="card nb-step"><div class="lbl">2️⃣ Copy these (A1 to ${"A" + S.copy.length})</div><p class="key">Write the number, the word, a dash, then its ${S.copy.some(x => x.opp) ? "pair" : "meaning"}. Look, say it, then write it.</p>
        ${S.copy.map((x, i) => `<div class="nb-row"><b>A${i + 1}</b><span class="kn-text">${esc(x.w)} - ${esc(x.m)}</span><span class="key">${esc(x.en)}</span>${speakBtn(x.w + ", " + x.m)}</div>`).join("")}</div>
      <div class="card nb-step"><div class="lbl">3️⃣ Listen and write (B1 to ${"B" + S.dict.length})</div><p class="key">Tap 🔊, listen, and write the word without looking. Tap as many times as you need.</p>
        <div class="nb-dict">${S.dict.map((w, i) => `<div class="nb-d"><b>B${i + 1}</b>${sayW(w)}</div>`).join("")}</div>
        <button class="btn alt small" id="nbShow">👀 Done? Show me the words</button><div id="nbWords" class="hidden">${S.dict.map((w, i) => `<div class="nb-row"><b>B${i + 1}</b><span class="kn-text">${esc(w)}</span></div>`).join("")}<p class="key">Check each word. Tick ✓ the right ones in your notebook and write the wrong ones again.</p></div></div>
      ${S.ans ? `<div class="card nb-step"><div class="lbl">4️⃣ Copy one exam answer (C1)</div><p class="key">Write the question, then the full answer. This is the kind of answer you will write in the exam.</p>
        <div class="nb-qa"><div><b>Q.</b> <span class="kn-text" style="font-size:1.15rem">${esc(S.ans.q)}</span></div><div><b>A.</b> <span class="kn-text" style="font-size:1.15rem">${esc(S.ans.a)}</span>${speakBtn(S.ans.a)}</div><div class="key">${esc(S.ans.qEn || "")}</div></div></div>` : ""}
      ${window.AI_URL ? `<div class="card sp-check"><div class="lbl">📸 5️⃣ Show the teacher</div>
        <p class="sub" style="margin:4px 0 8px">Take a clear photo of your page (up to 2 photos), then ask the teacher to check.</p>
        <label class="btn" for="nbCam">📸 Add a page photo</label><input type="file" id="nbCam" accept="image/*" capture="environment" multiple hidden>
        <div class="sp-thumbs" id="nbThumbs"></div>
        <button class="btn ok" id="nbCheck" style="width:100%;margin-top:10px" disabled>✅ Ask the teacher to check my page</button>
        <div id="nbRes">${nbResultHTML(S, res)}</div></div>`
        : `<button class="btn ok" id="nbSelf" style="width:100%">✅ I wrote it all! Show ${esc(PA)}</button>`}
      <button class="btn alt" id="nbNext" style="width:100%;margin-top:10px">🔁 Next set of words for Lesson ${L.num}</button>`;
    app.querySelectorAll("[data-nbl]").forEach(b => b.addEventListener("click", () => { n.lesson = b.dataset.nbl; nbPhotos = []; save(); routes.notebook(); }));
    $("#nbShow").addEventListener("click", () => { $("#nbWords").classList.toggle("hidden"); });
    $("#nbNext").addEventListener("click", () => { n.sets[L.id] = (n.sets[L.id] || 0) + 1; nbPhotos = []; save(); routes.notebook(); scrollTo(0, 0); });
    const finish = (bonus) => { if (n.ai[S.key + "!"]) return; n.ai[S.key + "!"] = 1; n.done[today()] = (n.done[today()] || 0) + 1; save(); addStar(3 + bonus); for (let k = 0; k < 4; k++) setTimeout(() => burst(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * 0.4), k * 200); };
    const self = $("#nbSelf"); if (self) self.addEventListener("click", () => { finish(0); nbCheer(["शाबाश!", "Well done! Now show your notebook to " + PA + "."]); });
    const cam = $("#nbCam"); if (!cam) return;
    const paint = () => { $("#nbThumbs").innerHTML = nbPhotos.map((u, i) => `<span class="sp-th"><img src="${u}" alt="Page ${i + 1}"><button data-rm="${i}" aria-label="Remove page ${i + 1}">✕</button><b>${i + 1}</b></span>`).join(""); $("#nbCheck").disabled = !nbPhotos.length; };
    paint();
    $("#nbThumbs").addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { nbPhotos.splice(+b.dataset.rm, 1); paint(); } });
    cam.addEventListener("change", async () => { for (const f of [...cam.files]) { if (nbPhotos.length >= 2) { toast("2 photos at most 🙂"); break; } const u = await spShrink(f); if (u) nbPhotos.push(u); } cam.value = ""; paint(); });
    $("#nbCheck").addEventListener("click", async () => {
      const btn = $("#nbCheck"); btn.disabled = true; btn.textContent = "⏳ The teacher is checking…"; $("#nbRes").innerHTML = `<div class="key">This can take up to half a minute. Stay here!</div>`;
      const items = nbItems(S);
      const j = await aiCall({ op: "check_test", lang: HI ? "hi" : "kn", images: nbPhotos, items }, 34000);
      btn.textContent = "✅ Ask the teacher to check my page"; btn.disabled = false;
      if (!j || !Array.isArray(j.items)) { $("#nbRes").innerHTML = `<div class="key">${j && j.status === 429 ? "🤖 The teacher needs a little rest. Try again in a minute." : j && j.status === 400 ? "🤖 The photo was too big or unclear. Take it again." : "🤖 The teacher can't be reached right now. Show your page to " + PA + " instead."}</div>`; return; }
      n.ai[S.key] = { at: Date.now(), items: j.items, tip: j.tip }; save();
      const max = items.reduce((t, x) => t + x.max, 0), got = j.items.reduce((t, x) => t + (x.marks || 0), 0);
      finish(got >= max * 0.8 ? 2 : 0);
      $("#nbRes").innerHTML = nbResultHTML(S, n.ai[S.key]);
      nbCheer(got >= max * 0.8 ? ["वाह! बहुत बढ़िया!", `Wow! ${got} out of ${max}! Beautiful writing!`] : ["अच्छी कोशिश!", `Good try! ${got} out of ${max}. Write the red ones 3 more times.`]);
    });
  };

  // ---------- mock test ----------
  routes.mock = function (id) {
    const L = (LESSONS.find(x => x.id === id) || LESSONS[0]);
    const Q = bank([L.id]).filter(q => q.kind === "mcq");
    const groups = [...new Set(Q.map(q => q.key.split(":")[0]))];
    const lessThanDone = q => (P.last[q.key] === true ? 1 : 0) + Math.random();
    const mcqs = groups.flatMap(g => Q.filter(q => q.key.split(":")[0] === g).sort((a, b) => lessThanDone(a) - lessThanDone(b)).slice(0, 2)).slice(0, 8);
    const wq = writeItems(L).filter(w => w.kind === "Answer" && !/bonus/i.test(w.key)).sort((a, b) => lessThanDone(a) - lessThanDone(b)).slice(0, 2);
    const paper = shuffle(mcqs).map(q => ({ t: "mcq", q })).concat(wq.map(w => ({ t: "write", w })));
    let i = 0, marks = 0, helpBefore = P.help;
    const intro = () => {
      app.innerHTML = `<div class="done"><div class="big">📝</div><h1>Mock test: Lesson ${L.num}</h1><p class="kn-text" style="font-size:1.3rem">${L.kn}</p>
        <p class="sub">${paper.length} questions · 1 mark each · English help is turned OFF, like the real exam.</p>
        <div class="row" style="justify-content:center"><button class="btn" id="go">🚀 Start</button></div></div>`;
      $("#go").addEventListener("click", () => { helpBefore = P.help; P.help = false; save(); applyHelp(); next(); });
    };
    const next = () => {
      if (i >= paper.length) return finish();
      const it = paper[i];
      app.innerHTML = `<div class="qhead"><span>📝 Mock test · Lesson ${L.num}</span><span>Q${i + 1} / ${paper.length} · ${marks} marks</span></div><div class="progress"><i style="width:${i / paper.length * 100}%"></i></div><div class="card" id="qcard"></div>`;
      const done = ok => { if (ok) marks++; i++; next(); };
      if (it.t === "mcq") mcqQ(it.q, $("#qcard"), done); else writeTask(it.w, $("#qcard"), "own", done);
    };
    const finish = () => {
      P.help = helpBefore; applyHelp(); const pct = marks / paper.length; P.mock = P.mock || {}; P.mock[L.id] = Math.max(P.mock[L.id] || 0, marks); save();
      const medal = pct === 1 ? "🏆" : pct >= 0.8 ? "🥇" : pct >= 0.6 ? "🥈" : "🥉";
      addStar(Math.round(marks / 2));
      app.innerHTML = `<div class="done"><div class="big">${medal}</div><h1>${marks} / ${paper.length} marks</h1><p class="sub">${pct === 1 ? "Full marks! Superstar! 🌟" : pct >= 0.8 ? "Excellent work!" : "Good effort! Fix the mistakes and try again."}</p>
        <div class="row" style="justify-content:center"><button class="btn" id="again">🔁 New mock test</button>${Object.keys(P.mistakes).length ? `<button class="btn no" data-go="mistakes">🩹 Fix mistakes</button>` : ""}<button class="btn alt" data-go="home">🏠 Home</button></div></div>`;
      $("#again").addEventListener("click", () => routes.mock(L.id));
    };
    intro();
  };

  // ---------- "next up" nudges ----------
  function nextUp() {
    const Q = bank(); const sugg = [];
    LESSONS.forEach(L => GROUPS.forEach(([g, name]) => {
      const gq = Q.filter(q => q.lesson === L.id && q.key.split(":")[0] === g); if (!gq.length || g === "order") return;
      const s = state(gq.map(q => q.key)); if (s.st !== "done") sugg.push({ L, g, name, s });
    }));
    LESSONS.forEach(L => { const w = writeItems(L).map(i => i.key); const s = state(w); if (s.st !== "done") sugg.push({ L, g: "write", name: "✍️ Writing", s }); });
    // Not started first, then least done.
    sugg.sort((a, b) => (a.s.tried ? 1 : 0) - (b.s.tried ? 1 : 0) || a.s.done / a.s.total - b.s.done / b.s.total);
    return sugg;
  }
  function startGroup(lid, g) {
    if (g === "write") return go("write", lid);
    const L = LESSONS.find(x => x.id === lid);
    startRound(bank([lid]).filter(q => q.key.split(":")[0] === g), `Lesson ${L.num}: ${GROUPS.find(x => x[0] === g)[1]}`);
  }
  app.addEventListener("click", e => { const b = e.target.closest("[data-grp]"); if (b) { const [l, g] = b.dataset.grp.split("|"); startGroup(l, g); } });

  // ---------- sync across devices + Papa dashboard ----------
  // Uses the claude.ai artifact store when available (same signed-in account on tablet and laptop).
  const isPapa = () => /^#papa(\/|$)/.test(location.hash);
  const SY = { db: null, prog: null, plan: null, remote: null, planData: null, busy: false, again: false, t: null };
  let NOW = "Home";
  function setNow(what) { NOW = what; pushSoon(); }
  function pushSoon() {
    if (!SY.prog || isPapa()) return;
    clearTimeout(SY.t); SY.t = setTimeout(push, 2000);
  }
  async function push() {
    if (SY.busy) { SY.again = true; return; }
    SY.busy = true;
    try { const g = await SY.prog.get(); if (g.exists) { mergeRemote((unpackP(g.data()) || {}).P); paintStars(); } } catch (e) {}
    try { P.bookSum = BOOKS.map(B => { const s = bookSum(B.id); return { id: B.id, name: B.name, emoji: B.emoji, done: s.done, total: s.total }; }).filter(x => x.total); } catch (e) {}
    try { await SY.prog.set({ P: SY.kind === "firebase" ? JSON.stringify(P) : JSON.parse(JSON.stringify(P)), now: NOW, at: Date.now() }); SY.ok = true; } catch (e) { SY.ok = false; }
    if (SY.kind === "firebase") { try { await fbDoc("board/" + ME.id + "/" + LCODE).set(boardSum()); } catch (e) {} }
    SY.busy = false; if (SY.again) { SY.again = false; pushSoon(); }
  }
  function mergeRemote(R) {
    if (!R) return;
    if (R.pomo && (!P.pomo || (R.pomo.at || 0) > (P.pomo.at || 0))) P.pomo = R.pomo;
    P.stars = Math.max(P.stars || 0, R.stars || 0);
    Object.entries(R.days || {}).forEach(([k, v]) => { P.days[k] = Math.max(P.days[k] || 0, v); });
    P.certs = Object.assign({}, R.certs || {}, P.certs || {});
    P.drill = P.drill || {}; Object.entries(R.drill || {}).forEach(([k, v]) => { if (!P.drill[k] || (v.lvl || 0) > (P.drill[k].lvl || 0)) P.drill[k] = v; });
    P.wrong = Object.assign({}, R.wrong || {}, P.wrong || {}); P.run = Object.assign({}, R.run || {}, P.run || {});
    P.finished = Object.assign({}, R.finished || {}, P.finished || {});
    P.dstat = P.dstat || {}; Object.entries(R.dstat || {}).forEach(([k, v]) => { const m = P.dstat[k]; if (!m || (v.n || 0) + (v.idle || 0) + (v.active || 0) > (m.n || 0) + (m.idle || 0) + (m.active || 0)) P.dstat[k] = v; }); if (R.treat && !P.treat) P.treat = R.treat;
    if (R.chal && (!P.chal || (R.chal.at || 0) > (P.chal.at || 0))) P.chal = R.chal;
    P.time = P.time || {}; Object.entries(R.time || {}).forEach(([k, v]) => { P.time[k] = Math.max(P.time[k] || 0, v); });
    // A mistake this device already practised is decided here; only bring in mistakes for items this device has not seen.
    Object.entries(R.mistakes || {}).forEach(([k, v]) => { if (!(k in (P.last || {}))) P.mistakes[k] = Math.max(P.mistakes[k] || 0, v); });
    ["firstTry", "last"].forEach(f => Object.entries(R[f] || {}).forEach(([k, v]) => { if (!(k in P[f])) P[f][k] = v; }));
    P.medals = P.medals || {}; Object.entries(R.medals || {}).forEach(([k, v]) => { const m = P.medals[k]; if (!m) P.medals[k] = v; else P.medals[k] = { m: MRANK[v.m] > MRANK[m.m] ? v.m : m.m, best: Math.min(v.best, m.best), at: Math.max(v.at || 0, m.at || 0) }; });
    P.pages = Object.assign({}, R.pages || {}, P.pages || {}); P.pageSeen = Object.assign({}, R.pageSeen || {}, P.pageSeen || {});
    { const ids = new Set((P.snaps || []).map(x => x.id)); P.snaps = (P.snaps || []).concat((R.snaps || []).filter(x => !ids.has(x.id))); }
    P.mock = P.mock || {}; Object.entries(R.mock || {}).forEach(([k, v]) => { P.mock[k] = Math.max(P.mock[k] || 0, v); });
    const seen = new Set((P.log || []).map(l => l.t + l.k)); P.log = (P.log || []).concat((R.log || []).filter(l => !seen.has(l.t + l.k))).sort((a, b) => a.t - b.t).slice(-80);
    try { localStorage.setItem(STORE, JSON.stringify(P)); } catch (e) {}
  }
  // Firebase Realtime Database over plain REST (works on GitHub Pages; the claude.ai frame blocks it).
  function fbDoc(name) {
    const url = String(window.SYNC_URL).replace(/\/+$/, "") + "/" + encodeURIComponent(window.SYNC_ROOM || "inaaya") + "/" + name + ".json";
    const wrap = d => ({ exists: d != null, data: () => d });
    const get = async () => { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return wrap(await r.json()); };
    return {
      get,
      set: async v => { const r = await fetch(url, { method: "PUT", body: JSON.stringify(v) }); if (!r.ok) throw new Error(r.status); },
      onSnapshot(cb) {
        let t = null; const pull = () => { clearTimeout(t); t = setTimeout(() => get().then(cb, () => {}), 150); };
        try { const es = new EventSource(url); ["put", "patch"].forEach(ev => es.addEventListener(ev, pull)); } catch (e) {}
        pull(); setInterval(pull, 20000);
      },
    };
  }
  // Firebase keys cannot hold some characters, so progress travels as a JSON string.
  const unpackP = d => { if (!d) return d; if (typeof d.P === "string") { try { d = Object.assign({}, d, { P: JSON.parse(d.P) }); } catch (e) {} } return d; };
  (async () => {
    let db = null;
    if (window.SYNC_URL && !(window.claude && window.claude.use)) {
      SY.kind = "firebase"; SY.prog = fbDoc(PROF.progName(LCODE, ME.id)); SY.plan = fbDoc(PROF.planName(LCODE, ME.id)); db = true;
    } else {
      if (!window.claude || !window.claude.use) return;
      let u, uid;
      try { db = await window.claude.use("db"); u = await window.claude.use("user"); uid = u && await u.id(); } catch (e) { return; }
      if (!db || !uid) return;
      SY.kind = "claude"; SY.prog = db.doc("data/users/" + uid + "/" + PROF.progName(LCODE, ME.id)); SY.plan = db.doc("data/users/" + uid + "/" + PROF.planName(LCODE, ME.id));
    }
    SY.db = db;
    if (!isPapa()) {
      try { const s = await SY.prog.get(); if (s.exists) { mergeRemote((unpackP(s.data()) || {}).P); paintStars(); } SY.ok = true; } catch (e) { SY.ok = false; }
      pushSoon();
    }
    SY.plan.onSnapshot(s => { SY.planData = s.exists ? s.data() : null; refresh(); }, () => {});
    SY.prog.onSnapshot(s => { SY.remote = s.exists ? unpackP(s.data()) : null; refresh(); }, () => {});
    listenWhisper();
    if (SY.kind === "firebase") { SY.arch = fbDoc(archName()); SY.arch.onSnapshot(d => setArchived((d && d.exists && d.data() && d.data().list) || [], false), () => {}); }
  })();
  // Archived subjects: kept in Firebase per child (subjects doc), cached on the device so subject.js can pick the subject before the app starts.
  function archName() { return (ME.id === "inaaya" ? "" : "users/" + ME.id + "/") + "subjects"; }
  function setArchived(list, upload) {
    list = (Array.isArray(list) ? list : []).filter(x => x === "kn" || x === "hi");
    const was = JSON.stringify(window.ARCHIVED || []); window.ARCHIVED = list;
    try { localStorage.setItem("inaaya-archived", JSON.stringify(list)); } catch (e) {}
    if (upload && SY.arch) SY.arch.set({ list, at: Date.now() }).catch(() => toast("Could not save. Try again."));
    paintSubj();
    if (!isPapa() && list.includes(LCODE) && !list.includes(HI ? "kn" : "hi")) {
      try { localStorage.setItem("inaaya-subject", HI ? "kn" : "hi"); } catch (e) {}
      const u = new URL(location.href); u.searchParams.delete("subject"); location.replace(u.toString()); return;
    }
    if (was !== JSON.stringify(list) && isPapa() && app.querySelector("#papaMark") && !upload) routes.papa();
  }
  function paintSubj() {
    const a = window.ARCHIVED || [];
    document.querySelectorAll("[data-subj]").forEach(b => { b.hidden = !isPapa() && a.includes(b.dataset.subj); });
    const g = document.querySelector(".subj"); if (g) g.hidden = !isPapa() && a.length > 0;
  }
  function refresh() {
    const onPapa = isPapa() && (app.querySelector("#papaMark") || /s dashboard/.test(app.textContent.slice(0, 40)));
    if (onPapa) { if (!document.querySelector("select:focus, input:focus, textarea:focus")) routes.papa(); }
    else if (app.querySelector("#homeMark")) routes.home();
  }

  // Missions Papa assigns
  const ACTS = [
    ["qa", "❓ Questions & answers"], ["words", "🔤 Word games"], ["write", "✍️ Writing (trace)"], ["own", "🖊️ Writing on her own"],
    ["read", "🎤 Read aloud"], ["mock", "📝 Mock test"], ["poem", "🎵 Poem by heart"], ["kagunita", "🔤 Kagunita"],
  ].filter(a => (a[0] !== "poem" || HAS_POEM()) && (a[0] !== "kagunita" || HAS_KG));
  function missionKeys(m, src) {
    const L = LESSONS.find(x => x.id === m.lid) || LESSONS[0];
    const Q = bank([L.id]);
    if (m.act === "qa") return Q.filter(q => q.kind === "self").map(q => q.key);
    if (m.act === "words") return Q.filter(q => q.kind === "mcq" && !/^(next|gap)/.test(q.key)).map(q => q.key);
    if (m.act === "write" || m.act === "own") return writeItems(L).map(w => w.key);
    if (m.act === "read") return writeItems(L).map(w => w.readKey);
    if (m.act === "poem") return ["say:poem", "order:0", "order:1"];
    if (m.act === "kagunita") return KAGUNITA.consonants.flatMap(c => KAGUNITA.signs.map(s => "kg:" + c + s));
    return [];
  }
  function missionState(m, src) {
    src = src || P;
    if (m.act === "mock") { const v = (src.mock || {})[m.lid]; return { done: v != null ? 1 : 0, total: 1, label: v != null ? `${v} marks` : "not taken" }; }
    const k = missionKeys(m); const done = k.filter(x => (src.last || {})[x] === true).length;
    return { done, total: k.length, label: `${done}/${k.length}` };
  }
  function missionTitle(m) { const L = LESSONS.find(x => x.id === m.lid); const a = ACTS.find(x => x[0] === m.act); return `${a ? a[1] : m.act}${["poem", "kagunita"].includes(m.act) ? "" : " · Lesson " + (L ? L.num : "")}`; }
  function missionGo(m) {
    const L = LESSONS.find(x => x.id === m.lid) || LESSONS[0];
    if (m.act === "qa") return routes.lesson(L.id, "qa");
    if (m.act === "words") return startRound(bank([L.id]).filter(q => q.kind === "mcq" && !/^(next|gap)/.test(q.key)), "" + PA + "'s mission");
    if (m.act === "write") return routes.write(L.id, "trace");
    if (m.act === "own") return routes.write(L.id, "own");
    if (m.act === "read") return routes.write(L.id, "read");
    if (m.act === "mock") return routes.mock(L.id);
    if (m.act === "poem") return routes.poem("hide");
    if (m.act === "kagunita") return routes.kagunita("ಪ", "game");
  }
  function missionCard() {
    const items = (SY.planData && SY.planData.items) || [];
    if (!items.length) return "";
    return `<div class="card mission"><div class="lbl">📌 ${PA}'s mission${SY.planData.note ? ": " + esc(SY.planData.note) : ""}</div>${items.map((m, i) => { const s = missionState(m); const ok = s.done >= s.total && s.total; return `<button class="btn ${ok ? "ok" : "alt"}" style="width:100%;margin-top:8px;text-align:left" data-mission="${i}">${ok ? "✅" : "▶️"} ${esc(missionTitle(m))} <span style="float:right">${esc(s.label)}</span></button>`; }).join("")}</div>`;
  }
  app.addEventListener("click", e => { const b = e.target.closest("[data-mission]"); if (b) { const m = SY.planData.items[+b.dataset.mission]; window.scrollTo(0, 0); missionGo(m); } });

  function labelFor(key) {
    const q = bank().find(x => x.key === key); if (q) return q.kind === "self" ? q.q.q : q.kn;
    for (const L of LESSONS) { const w = writeItems(L).find(x => x.key === key || x.readKey === key); if (w) { const sl = key.startsWith("read:") && P.readSlips && P.readSlips[key]; return (key.startsWith("read:") ? "🎤 " : "✍️ ") + w.model + (sl && sl.w.length ? " · misread: " + sl.w.join(", ") : ""); } }
    if (key.startsWith("kg:")) return "🔤 " + key.slice(3);
    if (key.startsWith("order:")) return "🧩 Poem stanza " + (+key.slice(6) + 1) + " order";
    if (key === "say:poem") return "🎵 Said the poem from memory";
    return key;
  }
  const ago = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " days ago"; };

  routes.papa = function () {
    const R = SY.remote; const RP = (R && R.P) || null;
    if (!SY.db) {
      app.innerHTML = `<h1>👨‍👧 ${PA}'s dashboard</h1><div class="card">${window.claude ? "Connecting… (sign in to claude.ai on both devices with the same account)" : "Cloud sync is not switched on yet. Add the Firebase database link in config.js."}</div>`;
      return;
    }
    const live = R && Date.now() - R.at < 120000;
    const saved = P; let progressPart = "";
    if (RP) { P = Object.assign({ stars: 0, mistakes: {}, firstTry: {}, last: {}, days: {}, mock: {}, log: [] }, RP); try { progressPart = progressHTML(); } finally { P = saved; } }
    const todayStars = RP ? (RP.days || {})[today()] || 0 : 0;
    const items = (SY.planData && SY.planData.items) || [];
    const log = RP ? (RP.log || []).slice(-25).reverse() : [];
    app.innerHTML = `<i id="papaMark" hidden></i><h1>👨‍👧 ${PA}'s dashboard</h1><p class="sub">Live from ${esc(NAME)}'s tablet. Keep this open on your laptop.</p>
      ${kidsCard()}
      <div class="card"><b>${R ? (live ? "🟢 Studying now" : "⚪ Last active " + ago(R.at)) : "⚪ No activity yet"}</b>${R ? `<div class="key">Screen: ${esc(R.now || "")}</div>` : ""}
        ${RP && RP.pomo ? `<div class="key" style="font-size:1.05rem;margin-top:6px">${PH[RP.pomo.phase] || ""}${RP.pomo.end && RP.pomo.end > Date.now() ? " · " + mmss(RP.pomo.end - Date.now()) + " left" : ""} · 🍅 ${(RP.pomo.done || {})[today()] || 0} focus rounds today</div>` : ""}
        ${RP ? `<div class="key" style="margin-top:6px">⏱️ Time today: ${LESSONS.map(L => `Lesson ${L.num} ${Math.round(((RP.time || {})[today() + ":" + L.id] || 0) / 60)} min`).join(" · ")}</div>` : ""}
        <div class="row"><span class="chip">⭐ ${RP ? RP.stars : 0} stars</span><span class="chip">🎯 Today ${todayStars}</span><span class="chip">🩹 Mistakes to fix ${RP ? Object.keys(RP.mistakes || {}).length : 0}</span></div></div>
      ${whisperCard(live)}
      <div class="card"><div class="lbl">🐰 Ask Mochi</div><p class="key">Mochi looks at the page ${esc(NAME)} has open and explains one thing on it, or cheers her to practise it, out loud on her tablet. Mochi stays quiet during tests.</p><button class="btn" id="askMochi">💬 Ask Mochi to explain her screen</button></div>
      ${window.INBOX && SY.kind === "firebase" ? `<div class="card"><div class="lbl">📬 Teacher's inbox: ${esc(NAME)}'s messages to the teacher</div><p class="key">Your reply is rewritten as a sweet teacher line and spoken on her tablet. If no one replies in 3 minutes, the AI teacher answers simple study questions.</p><div id="inboxP" class="ibox"></div></div>` : ""}
      ${RP ? booksPapaHTML(RP) : ""}
      ${RP ? reportHTML(RP) : ""}
      <div class="card"><div class="lbl">🏁 Today's mission and finish treat</div>
        ${RP ? (() => { const s2 = P; P = Object.assign({ stars: 0, mistakes: {}, firstTry: {}, last: {}, days: {}, mock: {}, log: [] }, RP); const ms = missionSteps(); const d = ms.filter(m => m.x.s.st === "done").length; const nx = missionNext(ms); P = s2; return `<div style="font-size:1.1rem"><b>${d} of ${ms.length} steps done</b>${(RP.finished || {})[today()] ? " · 🏆 finished today" : nx ? ` · next: Lesson ${nx.L.num} ${esc(nx.x.name)}` : ""}</div>`; })() : ""}
        <div class="row"><input id="treatIn" maxlength="60" placeholder="Treat when she finishes, e.g. ice cream, park, 20 min cartoons" value="${esc(treatText())}" style="flex:1;min-width:200px;font-size:16px;padding:8px;border-radius:10px;border:1px solid var(--line)"><button class="btn small" id="treatSave">🎁 Save treat</button></div>
        <p class="key">She sees the treat on her mission bar and gets it on the finish screen.</p></div>
      <div class="card"><div class="lbl">🎯 Focus lesson (her home screen shows only this lesson's path)</div>
        <select id="mFocus"><option value="">Off: show everything</option>${LESSONS.map(L => `<option value="${L.id}" ${focusId() === L.id ? "selected" : ""}>Lesson ${L.num}</option>`).join("")}</select>
        ${(() => { const fL = LESSONS.find(x => x.id === focusId()); if (!fL || !RP) return ""; const s2 = P; P = Object.assign({ stars: 0, mistakes: {}, firstTry: {}, last: {}, days: {}, mock: {}, log: [] }, RP); const st = pathSteps(fL); P = s2; return `<div class="key" style="margin-top:8px">${st.map(x => `${x.s.st === "done" ? "✅" : x.s.st === "prog" ? "🟡" : "⚪"} ${esc(x.name)} ${esc(x.s.label)}`).join("<br>")}</div>`; })()}</div>
      <div class="card"><div class="lbl">📦 Subjects on her tablet</div>
        <label class="row" style="gap:8px"><input type="checkbox" data-arch="kn" ${(window.ARCHIVED || []).includes("kn") ? "checked" : ""}> Archive Kannada (ಕನ್ನಡ)</label>
        <label class="row" style="gap:8px"><input type="checkbox" data-arch="hi" ${(window.ARCHIVED || []).includes("hi") ? "checked" : ""}> Archive Hindi (हिंदी)</label>
        <p class="key">An archived subject is hidden on her tablet and the app opens straight into the other one. Her stars and progress stay saved. Untick to bring it back. This view can still switch to both.</p></div>
      <div class="card"><div class="lbl">📌 Set her mission (shows on her tablet's home screen)</div>
        ${items.length ? items.map((m, i) => { const s = missionState(m, RP || {}); return `<div class="pline"><div class="body">${s.done >= s.total && s.total ? "✅" : "⏳"} ${esc(missionTitle(m))} <b style="float:right">${esc(s.label)}</b></div><button class="btn alt small" data-delm="${i}">✕</button></div>`; }).join("") : `<p class="key">No mission yet.</p>`}
        <div class="row"><select id="mLes">${LESSONS.map(L => `<option value="${L.id}">Lesson ${L.num}</option>`).join("")}</select>
          <select id="mAct">${ACTS.map(a => `<option value="${a[0]}">${a[1]}</option>`).join("")}</select>
          <button class="btn small" id="mAdd">➕ Add</button>${items.length ? `<button class="btn alt small" id="mClr">Clear all</button>` : ""}</div>
        ${(() => { const n = RP ? (() => { const s2 = P; P = Object.assign({ stars: 0, mistakes: {}, firstTry: {}, last: {}, days: {}, mock: {}, log: [] }, RP); const r = nextUp().slice(0, 3); P = s2; return r; })() : []; return n.length ? `<p class="key">Suggested (not done yet): ${n.map(x => `Lesson ${x.L.num} ${esc(x.name)} (${x.s.done}/${x.s.total})`).join(" · ")}</p>` : ""; })()}</div>
      ${RP ? `<div class="card"><div class="lbl">📋 Each question: ⚪ not seen · 🟡 practised · ✍️ written · 🏆 mastered (answered and written)</div>${qStatusHTML(RP)}</div>` : ""}
      ${RP ? `<div class="card"><div class="lbl">💡 Insights from her answers</div><ul class="ins">${insights(RP).map(x => `<li>${esc(x)}</li>`).join("")}</ul><div class="lbl" style="margin-top:10px">Strong and weak areas</div>${LESSONS.map(L => lessonAreas(L, RP)).join("")}</div>` : ""}
      ${RP ? `<div class="card"><div class="lbl">🏅 Certificates</div>${certList(RP).map(c => `<div>${c.got ? (c.got.gold ? "🥇" : "✅") : "⚪"} ${c.icon} ${esc(c.title)} · ${c.got ? "earned " + esc(c.got.date) + (c.got.gold ? " (Gold, beat the clock)" : "") : Math.round(c.frac * 100) + "%"}</div>`).join("")}${RP.chal && RP.chal.end > Date.now() ? `<div class="key">⚡ Challenge running: ${mmss(RP.chal.end - Date.now())} left</div>` : ""}</div>` : ""}
      ${RP && HAS_KG ? `<div class="card"><div class="lbl">🔤 Kagunita writing (letters written right from memory · whole row)</div><div class="kgm">${kgMastery(RP).map(x => `<div><b class="kn-text">${x.c}</b> ${x.ok}/${x.total} ${x.row === true ? "✅ row" : x.row === false ? "🟡 row" : "⚪ row"}${x.weak.length ? `<div class="key">weak: <span class="kn-text">${x.weak.map(esc).join(" ")}</span></div>` : ""}</div>`).join("")}</div></div>` : ""}
      <div class="card"><div class="lbl">🕒 What she just did</div>${log.length ? `<ul class="key" style="list-style:none;padding:0">${log.map(l => `<li>${l.ok ? "✅" : "🟡"} <span class="kn-text" style="font-size:1rem">${esc(labelFor(l.k))}</span> · ${ago(l.t)}</li>`).join("")}</ul>` : `<p class="key">Nothing yet.</p>`}</div>
      ${progressPart}`;
    const savePlan = async (list, focus) => { try { await SY.plan.set(Object.assign({}, SY.planData || {}, { items: list, focus: focus === undefined ? focusId() : focus, pages: (SY.planData && SY.planData.pages) || {}, at: Date.now() })); } catch (e) { toast("Could not save. Try again."); } };
    wireWhisper();
    { const am = $("#askMochi"); if (am) am.addEventListener("click", async () => { am.disabled = true; try { await fbDoc(mochiAskName()).set({ at: Date.now() }); toast("🐰 Asked! Mochi will explain on her tablet."); } catch (e) { toast("Couldn't reach her tablet just now."); } setTimeout(() => { am.disabled = false; }, 8000); }); }
    { const ib = $("#inboxP"); if (ib) window.INBOX.mountParent(ib, ME.id === "inaaya" ? "" : "users/" + ME.id + "/", NAME, PA); }
    const tsv = $("#treatSave"); if (tsv) tsv.addEventListener("click", async () => { await setTreat($("#treatIn").value.trim()); toast("Treat saved 🎁"); });
    app.querySelectorAll("[data-arch]").forEach(cb => cb.addEventListener("change", () => {
      let a = (window.ARCHIVED || []).filter(x => x !== cb.dataset.arch); if (cb.checked) a.push(cb.dataset.arch);
      if (a.length > 1) { cb.checked = false; toast("Keep at least one subject open 🙂"); return; }
      setArchived(a, true); toast(cb.checked ? "Archived. Her tablet switches within a few seconds 📦" : "Back on her tablet ✅");
    }));
    const fs = $("#mFocus"); if (fs) fs.addEventListener("change", () => { savePlan(items, fs.value); toast(fs.value ? "Her tablet now shows only this lesson 🎯" : "Focus off"); });
    const add = $("#mAdd"); if (add) add.addEventListener("click", () => { savePlan(items.concat([{ lid: $("#mLes").value, act: $("#mAct").value }])); toast("Sent to her tablet 📌"); });
    const clr = $("#mClr"); if (clr) clr.addEventListener("click", () => savePlan([]));
    app.querySelectorAll("[data-delm]").forEach(b => b.addEventListener("click", () => savePlan(items.filter((_, i) => i !== +b.dataset.delm))));
    app.querySelectorAll("[data-ptick]").forEach(b => b.addEventListener("change", async () => {
      const pages = Object.assign({}, (SY.planData && SY.planData.pages) || {}); if (b.checked) pages[b.dataset.ptick] = Date.now(); else delete pages[b.dataset.ptick];
      try { const nd = Object.assign({}, SY.planData || {}, { pages, at: Date.now() }); await SY.plan.set(nd); SY.planData = nd; routes.papa(); toast(b.checked ? "Page ticked as covered 📗" : "Tick removed"); } catch (e) { toast("Could not save. Try again."); }
    }));
  };
  window.addEventListener("hashchange", () => { const m = /^#papa(?:\/([\w-]+))?$/.exec(location.hash); if (m && (m[1] || "inaaya") !== ME.id) return location.reload(); go(isPapa() ? "papa" : "home"); });
  setInterval(() => { if (isPapa() && app.querySelector("#papaMark") && !document.querySelector("select:focus")) routes.papa(); }, 30000);

  // ---------- bottom tab bar ----------
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-nav]"); if (!b) return; const a = b.dataset.nav; const f = focusId();
    if (a === "home") { homePanel = 0; go("home"); }
    else if (a === "play") { if (f) { const L = LESSONS.find(x => x.id === f); go("home"); startRound(bank([f]), `Lesson ${L.num}: quick game`); } else go("play"); }
    else if (a === "write") go("write", f || undefined);
    else if (a === "certs") { homePanel = 2; go("home"); }
    else if (a === "books") go("books");
    document.querySelectorAll("[data-nav]").forEach(x => x.classList.toggle("on", x === b));
  });

  // ---------- pen hover: hold the Mi Pen just above a Kannada word to see how to read it ----------
  // English help ON: the tip shows at once. English help OFF: the tip shows only after the pen stays on the same word
  // for 3 seconds (Papa can switch this off in For Papa). Works on answer options too.
  (() => {
    const tip = document.createElement("div"); tip.className = "pentip hidden"; document.body.appendChild(tip);
    let curW = "", tSay = null, tHide = null, tHold = null;
    const KN = HI ? /[\u0900-\u097F]/ : /[ಀ-೿]/;
    function wordAt(x, y) {
      let node, off;
      if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); if (!c) return ""; node = c.offsetNode; off = c.offset; }
      else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (!r) return ""; node = r.startContainer; off = r.startOffset; }
      if (!node || node.nodeType !== 3) return "";
      const el = node.parentElement; if (!el || el.closest("canvas, #ansLine, .tabbar, header")) return "";
      const t = node.textContent; let a = off, b = off;
      while (a > 0 && !/\s/.test(t[a - 1])) a--; while (b < t.length && !/\s/.test(t[b])) b++;
      const w = clean(t.slice(a, b)); return KN.test(w) ? w : "";
    }
    const hide = () => { tip.classList.add("hidden"); curW = ""; clearTimeout(tSay); clearTimeout(tHold); };
    const show = w => {
      const m = GLOSSARY[w];
      tip.innerHTML = `<b class="kn-text">${esc(w)}</b><span>${esc(translit(w))}</span>${m ? `<small>${esc(m)}</small>` : ""}`;
      tip.classList.remove("hidden");
      clearTimeout(tHide); tHide = setTimeout(hide, 2500);
    };
    document.addEventListener("pointermove", e => {
      if (e.pointerType !== "pen" || e.buttons) return;
      const hold = !P.help; if (hold && P.penHold === false) return;
      const w = wordAt(e.clientX, e.clientY);
      clearTimeout(tHide); tHide = setTimeout(hide, hold && tip.classList.contains("hidden") ? 6000 : 2500);
      if (!w) { if (curW) hide(); return; }
      tip.style.left = Math.min(window.innerWidth - 230, Math.max(8, e.clientX - 40)) + "px"; tip.style.top = Math.max(8, e.clientY - 92) + "px";
      if (w === curW) return;
      tip.classList.add("hidden"); clearTimeout(tSay); clearTimeout(tHold);
      curW = w;
      if (hold) { tHold = setTimeout(() => { if (curW === w) { show(w); speak(w, { rate: 0.75 }); } }, 3000); return; }
      show(w);
      tSay = setTimeout(() => { if (curW === w) speak(w, { rate: 0.75 }); }, 1200);
    }, { passive: true });
    document.addEventListener("pointerleave", hide);
    document.addEventListener("pointerdown", e => { if (e.pointerType === "pen") hide(); });
  })();

  // ---------- install as an app + subject switch ----------
  let installEv = null;
  const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEv = e; if (app.querySelector("#homeMark")) routes.home(); });
  window.addEventListener("appinstalled", () => { installEv = null; toast("Installed! Find the Study Club icon on the home screen 🎉"); });
  function installCard() {
    if (standalone() || isPapa()) return "";
    if (installEv) return `<button class="btn alt install" data-install>📲 Install as an app on this tablet</button>`;
    return "";
  }
  document.addEventListener("click", async e => {
    if (e.target.closest("[data-install]") && installEv) { installEv.prompt(); try { await installEv.userChoice; } catch (x) {} installEv = null; routes.home(); }
    const sp = e.target.closest("[data-soonpart]"); if (sp) soonPopup();
    const sb = e.target.closest("[data-subj]");
    if (sb && sb.dataset.subj !== window.SUBJECT) {
      try { localStorage.setItem("inaaya-subject", sb.dataset.subj); } catch (x) {}
      const u = new URL(location.href); u.searchParams.delete("subject"); location.replace(u.toString());
    }
  });
  function soonPopup() {
    popup(`<div class="done"><div class="big">📸</div><h1>Coming soon!</h1><p class="sub">${PA} will add these when the pages arrive:</p><ul class="key" style="text-align:left">${PENDING.map(x => `<li>${x.emoji} <span class="kn-text" style="font-size:1rem">${esc(x.hi)}</span><br>${esc(x.en)}</li>`).join("")}</ul><button class="btn" data-close>OK</button></div>`);
  }
  paintSubj(); window.addEventListener("hashchange", paintSubj);
  document.querySelectorAll("[data-subj]").forEach(b => { const on = b.dataset.subj === window.SUBJECT; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
  { const t = document.querySelector(".top .title"); if (t) t.textContent = `${NAME}'s ${LNAME} Club`; document.title = `${NAME}'s ${LNAME} Club`; }
  if ("serviceWorker" in navigator && location.protocol === "https:" && !(window.claude && window.claude.use)) { try { navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => r.update()).catch(() => {}); } catch (e) {} }

  // ---------- My Books: learn page by page from her real textbook and notebook ----------
  // Every page photo in SRC is a page of her book. A page's practice is every question whose source is that page,
  // so nothing new is invented: the page shows exactly what the app already took from that photo.
  // A page is covered when she passes its page quiz (80% or more), when she reads a page that has no questions and ticks it,
  // or when Papa ticks it on his dashboard. Pages she photographs in the app count too; the photo stays on the tablet.
  const BOOKS = [
    { id: "tb", name: "Textbook", local: HI ? "पाठ्यपुस्तक" : "ಪಠ್ಯಪುಸ್ತಕ", emoji: "📕", color: "#ffe1e8" },
    { id: "nb", name: "Notebook", local: HI ? "कॉपी" : "ನೋಟ್ ಪುಸ್ತಕ", emoji: "📒", color: "#fff0c9" },
    { id: "wb", name: "Workbook and worksheets", local: HI ? "कार्यपुस्तिका" : "ಅಭ್ಯಾಸ ಪುಸ್ತಕ", emoji: "📘", color: "#e3f0ff" },
  ];
  const bookOf = lb => /^Textbook/i.test(lb) ? "tb" : /worksheet|workbook/i.test(lb) ? "wb" : "nb";
  const BNAME = { tb: "Textbook", nb: "Notebook", wb: "Workbook" };
  const nums = label => { const m = String(label).match(/pages? ([\d ,]+(?:and \d+)?)/i); return m ? m[1].split(/,|and/).map(s => parseInt(s, 10)).filter(n => !isNaN(n)) : []; };
  function allPages(src) {
    const S = src || P;
    const fixed = Object.keys(SRC).filter(k => !/syllabus|portions/i.test(SRC[k].label)).map(k => {
      const lb = SRC[k].label; const bk = bookOf(lb); const tb = bk === "tb"; const n = tb ? nums(lb) : [];
      const short = tb ? (n.length > 1 ? `p. ${n[0]} to ${n[n.length - 1]}` : `p. ${n[0]}`) : lb.replace(/^Notebook photo/i, "Notebook").replace(/\(school\)/i, "").trim();
      return { key: k, book: bk, nums: n, label: lb, short, img: `assets/sources/${SRC[k].img}.${SRC[k].ext || "jpg"}` };
    });
    const taken = new Set(fixed.filter(p => p.book === "tb").flatMap(p => p.nums));
    const snaps = (S.snaps || []).filter(s => !(s.book === "tb" && s.num && taken.has(s.num))).map(s => ({
      key: s.id, book: s.book, nums: s.num ? [s.num] : [], snap: true, at: s.at,
      label: `${BNAME[s.book] || "Book"} page${s.num ? " " + s.num : " (photo)"}`,
      short: s.num ? (s.book === "tb" ? `p. ${s.num}` : `${BNAME[s.book] || "Page"} ${s.num}`) : "My photo",
    }));
    const ord = { tb: 0, nb: 1, wb: 2 };
    return fixed.concat(snaps).sort((a, b) => a.book === b.book ? (a.nums[0] || 999) - (b.nums[0] || 999) || (a.at || 0) - (b.at || 0) : ord[a.book] - ord[b.book]);
  }
  const pageWeight = pg => pg.book === "tb" && pg.nums.length ? pg.nums.length : 1;
  let BANK = null; const bankAll = () => BANK || (BANK = bank());
  function pageItems(key) { return bankAll().filter(q => q.kind !== "order" && (q.src || []).includes(key)); }
  // Covered = page quiz passed, ticked by her or Papa, or every item on the page already right from her earlier practice.
  function pageCov(key, src) {
    const S = src || P; const c = (S.pages || {})[key]; if (c) return c; const pp = (SY.planData && SY.planData.pages) || {}; if (pp[key]) return { how: "papa", at: pp[key] };
    const its = pageItems(key); const last = S.last || {};
    return its.length && its.every(q => last[q.key] === true) ? { how: "auto", score: its.length + "/" + its.length } : null;
  }
  function pageState(pg, src) {
    if (pageCov(pg.key, src)) return "done";
    const S = src || P; const its = pg.snap ? [] : pageItems(pg.key);
    return its.some(q => q.key in (S.last || {})) || (S.pageSeen || {})[pg.key] ? "prog" : "todo";
  }
  function bookSum(bid, src) {
    const ps = allPages(src).filter(p => p.book === bid);
    const total = ps.reduce((a, p) => a + pageWeight(p), 0);
    const done = ps.filter(p => pageCov(p.key, src)).reduce((a, p) => a + pageWeight(p), 0);
    return { ps, total, done };
  }
  const ICON = { done: "✅", prog: "🟡", todo: "⚪" };
  function booksCard(src) {
    const nx = upNext(); const bx = boxInfo();
    return `<div class="card"><div class="lbl">📚 My books: pages covered</div>${nx ? `<button class="btn" style="width:100%;margin-top:6px;text-align:left" data-go="page" data-arg="${nx.key}">▶️ Continue: ${esc(nx.label)}</button>` : ""}<div class="key" style="margin-top:6px">${bx.due ? "🎁 Your mystery box is ready to open!" : `🎁 ${bx.left} more page${bx.left > 1 ? "s" : ""} to the next mystery box`}${pageStreak() > 1 ? ` · 🔥 ${pageStreak()} days of pages in a row` : ""}</div>${BOOKS.filter(B => bookSum(B.id, src).total).map(B => { const s = bookSum(B.id, src); return `<button class="btn alt" style="width:100%;margin-top:8px;text-align:left" data-go="books">${B.emoji} ${B.name} <span style="float:right"><b>${s.done}</b> of ${s.total} pages</span><div class="progress" style="margin-top:6px"><i style="width:${s.total ? s.done / s.total * 100 : 0}%"></i></div></button>`; }).join("")}</div>`;
  }
  routes.books = function () {
    app.innerHTML = `<h1>📚 My books</h1><p class="sub">Open the page you are studying in class. Learn it, then pass the page quiz to cover it. ✅ covered · 🟡 started · ⚪ not yet</p>${stickerCard()}` +
      BOOKS.map(B => { const s = bookSum(B.id);
        return `<div class="card book" style="background:${B.color}"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:1.15rem">${B.emoji} ${B.name} <span class="kn-text" style="font-size:1rem">${B.local}</span></b><span class="chip" style="margin:0;background:#fff"><b>${s.done}</b> of ${s.total} pages covered</span></div>
          <div class="progress"><i style="width:${s.total ? s.done / s.total * 100 : 0}%"></i></div>
          <div class="pages">${s.ps.map(p => { const st = pageState(p); return `<button class="pg ${st}" data-go="page" data-arg="${p.key}">${p.snap ? `<span class="pgimg snapimg" data-snapimg="${p.key}">📸</span>` : `<img class="pgimg" loading="lazy" src="${p.img}" alt="">`}<span class="pgl">${ICON[st]} ${esc(p.short)}${(P.medals || {})[p.key] ? " " + MEDAL[P.medals[p.key].m] : ""}</span></button>`; }).join("")}
          <button class="pg add" data-snap="${B.id}"><span class="pgimg">📸</span><span class="pgl">➕ Add a page</span></button></div></div>`; }).join("") +
      `<input type="file" id="snapIn" accept="image/*" capture="environment" hidden>`;
    fillSnapImgs();
  };
  // Photos she takes in the app stay on this tablet (IndexedDB), like her voice recordings.
  const PIC = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open("inaaya-pages", 1); r.onupgradeneeded = () => r.result.createObjectStore("pic"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    return {
      put: (k, v) => open().then(db => new Promise(res => { const t = db.transaction("pic", "readwrite"); t.objectStore("pic").put(v, k); t.oncomplete = res; t.onerror = res; })).catch(() => {}),
      get: k => open().then(db => new Promise(res => { const r = db.transaction("pic").objectStore("pic").get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(null); })).catch(() => null),
    };
  })();
  function fillSnapImgs() {
    app.querySelectorAll("[data-snapimg]").forEach(el => PIC.get(el.dataset.snapimg).then(b => { if (b) el.outerHTML = `<img class="pgimg${el.classList.contains("big") ? " big" : ""}" src="${URL.createObjectURL(b)}" alt="">`; }));
  }
  function shrink(file) {
    return new Promise(res => {
      const img = new Image(); img.onload = () => {
        const s = Math.min(1, 1600 / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => res(b || file), "image/jpeg", 0.8); URL.revokeObjectURL(img.src);
      }; img.onerror = () => res(file); img.src = URL.createObjectURL(file);
    });
  }
  app.addEventListener("click", e => {
    const b = e.target.closest("[data-snap]"); if (!b) return;
    const bid = b.dataset.snap; const B = BOOKS.find(x => x.id === bid);
    popup(`<h2>📸 Add a ${B.name.toLowerCase()} page</h2><p class="key">Which page number is it? (Leave empty if it has no number.)</p><input id="snapNum" type="number" min="1" max="400" inputmode="numeric" style="font-size:1.4rem;width:8em;padding:6px;border-radius:12px;border:1px solid var(--line)">
      <div class="row"><button class="btn" id="snapGo">📷 Take the photo</button></div><p class="key">The photo stays on this tablet. Send it to ${PA} too, so the page's questions and games can be added.</p>`);
    $("#snapGo").addEventListener("click", () => {
      const num = parseInt($("#snapNum").value, 10) || 0;
      if (bid === "tb" && num) { const have = allPages().find(p => p.book === "tb" && !p.snap && p.nums.includes(num)); if (have) { $("#popup").classList.add("hidden"); toast("This page is already in your book 📕"); return go("page", have.key); } }
      const inp = $("#snapIn"); inp.value = "";
      inp.onchange = async () => {
        const f = inp.files && inp.files[0]; if (!f) return;
        const id = "snap-" + Date.now(); await PIC.put(id, await shrink(f));
        P.snaps = (P.snaps || []).concat([{ id, book: bid, num, at: Date.now() }]); save(); addStar(1);
        $("#popup").classList.add("hidden"); go("page", id);
      };
      inp.click();
    });
  });
  routes.page = function (key) {
    const pg = allPages().find(p => p.key === key); if (!pg) return go("books");
    P.pageSeen = P.pageSeen || {}; if (!P.pageSeen[key]) { P.pageSeen[key] = Date.now(); save(); }
    const B = BOOKS.find(x => x.id === pg.book); const its = pg.snap ? [] : pageItems(key); const cov = pageCov(key); const st = pageState(pg);
    const lessons = [...new Set(its.map(q => q.lesson))].map(id => LESSONS.find(L => L.id === id)).filter(Boolean);
    const groups = {}; its.forEach(q => { const g = q.kind === "self" ? "❓ Questions and answers" : (q.prompt || "").replace(/\s*\(.*\)$/, ""); (groups[g] = groups[g] || []).push(q); });
    const photo = pg.snap ? `<span class="pgimg big snapimg" data-snapimg="${key}">📸</span>` : `<img class="pgimg big" src="${pg.img}" alt="${esc(pg.label)}" data-src="${key}">`;
    app.innerHTML = `<h1>${B.emoji} ${esc(pg.label)}</h1><p class="sub">${cov ? `✅ Covered${cov.score ? " · page quiz " + esc(cov.score) : cov.how === "papa" ? " · ticked by " + PA + "" : ""}` : st === "prog" ? "🟡 Started. Pass the page quiz to cover it." : "⚪ Not covered yet"}</p>
      <div class="card" style="padding:8px">${photo}<p class="key" style="margin:6px 4px 0">${pg.snap ? "Your photo of this page." : "Tap the photo to zoom."}</p></div>
      ${its.length ? `<div class="card"><div class="lbl">On this page: ${its.length} things to learn${lessons.length ? " · " + lessons.map(L => "Lesson " + L.num).join(", ") : ""}</div>
          ${Object.entries(groups).map(([g, qs]) => `<details style="border-bottom:1px solid var(--line);padding:6px 0"><summary>${esc(g)} (${qs.length})</summary><ul style="list-style:none;padding-left:4px;margin:6px 0">${qs.map(q => `<li>${P.last[q.key] === true ? "✅" : P.last[q.key] === false ? "🟡" : "⚪"} <span class="kn-text" style="font-size:1.05rem">${esc(itemName(q))}</span></li>`).join("")}</ul></details>`).join("")}
          <div class="key">🎯 You know ${its.filter(x => P.last[x.key] === true).length} of ${its.length}. Get every one right in the page quiz to cover this page.</div>
          <div class="row"><button class="btn alt" data-go="pagelearn" data-arg="${key}">📖 1. Learn this page</button><button class="btn" id="pgQuiz">⏱️ 2. Page race ${(P.medals || {})[key] ? MEDAL[P.medals[key].m] + " best " + mmss(P.medals[key].best * 1000) : "· win 🥇"}</button></div>
          ${lessons.some(L => L.poem) && (pg.label.match(/poem/i)) ? `<div class="row"><button class="btn alt small" data-go="poem">🎵 Poem trainer</button></div>` : ""}</div>`
        : `<div class="card">${pg.snap ? "📸 " + PA + " will add the questions for this page when he sends the photo. For now: read the page aloud, then tick it when you have covered it." : "This page has no exercises in the app. Read it with the photo above, then tick it when you have covered it."}
          ${recBox("read:page:" + key, "", "Page")}</div>`}
      ${relatedHTML(pg)}
      <div class="row">${cov && cov.how !== "auto" ? `<button class="btn alt small" id="pgUndo">↩️ Not covered yet</button>` : its.length ? "" : `<button class="btn ok" id="pgDone">✅ I covered this page</button>`}<button class="btn alt" data-go="books">📚 Back to my books</button></div>`;
    fillSnapImgs();
    app.querySelectorAll(".recbox [data-recbtn]").forEach(b => { b.textContent = "🎤 Read the page aloud"; });
    const q = $("#pgQuiz"); if (q) q.addEventListener("click", () => startRound(its, pg.label + ": page race", false, {
      timed: true,
      onFinish(got, n, sec, gold) {
        const md = got === n && n ? medalFor(sec, gold) : ""; let medalMsg = "";
        if (md) { P.medals = P.medals || {}; const old = P.medals[key]; const best = !old || sec < old.best; const up = !old || MRANK[md] > MRANK[old.m];
          P.medals[key] = { m: up ? md : old.m, best: best ? sec : old.best, at: Date.now() }; if (up) addStar(md === "gold" ? 5 : md === "silver" ? 3 : 1);
          medalMsg = `${MEDAL[md]} ${md.toUpperCase()}! ${mmss(sec * 1000)}${best && old ? " · new best time!" : ""}${md !== "gold" ? ` · Beat ${mmss(gold * 1000)} for 🥇` : ""} `; }
        else if (got < n) medalMsg = "Get them all right to win a medal. ";
        const known = its.filter(x => P.last[x.key] === true).length;
        if (known === its.length) { const res = (() => { const first = !(P.pages || {})[key]; P.pages = P.pages || {}; P.pages[key] = { at: Date.now(), how: "quiz", score: known + "/" + its.length }; if (first) markPageDay(); save(); if (first) addStar(5); return first ? `📗 Page covered! +5 ⭐ ${B.name}: ${bookSum(pg.book).done} of ${bookSum(pg.book).total} pages.` : "📗 This page is still covered. Well done!"; })(); return medalMsg + res; }
        return medalMsg + `You know ${known} of ${its.length} things on this page. Get every one right to cover it. Play again: the ones you missed come first!`;
      }, back: ["page", key], afterFinish: () => { if (pageCov(key)) autoNext(key); },
    }));
    const d = $("#pgDone"); if (d) d.addEventListener("click", ev => { P.pages = P.pages || {}; P.pages[key] = { at: Date.now(), how: "self" }; markPageDay(); save(); addStar(2); burst(ev.clientX, ev.clientY); toast("📗 Page covered!"); routes.page(key); });
    const u = $("#pgUndo"); if (u) u.addEventListener("click", () => { if (P.pages) delete P.pages[key]; save(); routes.page(key); });
  };
  // Learn: go through each thing on the page, see the answer, hear it.
  routes.pagelearn = function (key, i = 0) {
    const pg = allPages().find(p => p.key === key); const its = pageItems(key); if (!pg || !its.length) return go("page", key);
    i = Math.max(0, Math.min(its.length - 1, i)); const q = its[i];
    const front = q.kind === "self" ? `<span class="qtype">${esc(q.q.type)}</span>${K(q.q.q, q.q.qEn)}` : `<div class="prompt">${esc(q.prompt)}</div>${K(q.kn, q.en, { plain: true })}`;
    const back = q.kind === "self" ? `${K(q.q.a, q.q.aEn)}${recBox("read:qa:" + q.q.id, q.q.a)}` : `${K(q.ans, q.ansEn, { plain: true })}`;
    app.innerHTML = `<div class="qhead"><span>📖 ${esc(pg.label)}</span><span>${i + 1} / ${its.length}</span></div><div class="progress"><i style="width:${(i + 1) / its.length * 100}%"></i></div>
      <div class="card">${front}<div class="row"><button class="btn" id="lShow">👀 Show answer</button></div><div id="lAns" class="answer hidden">${back}<div>${srcChips(q.src)}</div></div></div>
      <div class="row" style="justify-content:space-between"><button class="btn alt" id="lPrev" ${i ? "" : "disabled"}>◀ Back</button>${i < its.length - 1 ? `<button class="btn" id="lNext">Next ▶</button>` : `<button class="btn ok" id="lEnd">🎮 Now the page quiz</button>`}</div>
      <div class="row"><button class="btn alt small" data-go="page" data-arg="${key}">📄 Back to the page</button></div>`;
    $("#lShow").addEventListener("click", ev => { $("#lAns").classList.remove("hidden"); ev.target.classList.add("hidden"); });
    $("#lPrev").addEventListener("click", () => routes.pagelearn(key, i - 1));
    const n = $("#lNext"); if (n) n.addEventListener("click", () => { window.scrollTo(0, 0); routes.pagelearn(key, i + 1); });
    const e = $("#lEnd"); if (e) e.addEventListener("click", () => { routes.page(key); const b = $("#pgQuiz"); if (b) b.click(); });
  };
  // Papa: pages covered per book, with a tick for pages they covered in class.
  function booksPapaHTML(RP) {
    loadOtherSum();
    const sums = BOOKS.map(B => { const s = bookSum(B.id, RP || {}); return `<tr><td>${B.emoji} ${B.name}</td><td><b>${s.done}</b> of ${s.total}</td></tr>`; }).join("");
    const o = SY.otherSum; const oName = HI ? "Kannada" : "Hindi";
    const other = o && o.length ? o.map(x => `<tr><td>${x.emoji} ${esc(x.name)}</td><td><b>${x.done}</b> of ${x.total}</td></tr>`).join("") : `<tr><td colspan="2" class="key">No ${oName} pages yet</td></tr>`;
    return `<div class="card"><div class="lbl">📚 Pages finished, by book</div><div class="bsum"><table><tr><th colspan="2">${LNAME}</th></tr>${sums}</table><table id="otherSum"><tr><th colspan="2">${oName}</th></tr>${other}</table></div>
      <p class="key">A page is finished when every question from that page is right (from the page quiz or her earlier practice), or when she or you tick it. Tick below for pages covered in class.</p>${BOOKS.filter(B => bookSum(B.id, RP || {}).total).map(B => { const s = bookSum(B.id, RP || {});
      return `<div style="margin-top:8px"><b>${B.emoji} ${B.name}: ${s.done} of ${s.total} pages</b><div class="progress"><i style="width:${s.total ? s.done / s.total * 100 : 0}%"></i></div>
        <div class="papapages">${s.ps.map(p => { const c = pageCov(p.key, RP || {}); const st = pageState(p, RP || {}); return `<label class="chip" style="margin:4px 4px 0 0"><input type="checkbox" data-ptick="${p.key}" ${c ? "checked" : ""} ${c && c.how !== "papa" ? "disabled" : ""}> ${ICON[st]} ${esc(p.short)}${c && c.score ? " · " + esc(c.score) : ""}${c && c.how === "self" ? " · she ticked" : ""}${c && c.how === "auto" ? " · from her practice" : ""}${((RP || {}).medals || {})[p.key] ? " · " + MEDAL[RP.medals[p.key].m] + " " + mmss(RP.medals[p.key].best * 1000) : ""}</label>`; }).join("")}</div></div>`; }).join("")}</div>`;
  }


  // ---------- positive rabbit hole: one page leads to the next ----------
  // Up next (with a short autoplay countdown), pages from the same lesson in her other books, a sticker for every page,
  // a mystery box every 3 pages and a daily page streak. All practice still comes only from her school pages.
  function lessonsOn(key) { return [...new Set(pageItems(key).map(q => q.lesson))]; }
  function related(pg) { const ls = lessonsOn(pg.key); if (!ls.length) return []; return allPages().filter(p => p.key !== pg.key && !p.snap && lessonsOn(p.key).some(l => ls.includes(l))); }
  function upNext(fromKey) {
    const ps = allPages(); const open = p => !pageCov(p.key) && (p.snap || pageItems(p.key).length);
    if (fromKey) {
      const pg = ps.find(p => p.key === fromKey);
      const rel = pg ? related(pg).filter(open) : []; if (rel.length) return rel[0];
      const i = ps.findIndex(p => p.key === fromKey); const after = ps.slice(i + 1).concat(ps.slice(0, i)).find(open); if (after) return after;
    }
    const started = ps.filter(p => open(p) && pageState(p) === "prog"); return started[0] || ps.find(open) || null;
  }
  function relatedHTML(pg) {
    const r = related(pg).slice(0, 6); if (!r.length) return "";
    return `<div class="card"><div class="lbl">🔗 The same lesson is also on these pages</div><div class="pages">${r.map(p => { const st = pageState(p); return `<button class="pg ${st}" data-go="page" data-arg="${p.key}"><img class="pgimg" loading="lazy" src="${p.img}" alt=""><span class="pgl">${ICON[st]} ${esc(p.short)}</span></button>`; }).join("")}</div></div>`;
  }
  let autoT = null;
  function autoNext(key) {
    const nx = upNext(key); const host = app.querySelector(".done"); if (!nx || !host) return;
    const n = nx.snap ? 0 : pageItems(nx.key).length; let left = 8;
    host.insertAdjacentHTML("beforeend", `<div class="card upnext"><div class="lbl">▶️ Up next</div><b>${esc(nx.label)}</b><div class="key">${n ? n + " things to learn" : "Read it and tick it"}${lessonsOn(key).some(l => lessonsOn(nx.key).includes(l)) ? " · same lesson" : ""}</div><div class="row" style="justify-content:center"><button class="btn" id="unGo">Go now (<span id="unT">${left}</span>)</button><button class="btn alt small" id="unStop">Stay here</button></div></div>`);
    clearInterval(autoT);
    const stop = () => clearInterval(autoT);
    autoT = setInterval(() => { const t = $("#unT"); if (!t) return stop(); left--; t.textContent = left; if (left <= 0) { stop(); go("page", nx.key); } }, 1000);
    $("#unGo").addEventListener("click", () => { stop(); go("page", nx.key); });
    $("#unStop").addEventListener("click", ev => { stop(); ev.target.closest(".upnext").remove(); });
  }
  const STK = ["🐯", "🦋", "🐬", "🌻", "🍉", "🚀", "🐼", "🦜", "🍩", "🐢", "🌈", "🎈", "🦊", "🐙", "🍓", "⚽", "🐝", "🌟", "🐳", "🍭"];
  const RARE = ["🦄", "🐉", "👑", "💎", "🏰", "🧚", "🪐", "🦚"];
  const hashK = k => [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  function coveredPages() { return allPages().filter(p => pageCov(p.key)); }
  function boxInfo() { const n = coveredPages().length; const opened = P.boxes || 0; return { due: Math.floor(n / 3) > opened, left: 3 - (n % 3) || 3, opened }; }
  function markPageDay() { P.pageDays = P.pageDays || {}; P.pageDays[today()] = (P.pageDays[today()] || 0) + 1; }
  function pageStreak() { let n = 0; const d = new Date(); const pd = P.pageDays || {}; if (!pd[dkey(d)]) d.setDate(d.getDate() - 1); for (;;) { if (pd[dkey(d)]) { n++; d.setDate(d.getDate() - 1); } else break; } return n; }
  function stickerCard() {
    const cp = coveredPages(); const bx = boxInfo(); const rare = (P.rare || []);
    const md = Object.values(P.medals || {}); const mc = m => md.filter(x => x.m === m).length;
    return `<div class="card stickers"><div class="lbl">🏅 Page race medals: 🥇 ${mc("gold")} · 🥈 ${mc("silver")} · 🥉 ${mc("bronze")}</div><div class="lbl" style="margin-top:8px">🌟 My sticker book: one sticker for every page</div>
      <div class="stk">${cp.map(p => `<span title="${esc(p.label)}">${STK[hashK(p.key) % STK.length]}</span>`).join("")}${rare.map(r => `<span class="rare">${r}</span>`).join("")}${cp.length ? "" : `<span class="key">Cover your first page to get a sticker!</span>`}</div>
      ${bx.due ? `<button class="btn ok" id="boxOpen" style="width:100%">🎁 Open your mystery box!</button>` : `<div class="key">🎁 ${bx.left} more page${bx.left > 1 ? "s" : ""} to the next mystery box${pageStreak() > 1 ? ` · 🔥 ${pageStreak()} days of pages in a row` : ""}</div><div class="progress"><i style="width:${(3 - bx.left) / 3 * 100}%"></i></div>`}</div>`;
  }
  app.addEventListener("click", e => {
    if (!e.target.closest("#boxOpen")) return;
    const r = RARE[(P.boxes || 0) % RARE.length]; P.boxes = (P.boxes || 0) + 1; P.rare = (P.rare || []).concat([r]); save(); addStar(10); burst(e.clientX, e.clientY);
    const nx = upNext();
    popup(`<div class="done"><div class="big" style="font-size:5rem">${r}</div><h1>A rare sticker!</h1><p class="sub">+10 ⭐ Only 3 pages lead to the next box.</p>${nx ? `<button class="btn" data-close data-go="page" data-arg="${nx.key}">▶️ Next page: ${esc(nx.label)}</button>` : `<button class="btn" data-close>Yay!</button>`}</div>`);
    if (cur === "books") routes.books();
  });
  document.addEventListener("click", e => { const b = e.target.closest("#popup [data-go]"); if (b) { $("#popup").classList.add("hidden"); go(b.dataset.go, b.dataset.arg); } });
  function loadOtherSum() {
    if (SY.kind !== "firebase" || (SY.otherAt && Date.now() - SY.otherAt < 20000)) return; SY.otherAt = Date.now();
    fbDoc(PROF.progName(HI ? "kn" : "hi", ME.id)).get().then(g => {
      const d = unpackP(g.data()); SY.otherSum = d && d.P && d.P.bookSum || null;
      const t = $("#otherSum"); if (t && SY.otherSum) t.innerHTML = `<tr><th colspan="2">${HI ? "Kannada" : "Hindi"}</th></tr>` + SY.otherSum.map(x => `<tr><td>${x.emoji} ${esc(x.name)}</td><td><b>${x.done}</b> of ${x.total}</td></tr>`).join("");
    }, () => {});
  }


  // ---------- page race medals ----------
  // Gold time: 8 seconds for a pick-the-answer question, 25 for a question she says or writes. Silver up to 1.5 times, bronze any time.
  // A medal needs every answer right in that race.
  const MEDAL = { gold: "🥇", silver: "🥈", bronze: "🥉" }; const MRANK = { bronze: 1, silver: 2, gold: 3 };
  function goldTime(qs) { return Math.max(30, qs.reduce((a, q) => a + (q.kind === "self" ? 25 : 8), 0)); }
  function medalFor(sec, gold) { return sec <= gold ? "gold" : sec <= gold * 1.5 ? "silver" : "bronze"; }

  // ---------- friends board ----------
  // Each player's device sends a tiny summary (stars, pages, medals, days studied) to board/<id>/<subject>.
  // Nothing else about a child is shared.
  function boardSum() {
    const md = Object.values(P.medals || {}); const recent = {}; const d = new Date();
    for (let i = 0; i < 8; i++) { const k = dkey(d); if ((P.days || {})[k]) recent[k] = P.days[k]; d.setDate(d.getDate() - 1); }
    let pages = 0; try { pages = coveredPages().length; } catch (e) {}
    return { stars: P.stars || 0, recent, pages, gold: md.filter(x => x.m === "gold").length, medals: md.length, streak: streak(), at: Date.now() };
  }
  function weekOf(recent) { let n = 0; const d = new Date(); for (let i = 0; i < 7; i++) { n += (recent || {})[dkey(d)] || 0; d.setDate(d.getDate() - 1); } return n; }
  function friendRows(list, board) {
    board = Object.assign({}, board || {}); board[ME.id] = Object.assign({}, board[ME.id] || {}, { [LCODE]: boardSum() });
    return PROF.sorted(list).map(p => {
      const subs = Object.values(board[p.id] || {}).filter(Boolean);
      const sum = f => subs.reduce((a, x) => a + (x[f] || 0), 0);
      return { p, me: p.id === ME.id, stars: sum("stars"), week: subs.reduce((a, x) => a + weekOf(x.recent), 0), today: subs.reduce((a, x) => a + ((x.recent || {})[today()] || 0), 0),
        pages: sum("pages"), gold: sum("gold"), medals: sum("medals"), streak: Math.max(0, ...subs.map(x => x.streak || 0)), at: Math.max(0, ...subs.map(x => x.at || 0)) };
    }).sort((a, b) => b.week - a.week || b.stars - a.stars);
  }
  routes.friends = function () {
    app.innerHTML = `<h1>👫 My friends</h1><p class="sub">Everyone's stars and pages. Studying together is more fun!</p><div id="fboard"><div class="card">Loading…</div></div>
      <div class="row"><button class="btn alt" id="swUser">🔁 Switch player</button><button class="btn alt" id="addF">➕ A new friend wants to join</button></div>
      <p class="key">Only your name, your animal and your stars are shared. Your PIN keeps your profile yours.</p>`;
    $("#swUser").addEventListener("click", () => { push().finally(PROF.switchUser); });
    $("#addF").addEventListener("click", () => { push().finally(PROF.switchUser); });
    const paint = (list, board, off) => {
      const el = $("#fboard"); if (!el) return;
      const rows = friendRows(list, board); const top = rows[0] && rows[0].week > 0 ? rows[0].p.id : null;
      el.innerHTML = `${off ? `<div class="note">Offline: showing what this tablet knows.</div>` : ""}<div class="lbl" style="margin:4px 0 8px">⭐ Stars this week (last 7 days)</div>` + rows.map((x, i) => `<div class="card friend ${x.me ? "me" : ""}">
        <div class="fav">${esc(x.p.avatar || "🙂")}</div>
        <div class="fbody"><b>${x.p.id === top ? "👑 " : ""}${esc(x.p.name)}${x.me ? " (you)" : ""}</b>
          <div class="key">⭐ ${x.week} this week · ${x.stars} total${x.today ? ` · 🎯 ${x.today} today` : ""}</div>
          <div class="key">📗 ${x.pages} page${x.pages === 1 ? "" : "s"} done · 🥇 ${x.gold} gold${x.streak > 1 ? ` · 🔥 ${x.streak} days in a row` : ""}</div>
          <div class="progress"><i style="width:${Math.min(100, rows[0] && rows[0].week ? x.week / rows[0].week * 100 : 0)}%"></i></div>
          <div class="key">${x.at ? (Date.now() - x.at < 120000 ? "🟢 studying now" : "last studied " + ago(x.at)) : "not started yet"}</div></div>
        <div class="frank">${i + 1}</div></div>`).join("");
    };
    paint(PROF.readList(), null, false);
    Promise.all([PROF.refreshList(), PROF.getJSON("board")]).then(([l, b]) => { if (cur === "friends") paint(l, b, false); }, () => { if (cur === "friends") paint(PROF.readList(), null, true); });
  };
  // Mochi on/off, on top of every screen. Off: one tap. On again: PIN 1234, so a grown-up decides.
  { const b = document.createElement("button"); b.id = "mochiBtn"; b.className = "me-btn mochi-btn"; $("#starCount").before(b);
    b.addEventListener("click", () => {
      if (mochiOn()) {
        popup(`<div class="mochi-menu"><div class="big">🐰</div><h2>Mochi</h2><button class="btn" data-mm="ask">💬 Explain this page</button><button class="btn alt" data-mm="off">💤 Turn Mochi off</button></div>`);
        $("#popup .mochi-menu").addEventListener("click", e => { const x = e.target.closest("[data-mm]"); if (!x) return; $("#popup").classList.add("hidden");
          if (x.dataset.mm === "off") { setMochi(false); toast("🐰 Mochi is resting. " + PA + " can turn Mochi on again."); }
          else coachNow().then(r => { if (r === "test") toast("🐰 Mochi stays quiet during tests."); else if (r === "fail" || r === "empty") toast("🐰 Mochi couldn't look just now. Try again."); }); });
        return;
      }
      pinPad("Turn Mochi on", "1234", () => { setMochi(true); toast("🐰 Mochi is back!"); });
    });
  }
  { const mb = document.createElement("button"); mb.className = "me-btn"; mb.id = "meBtn"; mb.title = NAME + ": friends and switch player"; mb.textContent = ME.avatar || "🙂"; $("#starCount").before(mb); mb.addEventListener("click", () => go("friends")); }

  // Papa: choose which child the dashboard shows, reset a forgotten PIN, or remove a profile.
  function kidsCard() {
    const l = PROF.readList(); if (!SY.kidsAt || Date.now() - SY.kidsAt > 60000) { SY.kidsAt = Date.now(); PROF.refreshList().then(() => { if (cur === "papa") routes.papa(); }, () => {}); }
    return `<div class="card"><div class="lbl">👧 Child (everyone who uses the app)</div><div class="row">
      <select id="kidSel">${PROF.sorted(l).map(p => `<option value="${esc(p.id)}" ${p.id === ME.id ? "selected" : ""}>${esc(p.avatar || "")} ${esc(p.name)}</option>`).join("")}</select>
      <button class="btn alt small" id="kidPin">🔑 Reset ${esc(NAME)}'s PIN</button>${ME.id !== "inaaya" ? `<button class="btn alt small" id="kidDel">🗑️ Remove ${esc(NAME)}</button>` : ""}</div>
      <div class="row"><label class="key" for="kidPa">${esc(NAME)} calls you</label><input id="kidPa" maxlength="12" value="${esc(PA)}" style="width:120px;font-size:16px;padding:6px;border-radius:10px;border:1px solid var(--line)"><button class="btn alt small" id="kidPaSave">Save</button></div>
      <p class="key">After a reset, ${esc(NAME)} makes a new PIN the next time they pick their picture.</p></div>`;
  }
  app.addEventListener("change", e => { if (e.target.id === "kidSel") location.hash = e.target.value === "inaaya" ? "papa" : "papa/" + e.target.value; });
  app.addEventListener("click", async e => {
    if (e.target.closest("#kidPaSave")) { const v = ($("#kidPa").value || "").trim().replace(/[^\p{L} ]/gu, "").slice(0, 12); const p = PROF.readList()[ME.id]; if (!v || !p) return; await PROF.saveProfile(ME.id, Object.assign({}, p, { parent: v, pending: undefined })); toast(`Saved. The app now says "${v}" for ${NAME}. Reopen the app on the tablet.`); }
    if (e.target.closest("#kidPin")) { const p = PROF.readList()[ME.id]; if (!p) return; await PROF.saveProfile(ME.id, Object.assign({}, p, { pin: null, pending: undefined })); toast("PIN cleared. They will make a new one 🔑"); }
    const del = e.target.closest("#kidDel");
    if (del) {
      if (!del.dataset.sure) { del.dataset.sure = "1"; del.textContent = "Tap again to remove for good"; return; }
      try { await Promise.all([PROF.putJSON("profiles/" + ME.id, null), PROF.putJSON("board/" + ME.id, null), PROF.putJSON("users/" + ME.id, null)]); const l = PROF.readList(); delete l[ME.id]; localStorage.setItem("k3d-profiles", JSON.stringify(l)); location.hash = "papa"; }
      catch (x) { toast("Could not remove. Try again."); }
    }
  });

  // ---------- secret whisper: Papa types what he notices, the teacher says it on the tablet ----------
  // Papa's dashboard writes {id, text, at} to "whisper"; the tablet shows a teacher card and speaks it,
  // then writes back {id, how, ok} to "whisper-ack" so Papa knows it was heard. Nothing on the tablet mentions Papa.
  const WNAME = (ME.id === "inaaya" ? "" : "users/" + ME.id + "/") + "whisper";
  const W = { sent: null, ack: null, on: false };
  // English for any text: saved file, Google's online voice, the tablet's own voice, then word by word from saved word files.
  function teacherSay(text, done, lang) {
    stopSpeak(); let fin = false; const end = how => { if (fin) return; fin = true; done && done(how); };
    // Malayalam (#mallu): the AI voice, then Google's online voice. English saved words can't say it.
    if (lang === "ml") return aiVoice(text, "ml", () => end("ai"), () => navigator.onLine ? playOnline("ml", "0.9", chunks(text), () => end("online"), () => end("none")) : end("none"), { force: true });
    // Word by word, but smooth: every word file is loaded first, its silent edges cut off, and the words joined
    // into one clip with short gaps (longer after a comma or full stop), so it sounds like one sentence.
    const words = async () => {
      const toks = String(text).split(/\s+/).map(t => ({ w: t.toLowerCase().replace(/[‘’]/g, "'").replace(/[.,!?;:"“”()]/g, ""), stop: /[.,!?;:]["”)]*$/.test(t) }))
        .filter(t => t.w && SAVED.en && SAVED.en.has(CK.audioKey(t.w)));
      if (!toks.length) return end("none");
      const oneByOne = () => { let j = 0; const step = () => { if (j >= toks.length) return end("words"); playSaved("en", toks[j++].w, 1, () => setTimeout(step, 40), step); }; step(); };
      try {
        const ctx = teacherSay.ctx || (teacherSay.ctx = new (window.AudioContext || window.webkitAudioContext)());
        if (ctx.state === "suspended") { try { await ctx.resume(); } catch (e) {} }
        const bufs = await Promise.all(toks.map(t => fetch(`audio/en/${CK.audioKey(t.w)}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(() => null)));
        if (fin) return;
        const sr = ctx.sampleRate, pad = Math.round(sr * 0.02), fade = Math.round(sr * 0.008), parts = [];
        bufs.forEach((b, i) => {
          if (!b) return; const d = b.getChannelData(0); let a = 0, z = d.length - 1;
          while (a < z && Math.abs(d[a]) < 0.02) a++; while (z > a && Math.abs(d[z]) < 0.02) z--;
          a = Math.max(0, a - pad); z = Math.min(d.length - 1, z + pad);
          const seg = d.slice(a, z + 1); for (let k = 0; k < fade && k < seg.length; k++) { seg[k] *= k / fade; seg[seg.length - 1 - k] *= k / fade; }
          parts.push(seg, new Float32Array(Math.round(sr * (toks[i].stop ? 0.25 : 0.03))));
        });
        if (!parts.length || ctx.state !== "running") return oneByOne();
        const len = parts.reduce((n, x) => n + x.length, 0), out = ctx.createBuffer(1, len, sr), od = out.getChannelData(0); let o = 0;
        parts.forEach(x => { od.set(x, o); o += x.length; });
        const src = ctx.createBufferSource(); src.buffer = out; src.playbackRate.value = 1.12; src.connect(ctx.destination); teacherSay.src = src;
        src.onended = () => { teacherSay.src = null; end("words"); }; src.start();
      } catch (e) { oneByOne(); }
    };
    const device = () => {
      if (!("speechSynthesis" in window)) return words();
      let started = false; const u = new SpeechSynthesisUtterance(text); u.lang = "en-IN"; u.rate = 0.9; u.pitch = 1.1;
      const vs = speechSynthesis.getVoices(); const v = vs.find(x => /^en[-_]IN/i.test(x.lang)) || vs.find(x => /^en/i.test(x.lang)); if (v) u.voice = v;
      u.onstart = () => { started = true; }; u.onend = () => started ? end("device") : words(); u.onerror = () => { if (!started) words(); else end("device"); };
      setTimeout(() => { if (!started && !fin) { try { speechSynthesis.cancel(); } catch (e) {} words(); } }, 2500);
      setTimeout(() => speechSynthesis.speak(u), 60);
    };
    const online = () => navigator.onLine ? playOnline("en-IN", "0.9", chunks(text), () => end("online"), device) : device();
    const ai = () => aiVoice(text, "en", () => end("ai"), online, { force: true });
    if (!playSaved("en", text, 1, () => end("saved"), ai)) ai();
  }
  function chime() { try { const a = new (window.AudioContext || window.webkitAudioContext)(); [[659, 0], [880, 0.22]].forEach(([f, d]) => { const o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0.0001, a.currentTime + d); g.gain.exponentialRampToValueAtTime(0.22, a.currentTime + d + 0.03); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + d + 0.6); o.start(a.currentTime + d); o.stop(a.currentTime + d + 0.6); }); } catch (e) {} }
  // A #mallu note from an older Papa page still has its tag: make it a sweet Malayalam line here on the tablet.
  async function showWhisper(w) {
    if (/#mallu/i.test(w.text || "")) {
      const t = String(w.text).replace(/#mallu/ig, " ").replace(/\s+/g, " ").trim();
      const p = CK.polish && t ? await CK.polish(t, NAME, (typeof window.parentWord === "function" && window.parentWord()) || ME.parent || (ME.id === "inaaya" ? "Uppa" : "Papa"), "ml") : t;
      w = Object.assign({}, w, { text: p || t, lang: "ml" });
    }
    const old = $("#whisper"); if (old) old.remove();
    const c = document.createElement("div"); c.id = "whisper";
    c.innerHTML = `<div class="wh-box"><div class="wh-face">👩‍🏫</div><div class="wh-from">Teacher says</div><div class="wh-text">${esc(w.text)}</div>
      <div class="wh-row"><button data-wh="again">🔊 Again</button><button data-wh="ok" class="ok">👍 OK, teacher!</button></div></div>`;
    document.body.appendChild(c);
    const ack = extra => fbDoc(WNAME + "-ack").set(Object.assign({ id: w.id, at: Date.now() }, W.how ? { how: W.how } : {}, extra || {})).catch(() => {});
    const say = () => teacherSay(w.text, (how) => { W.how = how; ack(how === "ai" || how === "saved" ? {} : { aiwhy: aiVoice.why || "" }); }, w.lang);
    quietUntil = Math.max(quietUntil, Date.now() + 60000); lastAct = Date.now();
    chime(); setTimeout(say, 900);
    c.addEventListener("click", e => {
      const b = e.target.closest("[data-wh]"); if (!b) return;
      if (b.dataset.wh === "again") say();
      else { ack({ ok: Date.now() }); c.classList.add("bye"); setTimeout(() => c.remove(), 400); burst(innerWidth / 2, innerHeight / 2); }
    });
  }
  function listenWhisper() {
    if (isPapa() || W.on || SY.kind !== "firebase") return; W.on = true;
    fbDoc(WNAME).onSnapshot(s => {
      const w = s.exists && s.data(); if (!w || !w.id || !w.text || w.id === P.wLast) return;
      P.wLast = w.id; save();
      if (Date.now() - (w.at || 0) < 15 * 60000) { W.how = null; showWhisper(w); }
    });
  }
  // Papa side
  function whisperCard(live) {
    const ps = CK.whisper;
    return `<div class="card wcard"><div class="lbl">🤫 Secret whisper to the teacher</div>
      <p class="key">Type what you notice. The teacher's voice says it on ${esc(NAME)}'s tablet as her own words, with a "Teacher says" card. Nothing shows that it came from you. On your phone: <a href="whisper.html" target="_blank" rel="noopener">📱 open the whisper page</a> and add it to your home screen.</p>
      <div class="row"><input id="wIn" maxlength="160" placeholder="e.g. ${esc(NAME)}, sit up straight and read slowly" style="flex:1;min-width:200px;font-size:16px;padding:8px;border-radius:10px;border:1px solid var(--line)"><button class="btn small" id="wSend">🤫 Send</button></div>
      <div class="row">${ps.map((p, i) => `<button class="chip" data-wp="${i}" title="${esc(p.say(NAME))}">${p.ic} ${esc(p.label)}</button>`).join("")}</div>
      <div class="key" id="wStat" style="margin-top:8px;font-size:1rem">${live ? "" : "⚪ Her tablet looks closed right now. She hears it if she opens the app within 15 minutes."}</div></div>`;
  }
  function paintWhisper() {
    const el = $("#wStat"); if (!el || !W.sent) return;
    const a = W.ack && W.ack.id === W.sent.id ? W.ack : null, t = x => new Date(x).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const HOW = { saved: "teacher voice", ai: "AI teacher voice", online: "online voice", device: "tablet voice", words: "word by word voice" };
    el.innerHTML = `“${esc(W.sent.text)}” · sent ${t(W.sent.at)}` + (W.sent.raw ? `<br><span style="opacity:.7">✨ from your note: “${esc(W.sent.raw)}”</span>` : "") + `<br>` + (!a ? "⏳ Waiting for the tablet…" : (a.how === "none" ? "⚠️ Shown on her screen, but the tablet played no sound. Check its volume." : `🔊 Spoken on the tablet (${HOW[a.how] || "voice"})`) + (a.aiwhy ? ` · AI voice skipped: ${esc(a.aiwhy)}` : "") + (a.ok ? ` · 👍 she tapped OK at ${t(a.ok)}` : a.how ? "" : " · card is on her screen"));
  }
  // typed: true for Papa's own words, which the AI first turns into a sweet teacher line. Presets go as they are.
  async function sendWhisper(text, typed) {
    text = String(text || "").trim(); if (!text) return toast("Type a message first 🙂");
    let raw = ""; const ml = /#mallu/i.test(text); if (ml) { raw = text; text = text.replace(/#mallu/ig, " ").replace(/\s+/g, " ").trim(); if (!text) return toast("Type a message first 🙂"); }
    if (typed && CK.polish) {
      toast("✨ Making it sweet…"); const b = $("#wSend"); if (b) b.disabled = true;
      const p = await CK.polish(text, NAME, (typeof window.parentWord === "function" && window.parentWord()) || ME.parent || (ME.id === "inaaya" ? "Uppa" : "Papa"), ml ? "ml" : "en");
      if (b) b.disabled = false; if (p !== text) { raw = raw || text; text = p; }
    }
    const w = Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, at: Date.now() }, raw ? { raw } : {}, ml ? { lang: "ml" } : {});
    try { await fbDoc(WNAME).set(w); W.sent = w; W.ack = null; paintWhisper(); toast("🤫 Sent to the teacher"); const i = $("#wIn"); if (i) i.value = ""; }
    catch (e) { toast("Could not send. Try again."); }
  }
  function wireWhisper() {
    if (SY.kind !== "firebase") { const c = app.querySelector(".wcard"); if (c) c.remove(); return; }
    if (!W.papaOn) {
      W.papaOn = true;
      fbDoc(WNAME).get().then(s => { if (!W.sent && s.exists && s.data() && s.data().id) { W.sent = s.data(); paintWhisper(); } }, () => {});
      fbDoc(WNAME + "-ack").onSnapshot(s => { W.ack = s.exists ? s.data() : null; paintWhisper(); });
    }
    const send = $("#wSend"); if (send) send.addEventListener("click", () => sendWhisper($("#wIn").value, true));
    const inp = $("#wIn"); if (inp) inp.addEventListener("keydown", e => { if (e.key === "Enter") sendWhisper(inp.value, true); });
    app.querySelectorAll("[data-wp]").forEach(b => b.addEventListener("click", () => sendWhisper(CK.whisper[+b.dataset.wp].say(NAME))));
    paintWhisper();
  }

  // ---------- start ----------
  Object.keys(routes).forEach(k => {
    const f = routes[k];
    routes[k] = function () {
      cur = k; document.body.classList.toggle("papa-view", k === "papa");
      window.__mochiWant = mochiOn() && k !== "papa"; paintMochiBtn(); if (window.Mochi3D) { if (window.__mochiWant) Mochi3D.show(); else Mochi3D.hide(); } if (window.__mochiWant && !mvWarmed) { mvWarmed = true; mvWarm(); }
      if (k !== "papa" && isPapa()) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} pushSoon(); }
      return f.apply(this, arguments);
    };
  });
  applyHelp(); paintStars(); go(isPapa() ? "papa" : "home");
  window.__test = { schoolBell, teacherSay, bank, translit, LESSONS, writeItems, certList, allPages, pageItems, bookSum };
})();

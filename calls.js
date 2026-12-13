// Spoken calls (English) and the key used to find a saved audio file for any text.
// tools/build-audio.js reads this file too, so the saved MP3s match these lines exactly.
(function (root) {
  const norm = t => String(t).trim().replace(/\s+/g, " ");
  // 64-bit FNV-1a as two 32-bit halves: the same text always gives the same 16-character file name.
  function audioKey(text) {
    const s = norm(text); let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x9e3779b9;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0; h2 = Math.imul(h2 ^ c, 0x01000193 + 0x200) >>> 0; h2 = (h2 ^ (h1 >>> 7)) >>> 0; }
    return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }
  // Seconds left for gold, said the way a person would say it. Over 5 minutes there is no number.
  function dur(left) {
    if (left > 300) return "";
    const r = left <= 10 ? left : left <= 60 ? Math.round(left / 5) * 5 : Math.round(left / 30) * 30;
    const m = Math.floor(r / 60), s = r % 60;
    return m ? `${m} minute${m > 1 ? "s" : ""}${s ? " " + s + " seconds" : ""}` : `${s} seconds`;
  }
  const C = {
    back: [
      (n, L) => `${n}, sweetheart, break time is over! Come back, let's learn some more ${L} together.`,
      n => `Hello ${n}! Your break is done. I missed you! Come, let's win some more stars.`,
      n => `${n}, my little star, time to come back. You are doing so well today!`,
      n => `Yoo-hoo, ${n}! The break is over. Come, let's study a little more, then you can play.`
    ],
    waiting: n => `${n}, I'm waiting for you! Come, let's study.`,
    nudge: [
      n => `${n}, the next one is waiting!`, n => `Come on ${n}, you can do it! Just a little more.`, n => `Hello ${n}! Your stars are waiting for you.`,
      n => `${n}, where did you go? Let's do this one together!`, n => `${n}, you are so clever. Show me the answer!`, n => `Psst, ${n}! Your butterfly wants to fly to the finish flag!`,
      n => `${n}, eyes on the tablet, super girl!`, n => `${n}, one more, and then one more. You're doing great!`, (n, pa) => `Hey ${n}, ${pa || "Papa"} will be so proud. Let's keep going!`
    ],
    race: [
      (n, s) => `${n}, only ${s} left for gold! You can do it!`, (n, s) => `Quick ${n}! The clock is ticking. ${s} for the gold medal!`,
      (n, s) => `${n}, hurry hurry! Gold is waiting, ${s} left!`, (n, s) => `Come back ${n}! You can still win gold, ${s} to go!`
    ],
    raceAny: [n => `${n}, the clock is running! Answer this one, quick quick!`, n => `Go ${n}, go! Let's beat the clock together!`],
    after: [n => `${n}, gold is gone, but silver is still yours! Come on!`, n => `${n}, keep going, finish strong for your medal!`],
    mini: (n, k, more) => `${n}, mini goal ${k} done!${more ? " Next one, just 5 more!" : ""}`,
    finish: (n, L) => `Hooray ${n}! You finished all your ${L} today. I am so proud of you!`,
    // Papa's secret whispers: quick lines the teacher says as her own. Papa can also type his own.
    whisper: [
      { ic: "🪑", label: "Sit straight", say: n => `${n}, sit up straight like a little queen, and keep the tablet in front of you.` },
      { ic: "🐢", label: "Read slowly", say: n => `${n}, slow down a little and read each word carefully. There is no rush.` },
      { ic: "👀", label: "Eyes on tablet", say: n => `${n}, eyes on the tablet please. Let's finish this one together.` },
      { ic: "🗣️", label: "Read aloud", say: n => `${n}, read it out loud, so I can hear your lovely voice.` },
      { ic: "✏️", label: "Neat writing", say: n => `${n}, hold your pen nicely and make neat, beautiful letters.` },
      { ic: "🤔", label: "Think first", say: n => `${n}, take a deep breath and think before you tap.` },
      { ic: "🎯", label: "Focus now", say: n => `${n}, no playing now. Let's focus for a few minutes, then you can play.` },
      { ic: "💧", label: "Sip water", say: n => `${n}, have a sip of water, then come back to me.` },
      { ic: "📒", label: "Write in notebook", say: n => `${n}, now write this answer in your notebook too.` },
      { ic: "🌟", label: "Well done", say: n => `${n}, I saw that! You are doing so well. Keep going!` }
    ],
    dur, norm, audioKey,
    // Every line the app can say for these names, for the audio builder.
    all(names, PAS = ["Uppa", "Papa"]) {
      const out = new Set(), L = ["Hindi", "Kannada"], durs = new Set();
      for (let t = 4; t <= 300; t++) durs.add(dur(t));
      names.forEach(n => {
        C.back.forEach(f => L.forEach(l => out.add(f(n, l)))); out.add(C.waiting(n));
        C.nudge.concat(C.raceAny, C.after).forEach(f => out.add(f(n))); C.nudge.forEach(f => PAS.forEach(pa => out.add(f(n, pa))));
        C.race.forEach(f => durs.forEach(s => out.add(f(n, s))));
        for (let k = 1; k <= 40; k++) { out.add(C.mini(n, k, true)); out.add(C.mini(n, k, false)); }
        L.forEach(l => out.add(C.finish(n, l)));
        C.whisper.forEach(w => out.add(w.say(n)));
      });
      return [...out].map(norm);
    }
  };
  // A parent's typed note, rewritten by the AI helper as a sweet teacher line. Falls back to the note as typed.
  C.polish = async (text, kid, parent, lang) => {
    const url = root.AI_URL; if (!url || typeof fetch !== "function") return text;
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 18000);
    try {
      const r = await fetch(String(url).replace(/\/+$/, "") + "/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
        body: JSON.stringify({ op: "polish_whisper", text, kid, parent, lang: lang || "en" }) });
      const j = await r.json().catch(() => null); clearTimeout(t);
      return r.ok && j && j.text ? String(j.text).slice(0, 200) : text;
    } catch (e) { clearTimeout(t); return text; }
  };
  root.CALLS = C;
})(typeof window !== "undefined" ? window : globalThis);

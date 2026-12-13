// Studio voice: play her recordings back with Echo, Hall or Stage, and save them with the effect.
// Everything runs on the tablet with the Web Audio API. Used by app.js through window.STUDIO.
(function () {
  const FX = {
    normal: { ic: "🙂", label: "Normal", dry: 1, wet: 0, echo: 0 },
    stage: { ic: "🎤", label: "Stage", dry: 0.9, wet: 0.28, ir: 1.1, echo: 0.16, delay: 0.11, fb: 0.2 },
    hall: { ic: "🏛️", label: "Hall", dry: 0.8, wet: 0.55, ir: 2.8 },
    echo: { ic: "🏔️", label: "Echo", dry: 0.85, wet: 0.2, ir: 1.2, echo: 0.45, delay: 0.33, fb: 0.38 },
  };
  const blobs = {}, cache = {}, decoded = {}; let n = 0, ctx = null, playing = null;
  const AC = () => ctx || (ctx = new (window.AudioContext || window.webkitAudioContext)());
  function impulse(c, secs) {
    const sr = c.sampleRate, len = Math.round(sr * secs), ir = c.createBuffer(2, len, sr), pre = Math.round(sr * 0.015);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = pre; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - (i - pre) / (len - pre), 2.6); }
    return ir;
  }
  // Noise clean-up before any effect: cut low rumble (high-pass at 90 Hz) and quieten the gaps between words
  // (a soft noise gate set just above the room's own hiss), so reverb and echo don't make the hiss louder.
  function clean(buf) {
    const sr = buf.sampleRate, fr = Math.round(sr * 0.02), a = Math.exp(-2 * Math.PI * 90 / sr);
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const d = buf.getChannelData(ch); let px = 0, py = 0;
      for (let i = 0; i < d.length; i++) { const x = d[i], y = a * (py + x - px); px = x; py = y; d[i] = y; }
      const nF = Math.ceil(d.length / fr), rms = new Float32Array(nF);
      for (let f = 0; f < nF; f++) { let s = 0, n = 0; for (let i = f * fr; i < Math.min(d.length, (f + 1) * fr); i++, n++) s += d[i] * d[i]; rms[f] = Math.sqrt(s / Math.max(1, n)); }
      const floor = [...rms].sort((x, y) => x - y)[Math.floor(nF * 0.15)] || 0, open = floor * 3 + 1e-4;
      let g = 1;
      for (let f = 0; f < nF; f++) {
        const target = rms[f] >= open ? 1 : rms[f] >= open / 2 ? 0.5 : 0.12;
        for (let i = f * fr; i < Math.min(d.length, (f + 1) * fr); i++) { g += (target - g) * (target > g ? 0.01 : 0.0015); d[i] *= g; }
      }
    }
    return buf;
  }
  async function decode(id) {
    if (decoded[id]) return decoded[id];
    const ab = await blobs[id].arrayBuffer();
    return decoded[id] = clean(await new Promise((ok, no) => AC().decodeAudioData(ab, ok, no)));
  }
  async function render(id, fx) {
    const k = id + ":" + fx; if (cache[k]) return cache[k];
    const src = await decode(id), f = FX[fx] || FX.normal, sr = src.sampleRate, tail = f.ir || f.echo ? 3 : 0.1;
    const oc = new OfflineAudioContext(2, Math.ceil((src.duration + tail) * sr), sr);
    const s = oc.createBufferSource(); s.buffer = src;
    const out = oc.createGain(); out.connect(oc.destination);
    const dry = oc.createGain(); dry.gain.value = f.dry; s.connect(dry); dry.connect(out);
    if (f.wet) { const cv = oc.createConvolver(); cv.buffer = impulse(oc, f.ir); const w = oc.createGain(); w.gain.value = f.wet; s.connect(cv); cv.connect(w); w.connect(out); }
    if (f.echo) { const dl = oc.createDelay(2); dl.delayTime.value = f.delay; const fb = oc.createGain(); fb.gain.value = f.fb; const e = oc.createGain(); e.gain.value = f.echo; s.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(e); e.connect(out); }
    s.start();
    const buf = await oc.startRendering();
    let peak = 0; for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; } }
    const g = peak > 0 ? Math.min(4, 0.92 / peak) : 1; // even out loudness: quiet recordings get louder, nothing clips
    for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= g; }
    return cache[k] = buf;
  }
  function wav(buf) {
    const ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate, dv = new DataView(new ArrayBuffer(44 + len * ch * 2));
    const w = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF"); dv.setUint32(4, 36 + len * ch * 2, true); w(8, "WAVE"); w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, len * ch * 2, true);
    const data = [...Array(ch)].map((_, c) => buf.getChannelData(c)); let o = 44;
    for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const x = Math.max(-1, Math.min(1, data[c][i])); dv.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2; }
    return new Blob([dv], { type: "audio/wav" });
  }
  function stop() { if (playing) { try { playing.src.onended = null; playing.src.stop(); } catch (e) {} playing.el.querySelector("[data-sp]").textContent = "▶️ Play"; playing = null; } }
  function html(blob, opt) {
    opt = opt || {}; const id = "s" + (++n); blobs[id] = blob; const fx = opt.fx || "hall";
    return `<div class="studio" data-sid="${id}" data-fx="${fx}" data-name="${String(opt.name || "my-voice").replace(/[^\w-]/g, "")}">
      <div class="st-lbl">🎧 Studio voice</div>
      <div class="st-fx">${Object.entries(FX).map(([k, f]) => `<button data-fxk="${k}" class="${k === fx ? "on" : ""}">${f.ic}<span>${f.label}</span></button>`).join("")}</div>
      <div class="st-row"><button class="btn" data-sp>▶️ Play</button><button class="btn alt" data-ss>💾 Save</button></div></div>`;
  }
  document.addEventListener("click", async e => {
    const el = e.target.closest(".studio"); if (!el) return; const id = el.dataset.sid; if (!blobs[id]) return;
    const fxb = e.target.closest("[data-fxk]"), pb = e.target.closest("[data-sp]"), sb = e.target.closest("[data-ss]");
    try {
      if (fxb) { el.dataset.fx = fxb.dataset.fxk; el.querySelectorAll("[data-fxk]").forEach(b => b.classList.toggle("on", b === fxb)); stop(); el.querySelector("[data-sp]").click(); return; }
      if (pb) {
        if (playing && playing.el === el) return stop();
        stop(); pb.textContent = "⏳ Mixing…"; const buf = await render(id, el.dataset.fx); const c = AC(); if (c.state === "suspended") await c.resume();
        const s = c.createBufferSource(); s.buffer = buf; s.connect(c.destination); s.onended = () => { if (playing && playing.src === s) stop(); };
        s.start(); playing = { el, src: s }; pb.textContent = "⏹ Stop";
      }
      if (sb) {
        sb.textContent = "⏳ Saving…"; const fx = el.dataset.fx, buf = await render(id, fx);
        const d = new Date(), name = `${el.dataset.name}-${FX[fx].label}-${d.getMonth() + 1}-${d.getDate()}-${d.getHours()}${String(d.getMinutes()).padStart(2, "0")}.wav`;
        const file = new File([wav(buf)], name, { type: "audio/wav" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); } catch (x) {} }
        else { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
        sb.textContent = "💾 Save";
      }
    } catch (x) { if (pb) pb.textContent = "▶️ Play"; if (sb) sb.textContent = "💾 Save"; const a = el.querySelector("audio"); if (!a) el.insertAdjacentHTML("beforeend", `<div class="key">Studio sound isn't working here. Plain recording:</div><audio controls src="${URL.createObjectURL(blobs[id])}" style="width:100%"></audio>`); }
  });
  // Applause: a small crowd clapping, made from short bursts of filtered noise. secs: how long it lasts.
  function applause(secs) {
    try {
      const c = AC(); if (c.state === "suspended") c.resume(); secs = secs || 2.5;
      const sr = c.sampleRate, buf = c.createBuffer(2, Math.round(sr * (secs + 0.6)), sr), clap = Math.round(sr * 0.012);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let p = 0; p < 14; p++) { // 14 people clapping, each at their own speed
          let t = Math.random() * 0.25; const rate = 0.13 + Math.random() * 0.12, vol = 0.25 + Math.random() * 0.5;
          while (t < secs) {
            const env = Math.min(1, t / 0.3) * Math.min(1, (secs - t) / 0.9); // swell in, fade out
            const i0 = Math.round(t * sr); for (let i = 0; i < clap * 3 && i0 + i < d.length; i++) d[i0 + i] += (Math.random() * 2 - 1) * vol * env * Math.exp(-i / clap) * 0.35;
            t += rate * (0.85 + Math.random() * 0.3);
          }
        }
      }
      const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; bp.type = "bandpass"; bp.frequency.value = 1500; bp.Q.value = 0.6; g.gain.value = 0.9;
      s.connect(bp); bp.connect(g); g.connect(c.destination); s.start();
    } catch (e) {}
  }
  window.STUDIO = { html, stop, applause, FX, _render: render, _wav: wav };
})();

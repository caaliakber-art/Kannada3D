// Teacher's inbox: Inaaya writes or speaks a question to the teacher; Uppa reads it on his phone or laptop and
// replies; his reply is rewritten by the AI as a sweet teacher line and arrives on the tablet in the teacher's voice.
// If no one replies in a few minutes, the AI teacher answers simple study questions herself.
// Stored in Firebase at <room>/<kid prefix>inbox/<id> = { id, from: "kid" | "teacher", text, at, raw?, lang?, ai? }.
// Phone alerts: parents' push subscriptions live at <room>/push-subs/<key>; the AI helper sends the pushes.
(function (root) {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const BASE = () => String(root.SYNC_URL || "").replace(/\/+$/, "") + "/" + encodeURIComponent(root.SYNC_ROOM || "inaaya") + "/";
  const fb = {
    get: async p => { const r = await fetch(BASE() + p + ".json", { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return r.json(); },
    put: async (p, v) => { const r = await fetch(BASE() + p + ".json", { method: "PUT", body: JSON.stringify(v) }); if (!r.ok) throw new Error(r.status); },
  };
  const AI = () => String(root.AI_URL || "").replace(/\/+$/, "") + "/api/ai";
  async function ai(body, ms) {
    if (!root.AI_URL) return null;
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms || 25000);
    try { const r = await fetch(AI(), { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal, body: JSON.stringify(body) }); const j = await r.json().catch(() => null); clearTimeout(t); return r.ok ? j : null; }
    catch (e) { clearTimeout(t); return null; }
  }
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const list = o => Object.values(o || {}).filter(m => m && m.id && m.text).sort((a, b) => a.at - b.at);
  // Watch one kid's inbox: EventSource for instant updates plus a slow poll as a safety net.
  function watch(prefix, cb) {
    let t = null, es = null, iv = null, dead = false;
    const pull = () => { clearTimeout(t); t = setTimeout(() => fb.get(prefix + "inbox").then(d => { if (!dead) cb(list(d)); }, () => {}), 150); };
    try { es = new EventSource(BASE() + prefix + "inbox.json"); ["put", "patch"].forEach(ev => es.addEventListener(ev, pull)); } catch (e) {}
    pull(); iv = setInterval(pull, 20000);
    return () => { dead = true; try { es && es.close(); } catch (e) {} clearInterval(iv); clearTimeout(t); };
  }
  async function add(prefix, msg) { const m = Object.assign({ id: newId(), at: Date.now() }, msg); await fb.put(prefix + "inbox/" + m.id, m); return m; }
  // Tell every parent phone that turned alerts on. Quietly does nothing if alerts are not set up.
  async function notify(title, body, url) {
    try {
      const subs = Object.values((await fb.get("push-subs")) || {}).filter(s => s && s.endpoint).slice(0, 6);
      if (!subs.length) return;
      await ai({ op: "notify", subs, title: String(title).slice(0, 80), body: String(body).slice(0, 200), url: url || "whisper.html#inbox" }, 15000);
    } catch (e) {}
  }
  // ---------- Parent side (whisper page and Papa dashboard) ----------
  const b64u = s => { const p = "=".repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  async function alertsOn() {
    if (!("serviceWorker" in navigator) || !("PushManager" in root) || !("Notification" in root)) return "unsupported";
    const k = await ai({ op: "push_key" }, 10000); if (!k || !k.key) return "nokey";
    if ((await Notification.requestPermission()) !== "granted") return "denied";
    const reg = await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey) {
      const cur = new Uint8Array(sub.options.applicationServerKey), want = b64u(k.key);
      if (cur.length !== want.length || cur.some((x, i) => x !== want[i])) { try { await sub.unsubscribe(); } catch (e) {} sub = null; }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(k.key) });
    const j = sub.toJSON(); const key = btoa(j.endpoint).replace(/[^A-Za-z0-9]/g, "").slice(-40);
    await fb.put("push-subs/" + key, { endpoint: j.endpoint, keys: j.keys, at: Date.now() });
    try { localStorage.setItem("k3d-alerts", "1"); } catch (e) {}
    return "ok";
  }
  const tm = x => { const d = new Date(x), now = new Date(); const t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); return d.toDateString() === now.toDateString() ? t : d.toLocaleDateString([], { day: "numeric", month: "short" }) + " " + t; };
  // One live parent view, re-mounted into whichever element is on screen (the Papa page redraws often).
  const PV = { prefix: null, stop: null, msgs: [], el: null, kid: "", parent: "Uppa", busy: false, draft: "" };
  function paintParent() {
    const el = PV.el; if (!el || !el.isConnected) return;
    const last = PV.msgs.slice(-20), lastKid = [...PV.msgs].reverse().find(m => m.from === "kid");
    const alerts = (() => { try { return localStorage.getItem("k3d-alerts") === "1" && root.Notification && Notification.permission === "granted"; } catch (e) { return false; } })();
    el.innerHTML = `<div class="ib-log">${last.length ? last.map(m => m.from === "kid"
        ? `<div class="ib-m k"><b>${esc(PV.kid)}:</b> ${esc(m.text)}<small>${tm(m.at)}</small></div>`
        : `<div class="ib-m t"><b>${m.ai ? "🤖 AI teacher" : "👩‍🏫 Teacher"}:</b> ${esc(m.text)}${m.raw ? `<div class="ib-raw">✨ from your note: “${esc(m.raw)}”</div>` : ""}<small>${tm(m.at)}${m.heard ? " · 🔊 heard" : ""}</small></div>`).join("")
      : `<div class="ib-empty">No messages yet. When ${esc(PV.kid)} writes to the teacher, it shows here.</div>`}</div>
      <div class="ib-row"><textarea data-ib-in maxlength="300" placeholder="${lastKid ? "Reply as the teacher (add #mallu for Malayalam)" : "Write to her as the teacher"}">${esc(PV.draft)}</textarea><button data-ib-send ${PV.busy ? "disabled" : ""}>${PV.busy ? "✨…" : "Reply"}</button></div>
      <div class="ib-foot">${alerts ? "🔔 Phone alerts are on." : `<button data-ib-alerts>🔔 Turn on phone alerts</button>`} <span data-ib-note></span></div>`;
    const log = el.querySelector(".ib-log"); log.scrollTop = log.scrollHeight;
    const inp = el.querySelector("[data-ib-in]"); inp.addEventListener("input", () => { PV.draft = inp.value; });
    el.querySelector("[data-ib-send]").addEventListener("click", () => reply(inp.value));
    const al = el.querySelector("[data-ib-alerts]"); if (al) al.addEventListener("click", async () => {
      const note = el.querySelector("[data-ib-note]"); note.textContent = "⏳";
      let r; try { r = await alertsOn(); } catch (e) { r = "error"; }
      note.textContent = { ok: "✅ Alerts on for this phone.", unsupported: "This browser can't do alerts. On iPhone, add this page to the Home Screen first.", nokey: "Alerts are not set up on the AI helper yet.", denied: "Alerts were blocked. Allow notifications for this site in the browser settings.", error: "Could not turn on alerts. Try again." }[r] || "";
      if (r === "ok") paintParent();
    });
  }
  async function reply(text) {
    text = String(text || "").trim(); if (!text || PV.busy) return;
    PV.busy = true; paintParent();
    const ml = /#mallu/i.test(text); const clean = text.replace(/#mallu/ig, " ").replace(/\s+/g, " ").trim();
    const lastKid = [...PV.msgs].reverse().find(m => m.from === "kid");
    const j = clean ? await ai({ op: "polish_whisper", text: clean, kid: PV.kid, parent: PV.parent, lang: ml ? "ml" : "en", about: lastKid ? lastKid.text : "" }, 20000) : null;
    const out = (j && j.text) || clean;
    try { if (out) { await add(PV.prefix, Object.assign({ from: "teacher", text: out }, out !== text ? { raw: text } : {}, ml ? { lang: "ml" } : {})); PV.draft = ""; } }
    catch (e) { PV.busy = false; paintParent(); return; }
    PV.busy = false; paintParent();
  }
  function mountParent(el, prefix, kid, parent) {
    PV.el = el; PV.kid = kid || "Inaaya"; PV.parent = parent || "Uppa";
    if (PV.prefix !== prefix) { if (PV.stop) PV.stop(); PV.prefix = prefix; PV.msgs = []; PV.stop = watch(prefix, m => { PV.msgs = m; const f = document.activeElement; if (!(f && f.matches && f.matches("[data-ib-in]"))) paintParent(); }); }
    paintParent();
  }
  root.INBOX = { watch, add, notify, ai, list, mountParent, alertsOn, fb, esc };
})(typeof window !== "undefined" ? window : globalThis);

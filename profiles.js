// Players: every child has a small profile (first name or nickname, an animal picture, a 4-number PIN).
// Only those three things are kept. Profiles and a short progress summary for the friends board live in the same
// Firebase room as before (config.js). Inaaya keeps her old storage keys, so all her earlier progress is already hers.
(function () {
  const ROOM = String(window.SYNC_ROOM || "inaaya");
  const BASE = window.SYNC_URL ? String(window.SYNC_URL).replace(/\/+$/, "") + "/" + encodeURIComponent(ROOM) + "/" : null;
  const K_LIST = "k3d-profiles", K_ACTIVE = "k3d-active";
  const OWNER = { id: "inaaya", name: "Inaaya", avatar: "🦋", parent: "Uppa" };
  const PAWORDS = ["Papa", "Mummy", "Appa", "Amma", "Abba", "Ammi", "Uppa", "Umma", "Baba", "Mama", "Dad", "Mum"];
  const AVATARS = ["🦋", "🐼", "🦁", "🐯", "🐰", "🦊", "🐨", "🐸", "🐧", "🦄", "🐬", "🐢", "🐝", "🦉", "🐶", "🐱", "🐵", "🦒", "🐘", "🦜"];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };

  // A PIN is a small lock so friends don't open each other's profile by mistake. It is stored as a hash, never as the digits.
  function hashPin(id, pin) { let h = 2166136261; for (const c of ROOM + "|" + id + "|" + pin) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }

  function readList() {
    let l = {}; try { l = JSON.parse(lsGet(K_LIST) || "{}") || {}; } catch (e) {}
    if (!l.inaaya) l.inaaya = Object.assign({}, OWNER);
    return l;
  }
  function writeList(l) { lsSet(K_LIST, JSON.stringify(l)); }
  const sorted = l => Object.entries(l).map(([id, p]) => Object.assign({ id }, p)).sort((a, b) => (a.id === "inaaya" ? -1 : b.id === "inaaya" ? 1 : (a.made || 0) - (b.made || 0)));

  async function getJSON(path) { if (!BASE) throw new Error("no sync"); const r = await fetch(BASE + path + ".json", { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return r.json(); }
  async function putJSON(path, v) { if (!BASE) throw new Error("no sync"); const r = await fetch(BASE + path + ".json", { method: "PUT", body: JSON.stringify(v) }); if (!r.ok) throw new Error(r.status); }

  // The cloud list wins; a profile made on this device while offline is sent up when the cloud answers again.
  async function refreshList() {
    const remote = await getJSON("profiles");
    const l = readList(); const out = {};
    Object.entries(remote || {}).forEach(([id, p]) => { if (p && p.name) out[id] = { name: p.name, avatar: p.avatar, pin: p.pin || null, made: p.made || 0, at: p.at || 0, parent: p.parent || "" }; });
    for (const [id, p] of Object.entries(l)) {
      if (p.pending && !out[id]) { out[id] = Object.assign({}, p); delete out[id].pending; putJSON("profiles/" + id, out[id]).catch(() => {}); }
      else if (p.pending && out[id] && (p.at || 0) > (out[id].at || 0)) { out[id] = Object.assign({}, p); delete out[id].pending; putJSON("profiles/" + id, out[id]).catch(() => {}); }
    }
    if (!out.inaaya) out.inaaya = Object.assign({}, l.inaaya || OWNER);
    writeList(out); return out;
  }
  async function saveProfile(id, p) {
    p = Object.assign({}, p, { at: Date.now() }); const l = readList();
    l[id] = Object.assign({}, p, { pending: true }); writeList(l);
    try { await putJSON("profiles/" + id, p); const l2 = readList(); if (l2[id]) { delete l2[id].pending; writeList(l2); } } catch (e) {}
  }

  // Where each player's progress lives. Inaaya: the original places. Friends: under users/<id>/.
  const progName = (subj, id) => (id === "inaaya" ? "" : "users/" + id + "/") + (subj === "hi" ? "hindi-progress" : "progress");
  const planName = (subj, id) => (id === "inaaya" ? "" : "users/" + id + "/") + (subj === "hi" ? "hindi-plan" : "plan");
  const storeKey = (subj, id) => id === "inaaya" ? (subj === "hi" ? "inaaya-hindi-v1" : "inaaya-kannada-v1") : "k3d-" + id + (subj === "hi" ? "-hindi-v1" : "-kannada-v1");

  // Who is using the app right now. Papa's dashboard picks the child from the link: #papa (Inaaya) or #papa/<id>.
  const papaM = /^#papa(?:\/([\w-]+))?$/.exec(location.hash);
  const list = readList();
  let me = null;
  if (papaM) { const id = papaM[1] || "inaaya"; me = Object.assign({ id }, list[id] || { name: id === "inaaya" ? "Inaaya" : "Friend", avatar: "🙂" }); }
  else { const id = lsGet(K_ACTIVE); if (id && list[id]) me = Object.assign({ id }, list[id]); }

  function switchUser() { lsSet(K_ACTIVE, null); const u = new URL(location.href); u.hash = ""; location.replace(u.toString()); }

  window.PROF = { me, AVATARS, BASE, esc, getJSON, putJSON, hashPin, readList, refreshList, saveProfile, sorted, progName, planName, storeKey, switchUser, K_ACTIVE };
  window.PROFILE = me;
  if (me) return;

  // ---------- "Who is studying?" screen ----------
  document.body.classList.add("picker");
  const app = document.getElementById("app");
  const t = document.querySelector(".top .title"); if (t) t.textContent = "Study Club";
  let view = { s: "list" };
  function render() {
    const l = readList();
    if (view.s === "list") {
      app.innerHTML = `<div class="pick"><h1>Who is studying today? 👋</h1><p class="sub">Tap your picture.</p>
        <div class="pgrid">${sorted(l).map(p => `<button class="pcard" data-pid="${esc(p.id)}"><span class="pav">${esc(p.avatar || "🙂")}</span><b>${esc(p.name)}</b></button>`).join("")}
        <button class="pcard add" data-padd><span class="pav">➕</span><b>New friend</b></button></div>
        <p class="key" id="pnote">${BASE ? "Checking for friends…" : ""}</p></div>`;
    } else if (view.s === "add") {
      const v = view;
      app.innerHTML = `<div class="pick"><h1>Make your profile 🎨</h1><p class="sub">Just your first name or a nickname. Nothing else.</p>
        <input id="pname" class="pin-name" maxlength="12" autocomplete="off" placeholder="Your name" value="${esc(v.name || "")}">
        <div class="lbl" style="margin-top:14px">Pick your animal</div>
        <div class="avgrid">${AVATARS.map(a => `<button class="${v.avatar === a ? "on" : ""}" data-av="${a}">${a}</button>`).join("")}</div>
        <div class="lbl" style="margin-top:14px">What do you call your mum or dad?</div>
        <div class="avgrid pa-grid">${PAWORDS.map(w => `<button class="${(v.parent || "Papa") === w ? "on" : ""}" data-pa="${w}">${w}</button>`).join("")}</div>
        <input id="ppa" class="pin-name" maxlength="12" autocomplete="off" placeholder="Or type your own word" value="${esc(PAWORDS.includes(v.parent || "Papa") ? "" : v.parent)}" style="margin-top:8px">
        <p class="key bad" id="perr"></p>
        <div class="row"><button class="btn alt" data-pback>Back</button><button class="btn" id="pnext">Next: make a PIN ➡️</button></div></div>`;
      const n = document.getElementById("pname"); n.addEventListener("input", () => { v.name = n.value; }); if (!v.name) n.focus();
      const pa = document.getElementById("ppa"); pa.addEventListener("input", () => { v.parent = pa.value.trim() || "Papa"; v.paTyped = !!pa.value.trim(); });
    } else {
      const v = view; const p = v.p;
      const title = v.mode === "enter" ? `Hi ${esc(p.name)}! Type your PIN` : v.mode === "new" ? `Make a secret PIN, ${esc(p.name)}` : "Type it once more";
      const help = v.mode === "enter" ? `Forgot it? Ask ${esc(p.parent || (p.id === "inaaya" ? "Uppa" : "a grown-up"))} to reset it.` : v.mode === "new" ? "4 numbers you will remember. Don't tell anyone!" : "Same 4 numbers again.";
      app.innerHTML = `<div class="pick"><div class="pav big">${esc(p.avatar || "🙂")}</div><h1>${title}</h1><p class="sub">${help}</p>
        <div class="pdots ${v.shake ? "shake" : ""}">${[0, 1, 2, 3].map(i => `<i class="${i < v.d.length ? "on" : ""}"></i>`).join("")}</div>
        <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-dg="${n}">${n}</button>`).join("")}<button data-pback class="alt">↩</button><button data-dg="0">0</button><button data-del class="alt">⌫</button></div></div>`;
    }
  }
  function enter(id) { lsSet(K_ACTIVE, id); location.reload(); }
  async function digit(n) {
    const v = view; if (v.d.length >= 4) return; v.d += n; v.shake = false; render();
    if (v.d.length < 4) return;
    await new Promise(r => setTimeout(r, 180));
    const p = v.p;
    if (v.mode === "enter") {
      if (hashPin(p.id, v.d) === p.pin) return enter(p.id);
      v.d = ""; v.shake = true; render(); return;
    }
    if (v.mode === "new") { view = { s: "pin", p, mode: "confirm", first: v.d, d: "", isNew: v.isNew }; render(); return; }
    if (v.d !== v.first) { view = { s: "pin", p, mode: "new", d: "", shake: true, isNew: v.isNew }; render(); return; }
    const rec = { name: p.name, avatar: p.avatar, pin: hashPin(p.id, v.d), made: p.made || Date.now(), parent: p.parent || (p.id === "inaaya" ? "Uppa" : "") };
    await saveProfile(p.id, rec); enter(p.id);
  }
  app.addEventListener("click", e => {
    const c = e.target.closest("[data-pid]");
    if (c) { const l = readList(); const id = c.dataset.pid; const p = Object.assign({ id }, l[id]); view = { s: "pin", p, mode: p.pin ? "enter" : "new", d: "" }; render(); return; }
    if (e.target.closest("[data-padd]")) { view = { s: "add", avatar: AVATARS[1 + Math.floor(Math.random() * (AVATARS.length - 1))] }; render(); return; }
    if (e.target.closest("[data-pback]")) { view = { s: "list" }; render(); return; }
    const av = e.target.closest("[data-av]"); if (av) { view.avatar = av.dataset.av; render(); return; }
    const pw = e.target.closest("[data-pa]"); if (pw) { view.parent = pw.dataset.pa; render(); return; }
    if (e.target.closest("#pnext")) {
      const name = (view.name || "").trim().replace(/\s+/g, " ");
      const err = document.getElementById("perr");
      if (name.length < 2) { err.textContent = "Type your name first."; return; }
      if (!/^[\p{L} .'-]+$/u.test(name)) { err.textContent = "Only letters, please."; return; }
      if (Object.values(readList()).some(p => p.name.toLowerCase() === name.toLowerCase())) { err.textContent = "That name is taken. Add a letter, like " + name + " K."; return; }
      const id = "k" + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5);
      const parent = String(view.parent || "Papa").replace(/[^\p{L} ]/gu, "").trim().slice(0, 12) || "Papa";
      view = { s: "pin", p: { id, name, avatar: view.avatar, parent, made: Date.now() }, mode: "new", d: "", isNew: true }; render(); return;
    }
    const dg = e.target.closest("[data-dg]"); if (dg) { digit(dg.dataset.dg); return; }
    if (e.target.closest("[data-del]")) { view.d = view.d.slice(0, -1); render(); }
  });
  document.addEventListener("keydown", e => { if (view.s === "pin" && /^\d$/.test(e.key)) digit(e.key); else if (view.s === "pin" && e.key === "Backspace") { view.d = view.d.slice(0, -1); render(); } });
  render();
  if (BASE) refreshList().then(() => { if (view.s === "list") render(); const n = document.getElementById("pnote"); if (n) n.textContent = ""; }, () => { const n = document.getElementById("pnote"); if (n) n.textContent = "Offline: showing players saved on this tablet."; });
})();

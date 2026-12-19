// Mochi, the 3D plush study buddy (original design, built from simple shapes with three.js, vendor/three.module.min.js, MIT).
// Mochi waddles around every Hindi screen (not the Papa view). Tap the head: pat. Tap the tummy: tickle. Press and hold: hug. All on the spot. Drag Mochi anywhere and drop: Mochi stays there.
// Tap: hop and a cheer. Double tap: Mochi starts walking again. app.js calls Mochi3D.show(), .hide() and .say([hindi, english]).
import * as THREE from "./vendor/three.module.min.js";

const W = 150, H = 176, POS_KEY = "mochi3d-pos";
const CHEERS = [["तुमसे हो जाएगा!", "You can do it!"], ["धीरे-धीरे, साफ़ लिखो।", "Slowly and neatly!"], ["मात्राएँ मत भूलना!", "Don't forget the matras!"],
  ["शाबाश! चलते रहो!", "Super! Keep going!"], ["मैं तुम्हारे साथ हूँ!", "I'm right here with you!"], ["पहले प्रश्न ध्यान से पढ़ो।", "Read each question carefully."]];

// Mochi's cute sounds, made live with the Web Audio API (no sound files). Every sound starts from a tap.
let AC = null;
function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (e) { AC = null; } return AC; }
// A soft "voice" note: a sine with a little vibrato through a warm low-pass filter, gentle attack and release.
function tone(type, f0, f1, dur, vol, at, vib) {
  const a = ac(); if (!a) return; const t = a.currentTime + (at || 0);
  const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
  o.type = type; o2.type = "sine"; f.type = "lowpass"; f.frequency.value = 2600; f.Q.value = 0.7;
  [o, o2].forEach((x, i) => { const m = i ? 2 : 1; x.frequency.setValueAtTime(f0 * m, t); x.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * m), t + dur); });
  if (vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vib; lg.gain.value = f0 * 0.035; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
  const g2 = a.createGain(); g2.gain.value = 0.18; o2.connect(g2); g2.connect(f); o.connect(f); f.connect(g); g.connect(a.destination);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + Math.min(0.04, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  [o, o2].forEach(x => { x.start(t); x.stop(t + dur + 0.03); });
}
// Soft plushy sounds: a little "pyu" coo, a tiny hiccup giggle, a springy hop.
const SFX = {
  squeak() { tone("sine", 700, 1050, 0.11, 0.11, 0, 7); tone("sine", 1050, 880, 0.14, 0.09, 0.1, 6); },
  boing() { tone("sine", 330, 620, 0.14, 0.12, 0, 10); tone("sine", 620, 440, 0.2, 0.08, 0.13, 8); },
  wheee() { tone("sine", 520, 1180, 0.42, 0.1, 0, 6); },
  pop() { tone("sine", 520, 260, 0.08, 0.13); },
  giggle() { [980, 900, 1020, 880, 960].forEach((f, i) => tone("sine", f, f * 0.86, 0.085, 0.09, i * 0.1, 11)); },
  yay() { [784, 988, 1175, 1568].forEach((f, i) => tone("sine", f, f, 0.16, 0.08, i * 0.09, 5)); },
};
window.MochiSfx = SFX;

let ok = true, built = false, wrap, bubble, renderer, scene, cam, raf = 0, last = 0, ci = 0;
const P = {}; // parts
const st = { mode: "walk", x: 0, y: 0, tx: 0, ty: 0, wait: 1.2, phase: 0, face: 0, hop: 0, squash: 0, dance: 0, blink: 2.5, wave: 4, drag: null, visible: false };

function mat(color, extra) { return new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.92, sheen: 1, sheenColor: new THREE.Color(0xffd9e4), sheenRoughness: 0.55 }, extra || {})); }
function ball(r, color, sx = 1, sy = 1, sz = 1, m) { const g = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), m || mat(color)); g.scale.set(sx, sy, sz); return g; }

export function makeMochi(scene) {
  const P = {};
  const cream = 0xfff2ea, pink = 0xffbfd0, dark = 0x3a2b3f;
  const root = P.root = new THREE.Group(); scene.add(root);
  const body = P.body = new THREE.Group(); root.add(body);
  body.add(ball(1, cream, 1, 0.93, 0.9));
  const belly = ball(0.44, 0xffe8ef, 1, 0.66, 0.3); belly.position.set(0, -0.5, 0.74); body.add(belly);
  // ears on pivots so they can flop
  P.ears = [-1, 1].map(s => {
    const piv = new THREE.Group(); piv.position.set(0.36 * s, 0.7, 0); piv.rotation.z = -0.2 * s; body.add(piv);
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.78, 10, 20), mat(cream)); ear.scale.set(1, 1, 0.55); ear.position.y = 0.58; piv.add(ear);
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.58, 8, 16), mat(pink)); inner.scale.set(1, 1, 0.35); inner.position.set(0, 0.56, 0.1); piv.add(inner);
    return piv;
  });
  // bow on the right ear
  const bowM = mat(0xff8fb1, { sheenColor: new THREE.Color(0xffffff) });
  const bow = new THREE.Group(); bow.position.set(0, 1.05, 0.1); P.ears[1].add(bow);
  [-1, 1].forEach(s => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 20), bowM); c.rotation.z = s * Math.PI / 2; c.position.x = 0.14 * s; bow.add(c); });
  bow.add(ball(0.075, 0xff5c8d));
  // face
  const eyeM = new THREE.MeshStandardMaterial({ color: dark, roughness: 0.25, metalness: 0 });
  const shineM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  P.eyes = [-1, 1].map(s => { const e = ball(0.11, 0, 1, 1.25, 0.6, eyeM); e.position.set(0.33 * s, 0.12, 0.84); const sh = ball(0.035, 0, 1, 1, 1, shineM); sh.position.set(0.035, 0.06, 0.09); e.add(sh); body.add(e); return e; });
  const blushM = mat(0xffa9bf, { transparent: true, opacity: 0.85 });
  [-1, 1].forEach(s => { const c = ball(0.15, 0, 1, 0.6, 0.3, blushM); c.position.set(0.56 * s, -0.08, 0.7); body.add(c); });
  const mouthM = new THREE.MeshStandardMaterial({ color: dark, roughness: 0.5 });
  [-1, 1].forEach(s => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.017, 8, 20, Math.PI), mouthM); m.rotation.z = Math.PI; m.position.set(0.06 * s, -0.04, 0.9); body.add(m); });
  // arms (paws) on pivots
  P.arms = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(0.82 * s, -0.12, 0.2); body.add(piv); const a = ball(0.22, cream, 0.9, 1, 0.9); a.position.set(0.12 * s, -0.18, 0); piv.add(a); return piv; });
  // pencil in the right paw
  const pen = new THREE.Group(); pen.position.set(0.16, -0.05, 0.15); pen.rotation.z = -0.35; P.arms[1].add(pen);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.62, 6), mat(0xffd166)); pen.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), mat(0xf6c08f)); tip.position.y = -0.38; tip.rotation.z = Math.PI; pen.add(tip);
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 6), mouthM); lead.position.y = -0.445; lead.rotation.z = Math.PI; pen.add(lead);
  const rub = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.057, 0.1, 12), mat(0xff8fb1)); rub.position.y = 0.36; pen.add(rub);
  // feet and tail
  P.feet = [-1, 1].map(s => { const f = ball(0.25, 0xffe8ef, 1.1, 0.62, 1.3); f.position.set(0.4 * s, -0.9, 0.22); root.add(f); return f; });
  const tail = ball(0.2, 0xffffff); tail.position.set(0, -0.45, -0.88); body.add(tail);

  return P;
}

function build() {
  const canvas = document.createElement("canvas");
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50); cam.position.set(0, 0.35, 7.4); cam.lookAt(0, 0.15, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffdcc8, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(2.5, 3.5, 4); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffe0ee, 0.8); rim.position.set(-3, 1, -2); scene.add(rim);

  Object.assign(P, makeMochi(scene));

  wrap = document.createElement("div"); wrap.id = "mochi3d"; wrap.setAttribute("aria-label", "Mochi, your study buddy. Drag me anywhere!");
  wrap.innerHTML = `<div class="m3-shadow"></div><div class="m3-bubble hidden"></div>`; wrap.appendChild(canvas);
  bubble = wrap.querySelector(".m3-bubble");
  wire();
  const saved = (() => { try { return JSON.parse(localStorage.getItem(POS_KEY) || "null"); } catch (e) { return null; } })();
  if (saved) { st.x = saved.x; st.y = saved.y; st.mode = "pinned"; } else { st.x = -W; st.y = innerHeight - H - 90; pickTarget(); st.tx = 30 + Math.random() * 80; }
  clampPos(); built = true;
}

function clampPos() { st.x = Math.min(Math.max(st.x, -W * 0.3), innerWidth - W * 0.7); st.y = Math.min(Math.max(st.y, 40), innerHeight - H - 10); }
function pickTarget() { st.tx = 10 + Math.random() * Math.max(10, innerWidth - W - 20); st.ty = Math.max(70, innerHeight * 0.35) + Math.random() * Math.max(10, innerHeight * 0.65 - H - 80); }
function place() { wrap.style.transform = `translate(${Math.round(st.x)}px, ${Math.round(st.y)}px)`; }

function say(line, ms) {
  if (!built) return; const l = line || CHEERS[ci++ % CHEERS.length];
  bubble.innerHTML = `<b>${l[0]}</b><span>${l[1]}</span>`; bubble.classList.remove("hidden");
  bubble.classList.toggle("below", st.y < 150);
  clearTimeout(say.t); say.t = setTimeout(() => bubble.classList.add("hidden"), ms || 4500);
  st.hop = 1;
}

// Reactions right where Mochi is: pat the head, tickle the tummy, press and hold for a hug.
const PAT = [["हीहीही! और सहलाओ!", "Hehe! More pats please!"], ["अच्छा लगा!", "Ooh, that feels so nice!"], ["मैं खुश हूँ!", "I'm so happy!"]];
const TICKLE = [["गुदगुदी हो रही है!", "Hahaha, that tickles!"], ["हाहाहा! बस करो!", "Hahaha! Stop, stop! Hee hee!"], ["और करो! हीही!", "Again! Hee hee!"]];
const HUG = [["मुझे तुमसे बहुत प्यार है!", "I love you sooo much!"], ["कोई बात नहीं, मैं हूँ ना!", "It's okay. I'm right here with you."],
  ["तुम बहुत बहादुर हो!", "You are so brave!"], ["रोना ठीक है, फिर हम मुस्कुराएँगे!", "It's okay to cry. Then we'll smile again, together."],
  ["एक गहरी साँस लो… और मुस्कुराओ!", "Take a big breath in… and out. Now a big smile!"], ["एक मज़ेदार बात सुनो!", "Why did the bunny take a pencil to bed? To draw sweet dreams!"]];
let ri = { pat: 0, tickle: 0, hug: 0 };
function sparkle(kind) {
  const set = kind === "tickle" ? ["😆", "✨", "💫", "😂"] : ["💗", "💖", "💕", "🌸"];
  for (let k = 0; k < (kind === "hug" ? 10 : 5); k++) setTimeout(() => {
    const h = document.createElement("i"); h.className = "m3-heart"; h.textContent = set[k % set.length];
    h.style.left = (30 + Math.random() * 90) + "px"; h.style.setProperty("--dx", (Math.random() * 60 - 30) + "px"); wrap.appendChild(h); setTimeout(() => h.remove(), 1400);
  }, k * 80);
}
function react(kind) {
  if (!built) return; const L = kind === "pat" ? PAT : kind === "tickle" ? TICKLE : HUG; const line = L[ri[kind]++ % L.length];
  st.react = kind; st.reactT = kind === "hug" ? 3 : 1.6; if (st.mode === "walk") st.wait = Math.max(st.wait, st.reactT + 0.5);
  if (kind === "pat") SFX.squeak(); else if (kind === "tickle") SFX.giggle(); else { SFX.giggle(); setTimeout(() => SFX.yay(), 450); }
  say(line, kind === "hug" ? 5000 : 2600); if (kind !== "hug") st.hop = kind === "tickle" ? 0.6 : 0.3;
  sparkle(kind);
  window.dispatchEvent(new CustomEvent("mochi-react", { detail: { kind, line } }));
}

function wire() {
  let down = null, lastTap = 0;
  wrap.addEventListener("pointerdown", e => {
    e.preventDefault(); wrap.setPointerCapture(e.pointerId);
    down = { x: e.clientX, y: e.clientY, t: performance.now(), ox: e.clientX - st.x, oy: e.clientY - st.y, moved: false, prev: st.mode, held: false };
    const d = down; clearTimeout(wire.hold); wire.hold = setTimeout(() => { if (down === d && !d.moved) { d.held = true; react("hug"); } }, 550);
  });
  wrap.addEventListener("pointermove", e => {
    if (!down) return;
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7) return;
    if (!down.moved) { clearTimeout(wire.hold); if (down.held) return; SFX.wheee(); }
    down.moved = true; st.mode = "drag"; wrap.classList.add("held");
    st.x = e.clientX - down.ox; st.y = e.clientY - down.oy; clampPos(); place();
  });
  const up = e => {
    if (!down) return; const d = down; down = null; wrap.classList.remove("held"); clearTimeout(wire.hold);
    if (d.held) return;
    if (d.moved) { st.mode = "pinned"; st.squash = 1; SFX.pop(); try { localStorage.setItem(POS_KEY, JSON.stringify({ x: st.x, y: st.y })); } catch (x) {} const ln = ["यहीं बैठ जाऊँ? ठीक है!", "I'll sit right here!"]; say(ln, 2500); window.dispatchEvent(new CustomEvent("mochi-react", { detail: { kind: "drop", line: ln } })); return; }
    const now = performance.now();
    if (now - lastTap < 380) { st.mode = "walk"; pickTarget(); SFX.boing(); try { localStorage.removeItem(POS_KEY); } catch (x) {} say(["चलो, घूमते हैं!", "Let's walk!"], 2200); lastTap = 0; return; }
    lastTap = now;
    const r = wrap.getBoundingClientRect(); react((d.y - r.top) / r.height < 0.52 ? "pat" : "tickle");
  };
  wrap.addEventListener("pointerup", up); wrap.addEventListener("pointercancel", up);
  addEventListener("resize", () => { if (built) { clampPos(); place(); } });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else if (st.visible) start(); });
}

function tick(now) {
  raf = requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; const t = now / 1000;
  let walking = false;
  if (st.mode === "walk") {
    if (st.wait > 0) st.wait -= dt;
    else {
      const dx = st.tx - st.x, dy = st.ty - st.y, dist = Math.hypot(dx, dy);
      if (dist < 4) { st.wait = 1.5 + Math.random() * 3; pickTarget(); }
      else { const sp = 48 * dt; st.x += dx / dist * Math.min(sp, dist); st.y += dy / dist * Math.min(sp, dist); walking = true; st.face += ((dx > 0 ? 0.65 : -0.65) - st.face) * Math.min(1, dt * 6); }
    }
    place();
  }
  if (!walking) st.face += (0 - st.face) * Math.min(1, dt * 4);
  st.dance = Math.max(0, st.dance - dt);
  P.root.rotation.y = st.face + (st.dance > 0 ? Math.sin(st.dance * 7) * 0.9 : 0);
  // walk cycle or idle breathing
  if (walking) st.phase += dt * 9;
  const s = Math.sin(st.phase), dragging = st.mode === "drag";
  const bob = walking ? Math.abs(s) * 0.13 : 0, breathe = Math.sin(t * 2.2) * 0.02;
  st.hop = Math.max(0, st.hop - dt * 2.2); const hopY = Math.sin(st.hop * Math.PI) * 0.5;
  st.squash = Math.max(0, st.squash - dt * 2.5); const sq = Math.sin(st.squash * Math.PI * 2) * 0.12 * st.squash;
  P.root.position.y = bob + hopY + (dragging ? 0.1 : 0) + (st.dance > 0 ? Math.abs(Math.sin(st.dance * 9)) * 0.3 : 0);
  P.body.rotation.z = walking ? s * 0.13 : dragging ? Math.sin(t * 9) * 0.18 : Math.sin(t * 1.3) * 0.03;
  st.reactT = Math.max(0, (st.reactT || 0) - dt); const rk = st.reactT > 0 ? st.react : "";
  const hugSq = rk === "hug" ? 0.08 + Math.sin(t * 5) * 0.02 : 0;
  P.body.scale.set(1 + sq + hugSq, 1 + breathe - sq - hugSq * 0.8, 1 + sq);
  if (rk === "tickle") P.body.rotation.z = Math.sin(t * 28) * 0.16;
  if (rk === "hug") P.body.rotation.z = Math.sin(t * 2.5) * 0.12;
  if (rk === "pat") P.body.rotation.z = Math.sin(t * 6) * 0.06;
  P.feet.forEach((f, i) => {
    const k = i ? -1 : 1;
    f.position.z = 0.22 + (walking ? s * 0.2 * k : 0); f.position.y = -0.9 + (walking ? Math.max(0, s * k) * 0.12 : 0) + (dragging ? Math.sin(t * 10 + i * 3) * 0.08 - 0.05 : 0);
  });
  P.ears.forEach((e, i) => { const k = i ? 1 : -1; e.rotation.z = -0.2 * k + (walking ? Math.sin(st.phase + i) * 0.12 : Math.sin(t * 1.7 + i) * 0.05) + (dragging ? Math.sin(t * 12 + i) * 0.25 : 0) + (rk === "pat" ? Math.sin(t * 16 + i * 2) * 0.3 : rk === "tickle" ? Math.sin(t * 22 + i) * 0.2 : rk === "hug" ? 0.25 * k : 0); e.rotation.x = walking ? -0.15 : 0; });
  // occasional wave with the left paw, arm swing while walking
  st.wave -= dt; const waving = st.wave < 0 && st.wave > -1.6; if (st.wave < -1.6) st.wave = 5 + Math.random() * 6;
  P.arms[0].rotation.z = rk === "hug" ? 0.9 : rk === "tickle" ? 0.7 + Math.sin(t * 20) * 0.3 : st.dance > 0 ? -1.4 - Math.sin(t * 12) * 0.4 : waving ? -1.7 - Math.sin(t * 14) * 0.35 : walking ? s * 0.3 : dragging ? -1.2 : 0;
  P.arms[1].rotation.z = rk === "hug" ? -0.9 : rk === "tickle" ? -0.7 - Math.sin(t * 20) * 0.3 : st.dance > 0 ? 1.4 + Math.sin(t * 12) * 0.4 : walking ? -s * 0.3 : dragging ? 1.2 : 0;
  // blink, and wide eyes while being carried
  st.blink -= dt; if (st.blink < -0.13) st.blink = 2.5 + Math.random() * 3;
  const ey = rk === "pat" || rk === "hug" || rk === "tickle" ? 0.15 : st.blink < 0 ? 0.12 : dragging ? 1.5 : 1.25; P.eyes.forEach(e => { e.scale.y = ey; });
  renderer.render(scene, cam);
}
function start() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }
function stop() { cancelAnimationFrame(raf); raf = 0; }

function show() {
  if (!ok) return;
  try { if (!built) build(); } catch (e) { ok = false; console.warn("Mochi 3D off:", e); return; }
  st.visible = true; if (!wrap.isConnected) document.body.appendChild(wrap); document.body.classList.add("m3-on"); clampPos(); place(); start();
}
function hide() { st.visible = false; stop(); if (wrap && wrap.isConnected) wrap.remove(); document.body.classList.remove("m3-on"); }

window.Mochi3D = { show, hide, say: (l, ms) => { if (st.visible) say(l, ms); }, dance: () => { st.dance = 2.6; },
  sound: n => { if (SFX[n]) SFX[n](); },
  react: k => { if (st.visible && built) { react(k); return true; } return false; },
  lines: () => [].concat(PAT, TICKLE, HUG, CHEERS, [["यहीं बैठ जाऊँ? ठीक है!", "I'll sit right here!"], ["चलो, घूमते हैं!", "Let's walk!"]]), get ok() { return ok && st.visible; } };
if (window.__mochiWant) show();

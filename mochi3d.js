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
  f0 *= 1.12; f1 *= 1.12; // a little higher than a grown-up voice, so it sounds small and toy-like
  [o, o2].forEach((x, i) => { const m = i ? 2 : 1; x.frequency.setValueAtTime(f0 * m * 0.86, t); x.frequency.linearRampToValueAtTime(f0 * m, t + Math.min(0.03, dur / 4)); x.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * m), t + dur); });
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
  whistle() { [[880, .18], [1175, .18], [1047, .14], [880, .14], [988, .3], [784, .38]].reduce((at, [f, d]) => { tone("sine", f, f * 1.01, d, 0.055, at, 6); return at + d + 0.03; }, 0); },
  yawn() { tone("sine", 620, 300, 1.1, 0.07, 0, 4); },
  hic() { tone("sine", 900, 1400, 0.07, 0.1); },
  coo() { tone("sine", 640, 760, 0.22, 0.06, 0, 7); tone("sine", 760, 700, 0.26, 0.05, 0.2, 6); },
  eek() { tone("sine", 1250, 520, 0.9, 0.1, 0, 14); },
  bonk() { tone("sine", 240, 120, 0.16, 0.16); tone("sine", 900, 600, 0.08, 0.05, 0.02); },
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
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 6), mouthM); lead.position.y = -0.445; lead.rotation.z = Math.PI; pen.add(lead); P.penTip = lead;
  const rub = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.057, 0.1, 12), mat(0xff8fb1)); rub.position.y = 0.36; pen.add(rub);
  // feet and tail
  P.feet = [-1, 1].map(s => { const f = ball(0.25, 0xffe8ef, 1.1, 0.62, 1.3); f.position.set(0.4 * s, -0.9, 0.22); root.add(f); return f; });
  const tail = ball(0.2, 0xffffff); tail.position.set(0, -0.45, -0.88); body.add(tail);

  return P;
}

// Kiki, Mochi's cheeky friend: an original kitten (lavender grey with darker stripes, white chest and paws, pink collar with a gold bell).
// Built facing the viewer (+z) on four legs, with a big kitten head, so she can walk like a real cat. Kiki cleans the glass by licking it and swishing her tail.
export function makeCat(scene) {
  const P = {};
  const fur = 0xd9d3ec, dark2 = 0xb3a9d3, white = 0xfffaf6, pink = 0xffb6c8, dark = 0x3a2b3f;
  const root = P.root = new THREE.Group(); scene.add(root);
  const body = P.body = new THREE.Group(); root.add(body);
  // body: a soft oval along the length, with stripes on the back and a white chest
  const torso = ball(0.5, fur, 0.92, 0.82, 1.5); torso.position.set(0, -0.38, -0.25); body.add(torso);
  const chest = ball(0.33, white, 1, 1, 0.7); chest.position.set(0, -0.42, 0.25); body.add(chest);
  // legs on hip pivots (front pair forward, back pair behind), white paws
  P.legs = [[-0.26, 0.18], [0.26, 0.18], [-0.26, -0.75], [0.26, -0.75]].map(([x, z], i) => {
    const piv = new THREE.Group(); piv.position.set(x, -0.55, z); body.add(piv);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.32, 8, 16), mat(fur)); leg.position.y = -0.22; piv.add(leg);
    const paw = ball(0.15, white, 1.05, 0.75, 1.25); paw.position.set(0, -0.44, 0.04); piv.add(paw); (P.paws = P.paws || []).push(paw);
    return piv;
  });
  // head: big round kitten head on a neck pivot
  const head = P.head = new THREE.Group(); head.position.set(0, 0.05, 0.42); body.add(head);
  head.add(ball(0.62, fur, 1.08, 0.94, 0.95));
  [-0.15, 0, 0.15].forEach(x => { const s = ball(0.07, dark2, 0.55, 1.8, 0.3); s.position.set(x, 0.46 - Math.abs(x) * 0.5, 0.36 - Math.abs(x) * 0.3); s.rotation.z = -x * 1.4; head.add(s); });
  P.ears = [-1, 1].map(s => {
    const piv = new THREE.Group(); piv.position.set(0.36 * s, 0.42, 0.02); piv.rotation.z = -0.38 * s; head.add(piv);
    const e = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.4, 24), mat(fur)); e.scale.set(1, 1, 0.6); e.position.y = 0.16; piv.add(e);
    const i = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.27, 20), mat(pink)); i.scale.set(1, 1, 0.4); i.position.set(0, 0.13, 0.07); piv.add(i);
    return piv;
  });
  const muzzle = ball(0.2, white, 1.35, 0.85, 0.6); muzzle.position.set(0, -0.2, 0.5); head.add(muzzle);
  const eyeM = new THREE.MeshStandardMaterial({ color: dark, roughness: 0.2 }), shineM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  P.eyes = [-1, 1].map(s => { const e = ball(0.125, 0, 0.95, 1.2, 0.55, eyeM); e.position.set(0.24 * s, 0.02, 0.52);
    const sh = ball(0.045, 0, 1, 1, 1, shineM); sh.position.set(0.04, 0.06, 0.08); e.add(sh); const sh2 = ball(0.02, 0, 1, 1, 1, shineM); sh2.position.set(-0.04, -0.05, 0.08); e.add(sh2); head.add(e); return e; });
  const nose = ball(0.05, 0xff7aa2, 1.3, 0.8, 0.6); nose.position.set(0, -0.12, 0.62); head.add(nose);
  const mouthM = new THREE.MeshStandardMaterial({ color: dark, roughness: 0.5 });
  [-1, 1].forEach(s => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.013, 8, 20, Math.PI), mouthM); m.rotation.z = Math.PI; m.position.set(0.045 * s, -0.2, 0.6); head.add(m); });
  P.tongue = ball(0.07, 0xff8fab, 1.1, 1.5, 0.45); P.tongue.position.set(0, -0.27, 0.6); P.tongue.scale.set(0.01, 0.01, 0.01); head.add(P.tongue);
  const whM = new THREE.MeshBasicMaterial({ color: 0x8a7fa6 });
  [-1, 1].forEach(s => [0.03, -0.05].forEach((y, k) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 6), whM); w.rotation.z = Math.PI / 2 + s * (k ? -0.15 : 0.12); w.position.set(0.4 * s, -0.17 + y, 0.5); head.add(w); }));
  const blushM = mat(0xffa9bf, { transparent: true, opacity: 0.8 });
  [-1, 1].forEach(s => { const c = ball(0.1, 0, 1, 0.6, 0.3, blushM); c.position.set(0.4 * s, -0.12, 0.43); head.add(c); });
  // pink collar with a gold bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 10, 36), mat(0xff6f91)); collar.position.set(0, -0.36, 0.3); collar.rotation.x = Math.PI / 2 - 0.5; body.add(collar);
  const bell = ball(0.075, 0, 1, 1, 1, new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.6, roughness: 0.3 })); bell.position.set(0, -0.55, 0.55); body.add(bell);
  // long tail on a pivot at the back, curling up at the tip
  P.tail = new THREE.Group(); P.tail.position.set(0, -0.3, -0.95); body.add(P.tail);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.25, -0.3), new THREE.Vector3(0, 0.7, -0.38), new THREE.Vector3(0.05, 1.05, -0.25), new THREE.Vector3(0.18, 1.2, -0.02)]);
  P.tail.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.09, 12, false), mat(fur)));
  const tip = ball(0.1, dark2); tip.position.copy(curve.getPoint(1)); P.tail.add(tip); P.tailTip = tip;
  root.scale.setScalar(1.15);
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

// In Kannada mode the Hindi top line of Mochi's built-in lines is left out (English only); Kannada lines still show.
function topLine(t) { return !t || (window.SUBJECT === "kn" && /[\u0900-\u097F]/.test(t)) ? "" : `<b>${t}</b>`; }
function say(line, ms) {
  if (!built) return; const l = line || CHEERS[ci++ % CHEERS.length];
  bubble.innerHTML = `${topLine(l[0])}<span>${l[1]}</span>`; bubble.classList.remove("hidden");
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
  const set = kind === "tickle" ? ["😆", "✨", "💫", "😂"] : kind === "dizzy" ? ["💫", "⭐", "✨", "💫"] : kind === "music" ? ["🎵", "🎶", "♪", "🎵"] : kind === "rub" ? ["💗", "☺️", "💕", "✨"] : kind === "zzz" ? ["💤", "😪", "💤", "✨"] : ["💗", "💖", "💕", "🌸"];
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
  // Drag: a gentle drop lands safely right there; a throw (fast flick on release) makes Mochi fly and fall.
  // Slow rubbing on Mochi without carrying it away is a massage: Mochi closes its eyes and coos.
  wrap.addEventListener("pointerdown", e => {
    e.preventDefault(); wrap.setPointerCapture(e.pointerId);
    if (st.mode === "fall" || st.mode === "plop") st.lie = 0;
    down = { x: e.clientX, y: e.clientY, t: performance.now(), ox: e.clientX - st.x, oy: e.clientY - st.y, moved: false, prev: st.mode, held: false, path: 0, lx: e.clientX, ly: e.clientY, rub: false, trail: [] };
    const d = down; clearTimeout(wire.hold); wire.hold = setTimeout(() => { if (down === d && !d.moved && d.path < 8) { d.held = true; react("hug"); } }, 550);
  });
  wrap.addEventListener("pointermove", e => {
    if (!down) return; const d = down, now = performance.now();
    const step = Math.hypot(e.clientX - d.lx, e.clientY - d.ly); d.lx = e.clientX; d.ly = e.clientY;
    if (!d.moved) {
      const disp = Math.hypot(e.clientX - d.x, e.clientY - d.y);
      if (disp < 40) { // still on the spot: rubbing, not carrying
        d.path += step; if (d.path >= 8) clearTimeout(wire.hold);
        if (!d.held && d.path > 70) { if (!d.rub) startRub(); d.rub = true; st.rubAt = now; }
        return;
      }
      clearTimeout(wire.hold); if (d.held) return; if (d.rub) endRub(false); d.rub = false; SFX.wheee();
    }
    d.moved = true; st.mode = "drag"; wrap.classList.add("held");
    d.trail.push({ x: e.clientX, y: e.clientY, t: now }); while (d.trail.length > 2 && now - d.trail[0].t > 110) d.trail.shift();
    st.x = e.clientX - d.ox; st.y = e.clientY - d.oy; clampPos(); place();
  });
  const up = e => {
    if (!down) return; const d = down; down = null; wrap.classList.remove("held"); clearTimeout(wire.hold);
    if (d.held) return;
    if (d.rub) { endRub(true); return; }
    if (d.moved) {
      const now = performance.now(), tr = d.trail, a = tr[0], b = tr[tr.length - 1];
      let vx = 0, vy = 0; if (a && b && b.t > a.t && now - b.t < 90) { vx = (b.x - a.x) / (b.t - a.t) * 1000; vy = (b.y - a.y) / (b.t - a.t) * 1000; }
      if (Math.hypot(vx, vy) > 900) { st.vx = Math.max(-900, Math.min(900, vx * 0.7)); startFall(Math.max(-1300, Math.min(900, vy * 0.7))); return; } // thrown!
      st.mode = "pinned"; st.squash = 1; SFX.pop(); try { localStorage.setItem(POS_KEY, JSON.stringify({ x: st.x, y: st.y })); } catch (x) {} const ln = ["यहीं बैठ जाऊँ? ठीक है!", "I'll sit right here!"]; say(ln, 2500); window.dispatchEvent(new CustomEvent("mochi-react", { detail: { kind: "drop", line: ln } })); return; }
    if (d.path >= 8) return; // a small wiggle, not a tap
    const now = performance.now();
    if (now - lastTap < 380) { st.mode = "walk"; pickTarget(); SFX.boing(); try { localStorage.removeItem(POS_KEY); } catch (x) {} say(["चलो, घूमते हैं!", "Let's walk!"], 2200); lastTap = 0; return; }
    lastTap = now;
    const r = wrap.getBoundingClientRect(); react((d.y - r.top) / r.height < 0.52 ? "pat" : "tickle");
  };
  wrap.addEventListener("pointerup", up); wrap.addEventListener("pointercancel", up);
  addEventListener("resize", () => { if (built) { clampPos(); place(); } });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else if (st.visible) start(); });
}

// Mochi's doodles: when nobody has touched the tablet for a while, Mochi walks to the Board button, taps it,
// and draws a little picture in the bottom-left corner, stroke by stroke. Tap the picture to pop it into hearts.
// app.js can block it (for example during the Surprise Test) with window.__mochiNoDoodle = () => true.
const IDLE_MS = 45000, GAP_MS = 150000;
const circ = (cx, cy, r, a0 = 0, a1 = Math.PI * 2, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const ell = (cx, cy, rx, ry, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * 2 * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const heartPts = (cx, cy, s) => Array.from({ length: 41 }, (_, i) => { const t = Math.PI * 2 * i / 40; return [cx + s * 16 * Math.sin(t) ** 3 / 16, cy - s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; });
const dot = (x, y) => [[x, y], [x + 0.6, y + 0.4]];
const R = "#ef4f6a", PK = "#ff8fb1", OR = "#ff9f1c", YE = "#f7c600", GR = "#2fbf71", BL = "#3b82f6", PU = "#9b6bff", BK = "#2b2b3a", BR = "#b7793f";
const DOODLES = [
  { n: ["दिल", "a heart"], s: [{ c: R, w: 5, p: heartPts(50, 48, 34), fill: "#ffd1dc" }, { c: "#fff", w: 4, p: [[34, 38], [38, 32]] }] },
  { n: ["तारा", "a twinkly star"], s: [{ c: OR, w: 5, fill: "#fff1a8", p: Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 16 : 38; return [50 + Math.cos(a) * r, 54 + Math.sin(a) * r]; }) }, { c: BK, w: 4, p: dot(43, 52) }, { c: BK, w: 4, p: dot(57, 52) }, { c: BK, w: 3, p: circ(50, 58, 5, 0.3, Math.PI - 0.3, 8) }] },
  { n: ["फूल", "a flower"], s: [{ c: GR, w: 5, p: [[50, 52], [50, 94]] }, { c: GR, w: 4, fill: "#b9f0cf", p: [[50, 80], [36, 70], [30, 78], [50, 84]] }].concat([0, 1, 2, 3, 4].map(k => { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; return { c: PK, w: 4, fill: "#ffd6e5", p: circ(50 + Math.cos(a) * 17, 38 + Math.sin(a) * 17, 11) }; }), [{ c: OR, w: 4, fill: "#ffe066", p: circ(50, 38, 9) }]) },
  { n: ["सूरज", "a happy sun"], s: [{ c: OR, w: 5, fill: "#fff1a8", p: circ(50, 50, 22) }].concat(Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return { c: YE, w: 5, p: [[50 + Math.cos(a) * 30, 50 + Math.sin(a) * 30], [50 + Math.cos(a) * 42, 50 + Math.sin(a) * 42]] }; }), [{ c: BK, w: 4, p: dot(42, 46) }, { c: BK, w: 4, p: dot(58, 46) }, { c: BK, w: 3, p: circ(50, 52, 9, 0.35, Math.PI - 0.35, 10) }]) },
  { n: ["इंद्रधनुष", "a rainbow"], s: [[R, 36], [OR, 30], [YE, 24], [GR, 18], [BL, 12]].map(([c, r]) => ({ c, w: 5, p: circ(50, 70, r, Math.PI, Math.PI * 2, 24) })).concat([{ c: "#9aa8c7", w: 4, fill: "#fff", p: ell(18, 72, 12, 8) }, { c: "#9aa8c7", w: 4, fill: "#fff", p: ell(82, 72, 12, 8) }]) },
  { n: ["बिल्ली", "a kitty"], s: [{ c: OR, w: 4, fill: "#ffe2c2", p: [[30, 42], [32, 16], [46, 32]] }, { c: OR, w: 4, fill: "#ffe2c2", p: [[70, 42], [68, 16], [54, 32]] }, { c: OR, w: 5, fill: "#ffe2c2", p: ell(50, 52, 26, 22) },
    { c: BK, w: 5, p: dot(41, 48) }, { c: BK, w: 5, p: dot(59, 48) }, { c: PK, w: 4, fill: PK, p: [[47, 56], [53, 56], [50, 60], [47, 56]] }, { c: BK, w: 2, p: [[28, 56], [42, 58]] }, { c: BK, w: 2, p: [[28, 63], [42, 61]] }, { c: BK, w: 2, p: [[72, 56], [58, 58]] }, { c: BK, w: 2, p: [[72, 63], [58, 61]] }] },
  { n: ["गुब्बारा", "a balloon"], s: [{ c: R, w: 5, fill: "#ffc9d2", p: ell(50, 38, 22, 27) }, { c: R, w: 4, fill: R, p: [[46, 66], [54, 66], [50, 61], [46, 66]] }, { c: BK, w: 2, p: Array.from({ length: 14 }, (_, i) => [50 + Math.sin(i * 0.9) * 4, 66 + i * 2.2]) }, { c: "#fff", w: 4, p: [[40, 26], [43, 20]] }] },
  { n: ["मछली", "a little fish"], s: [{ c: BL, w: 5, fill: "#cfe4ff", p: ell(46, 50, 24, 15) }, { c: BL, w: 4, fill: "#cfe4ff", p: [[69, 50], [86, 38], [86, 62], [69, 50]] }, { c: BK, w: 5, p: dot(35, 46) }, { c: BK, w: 3, p: circ(30, 54, 4, 0, Math.PI, 6) },
    { c: "#7cc6ff", w: 3, p: circ(22, 28, 4) }, { c: "#7cc6ff", w: 3, p: circ(14, 16, 3) }] },
  { n: ["मैं, Mochi!", "me, Mochi!"], s: [{ c: PK, w: 4, fill: "#fff", p: ell(38, 22, 7, 18) }, { c: PK, w: 4, fill: "#fff", p: ell(62, 22, 7, 18) }, { c: PK, w: 5, fill: "#fff", p: ell(50, 58, 28, 24) },
    { c: BK, w: 6, p: dot(41, 54) }, { c: BK, w: 6, p: dot(59, 54) }, { c: PK, w: 6, fill: PK, p: ell(34, 63, 4, 2.5) }, { c: PK, w: 6, fill: PK, p: ell(66, 63, 4, 2.5) }, { c: BK, w: 3, p: [[45, 62], [47.5, 65], [50, 62], [52.5, 65], [55, 62]] }] },
  { n: ["आइसक्रीम", "an ice cream"], s: [{ c: BR, w: 4, fill: "#f5d29b", p: [[34, 52], [66, 52], [50, 94], [34, 52]] }, { c: BR, w: 2, p: [[40, 60], [58, 74]] }, { c: BR, w: 2, p: [[60, 60], [44, 76]] }, { c: PK, w: 5, fill: "#ffd6e5", p: circ(50, 42, 15) }, { c: PU, w: 5, fill: "#e6dbff", p: circ(50, 22, 11) }, { c: R, w: 4, fill: R, p: circ(50, 9, 3) }] },
];
const DLINES = DOODLES.map(d => [d.n[0] + " बनाया! तुम्हारे लिए!", "I drew " + d.n[1] + " for you!"]);
let lastAct = Date.now(), lastDoodle = 0, di = Math.floor(Math.random() * DOODLES.length), dd = null;
["pointerdown", "keydown", "touchstart", "wheel"].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
function canDoodle() {
  if (!st.visible || !built || dd || document.hidden || st.mode === "drag" || (st.reactT || 0) > 0) return false;
  if (document.getElementById("boardGlass") || document.getElementById("breakCover") || document.querySelector("#popup:not(.hidden)")) return false;
  try { if (window.__mochiNoDoodle && window.__mochiNoDoodle()) return false; } catch (e) {}
  return Date.now() - lastAct > IDLE_MS && Date.now() - lastDoodle > GAP_MS;
}
function startDoodle() {
  const btn = document.getElementById("boardBtn"); const r = btn ? btn.getBoundingClientRect() : { left: 10, right: 120, top: innerHeight - 132, bottom: innerHeight - 84, width: 110 };
  dd = { pic: DOODLES[di++ % DOODLES.length], phase: "walk", home: { x: st.x, y: st.y, mode: st.mode }, btn, prog: 0,
    tx: r.right - W * 0.35, ty: r.bottom - H + 6 };
  st.mode = "doodle"; lastDoodle = Date.now();
}
function doodleCanvas() {
  let c = document.getElementById("m3doodle"); if (c) c.remove();
  c = document.createElement("div"); c.id = "m3doodle";
  c.innerHTML = `<canvas width="340" height="340"></canvas>`; document.body.appendChild(c);
  c.addEventListener("click", () => { SFX.pop(); c.classList.add("pop"); for (let k = 0; k < 8; k++) { const h = document.createElement("i"); h.className = "m3-heart"; h.textContent = ["💗", "✨", "💖", "🌸"][k % 4]; h.style.left = (20 + Math.random() * 120) + "px"; h.style.setProperty("--dx", (Math.random() * 60 - 30) + "px"); c.appendChild(h); } setTimeout(() => c.remove(), 900); });
  clearTimeout(doodleCanvas.t); doodleCanvas.t = setTimeout(() => { if (c.isConnected) { c.classList.add("fade"); setTimeout(() => c.remove(), 1200); } }, 90000);
  return c.querySelector("canvas").getContext("2d");
}
function drawDoodle(g, pic, prog) {
  g.clearRect(0, 0, 340, 340); g.save(); g.scale(3.4, 3.4); g.lineCap = "round"; g.lineJoin = "round";
  const lens = pic.s.map(s => s.p.reduce((t, p, i) => t + (i ? Math.hypot(p[0] - s.p[i - 1][0], p[1] - s.p[i - 1][1]) : 0), 0) + 2);
  const total = lens.reduce((a, b) => a + b, 0); let left = prog * total, pen = pic.s[0].p[0];
  pic.s.forEach((s, k) => {
    if (left <= 0) return; const full = left >= lens[k];
    if (full && s.fill) { g.fillStyle = s.fill; g.beginPath(); s.p.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }
    g.strokeStyle = s.c; g.lineWidth = s.w * 0.9; g.beginPath(); let run = 0;
    for (let i = 0; i < s.p.length; i++) { const p = s.p[i]; if (!i) { g.moveTo(p[0], p[1]); continue; } const q = s.p[i - 1], l = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (run + l > left) { const f = (left - run) / l; pen = [q[0] + (p[0] - q[0]) * f, q[1] + (p[1] - q[1]) * f]; g.lineTo(pen[0], pen[1]); break; } g.lineTo(p[0], p[1]); pen = p; run += l; }
    if (s.p.length === 2 && s.w >= 4) g.lineWidth = s.w * 1.3; g.stroke(); left -= lens[k];
  });
  g.restore(); return pen;
}
// Where Mochi's pencil tip sits inside Mochi's own little window (worked out from the 3D model every frame while drawing).
const V3 = new THREE.Vector3();
function penScreen(pt) { const b = dd && dd.box ? dd.box.getBoundingClientRect() : { left: 12, top: innerHeight - 310, width: 170 }; const k = b.width / 100; return [b.left + pt[0] * k, b.top + pt[1] * k]; }
// Called from tick(): moves Mochi through walk, tap, draw, show, back. Returns true while walking.
function doodleTick(dt) {
  if (!dd) { if (canDoodle()) startDoodle(); return false; }
  if (st.mode !== "doodle") { dd = null; return false; } // she picked Mochi up: stop quietly, keep whatever was drawn
  const goXY = (tx, ty, sp) => { const dx = tx - st.x, dy = ty - st.y, dist = Math.hypot(dx, dy); if (dist < 4) return true; const s = sp * dt; st.x += dx / dist * Math.min(s, dist); st.y += dy / dist * Math.min(s, dist); st.face += ((dx > 0 ? 0.65 : -0.65) - st.face) * Math.min(1, dt * 6); place(); return false; };
  const go = (tx, ty, sp) => { const dx = tx - st.x, dy = ty - st.y, dist = Math.hypot(dx, dy); if (dist < 4) return true; const s = sp * dt; st.x += dx / dist * Math.min(s, dist); st.y += dy / dist * Math.min(s, dist); st.face += ((dx > 0 ? 0.65 : -0.65) - st.face) * Math.min(1, dt * 6); place(); return false; };
  if (dd.phase === "walk") { if (go(dd.tx, dd.ty, 80)) { dd.phase = "tap"; dd.t = 0.9; st.hop = 0.5; SFX.squeak(); if (dd.btn) { dd.btn.classList.add("m3-tap"); setTimeout(() => dd && dd.btn && dd.btn.classList.remove("m3-tap"), 700); } say(["एक चित्र बनाऊँ?", "Shall I draw something?"], 2200); } else return true; }
  else if (dd.phase === "tap") { dd.t -= dt; if (dd.t <= 0) { dd.phase = "step"; dd.g = doodleCanvas(); dd.box = document.getElementById("m3doodle"); dd.prog = 0; } }
  else if (dd.phase === "step") { const p = penScreen(dd.pic.s[0].p[0]); if (goXY(p[0] - (st.tipX || W * 0.75), p[1] - (st.tipY || H * 0.55), 110)) dd.phase = "draw"; else return true; }
  else if (dd.phase === "draw") { dd.prog = Math.min(1, dd.prog + dt / 8); const pt = drawDoodle(dd.g, dd.pic, dd.prog);
    // Mochi follows the pencil: the line comes out of the pencil tip as Mochi moves
    const p = penScreen(pt), tx = p[0] - (st.tipX || W * 0.75), ty = p[1] - (st.tipY || H * 0.55), f = Math.min(1, dt * 14); st.x += (tx - st.x) * f; st.y += (ty - st.y) * f; place(); if (dd.prog >= 1) { dd.phase = "show"; dd.t = 2.5; st.dance = 2.6; SFX.yay(); const ln = DLINES[DOODLES.indexOf(dd.pic)]; say(ln, 4000); window.dispatchEvent(new CustomEvent("mochi-react", { detail: { kind: "doodle", line: ln } })); } }
  else if (dd.phase === "show") { dd.t -= dt; if (dd.t <= 0) { dd.phase = "back"; setTimeout(kikiStart, 3500 + Math.random() * 3000); } }
  else if (dd.phase === "back") { const h = dd.home; if (h.mode !== "pinned") { st.mode = "walk"; pickTarget(); dd = null; } else if (go(h.x, h.y, 80)) { st.mode = "pinned"; dd = null; } else return true; }
  return false;
}

// Massage: while she rubs Mochi slowly, Mochi closes its eyes, sways, blushes and coos; little hearts float up.
const RUB1 = ["आहा… बहुत अच्छा लग रहा है!", "Mmm… that feels sooo nice!"], RUB2 = ["शुक्रिया! मज़ा आ गया!", "Thank you! That was the best massage!"];
let rubTimer = 0;
function startRub() { st.massage = true; st.rubAt = performance.now(); if (st.mode === "walk") st.wait = 999; SFX.coo(); say(RUB1, 2200); window.dispatchEvent(new CustomEvent("mochi-react", { detail: { kind: "rub", line: RUB1 } }));
  clearInterval(rubTimer); let n = 0; rubTimer = setInterval(() => { if (!st.massage) return clearInterval(rubTimer); if (performance.now() - st.rubAt < 260) { SFX.coo(); if (n++ % 2 === 0) sparkle("rub"); } }, 520); }
function endRub(happy) { st.massage = false; clearInterval(rubTimer); if (st.mode === "walk") st.wait = 1; if (happy) { SFX.giggle(); st.hop = 0.6; say(RUB2, 2400); window.dispatchEvent(new CustomEvent("mochi-react", { detail: { kind: "rubdone", line: RUB2 } })); } }

// Drop from high up: Mochi falls with gravity, scared and flailing, bounces, plops over, lies dizzy, then gets up with a giggle.
const FALL = ["आआआ! बचाओ!", "Aaaah! Help!"], UP = ["मैं ठीक हूँ! हीही!", "I'm okay! Hehe!"], UP2 = ["ओह! फिर से करें?", "Whoa! Can we do that again?"];
let upI = 0;
const floorY = () => innerHeight - H - 10;
function startFall(vy) { st.mode = "fall"; st.vy = vy == null ? -120 : vy; st.vx = Math.max(-900, Math.min(900, st.vx || 0)); st.bounces = 0; st.lie = 0; SFX.eek(); say(FALL, 1600); window.dispatchEvent(new CustomEvent("mochi-react", { detail: { kind: "fall", line: FALL } })); }
function fallTick(dt) {
  if (st.mode === "fall") {
    st.vy += 2300 * dt; st.x += st.vx * dt; st.vx *= Math.pow(0.4, dt); st.y += st.vy * dt;
    if (st.x < -W * 0.3 || st.x > innerWidth - W * 0.7) { st.vx = -st.vx * 0.5; st.x = Math.min(Math.max(st.x, -W * 0.3), innerWidth - W * 0.7); }
    if (st.y >= floorY()) {
      st.y = floorY(); st.squash = 1; SFX.bonk();
      if (st.vy > 500 && st.bounces < 2) { st.vy = -st.vy * (st.bounces ? 0.22 : 0.38); st.bounces++; }
      else { st.mode = "plop"; st.plopT = 0; st.lieTo = (st.vx < -20 ? 1 : st.vx > 20 ? -1 : (Math.random() < 0.5 ? 1 : -1)) * 1.1; setTimeout(() => sparkle("dizzy"), 250); }
    }
    place(); return;
  }
  if (st.mode === "plop") {
    st.plopT += dt; const T = st.plopT;
    if (T < 0.35) st.lie += (st.lieTo - st.lie) * Math.min(1, dt * 14); // tip over
    else if (T < 1.6) st.lie = st.lieTo + Math.sin(T * 9) * 0.04; // lie there, dizzy
    else if (T < 2.1) { if (!st.gotUp) { st.gotUp = 1; SFX.boing(); } st.lie += (0 - st.lie) * Math.min(1, dt * 9); } // wobble back up
    else { st.lie = 0; st.gotUp = 0; st.mode = "pinned"; st.hop = 1; st.dance = 1.2; SFX.giggle(); const ln = upI++ % 2 ? UP2 : UP; say(ln, 2800);
      window.dispatchEvent(new CustomEvent("mochi-react", { detail: { kind: "getup", line: ln } }));
      try { localStorage.setItem(POS_KEY, JSON.stringify({ x: st.x, y: st.y })); } catch (x) {} }
    place();
  }
}

// Little antics now and then when nobody is playing with Mochi: whistling a tune, a twirl, a big yawn, bunny hops, hiccups, a dance.
// They stay off during the Surprise Test and Notebook time (window.__mochiNoDoodle), while drawing, falling or reacting.
const ANTICS = ["whistle", "spin", "yawn", "hops", "hiccup", "dance"];
let anticAt = Date.now() + 25000, anticI = Math.floor(Math.random() * ANTICS.length);
function anticTick(dt) {
  if (st.antic) { st.antic.t += dt; const a = st.antic, T = a.t;
    if (a.k === "hops" && T > a.n * 0.5 && a.n < 3) { a.n++; st.hop = 1; SFX.boing(); }
    if (a.k === "hiccup" && T > 0.3 + a.n * 0.6 && a.n < 3) { a.n++; st.hop = 0.35; st.squash = 0.6; SFX.hic(); }
    if (T > a.len) { st.antic = null; if (st.mode === "walk") st.wait = Math.max(st.wait, 0.5); }
    return; }
  if (Date.now() < anticAt) return;
  anticAt = Date.now() + 35000 + Math.random() * 40000;
  if (!st.visible || !built || dd || document.hidden || !(st.mode === "walk" || st.mode === "pinned") || (st.reactT || 0) > 0) return;
  try { if (window.__mochiNoDoodle && window.__mochiNoDoodle()) return; } catch (e) {}
  if (Date.now() - lastAct < 6000) return; // she is busy tapping: wait for a quiet moment
  const k = ANTICS[anticI++ % ANTICS.length];
  st.antic = { k, t: 0, n: 0, len: { whistle: 3.2, spin: 1.3, yawn: 2.6, hops: 1.6, hiccup: 2.2, dance: 2.6 }[k] };
  if (st.mode === "walk") st.wait = Math.max(st.wait, st.antic.len + 0.3);
  if (k === "whistle") { SFX.whistle(); sparkle("music"); setTimeout(() => sparkle("music"), 1200); say(["♪ फ़्यू फ़्यू ♪", "♪ Whistle whistle ♪"], 2600); }
  else if (k === "spin") { SFX.wheee(); }
  else if (k === "yawn") { SFX.yawn(); setTimeout(() => sparkle("zzz"), 400); say(["आआआह… नींद आ रही है!", "Yaaawn… so sleepy!"], 2400); }
  else if (k === "hiccup") say(["हिच! हिच!", "Hic! Oops, hiccups! Hic!"], 2200);
  else if (k === "dance") { st.dance = 2.6; SFX.yay(); say(["नाचो मेरे साथ!", "Dance with me!"], 2400); }
}

// Kiki the cat comes to clean the glass: a few seconds after Mochi finishes a drawing, Kiki sneaks in from somewhere new each time
// (up from the bottom, out from behind a card, or stalking low from the side), pounces, bats the drawing off the glass with her paws,
// sweeps the rest with her tail, washes her face and runs off. Mochi never knows where she will come from.
const KW = 190, KH = 176, KLINES = [["अरे किकी! मेरा चित्र!", "Hey, Kiki! That was my drawing!"], ["किकी! फिर से?!", "Kiki! Not again!"], ["ओह नो! मेरा चित्र चाट गई!", "Oh no! Kiki licked my drawing away!"]];
let kk = null, kki = 0;
function kikiBuild() {
  const canvas = document.createElement("canvas");
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.setSize(KW, KH, false); r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); const c = new THREE.PerspectiveCamera(30, KW / KH, 0.1, 50); c.position.set(0, 0.35, 7.4); c.lookAt(0, 0.15, 0);
  sc.add(new THREE.HemisphereLight(0xffffff, 0xe6dcff, 1.7)); const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(2.5, 3.5, 4); sc.add(sun);
  const w = document.createElement("div"); w.id = "kiki3d"; w.innerHTML = `<div class="m3-bubble k-bubble hidden"></div>`; w.appendChild(canvas);
  return { r, sc, c, w, P: makeCat(sc), bub: w.querySelector(".k-bubble") };
}
function kikiSay(l, ms) { if (!kk) return; kk.bub.innerHTML = `${topLine(l[0])}<span>${l[1]}</span>`; kk.bub.classList.remove("hidden"); clearTimeout(kikiSay.t); kikiSay.t = setTimeout(() => kk && kk.bub.classList.add("hidden"), ms || 2500); }
function meow() { tone("sine", 620, 980, 0.18, 0.09, 0, 8); tone("sine", 980, 520, 0.32, 0.08, 0.17, 6); }
function slurp() { tone("sine", 300, 700, 0.12, 0.07, 0, 0); }
function swish() { tone("sine", 900, 300, 0.3, 0.04, 0, 0); }
function kikiStart() {
  if (kk && kk.on) return; const box = document.getElementById("m3doodle"); if (!box) return;
  try { kk = kk || kikiBuild(); } catch (e) { return; }
  const b = box.getBoundingClientRect();
  const spots = [[0.25, 0.22], [0.72, 0.22], [0.5, 0.45], [0.22, 0.68], [0.75, 0.7], [0.5, 0.82]].map(([u, v]) => [b.left + u * b.width, b.top + v * b.height]);
  // Mochi never knows where Kiki will come from: up from the bottom, out from behind a card, or stalking in from the side
  let ways = ["bottom", "hide", "stalk"].filter(w => w !== kikiStart.last); let way = ways[Math.floor(Math.random() * ways.length)], hide = null;
  if (way === "hide") {
    const c = [...document.querySelectorAll("#app .card, #app .tile, #app .btn")].map(e => ({ e, r: e.getBoundingClientRect() }))
      .filter(o => o.r.width > 150 && o.r.height > 70 && o.r.top > 70 && o.r.bottom < innerHeight - 10 && o.r.left >= 0 && o.r.right <= innerWidth && (o.r.right < b.left - 20 || o.r.left > b.right + 20 || o.r.bottom < b.top - 20 || o.r.top > b.bottom + 20));
    if (c.length) { const o = c[Math.floor(Math.random() * c.length)]; const side = o.r.right + KW * 0.7 < innerWidth ? 1 : -1; hide = { r: o.r, side }; } else way = "bottom";
  }
  kikiStart.last = way;
  Object.assign(kk, { on: true, way, hide, phase: way === "bottom" ? "rise" : way === "hide" ? "peek" : "stalk", t: 0, n: 0, box, spots, si: 0, face: 0, spin: 0, lean: 0, crouch: 0, offX: KW * 0.6, offY: KH * 0.35, tailOff: [KW * 0.2, KH * 0.2], prevPaw: null, prevTail: null });
  if (way === "bottom") { kk.x = Math.min(innerWidth - KW, Math.max(0, b.left + b.width / 2 - KW / 2 + (Math.random() - 0.5) * 160)); kk.y = innerHeight + 6; kk.ty = innerHeight - KH * 0.48; }
  else if (way === "hide") { const r = hide.r; kk.y = r.bottom - KH * 0.92; kk.x = hide.side > 0 ? r.right - KW : r.left; kk.face = hide.side * Math.PI / 2; kk.peekX = hide.side > 0 ? r.right - KW * 0.42 : r.left - KW * 0.58; kk.homeX = kk.x; }
  else { kk.x = -KW; kk.y = b.bottom - KH * 0.7; kk.face = Math.PI / 2; kk.crouch = 1; }
  if (!kk.w.isConnected) document.body.appendChild(kk.w); kk.w.style.display = ""; kk.w.style.clipPath = "";
}
function kikiErase(pts, rad) { const cv = kk.box && kk.box.isConnected && kk.box.querySelector("canvas"); if (!cv) return; const g = cv.getContext("2d"); g.save(); g.globalCompositeOperation = "destination-out"; g.lineCap = "round"; g.lineWidth = rad * 2; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (pts.length === 1) g.arc(pts[0][0], pts[0][1], rad, 0, Math.PI * 2); g.stroke(); g.restore(); }
const KV = new THREE.Vector3();
function kScreen(obj) { obj.getWorldPosition(KV); KV.project(kk.c); return [kk.x + (KV.x + 1) / 2 * KW, kk.y + (1 - KV.y) / 2 * KH]; }
function inBox(p) { const b = kk.box.getBoundingClientRect(); return [(p[0] - b.left) / b.width * 340, (p[1] - b.top) / b.height * 340]; }
function patSnd() { tone("sine", 420, 300, 0.06, 0.07); }
function kikiTick(dt, t) {
  if (!kk || !kk.on) return; const k = kk, P = k.P; k.t += dt; let walking = false, speed = 9, swipe = -1, jumpP = -1, wash = 0;
  const go = (tx, ty, sp) => { const dx = tx - k.x, dy = ty - k.y, d = Math.hypot(dx, dy); if (d < 3) return true; k.x += dx / d * Math.min(d, sp * dt); k.y += dy / d * Math.min(d, sp * dt); walking = true; if (Math.abs(dx) > 2) k.face += ((dx > 0 ? 1 : -1) * Math.PI / 2 - k.face) * Math.min(1, dt * 7); return false; };
  const seeMochi = () => { if (st.visible && !k.seen) { k.seen = 1; say(["कौन है वहाँ?", "Huh? Who's there?"], 2000); st.hop = 0.6; } };
  const startJump = () => { const s = k.spots[0]; Object.assign(k, { phase: "jump", t: 0, jx0: k.x, jy0: k.y, jx1: s[0] - k.offX, jy1: s[1] - k.offY }); k.w.style.clipPath = ""; meow(); };
  if (k.phase === "rise") { k.face *= 0.9; if (go(k.x, k.ty, 70)) { k.phase = "look"; k.t = 0; seeMochi(); } walking = false; }
  else if (k.phase === "look") { if (k.t > 2.2) startJump(); }
  else if (k.phase === "peek") { const r = k.hide.r; if (go(k.peekX, k.y, 60)) { k.phase = "peeklook"; k.t = 0; seeMochi(); } walking = false; }
  else if (k.phase === "peeklook") { if (k.t > 1.3) { if (k.n++ === 0) { k.phase = "duck"; k.t = 0; } else startJump(); } }
  else if (k.phase === "duck") { if (k.t < 0.9) go(k.homeX, k.y, 260); else { k.phase = "peek"; k.t = 0; } walking = false; }
  else if (k.phase === "stalk") { speed = 5; const b = k.box.getBoundingClientRect(); if (go(b.left - KW * 0.85, k.y, 45)) { k.phase = "wiggle"; k.t = 0; seeMochi(); } }
  else if (k.phase === "wiggle") { if (k.t > 1.4) startJump(); }
  else if (k.phase === "jump") { const p = Math.min(1, k.t / 0.6); jumpP = p; k.x = k.jx0 + (k.jx1 - k.jx0) * p; k.y = k.jy0 + (k.jy1 - k.jy0) * p - Math.sin(p * Math.PI) * 110; k.face += (0 - k.face) * Math.min(1, dt * 10);
    if (p >= 1) { k.phase = "bat"; k.t = 0; k.si = 0; k.crouch = 0; patSnd(); } }
  else if (k.phase === "bat") { // swat the drawing with alternating front paws, moving round the picture
    const per = 0.55, i = Math.floor(k.t / per); if (i >= k.spots.length) { k.phase = "tailpass"; k.t = 0; const b = k.box.getBoundingClientRect(); k.tp = [b.left - KW * 0.35, b.right - KW * 0.55]; k.prevTail = null; }
    else { if (i !== k.si) { k.si = i; k.prevPaw = null; patSnd(); } const s = k.spots[i]; const f = Math.min(1, dt * 10); k.x += (s[0] - k.offX - k.x) * f; k.y += (s[1] - k.offY - k.y) * f; swipe = (k.t % per) / per; } }
  else if (k.phase === "tailpass") { // walk across the glass, swishing the tail over what is left
    const b = k.box.getBoundingClientRect(); speed = 7; if (k.t < 0.3) { k.y += ((b.top + b.height * 0.45 - KH * 0.75) - k.y) * Math.min(1, dt * 8); } else if (go(k.tp[1], k.y, 75)) { k.box.style.transition = "opacity .7s"; k.box.style.opacity = "0"; setTimeout(() => k.box && k.box.remove(), 750); k.phase = "wash"; k.t = 0; kikiSay(["हीही! एकदम साफ़!", "Hee hee! All clean!"], 2400); SFX.giggle();
      const ln = KLINES[kki++ % KLINES.length]; if (st.visible) setTimeout(() => { say(ln, 3000); st.hop = 1; window.dispatchEvent(new CustomEvent("mochi-react", { detail: { kind: "kiki", line: ln } })); }, 900); } }
  else if (k.phase === "wash") { wash = 1; if (k.t > 2.2) { k.phase = "run"; k.t = 0; meow(); } }
  else if (k.phase === "run") { speed = 16; if (go(k.x + (k.x > innerWidth / 2 ? 600 : -600), innerHeight + 40, 420)) {} if (k.y > innerHeight || k.x < -KW || k.x > innerWidth) { k.on = false; k.w.style.display = "none"; k.seen = 0; return; } }
  // clip while behind a card so she looks hidden behind it
  if (k.hide && (k.phase === "peek" || k.phase === "peeklook" || k.phase === "duck")) { const r = k.hide.r; k.w.style.clipPath = k.hide.side > 0 ? `inset(0 0 0 ${Math.max(0, r.right - k.x)}px)` : `inset(0 ${Math.max(0, k.x + KW - r.left)}px 0 0)`; }
  if (!walking && k.phase !== "peek" && k.phase !== "peeklook" && k.phase !== "duck" && k.phase !== "stalk" && k.phase !== "wiggle" && k.phase !== "tailpass" && k.phase !== "run") k.face += (0 - k.face) * Math.min(1, dt * 5);
  if (walking) k.phase2 = (k.phase2 || 0) + dt * speed; const g = k.phase2 || 0;
  const crouch = k.phase === "stalk" || k.phase === "wiggle" ? 1 : 0;
  P.root.rotation.y = k.face; P.root.position.y = (walking ? Math.abs(Math.cos(g)) * 0.05 : 0) - crouch * 0.18;
  P.legs.forEach((l, i) => { const ph = i === 0 || i === 3 ? 0 : Math.PI; let rx = walking ? Math.sin(g + ph) * (k.phase === "run" ? 0.8 : 0.5) : 0, rz = 0;
    if (jumpP >= 0) rx = i < 2 ? -0.9 : 0.9;
    if (swipe >= 0 && i === (k.si % 2)) { rx = -1.5 - Math.sin(swipe * Math.PI) * 0.4; rz = (i ? -1 : 1) * (Math.sin(swipe * Math.PI * 2) * 0.7); }
    if (wash && i === 1) rx = -2.1 + Math.sin(t * 8) * 0.15;
    if (crouch) rx += i < 2 ? 0.35 : -0.35;
    l.rotation.x = rx; l.rotation.z = rz; });
  P.body.rotation.z = walking ? Math.sin(g) * 0.04 : 0; P.body.rotation.x = crouch ? 0.15 : 0;
  P.body.rotation.y = k.phase === "wiggle" ? Math.sin(t * 16) * 0.12 : 0;
  P.head.rotation.y = k.phase === "look" || k.phase === "peeklook" ? Math.sin(k.t * 3) * 0.6 : 0;
  P.head.rotation.x = wash ? -0.2 : swipe >= 0 ? -0.15 : walking ? Math.sin(g * 2) * 0.05 : 0;
  P.head.rotation.z = wash ? Math.sin(t * 4) * 0.15 : k.phase === "look" ? Math.sin(k.t * 1.5) * 0.25 : 0;
  const lick = wash ? Math.max(0, Math.sin(t * 9)) : 0;
  P.tongue.scale.set(lick > 0.2 ? 1.1 : 0.01, lick > 0.2 ? 1.5 * lick : 0.01, lick > 0.2 ? 0.45 : 0.01); P.tongue.position.y = -0.27 - 0.08 * lick;
  P.tail.rotation.z = k.phase === "tailpass" ? Math.sin(k.t * 7) * 0.9 : k.phase === "wiggle" ? Math.sin(t * 20) * 0.3 : Math.sin(t * 2.2) * 0.18;
  P.tail.rotation.x = k.phase === "tailpass" ? 0.6 : crouch ? 0.5 : walking ? -0.1 + Math.sin(g) * 0.08 : 0;
  P.ears.forEach((e, i) => { e.rotation.z = (i ? -0.38 : 0.38) + Math.sin(t * 3 + i) * 0.05 + (crouch ? (i ? -0.3 : 0.3) : 0); });
  const ey = wash ? 0.15 : k.phase === "look" || k.phase === "peeklook" || crouch ? 1.35 : (t % 4 < 0.12 ? 0.12 : 1.15); P.eyes.forEach(e => { e.scale.y = ey; });
  k.w.style.transform = `translate(${Math.round(k.x)}px, ${Math.round(k.y)}px)`;
  // erase exactly where the paw and the tail tip touch the glass
  k.sc.updateMatrixWorld();
  if (swipe >= 0) { const pw = kScreen(P.paws[k.si % 2]); if (swipe < 0.2) { k.offX += ((pw[0] - k.x) - k.offX) * 0.3; k.offY += ((pw[1] - k.y) - k.offY) * 0.3; } if (k.prevPaw) kikiErase([inBox(k.prevPaw), inBox(pw)], 38); k.prevPaw = pw; }
  if (k.phase === "tailpass" && k.t > 0.3) { const tp = kScreen(P.tailTip); if (k.prevTail) kikiErase([inBox(k.prevTail), inBox(tp)], 70); k.prevTail = tp; }
  k.r.render(k.sc, k.c);
}

function tick(now) {
  raf = requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; const t = now / 1000;
  fallTick(dt); const falling = st.mode === "fall", plop = st.mode === "plop";
  let walking = doodleTick(dt); anticTick(dt); const an = st.antic ? st.antic.k : "", aT = st.antic ? st.antic.t : 0; if (an) walking = false;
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
  const spinP = an === "spin" ? Math.min(1, aT / 1.1) : 0;
  P.root.rotation.y = st.face + (st.dance > 0 ? Math.sin(st.dance * 7) * 0.9 : 0) + (an === "spin" ? (1 - Math.cos(spinP * Math.PI)) * Math.PI : an === "whistle" ? Math.sin(aT * 4) * 0.25 : 0);
  P.root.rotation.z = st.lie || 0; P.root.position.x = (st.lie || 0) * 0.4;
  // walk cycle or idle breathing
  if (walking) st.phase += dt * 9;
  const s = Math.sin(st.phase), dragging = st.mode === "drag";
  const bob = walking ? Math.abs(s) * 0.13 : 0, breathe = Math.sin(t * 2.2) * 0.02;
  st.hop = Math.max(0, st.hop - dt * 2.2); const hopY = Math.sin(st.hop * Math.PI) * 0.5;
  st.squash = Math.max(0, st.squash - dt * 2.5); const sq = Math.sin(st.squash * Math.PI * 2) * 0.12 * st.squash;
  P.root.position.y = -Math.abs(st.lie || 0) * 0.25 + bob + hopY + (dragging ? 0.1 : 0) + (st.dance > 0 ? Math.abs(Math.sin(st.dance * 9)) * 0.3 : 0);
  P.body.rotation.z = walking ? s * 0.13 : dragging ? Math.sin(t * 9) * 0.18 : Math.sin(t * 1.3) * 0.03;
  st.reactT = Math.max(0, (st.reactT || 0) - dt); const rk = st.reactT > 0 ? st.react : "";
  const hugSq = rk === "hug" ? 0.08 + Math.sin(t * 5) * 0.02 : 0;
  P.body.scale.set(1 + sq + hugSq, 1 + breathe - sq - hugSq * 0.8, 1 + sq);
  if (rk === "tickle") P.body.rotation.z = Math.sin(t * 28) * 0.16;
  if (an === "whistle") P.body.rotation.z = Math.sin(aT * 5) * 0.12;
  if (st.massage) { P.body.rotation.z = Math.sin(t * 3) * 0.1; P.body.scale.y -= 0.03; }
  if (an === "yawn" && aT > 0.2 && aT < 2.2) P.body.scale.y += Math.sin(Math.min(1, (aT - 0.2) / 2) * Math.PI) * 0.08;
  if (rk === "hug") P.body.rotation.z = Math.sin(t * 2.5) * 0.12;
  if (rk === "pat") P.body.rotation.z = Math.sin(t * 6) * 0.06;
  P.feet.forEach((f, i) => {
    const k = i ? -1 : 1;
    f.position.z = 0.22 + (walking ? s * 0.2 * k : 0); f.position.y = -0.9 + (walking ? Math.max(0, s * k) * 0.12 : 0) + (dragging || falling ? Math.sin(t * (falling ? 24 : 10) + i * 3) * 0.1 - 0.05 : 0);
  });
  P.ears.forEach((e, i) => { const k = i ? 1 : -1; e.rotation.z = -0.2 * k + (walking ? Math.sin(st.phase + i) * 0.12 : Math.sin(t * 1.7 + i) * 0.05) + (dragging ? Math.sin(t * 12 + i) * 0.25 : 0) + (rk === "pat" ? Math.sin(t * 16 + i * 2) * 0.3 : rk === "tickle" ? Math.sin(t * 22 + i) * 0.2 : rk === "hug" ? 0.25 * k : 0); e.rotation.x = walking ? -0.15 : 0; if (falling) { e.rotation.z = -0.05 * k + Math.sin(t * 30 + i * 2) * 0.22; e.rotation.x = 0.35; } });
  // occasional wave with the left paw, arm swing while walking
  st.wave -= dt; const waving = st.wave < 0 && st.wave > -1.6; if (st.wave < -1.6) st.wave = 5 + Math.random() * 6;
  const yawnUp = an === "yawn" && aT > 0.2 && aT < 2.2 ? Math.sin(Math.min(1, (aT - 0.2) / 2) * Math.PI) : 0;
  P.arms[0].rotation.z = yawnUp ? -1.9 * yawnUp : falling ? -1.95 - Math.sin(t * 26) * 0.5 : plop ? -0.5 : rk === "hug" ? 0.9 : rk === "tickle" ? 0.7 + Math.sin(t * 20) * 0.3 : st.dance > 0 ? -1.4 - Math.sin(t * 12) * 0.4 : waving ? -1.7 - Math.sin(t * 14) * 0.35 : walking ? s * 0.3 : dragging ? -1.2 : 0;
  const drawing = dd && dd.phase === "draw", tapping = dd && dd.phase === "tap";
  P.arms[1].rotation.z = yawnUp ? 1.9 * yawnUp : falling ? 1.95 + Math.sin(t * 26 + 1) * 0.5 : plop ? 0.5 : drawing ? 1.25 + Math.sin(t * 16) * 0.06 : tapping ? 1.6 : rk === "hug" ? -0.9 : rk === "tickle" ? -0.7 - Math.sin(t * 20) * 0.3 : st.dance > 0 ? 1.4 + Math.sin(t * 12) * 0.4 : walking ? -s * 0.3 : dragging ? 1.2 : 0;
  // blink, and wide eyes while being carried
  st.blink -= dt; if (st.blink < -0.13) st.blink = 2.5 + Math.random() * 3;
  const ey = st.massage ? 0.14 : yawnUp > 0.3 ? 0.14 : an === "whistle" ? 0.7 : an === "hiccup" && st.hop > 0.2 ? 1.7 : falling ? 1.75 : plop ? (st.plopT < 1.6 ? 0.14 : 1.25) : rk === "pat" || rk === "hug" || rk === "tickle" ? 0.15 : st.blink < 0 ? 0.12 : dragging ? 1.5 : 1.25; P.eyes.forEach(e => { e.scale.y = ey; });
  if (dd && (dd.phase === "draw" || dd.phase === "step") && P.penTip) { scene.updateMatrixWorld(); P.penTip.getWorldPosition(V3); V3.project(cam); st.tipX = (V3.x + 1) / 2 * W; st.tipY = (1 - V3.y) / 2 * H; }
  renderer.render(scene, cam);
  kikiTick(dt, t);
}
function start() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }
function stop() { cancelAnimationFrame(raf); raf = 0; }

function show() {
  if (!ok) return;
  try { if (!built) build(); } catch (e) { ok = false; console.warn("Mochi 3D off:", e); return; }
  st.visible = true; if (!wrap.isConnected) document.body.appendChild(wrap); document.body.classList.add("m3-on"); clampPos(); place(); start();
}
function hide() { st.visible = false; stop(); if (wrap && wrap.isConnected) wrap.remove(); document.body.classList.remove("m3-on");
  if (kk) { kk.on = false; kk.w.style.display = "none"; } if (dd) { dd = null; if (st.mode === "doodle") st.mode = "walk"; } const dc = document.getElementById("m3doodle"); if (dc) dc.remove(); }

window.Mochi3D = { show, hide, say: (l, ms) => { if (st.visible) say(l, ms); }, dance: () => { st.dance = 2.6; },
  sound: n => { if (SFX[n]) SFX[n](); },
  react: k => { if (st.visible && built) { react(k); return true; } return false; },
  lines: () => [].concat(PAT, TICKLE, HUG, CHEERS, DLINES, [FALL, UP, UP2, RUB1, RUB2], KLINES, [["एक चित्र बनाऊँ?", "Shall I draw something?"]], [["यहीं बैठ जाऊँ? ठीक है!", "I'll sit right here!"], ["चलो, घूमते हैं!", "Let's walk!"]]), kiki: () => kikiStart(), doodle: () => { if (st.visible && built && !dd) { lastDoodle = 0; startDoodle(); return true; } return false; }, get ok() { return ok && st.visible; } };
if (window.__mochiWant) show();

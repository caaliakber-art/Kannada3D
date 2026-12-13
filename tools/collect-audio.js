// Lists every text the app can speak, with its saved-audio file name.
// Usage: node tools/collect-audio.js > /tmp/texts.json ; then python3 tools/fetch-audio.py /tmp/texts.json
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, "..");
const ctx = { window: {}, console }; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "calls.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(root, "data.js"), "utf8") + "\n;window.KN_DATA = { SRC, LESSONS, GLOSSARY, KAGUNITA };", ctx);
vm.runInContext(fs.readFileSync(path.join(root, "data-hi.js"), "utf8"), ctx);
const C = ctx.window.CALLS;
const SCRIPT = { hi: /[\u0900-\u097F]/, kn: /[\u0C80-\u0CFF]/ };
const clean = w => w.replace(/[.,!?;:'"“”‘’()]/g, "");
const sets = { hi: new Set(), kn: new Set(), en: new Set() };
function addText(lang, t) {
  t = C.norm(t); if (!t || !SCRIPT[lang].test(t)) return;
  if (!/[A-Za-z]/.test(t)) sets[lang].add(t); // whole lines only when they are all in the script; words always
  t.split(/\s+/).forEach(tok => { const w = clean(tok); if (SCRIPT[lang].test(w)) { sets[lang].add(w); const w2 = w.replace(/[।॥]/g, ""); if (w2 && SCRIPT[lang].test(w2)) sets[lang].add(w2); } });
}
function walk(lang, v) {
  if (typeof v === "string") { addText(lang, v); return; }
  if (Array.isArray(v)) return v.forEach(x => walk(lang, x));
  if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => { addText(lang, k); walk(lang, x); });
}
walk("kn", ctx.window.KN_DATA); walk("hi", ctx.window.HI_DATA);
const K = ctx.window.KN_DATA.KAGUNITA; K.consonants.forEach(c => K.signs.forEach(s => sets.kn.add(c + s)));
// Script strings written inside app.js (labels, greetings).
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
for (const m of app.matchAll(/"([^"\\$`]{1,200})"/g)) { addText("hi", m[1]); addText("kn", m[1]); }
const names = ["Inaaya"];
C.all(names).forEach(t => sets.en.add(t));
// Common English words, one file each, so the teacher can say any message Papa types word by word when no voice works.
fs.readFileSync(path.join(__dirname, "en-words.txt"), "utf8").split(/\s+/).filter(Boolean).forEach(w => sets.en.add(w));
const out = [];
Object.entries(sets).forEach(([lang, s]) => s.forEach(text => out.push({ lang, text, key: C.audioKey(text) })));
process.stdout.write(JSON.stringify(out));
console.error(Object.entries(sets).map(([l, s]) => l + ": " + s.size).join(", "));

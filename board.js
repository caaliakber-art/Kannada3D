// Teaching glass: a see-through drawing layer over any screen. Papa writes on it with the pen or a finger;
// the app underneath is not touched. Clear wipes it, ✕ removes the glass and gives the app back.
// Highlighter strokes go on their own layer drawn solid and shown see-through, so overlaps never get darker.
(function () {
  const PENS = ["#e63946", "#1d4ed8", "#16a34a", "#111827", "#f59e0b"], HLS = ["#fff07a", "#b4f5ae", "#ffc4e4", "#b8e0ff", "#e2d1ff"];
  const btn = document.createElement("button"); btn.id = "boardBtn"; btn.title = "Teaching board"; btn.innerHTML = "🖍️ <b>Board</b>";
  document.body.appendChild(btn);
  let glass = null, hl, pen, gh, gp, hi = false, size = 4, pc = PENS[0], hc = HLS[0], cur = null;
  let strokes = [], redo = [];
  const color = () => hi ? hc : pc;
  function setup(cv) { const r = devicePixelRatio || 1, g = cv.getContext("2d"); cv.width = innerWidth * r; cv.height = innerHeight * r; cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px"; g.setTransform(r, 0, 0, r, 0, 0); return g; }
  function fit() { gh = setup(hl); gp = setup(pen); redraw(); }
  function seg(s, a, b) {
    const g = s.hl ? gh : gp; g.strokeStyle = s.color; g.lineJoin = "round"; g.lineCap = s.hl ? "square" : "round"; g.lineWidth = b.w;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  function drawStroke(s) { const p = s.pts; if (p.length === 1) seg(s, p[0], { x: p[0].x + 0.1, y: p[0].y, w: p[0].w }); for (let i = 1; i < p.length; i++) seg(s, p[i - 1], p[i]); }
  function redraw() { gh.clearRect(0, 0, innerWidth, innerHeight); gp.clearRect(0, 0, innerWidth, innerHeight); strokes.forEach(drawStroke); paintUndo(); }
  function width(e) { return hi ? (size === 4 ? 22 : 34) : e.pointerType === "pen" && e.pressure ? size * (0.5 + e.pressure) : size; }
  function paintCols() { glass.querySelector(".bd-cols").innerHTML = (hi ? HLS : PENS).map(c => `<button class="bd-c${c === color() ? " on" : ""}${hi ? " hl" : ""}" data-c="${c}" style="background:${c}"></button>`).join(""); }
  function paintUndo() { if (!glass) return; glass.querySelector("[data-undo]").disabled = !strokes.length; glass.querySelector("[data-redo]").disabled = !redo.length; }
  function open() {
    glass = document.createElement("div"); glass.id = "boardGlass";
    glass.innerHTML = `<canvas class="bd-hl"></canvas><canvas class="bd-pen"></canvas><div class="bd-bar">
      <div class="bd-seg"><button class="bd-t on" data-mode="pen">✏️ Pen</button><button class="bd-t" data-mode="hl">🖍️ Highlighter</button></div><div class="bd-cols"></div>
      <button class="bd-t" data-sz="1" title="Thick or thin">●</button><button class="bd-t" data-undo="1">↶ Undo</button><button class="bd-t" data-redo="1">↷ Redo</button>
      <button class="bd-t bd-clear">🧽 Clear</button><button class="bd-t bd-close">✕</button></div>`;
    document.body.appendChild(glass); hl = glass.querySelector(".bd-hl"); pen = glass.querySelector(".bd-pen"); strokes = []; redo = []; fit(); paintCols();
    btn.classList.add("on");
    pen.addEventListener("pointerdown", e => { pen.setPointerCapture(e.pointerId); cur = { hl: hi, color: color(), pts: [{ x: e.clientX, y: e.clientY, w: width(e) }] }; strokes.push(cur); redo = []; drawStroke(cur); paintUndo(); e.preventDefault(); });
    pen.addEventListener("pointermove", e => { if (!cur) return; (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => { const p = { x: ev.clientX, y: ev.clientY, w: width(ev) }; seg(cur, cur.pts[cur.pts.length - 1], p); cur.pts.push(p); }); e.preventDefault(); });
    ["pointerup", "pointercancel"].forEach(t => pen.addEventListener(t, () => { cur = null; }));
    glass.querySelector(".bd-bar").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.c) { if (hi) hc = b.dataset.c; else pc = b.dataset.c; paintCols(); }
      else if (b.dataset.mode) { hi = b.dataset.mode === "hl"; glass.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x === b)); paintCols(); }
      else if (b.dataset.sz) { size = size === 4 ? 9 : 4; b.textContent = size === 4 ? "●" : "⬤"; }
      else if (b.dataset.undo) { if (strokes.length) { redo.push(strokes.pop()); redraw(); } }
      else if (b.dataset.redo) { if (redo.length) { strokes.push(redo.pop()); redraw(); } }
      else if (b.classList.contains("bd-clear")) { if (strokes.length) { redo = strokes.slice().reverse(); strokes = []; redraw(); } }
      else if (b.classList.contains("bd-close")) close();
    });
    addEventListener("resize", fit);
  }
  function close() { removeEventListener("resize", fit); glass.remove(); glass = null; btn.classList.remove("on"); }
  btn.addEventListener("click", () => glass ? close() : open());
})();

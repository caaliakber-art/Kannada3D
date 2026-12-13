// Teaching glass: a see-through drawing layer over any screen. Papa writes on it with the pen or a finger;
// the app underneath is not touched. Clear wipes it, ✕ removes the glass and gives the app back.
(function () {
  const COLORS = ["#e63946", "#1d4ed8", "#16a34a", "#111827", "#f59e0b"];
  const btn = document.createElement("button"); btn.id = "boardBtn"; btn.title = "Teaching board"; btn.innerHTML = "🖍️ <b>Board</b>";
  document.body.appendChild(btn);
  let glass = null, cv, g, color = COLORS[0], size = 4, hi = false, last = null;
  function fit() { const r = devicePixelRatio || 1, img = cv.width ? g.getImageData(0, 0, cv.width, cv.height) : null; cv.width = innerWidth * r; cv.height = innerHeight * r; cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px"; g.setTransform(r, 0, 0, r, 0, 0); g.lineCap = g.lineJoin = "round"; if (img) g.putImageData(img, 0, 0); }
  function open() {
    glass = document.createElement("div"); glass.id = "boardGlass";
    glass.innerHTML = `<canvas></canvas><div class="bd-bar">${COLORS.map((c, i) => `<button class="bd-c${i === 0 ? " on" : ""}" data-c="${c}" style="background:${c}"></button>`).join("")}
      <button class="bd-t" data-hl="1" title="Highlighter">🖊️</button><button class="bd-t" data-sz="1" title="Thick or thin">●</button><button class="bd-t bd-clear">🧽 Clear</button><button class="bd-t bd-close">✕</button></div>`;
    document.body.appendChild(glass); cv = glass.querySelector("canvas"); g = cv.getContext("2d"); fit();
    btn.classList.add("on");
    cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); last = { x: e.clientX, y: e.clientY }; dot(e); e.preventDefault(); });
    cv.addEventListener("pointermove", e => { if (!last) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; evs.forEach(line); e.preventDefault(); });
    ["pointerup", "pointercancel"].forEach(t => cv.addEventListener(t, () => { last = null; }));
    glass.querySelector(".bd-bar").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.c) { color = b.dataset.c; glass.querySelectorAll(".bd-c").forEach(x => x.classList.toggle("on", x === b)); }
      else if (b.dataset.hl) { hi = !hi; b.classList.toggle("on", hi); }
      else if (b.dataset.sz) { size = size === 4 ? 9 : 4; b.textContent = size === 4 ? "●" : "⬤"; }
      else if (b.classList.contains("bd-clear")) g.clearRect(0, 0, cv.width, cv.height);
      else if (b.classList.contains("bd-close")) close();
    });
    addEventListener("resize", fit);
  }
  function stroke(w) { g.strokeStyle = g.fillStyle = color; g.globalAlpha = hi ? 0.35 : 1; g.lineWidth = hi ? 22 : w; }
  function width(e) { return e.pointerType === "pen" && e.pressure ? size * (0.5 + e.pressure) : size; }
  function dot(e) { stroke(width(e)); g.beginPath(); g.arc(e.clientX, e.clientY, g.lineWidth / 2, 0, Math.PI * 2); g.fill(); }
  function line(e) { stroke(width(e)); g.beginPath(); g.moveTo(last.x, last.y); g.lineTo(e.clientX, e.clientY); g.stroke(); last = { x: e.clientX, y: e.clientY }; }
  function close() { removeEventListener("resize", fit); glass.remove(); glass = null; btn.classList.remove("on"); }
  btn.addEventListener("click", () => glass ? close() : open());
})();

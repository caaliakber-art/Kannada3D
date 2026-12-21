// Subject switch: Kannada (data.js) or Hindi (data-hi.js). The choice is kept on this device.
// For Hindi, the shared LESSONS / SRC / GLOSSARY objects are refilled with the Hindi content before the app starts,
// so every screen, game and the Papa view work the same way for both subjects.
(function () {
  let s = "kn";
  try { s = localStorage.getItem("inaaya-subject") || "kn"; } catch (e) {}
  const q = new URLSearchParams(location.search).get("subject"); if (q === "hi" || q === "kn") s = q;
  // A parent can archive a subject (Papa view). Her tablet then opens only the other subject; Papa view can still look at both.
  let arch = [];
  try { arch = JSON.parse(localStorage.getItem("inaaya-archived") || "[]") || []; } catch (e) {}
  const papa = /^#papa(\/|$)/.test(location.hash);
  if (!papa && arch.indexOf(s) >= 0) { const o = s === "hi" ? "kn" : "hi"; if (arch.indexOf(o) < 0) s = o; }
  window.ARCHIVED = arch;
  if (!papa && arch.length) { const g = document.querySelector(".subj"); if (g) g.hidden = true; }
  if (s === "hi" && window.HI_DATA) {
    const H = window.HI_DATA;
    LESSONS.splice(0, LESSONS.length, ...H.LESSONS);
    Object.keys(SRC).forEach(k => delete SRC[k]); Object.assign(SRC, H.SRC);
    Object.keys(GLOSSARY).forEach(k => delete GLOSSARY[k]); Object.assign(GLOSSARY, H.GLOSSARY);
    window.translit = window.translitHi;
    document.documentElement.lang = "hi";
  } else s = "kn";
  window.SUBJECT = s;
})();

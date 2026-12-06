// Kannada -> easy English reading. Deterministic, so the reading always matches the Kannada exactly.
// Capitals mark "tongue curled back" sounds: T D N L. Long vowels: aa ee oo, ē ō.
(function (g) {
  const V = { "ಅ":"a","ಆ":"aa","ಇ":"i","ಈ":"ee","ಉ":"u","ಊ":"oo","ಋ":"ru","ಎ":"e","ಏ":"ē","ಐ":"ai","ಒ":"o","ಓ":"ō","ಔ":"au" };
  const S = { "ಾ":"aa","ಿ":"i","ೀ":"ee","ು":"u","ೂ":"oo","ೃ":"ru","ೆ":"e","ೇ":"ē","ೈ":"ai","ೊ":"o","ೋ":"ō","ೌ":"au" };
  const C = { "ಕ":"k","ಖ":"kh","ಗ":"g","ಘ":"gh","ಙ":"ng","ಚ":"ch","ಛ":"chh","ಜ":"j","ಝ":"jh","ಞ":"ny",
    "ಟ":"T","ಠ":"Th","ಡ":"D","ಢ":"Dh","ಣ":"N","ತ":"t","ಥ":"th","ದ":"d","ಧ":"dh","ನ":"n",
    "ಪ":"p","ಫ":"ph","ಬ":"b","ಭ":"bh","ಮ":"m","ಯ":"y","ರ":"r","ಱ":"r","ಲ":"l","ವ":"v",
    "ಶ":"sh","ಷ":"sh","ಸ":"s","ಹ":"h","ಳ":"L","ೞ":"L","ೲ":"","ೱ":"" };
  const VIR = "್", ANU = "ಂ", VIS = "ಃ";
  const DIG = "೦೧೨೩೪೫೬೭೮೯";
  function nasal(next) {
    const n = C[next] || "";
    if (/^(k|g)/.test(n)) return "n";
    if (/^(p|b|m)/.test(n)) return "m";
    if (!next || !C[next]) return "m";
    return "n";
  }
  function tr(str) {
    let out = "";
    const ch = [...str];
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i], nx = ch[i + 1];
      if (C[c] !== undefined) {
        out += C[c];
        if (nx === VIR) { i++; continue; }
        if (S[nx]) { out += S[nx]; i++; continue; }
        out += "a";
      } else if (V[c]) out += V[c];
      else if (c === ANU) out += nasal(nx);
      else if (c === VIS) out += "h";
      else if (S[c]) out += S[c];
      else if (DIG.includes(c)) out += DIG.indexOf(c);
      else if (c === "‌" || c === "‍") {}
      else out += c;
    }
    return out;
  }
  g.translit = tr;
})(typeof window !== "undefined" ? window : globalThis);

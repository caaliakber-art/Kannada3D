// Hindi (Devanagari) -> easy English reading. Deterministic, so the reading always matches the Hindi exactly.
// Same style as the Kannada reading: long vowels aa ee oo, capitals T D N for "tongue curled back" sounds,
// R for the flapped ड़ / ढ़, n for nasal sounds. The silent "a" at the end of a word (and in the middle,
// as in लपेटकर = lapeTkar) is dropped the way Hindi speakers drop it.
(function (g) {
  const V = { "अ":"a","आ":"aa","इ":"i","ई":"ee","उ":"u","ऊ":"oo","ऋ":"ri","ए":"e","ऐ":"ai","ओ":"o","औ":"au","ऑ":"o" };
  const S = { "ा":"aa","ि":"i","ी":"ee","ु":"u","ू":"oo","ृ":"ri","े":"e","ै":"ai","ो":"o","ौ":"au","ॉ":"o" };
  const C = { "क":"k","ख":"kh","ग":"g","घ":"gh","ङ":"n","च":"ch","छ":"chh","ज":"j","झ":"jh","ञ":"n",
    "ट":"T","ठ":"Th","ड":"D","ढ":"Dh","ण":"N","त":"t","थ":"th","द":"d","ध":"dh","न":"n",
    "प":"p","फ":"ph","ब":"b","भ":"bh","म":"m","य":"y","र":"r","ल":"l","व":"v",
    "श":"sh","ष":"sh","स":"s","ह":"h" };
  const NUK = { "क":"q","ख":"kh","ग":"g","ज":"z","फ":"f","ड":"R","ढ":"Rh" };
  const PRE = { "क़":"q","ख़":"kh","ग़":"g","ज़":"z","फ़":"f","ड़":"R","ढ़":"Rh" };
  const VIR = "्", ANU = "ं", CBI = "ँ", VIS = "ः", NUKTA = "़";
  const DIG = "०१२३४५६७८९";
  // Split a word into syllable units: { c: consonant sound or "", v: vowel sound, inh: true if the vowel is the silent-able "a" }
  function units(word) {
    const ch = [...word.normalize("NFC")]; const u = [];
    for (let i = 0; i < ch.length; i++) {
      let c = ch[i];
      if (PRE[c] !== undefined || C[c] !== undefined) {
        let s = PRE[c] !== undefined ? PRE[c] : C[c];
        if (ch[i + 1] === NUKTA) { s = NUK[c] || s; i++; }
        const nx = ch[i + 1];
        if (nx === VIR) { u.push({ c: s, v: "", inh: false }); i++; continue; }
        if (S[nx] !== undefined) { u.push({ c: s, v: S[nx], inh: false }); i++; continue; }
        u.push({ c: s, v: "a", inh: true });
      } else if (V[c] !== undefined) u.push({ c: "", v: V[c], inh: false, iv: true });
      else if (c === ANU || c === CBI) { if (u.length) u[u.length - 1].nas = (u[u.length - 1].nas || "") + "N"; else u.push({ raw: "n" }); }
      else if (c === VIS) { if (u.length) u[u.length - 1].v += "h"; }
      else if (DIG.includes(c)) u.push({ raw: String(DIG.indexOf(c)) });
      else if (c === "‌" || c === "‍" || c === NUKTA) {}
      else u.push({ raw: c });
    }
    return u;
  }
  function nasal(next) {
    const n = next && next.c || "";
    if (/^(p|b|m)/.test(n)) return "m";
    return "n";
  }
  function word(w) {
    const u = units(w);
    const syl = u.filter(x => x.raw === undefined);
    // Silent "a": drop it at the end of a word, and in the middle when a vowel comes on both sides (right to left, never two in a row).
    if (syl.length > 1) {
      const last = syl[syl.length - 1];
      if (last.inh && !last.nas) last.v = "";
      for (let i = syl.length - 2; i >= 1; i--) {
        const x = syl[i], prev = syl[i - 1], nx = syl[i + 1];
        if (x.inh && !x.nas && prev.v && !prev.iv && nx.v) { x.v = ""; i--; }
      }
    }
    let out = "";
    u.forEach((x, i) => {
      if (x.raw !== undefined) { out += x.raw; return; }
      out += x.c + x.v;
      if (x.nas) out += nasal(u[i + 1]);
    });
    return out;
  }
  function tr(str) {
    return String(str).split(/([^ऀ-ॿ‌‍]+)/).map(p => /[ऀ-ॿ]/.test(p) ? word(p) : p.replace(/।/g, ".")).join("").replace(/।/g, ".");
  }
  g.translitHi = tr;
})(typeof window !== "undefined" ? window : globalThis);

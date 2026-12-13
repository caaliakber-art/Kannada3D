// Inaaya's Kannada Club: small Gemini proxy.
// The Gemini key lives only in Vercel as the secret env var GEMINI_API_KEY.
// It is never sent to the browser and never stored in the repo.
//
// Safety:
//  1. Only the app's own site may call it (Origin allow-list).
//  2. Only fixed operations are allowed; the browser cannot send its own prompt.
//  3. Size limits on every input.
//  4. Rate limits per visitor and per day.

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "https://caaliakber-art.github.io")
  .split(",").map(s => s.trim()).filter(Boolean);
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
const PER_MIN = Number(process.env.LIMIT_PER_MINUTE || 12);
const PER_DAY = Number(process.env.LIMIT_PER_DAY || 300);

const hits = new Map(); // ip -> [timestamps]
let day = "", dayCount = 0;

function limited(ip) {
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; }
  if (dayCount >= PER_DAY) return "daily";
  const list = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (list.length >= PER_MIN) { hits.set(ip, list); return "minute"; }
  list.push(now); hits.set(ip, list); dayCount++;
  if (hits.size > 5000) hits.clear();
  return "";
}

async function gemini(parts, extra) {
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify(Object.assign({ contents: [{ role: "user", parts }] }, extra || {})),
    }
  );
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error("gemini " + r.status);
    e.status = r.status;
    e.detail = (j && j.error && j.error.status) || "";
    throw e;
  }
  const c = j.candidates && j.candidates[0];
  return ((c && c.content && c.content.parts) || []).map(p => p.text || "").join("").trim();
}

// The fixed list of things the app may ask for. Add new features here only.
const OPS = {
  // Health check: proves the key works. Costs one tiny request.
  async ping() {
    const t = await gemini([{ text: "Reply with the single word OK." }],
      { generationConfig: { maxOutputTokens: 5, temperature: 0 } });
    return { ok: true, model: MODEL, reply: t.slice(0, 10) };
  },
};

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || "";
  const allowed = ALLOWED_ORIGINS.includes(origin);
  if (allowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(allowed ? 204 : 403).end();
  if (!allowed) return res.status(403).json({ error: "origin_not_allowed" });
  if (req.method !== "POST") return res.status(405).json({ error: "post_only" });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "key_not_set" });

  const body = typeof req.body === "string" ? safeParse(req.body) : (req.body || {});
  const op = body && body.op;
  if (!Object.prototype.hasOwnProperty.call(OPS, op)) return res.status(400).json({ error: "unknown_op" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "anon";
  const lim = limited(ip);
  if (lim) return res.status(429).json({ error: "slow_down", which: lim });

  try {
    const out = await OPS[op](body);
    return res.status(200).json(out);
  } catch (e) {
    const s = e.status === 429 ? 429 : e.status === 400 ? 400 : 502;
    return res.status(s).json({ error: "ai_failed", detail: e.detail || String(e.message || "").slice(0, 60) });
  }
};

function safeParse(s) { try { return JSON.parse(s); } catch (e) { return {}; } }

"""Downloads a saved MP3 for every text listed by collect-audio.js (Google Translate voice).
Files go to audio/<lang>/<key>.mp3, and audio/<lang>/have.json lists the keys the app may play.
Usage: python3 tools/fetch-audio.py /tmp/texts.json"""
import json, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
TL = {"hi": "hi", "kn": "kn", "en": "en-IN"}
SPEED = {"hi": "0.8", "kn": "0.8", "en": "1"}

def chunks(t, n=180):
    out = []
    for p in re.split(r"(?<=[.!?।,;:])\s+", t):
        while len(p) > n:
            k = p.rfind(" ", 0, n); k = k if k > 0 else n
            out.append(p[:k]); p = p[k:].lstrip()
        if p.strip(): out.append(p)
    return out

def get(lang, text):
    data = b""
    for part in chunks(text):
        url = "https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=%s&ttsspeed=%s&q=%s" % (TL[lang], SPEED[lang], urllib.parse.quote(part))
        for attempt in range(4):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=30) as r:
                    b = r.read()
                if r.status == 200 and len(b) > 500: data += b; break
            except Exception as e:
                err = e
            time.sleep(1.5 * (attempt + 1))
        else:
            raise RuntimeError("failed: %s %r" % (lang, part))
    return data

def job(x):
    d = os.path.join(ROOT, "audio", x["lang"]); f = os.path.join(d, x["key"] + ".mp3")
    if os.path.exists(f) and os.path.getsize(f) > 500: return x, True
    try:
        b = get(x["lang"], x["text"])
        with open(f, "wb") as fh: fh.write(b)
        return x, True
    except Exception as e:
        print(e, file=sys.stderr); return x, False

items = json.load(open(sys.argv[1]))
for l in {x["lang"] for x in items}: os.makedirs(os.path.join(ROOT, "audio", l), exist_ok=True)
ok = {}
with ThreadPoolExecutor(6) as ex:
    for i, (x, good) in enumerate(ex.map(job, items)):
        if good: ok.setdefault(x["lang"], []).append(x["key"])
        if i % 200 == 0: print(i, "/", len(items), file=sys.stderr)
for l, keys in ok.items():
    json.dump(sorted(set(keys)), open(os.path.join(ROOT, "audio", l, "have.json"), "w"))
print({l: len(k) for l, k in ok.items()}, "of", len(items))

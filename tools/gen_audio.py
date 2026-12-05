"""Pre-generate natural English audio for the app's fixed content with Kokoro (open source, Apache-2.0).
Runs in GitHub Actions. Incremental: existing files are kept. Output: audio/*.mp3 + audio/index.json"""
import json, hashlib, os, subprocess, sys, time
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = lambda n: json.load(open(os.path.join(ROOT, "content", n + ".json"), encoding="utf-8"))
OUT = os.path.join(ROOT, "audio")
os.makedirs(OUT, exist_ok=True)

MAIN = ("af_heart", "en-us")                       # teacher voice for words, phrases, sentences
PAIRS = {"gb": (("bf_emma", "en-gb"), ("bm_george", "en-gb")),
         "us": (("af_heart", "en-us"), ("am_michael", "en-us"))}
SPEED = 0.92

jobs = {}   # key -> (text, voice, lang)
def add(key, text, v):
    text = str(text).strip()
    if text: jobs[key] = (text, v[0], v[1])

words, shadow, phrases, talks, listen, missions = C("words"), C("shadow"), C("phrases"), C("talks"), C("listen"), C("missions")
for lv in words.values():
    for w in lv:
        add("t|" + w[0], w[0], MAIN); add("t|" + w[2], w[2], MAIN)
for lv in shadow.values():
    for s in lv: add("t|" + s[0], s[0], MAIN)
for p in phrases: add("t|" + p[1], p[1], MAIN)

# accent of each listen/talk item = accent of the city that uses it (UK/IE -> gb, else us)
def city_items(arr, c):
    idx = [i for i, x in enumerate(arr) if x["lv"] == c["lv"]]
    return idx[c["k"] * 3: c["k"] * 3 + 3]
acc_l, acc_t = {}, {}
for c in missions:
    g = "gb" if c["accent"] in ("en-GB", "en-IE") else "us"
    for i in city_items(listen, c): acc_l[i] = g
    for i in city_items(talks, c): acc_t[i] = g
for i, it in enumerate(listen):
    g = acc_l.get(i, "gb" if i % 2 == 0 else "us")
    a, b = PAIRS[g]
    for sp, line in it["lines"]:
        add(("A|" if sp != "B" else "B|") + line, line, a if sp != "B" else b)
for i, t in enumerate(talks):
    g = acc_t.get(i, "gb" if i % 2 == 0 else "us")
    partner = PAIRS[g][1] if i % 3 else PAIRS[g][0]
    for tu in t["turns"]:
        add("t|" + tu["bot"], tu["bot"], partner); add("t|" + tu["model"], tu["model"], MAIN)
    add("t|" + t["end"], t["end"], partner)

kok = Kokoro(os.path.join(ROOT, "tools", "kokoro-v1.0.onnx"), os.path.join(ROOT, "tools", "voices-v1.0.bin"))
index = {}
t0 = time.time(); made = 0
for n, (key, (text, voice, lang)) in enumerate(sorted(jobs.items())):
    h = hashlib.sha1(f"{voice}|{lang}|{SPEED}|{text}".encode()).hexdigest()[:16]
    fn = h + ".mp3"; path = os.path.join(OUT, fn)
    if not os.path.exists(path):
        try:
            samples, sr = kok.create(text, voice=voice, speed=SPEED, lang=lang)
        except Exception as e:
            print("FAIL", key, e, file=sys.stderr); continue
        sf.write("/tmp/x.wav", samples, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "/tmp/x.wav", "-ac", "1", "-ar", "24000", "-b:a", "40k", path], check=True)
        made += 1
        if made % 100 == 0: print(made, "new clips", round(time.time() - t0), "s", flush=True)
    index[key] = fn
json.dump(index, open(os.path.join(OUT, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
keep = set(index.values()) | {"index.json"}
for f in os.listdir(OUT):
    if f not in keep: os.remove(os.path.join(OUT, f))
print("done", len(index), "clips,", made, "new")

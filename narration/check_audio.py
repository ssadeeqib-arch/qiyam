"""Check every recitation file Qiyam plays, end to end.

  python check_audio.py surah SHARD SHARDS OUT   # whole-surah files, 3 reciters x 114 (decode, duration, long pauses)
  python check_audio.py verse SHARD SHARDS OUT   # EveryAyah verse files, Alafasy + Al-Dosari (download + decode)
  python check_audio.py cors OUT                 # can browsers save these files properly offline?
"""
import concurrent.futures as cf, json, os, re, subprocess, sys, tempfile, time, urllib.request

COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]
SURAH = {"alafasy": "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/",
         "asim-luhaidan": "https://cdn.mp3quran.net/audio/asim-luhaidan/r1/",
         "yasser-dosari": "https://cdn.mp3quran.net/audio/yasser-dosari/r1/",
         "abdullah-mousa": "https://cdn.mp3quran.net/audio/abdullah-mousa/r1/"}
VERSE = {"alafasy": "https://everyayah.com/data/Alafasy_128kbps/",
         "yasser-dosari": "https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/"}

def fetch(url, path, tries=4):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 Qiyam-check"})
            with urllib.request.urlopen(req, timeout=120) as r, open(path, "wb") as f:
                n = 0
                while True:
                    b = r.read(1 << 16)
                    if not b: break
                    f.write(b); n += len(b)
                want = int(r.headers.get("Content-Length") or 0)
                if want and n != want: raise IOError(f"short read {n}/{want}")
                return {"status": r.status, "bytes": n, "type": r.headers.get("Content-Type", ""), "tries": i + 1}
        except Exception as e:
            last = e; time.sleep(3 * (i + 1))
    return {"error": str(last)}

def probe(path):
    d = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                       capture_output=True, text=True).stdout.strip()
    err = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "null", "-"], capture_output=True, text=True).stderr
    return (float(d) if d else 0.0), [l for l in err.splitlines() if l.strip()][:5]

def silences(path, min_len=5.0):
    out = subprocess.run(["ffmpeg", "-i", path, "-af", f"silencedetect=noise=-38dB:d={min_len}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]
    du = [float(x) for x in re.findall(r"silence_duration: ([\d.]+)", out)]
    return [[round(a, 1), round(b, 1)] for a, b in zip(st, du)]

def timing_end(slug, s):
    p = f"data/timing/{slug}/{s:03d}.json"
    if not os.path.exists(p): return None
    t = json.load(open(p)); return t["v"][-1][1] if t.get("v") else None

def surah(k, n, out):
    only = [x for x in os.environ.get("SLUGS", "").split(",") if x]
    items = [(slug, s) for slug in SURAH if not only or slug in only for s in range(1, 115)]
    items = sorted(items, key=lambda x: -COUNTS[x[1] - 1])[k::n]
    res = []
    for slug, s in items:
        with tempfile.TemporaryDirectory() as tmp:
            p = os.path.join(tmp, "a.mp3"); r = fetch(f"{SURAH[slug]}{s:03d}.mp3", p)
            r.update(slug=slug, s=s)
            if "error" not in r:
                r["dur"], r["decode_errors"] = probe(p)
                r["pauses"] = silences(p)
                te = timing_end(slug, s)
                if te: r["timing_end"] = te; r["past_end"] = round(te - r["dur"], 1)
        res.append(r); print(json.dumps(r)[:300], flush=True)
    json.dump(res, open(os.path.join(out, f"surah-{k}.json"), "w"))

def verse(k, n, out):
    items = [(slug, s, a) for slug in VERSE for s in range(1, 115) for a in range(1, COUNTS[s - 1] + 1)][k::n]
    res = []
    def one(it):
        slug, s, a = it
        with tempfile.TemporaryDirectory() as tmp:
            p = os.path.join(tmp, "a.mp3"); r = fetch(f"{VERSE[slug]}{s:03d}{a:03d}.mp3", p)
            r.update(slug=slug, s=s, a=a)
            if "error" not in r:
                r["dur"], r["decode_errors"] = probe(p)
                if r["dur"] < 0.5 or r["decode_errors"]: r["bad"] = True
            return r
    with cf.ThreadPoolExecutor(8) as ex:
        for r in ex.map(one, items):
            if "error" in r or r.get("bad"): res.append(r); print(json.dumps(r), flush=True)
    print(f"verse shard {k}: {len(items)} files, {len(res)} problems", flush=True)
    json.dump({"checked": len(items), "problems": res}, open(os.path.join(out, f"verse-{k}.json"), "w"))

def vol(path, a, d):
    out = subprocess.run(["ffmpeg", "-ss", f"{a:.2f}", "-t", f"{max(0.3, d):.2f}", "-i", path, "-af", "volumedetect", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    m = re.search(r"mean_volume: (-?[\d.]+) dB", out)
    return float(m.group(1)) if m else -91.0

def gaps(k, n, out):
    """Loudness of every break of 2.5 s or more between Sheikh Asim's verses, compared with his recitation."""
    res = {}
    for s in sorted(range(1, 115), key=lambda s: -COUNTS[s - 1])[k::n]:
        t = json.load(open(f"data/timing/asim-luhaidan/{s:03d}.json"))
        seq = ([t["b"]] if t.get("b") else []) + t["v"]
        cand = [(i, seq[i - 1][1], seq[i][0] - seq[i - 1][1]) for i in range(1, len(seq)) if seq[i][0] - seq[i - 1][1] >= 2.5]
        if not cand: continue
        with tempfile.TemporaryDirectory() as tmp:
            p = os.path.join(tmp, "a.mp3"); r = fetch(f"{SURAH['asim-luhaidan']}{s:03d}.mp3", p)
            if "error" in r: print("FAILED", s, r); continue
            rows = []
            for i, a, d in cand:
                pv = seq[i - 1]; speech = vol(p, max(pv[0], pv[1] - 6), min(6, pv[1] - pv[0]))
                g = vol(p, a + 0.3, d - 0.6)
                rows.append([round(a, 2), round(d, 2), round(g, 1), round(speech, 1)])
            res[s] = rows
        print("GAPS", s, rows, flush=True)
    json.dump(res, open(os.path.join(out, f"gaps-{k}.json"), "w"))

def cors(out):
    rep = {}
    for name, url in [("mp3quran", SURAH["asim-luhaidan"] + "001.mp3"), ("everyayah", VERSE["alafasy"] + "001001.mp3")]:
        req = urllib.request.Request(url, method="GET", headers={"Origin": "https://ssadeeqib-arch.github.io", "Range": "bytes=0-1"})
        with urllib.request.urlopen(req, timeout=60) as r:
            rep[name] = {"status": r.status, "acao": r.headers.get("Access-Control-Allow-Origin"), "ranges": r.headers.get("Accept-Ranges"),
                         "content_range": r.headers.get("Content-Range")}
    print("CORS", json.dumps(rep), flush=True)
    json.dump(rep, open(os.path.join(out, "cors.json"), "w"))

if __name__ == "__main__":
    mode = sys.argv[1]
    out = sys.argv[-1]; os.makedirs(out, exist_ok=True)
    if mode == "surah": surah(int(sys.argv[2]), int(sys.argv[3]), out)
    elif mode == "verse": verse(int(sys.argv[2]), int(sys.argv[3]), out)
    elif mode == "cors": cors(out)
    elif mode == "gaps": gaps(int(sys.argv[2]), int(sys.argv[3]), out)

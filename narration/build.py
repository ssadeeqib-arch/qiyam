"""Plan and record Qiyam's English narration.

  python build.py plan                 -> prints the work list summary
  python build.py run SHARD SHARDS OUT -> records this shard's share into OUT/
  python build.py index AUDIO_DIR      -> writes AUDIO_DIR/tafsir-ik/index.json

Translation: Sahih International (api.alquran.cloud en.sahih), one file per verse: audio/en/SSSAAA.mp3
Tafsir: Ibn Kathir (spa5k tafsir_api), one file per commentary passage: audio/tafsir-ik/SSS_AAA.mp3
The list of surahs/verses whose tafsir is narrated lives in queue.json.
"""
import json, os, re, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TAFSIR_URL = "https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/en-tafisr-ibn-kathir/{s}.json"
COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]

def get(url, tries=5):
    for i in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=60) as r: return json.load(r)
        except Exception as e:
            if i == tries - 1: raise
            time.sleep(3 * (i + 1))

def parse_ranges(items):
    """[1, "2:255-257", "78-114"] -> {surah: set(verses)}"""
    out = {}
    for it in items:
        it = str(it).strip()
        m = re.fullmatch(r"(\d+):(\d+)(?:-(\d+))?", it)
        if m:
            s, a = int(m[1]), int(m[2]); b = int(m[3] or a)
            out.setdefault(s, set()).update(range(a, b + 1)); continue
        m = re.fullmatch(r"(\d+)(?:-(\d+))?", it)
        if m:
            for s in range(int(m[1]), int(m[2] or m[1]) + 1):
                out.setdefault(s, set()).update(range(1, COUNTS[s - 1] + 1))
    return out

def tafsir_groups(s):
    """Ibn Kathir repeats one passage's commentary on every verse it covers; collapse to (start, end, text)."""
    d = get(TAFSIR_URL.format(s=s))
    groups, prev = [], None
    for i, x in enumerate(d):
        a = int(x.get("ayah") or i + 1); t = (x.get("text") or "").strip()
        if t and t == prev: groups[-1][1] = a
        elif t: groups.append([a, a, t])
        prev = t
    return groups

def existing():
    have = set()
    for sub in ("en", "tafsir-ik"):
        d = os.path.join(ROOT, "audio", sub)
        if os.path.isdir(d): have.update(f"{sub}/{f}" for f in os.listdir(d))
    lst = os.path.join(HERE, "existing.txt")          # written by the workflow from git ls-files
    if os.path.exists(lst):
        have.update(l.strip().replace("audio/", "", 1) for l in open(lst) if l.strip())
    return have

def plan():
    have = existing()
    q = json.load(open(os.path.join(HERE, "queue.json")))
    items = []
    if q.get("translation", True):
        data = get("https://api.alquran.cloud/v1/quran/en.sahih")["data"]["surahs"]
        for su in data:
            for ay in su["ayahs"]:
                name = f"en/{su['number']:03d}{ay['numberInSurah']:03d}.mp3"
                if name not in have: items.append((len(ay["text"].split()), name, ay["text"]))
    for s, verses in sorted(parse_ranges(q.get("tafsir_ibn_kathir", [])).items()):
        for a, b, t in tafsir_groups(s):
            if verses & set(range(a, b + 1)):
                name = f"tafsir-ik/{s:03d}_{a:03d}.mp3"
                if name not in have: items.append((len(t.split()), name, t))
    items.sort(key=lambda x: (-x[0], x[1]))
    return items

def shard_of(items, n):
    loads, shards = [0] * n, [[] for _ in range(n)]
    for it in items:                                   # longest first onto the lightest shard
        i = loads.index(min(loads)); shards[i].append(it); loads[i] += it[0] + 8
    return shards, loads

def run(k, n, out):
    sys.path.insert(0, HERE)
    from narrate import Narrator, save_mp3
    items = plan(); mine = shard_of(items, n)[0][k]
    print(f"shard {k}/{n}: {len(mine)} files, {sum(i[0] for i in mine)} words of {len(items)} files total", flush=True)
    nar = Narrator("am_michael", 0.9, os.path.join(HERE, "model"))
    t0 = time.time()
    for j, (w, name, text) in enumerate(mine):
        path = os.path.join(out, name); os.makedirs(os.path.dirname(path), exist_ok=True)
        try:
            if name.startswith("en/"): a, sr = nar.speak(text, lead=0.12, tail=0.35)
            else: a, sr = nar.speak(text)
            save_mp3(a, sr, path)
        except Exception as e:
            print("FAILED", name, e, flush=True); continue
        if j % 25 == 0: print(f"  {j+1}/{len(mine)} {name} {time.time()-t0:.0f}s", flush=True)

def index(audio_dir):
    q = json.load(open(os.path.join(HERE, "queue.json")))
    files = set(os.listdir(os.path.join(audio_dir, "tafsir-ik"))) if os.path.isdir(os.path.join(audio_dir, "tafsir-ik")) else set()
    lst = os.path.join(HERE, "existing.txt")
    if os.path.exists(lst): files |= {os.path.basename(l.strip()) for l in open(lst) if "tafsir-ik/" in l}
    idx = {}
    for s in sorted(parse_ranges(q.get("tafsir_ibn_kathir", []))):
        g = [[a, b] for a, b, _ in tafsir_groups(s) if f"{s:03d}_{a:03d}.mp3" in files]
        if g: idx[str(s)] = g
    os.makedirs(os.path.join(audio_dir, "tafsir-ik"), exist_ok=True)
    json.dump(idx, open(os.path.join(audio_dir, "tafsir-ik", "index.json"), "w"), separators=(",", ":"))
    print("index:", {k: len(v) for k, v in idx.items()})

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "plan":
        it = plan(); sh, loads = shard_of(it, int(sys.argv[2]) if len(sys.argv) > 2 else 20)
        print(len(it), "files,", sum(i[0] for i in it), "words; shard loads:", loads)
    elif cmd == "run": run(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif cmd == "index": index(sys.argv[2])

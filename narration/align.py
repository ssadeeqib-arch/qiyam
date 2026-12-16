"""Find where each verse starts and ends in a reciter's whole-surah recordings.

Forced alignment (ctc-forced-aligner, MMS model) of the known Quran text against the audio.
Long surahs are aligned in overlapping windows so memory stays small.

  python align.py run SLUG BASE_URL SHARD SHARDS SURAHS OUTDIR
  python align.py validate OUTDIR SURAHS        # Alafasy: compare with mp3quran's published timings
Output per surah: {"s": n, "b": [start, end] | null, "v": [[start, end], ...]}  (seconds)
"""
import json, math, os, re, subprocess, sys, tempfile, time, urllib.request
import torch
from ctc_forced_aligner import (load_audio, load_alignment_model, generate_emissions,
                                preprocess_text, get_alignments, get_spans, postprocess_results)

COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]
BISM = "بسم الله الرحمن الرحيم"
LETTER = {"ا": "ألف", "ل": "لام", "م": "ميم", "ص": "صاد", "ر": "را", "ك": "كاف", "ه": "ها", "ي": "يا",
          "ع": "عين", "ط": "طا", "س": "سين", "ح": "حا", "ق": "قاف", "ن": "نون"}
MUQ = {"الم", "المص", "الر", "المر", "كهيعص", "طه", "طسم", "طس", "يس", "ص", "حم", "عسق", "ق", "ن"}

def get(url, tries=5):
    for i in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=120) as r: return json.load(r)
        except Exception:
            if i == tries - 1: raise
            time.sleep(4 * (i + 1))

_TEXT = None
def surah_text(s):
    global _TEXT
    if _TEXT is None:
        _TEXT = get("https://api.alquran.cloud/v1/quran/quran-simple-clean")["data"]["surahs"]
    return [a["text"] for a in _TEXT[s - 1]["ayahs"]]

def spoken(words):
    """Disjoined letters (Alif Lam Mim ...) are recited by their names."""
    out = []
    for w in words:
        if w in MUQ: out.extend(LETTER.get(ch, ch) for ch in w)
        else: out.append(w)
    return out

def units(s):
    """List of (verse_index, word); verse 0 is the Bismillah (surahs other than 1 and 9)."""
    verses = surah_text(s)
    if s != 1 and verses[0].startswith(BISM + " ") and s != 9:   # some sources glue it to verse 1
        verses[0] = verses[0][len(BISM) + 1:]
    seq = []
    if s not in (1, 9): seq += [(0, w) for w in BISM.split()]
    for i, v in enumerate(verses, 1):
        ws = v.split()
        if i <= 2: ws = spoken(ws)
        seq += [(i, w) for w in ws]
    return seq

MODEL = None
def model():
    global MODEL
    if MODEL is None: MODEL = load_alignment_model("cpu", dtype=torch.float32)
    return MODEL

def align_words(emissions, words, tok):
    tokens_starred, text_starred = preprocess_text(" ".join(words), romanize=True, language="ara")
    segments, scores, blank = get_alignments(emissions, tokens_starred, tok)
    spans = get_spans(tokens_starred, segments, blank)
    res = postprocess_results(text_starred, spans, STRIDE, scores)
    if len(res) != len(words):
        raise RuntimeError(f"word count mismatch {len(res)} vs {len(words)}")
    return [(r["start"], r["end"]) for r in res]

STRIDE = None
def align_file(path, seq):
    global STRIDE
    m, tok = model()
    wav = load_audio(path, m.dtype, m.device)
    dur = wav.shape[-1] / 16000
    em, STRIDE = generate_emissions(m, wav, batch_size=8)
    T = em.shape[0]; fps = T / dur
    words = [w for _, w in seq]
    chars = [len(w) + 1 for w in words]
    cum = [0]
    for c in chars: cum.append(cum[-1] + c)
    times = [None] * len(words)
    toks, _ = preprocess_text(" ".join(words), romanize=True, language="ara")
    if T * (2 * len(toks) + 1) < 6e9:                  # fits in memory: align the whole surah in one go
        times = align_words(em, words, tok)
    else:
        rate = cum[-1] / dur                            # characters per second, whole surah
        WIN, MARGIN, SLACK = 600.0, 130.0, 1.3
        t0, w0 = 0.0, 0
        while w0 < len(words):
            last = t0 + WIN >= dur - 1
            tend = dur if last else t0 + WIN
            if last: w1 = len(words)
            else:
                target = cum[w0] + rate * (tend - t0) * SLACK
                w1 = next((k for k in range(w0 + 1, len(words) + 1) if cum[k] >= target), len(words))
            f0, f1 = int(t0 * fps), min(T, int(tend * fps))
            got = align_words(em[f0:f1], words[w0:w1], tok)
            got = [(a + f0 / fps, b + f0 / fps) for a, b in got]
            if last or w1 == len(words) and got[-1][1] < tend - MARGIN:
                for k, g in enumerate(got): times[w0 + k] = g
                break
            keep = [k for k, (a, b) in enumerate(got) if b <= tend - MARGIN]
            n = (keep[-1] + 1) if keep else 1
            for k in range(n): times[w0 + k] = got[k]
            w0 += n
            t0 = max(t0 + 1.0, times[w0 - 1][1] - 0.3)
    # verse boundaries: a verse starts at its first word and ends where the next verse starts
    first, last = {}, {}
    for (v, _), t in zip(seq, times):
        first.setdefault(v, t[0]); last[v] = t[1]
    nv = max(v for v, _ in seq)
    def span(v):
        a = max(0.0, first[v] - 0.12)
        b = last[v] + 0.45
        if v + 1 in first: b = first[v + 1] - 0.08   # run to the next verse, so repeated recitation is never cut
        return [round(a, 2), round(min(b, dur), 2)]
    letters = {}
    for v, w in seq: letters[v] = letters.get(v, 0) + len(w)
    sus = [v for v in range(1, nv + 1) if not (0.09 <= (last[v] - first[v]) / max(1, letters[v]) <= 1.0)]
    return {"ver": 3, "b": span(0) if 0 in first else None, "v": [span(v) for v in range(1, nv + 1)], "d": round(dur, 2), "q": sus}

def fetch_mp3(url, tmp):
    mp3 = os.path.join(tmp, "a.mp3"); wav = os.path.join(tmp, "a.wav")
    for i in range(5):
        try:
            urllib.request.urlretrieve(url, mp3); break
        except Exception:
            if i == 4: raise
            time.sleep(5 * (i + 1))
    print(f"BYTES {url} {os.path.getsize(mp3)}", flush=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-ac", "1", "-ar", "16000", wav], check=True)
    return wav

def parse(spec):
    out = []
    for part in str(spec).split(","):
        part = part.strip()
        if not part: continue
        a, _, b = part.partition("-"); out += list(range(int(a), int(b or a) + 1))
    return out

def shard(surahs, k, n):
    """Balance by verse count (a proxy for length)."""
    loads, buckets = [0] * n, [[] for _ in range(n)]
    for s in sorted(surahs, key=lambda s: -COUNTS[s - 1]):
        i = loads.index(min(loads)); buckets[i].append(s); loads[i] += COUNTS[s - 1] + 20
    return sorted(buckets[k])

def run(slug, base, k, n, spec, out):
    os.makedirs(out, exist_ok=True)
    def done(s):
        p = f"data/timing/{slug}/{s:03d}.json"
        return os.path.exists(p) and json.load(open(p)).get("ver", 1) >= 2
    todo = [s for s in parse(spec) if not done(s)]
    for s in shard(todo, k, n):
        t = time.time()
        with tempfile.TemporaryDirectory() as tmp:
            try:
                r = align_file(fetch_mp3(f"{base}{s:03d}.mp3", tmp), units(s))
            except Exception as e:
                print(f"FAILED surah {s}: {e}", flush=True); continue
        r["s"] = s
        json.dump(r, open(os.path.join(out, f"{s:03d}.json"), "w"), separators=(",", ":"))
        print(f"surah {s}: {len(r['v'])} verses, {r['d']:.0f}s audio, {time.time()-t:.0f}s, suspect verses {r['q']}", flush=True)

def validate(out, spec):
    """Align Alafasy and compare verse starts with mp3quran's published timings (read 123)."""
    if not parse(spec): return
    os.makedirs(out, exist_ok=True)
    report = {}
    for s in parse(spec):
        with tempfile.TemporaryDirectory() as tmp:
            r = align_file(fetch_mp3(f"https://cdn.mp3quran.net/audio/mishary-alafasy/r1/{s:03d}.mp3", tmp), units(s))
        ref = {x["ayah"]: x["start_time"] / 1000 for x in get(f"https://www.mp3quran.net/api/v3/ayat_timing?surah={s}&read=123")}
        errs = [abs(r["v"][a - 1][0] + 0.12 - ref[a]) for a in ref if 1 <= a <= len(r["v"])]
        errs.sort()
        rep = {"verses": len(errs), "median": round(errs[len(errs)//2], 2), "p90": round(errs[int(len(errs)*.9)], 2),
               "max": round(errs[-1], 2), "within_0.5s": round(sum(e <= 0.5 for e in errs) / len(errs), 3)}
        report[s] = rep
        print("VALIDATE", s, rep, flush=True)
    json.dump(report, open(os.path.join(out, "validation.json"), "w"), indent=1)

def official(out):
    """Copy mp3quran's published verse timings (Alafasy 123, Yasser Al-Dosari 92) into our format."""
    for slug, read in (("alafasy", 123), ("yasser-dosari", 92)):
        d = os.path.join(out, slug); os.makedirs(d, exist_ok=True)
        for s in range(1, 115):
            try: rows = get(f"https://www.mp3quran.net/api/v3/ayat_timing?surah={s}&read={read}")
            except Exception as e: print("FAILED official", slug, s, e, flush=True); continue
            by = {int(x["ayah"]): (x["start_time"] / 1000, x["end_time"] / 1000) for x in rows}
            v = [[round(by[a][0], 2), round(by[a][1], 2)] for a in range(1, COUNTS[s - 1] + 1) if a in by]
            if len(v) != COUNTS[s - 1]: print("incomplete", slug, s, len(v), flush=True); continue
            b = [round(by[0][0], 2), round(by[0][1], 2)] if 0 in by else None
            json.dump({"s": s, "b": b, "v": v}, open(os.path.join(d, f"{s:03d}.json"), "w"), separators=(",", ":"))
        print("official", slug, "done", flush=True)

if __name__ == "__main__":
    if sys.argv[1] == "official": official(sys.argv[2]); sys.exit()
    if sys.argv[1] == "run": run(sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), sys.argv[6], sys.argv[7])
    elif sys.argv[1] == "validate": validate(sys.argv[2], sys.argv[3])

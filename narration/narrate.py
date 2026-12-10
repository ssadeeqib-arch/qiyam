"""Qiyam narration engine: clean English Quran/tafsir text, fix Islamic-term pronunciation,
and read it in a calm, unhurried mentoring style with natural pauses."""
import re, subprocess, sys, tempfile, os
import numpy as np

# Pronunciation guide (IPA) for Arabic names and Islamic terms. Longest phrases first.
PRON = {
    "sallallahu alayhi wa sallam": "sˌɑllɐllˈɑːhu ʔɐlˈɑjhi wɐ sˈɐllɐm",
    "ayat al-kursi": "ˈɑːjɐtʊl kˈʊɹsi",
    "abu al-mundhir": "ˈɑbʊl mˈʊnðɪɹ",
    "abu hurayrah": "ˈɑbuː hʊɹˈɑɪɹɐ",
    "abu bakr": "ˈɑbuː bˈɐkɹ",
    "abu dawud": "ˈɑbuː dɑːwˈuːd",
    "ibn kathir": "ˈɪbn kɐθˈiːɹ",
    "ibn majah": "ˈɪbn mˈɑːdʒɐ",
    "ibn abbas": "ˈɪbn ʔɐbbˈɑːs",
    "ibn 'abbas": "ˈɪbn ʔɐbbˈɑːs",
    "ibn mas'ud": "ˈɪbn mɐsʔˈuːd",
    "allah's": "ɐllˈɑːz", "allah": "ɐllˈɑː",
    "qur'an": "kʊɹʔˈɑːn", "quran": "kʊɹʔˈɑːn", "qur'anic": "kʊɹʔˈɑːnɪk",
    "hadiths": "hɐdˈiːθs", "hadith": "hɐdˈiːθ",
    "ayat": "ˈɑːjɑːt", "ayah": "ˈɑːjɐ", "kursi": "kˈʊɹsi",
    "muhammad": "mʊhˈæmmɐd", "tafsir": "tɐfsˈiːɹ", "sahih": "sɐhˈiːh",
    "imam": "ɪmˈɑːm", "ahmad": "ˈɑhmɐd", "ubayy": "ʔʊbˈɑɪj", "ka'b": "kˈɑʔb",
    "taghut": "tˌɑːɣˈuːt", "jibril": "dʒɪbɹˈiːl", "jannah": "dʒˈɐnnɐ",
    "iman": "ʔiːmˈɑːn", "islam": "ʔɪslˈɑːm", "salah": "sɐlˈɑː", "surah": "sˈuːɹɐ",
    "sunnah": "sˈʊnnɐ", "shaytan": "ʃɐjtˈɑːn", "tawhid": "tɐwhˈiːd", "ummah": "ʔˈʊmmɐ",
    "bukhari": "bʊχˈɑːɹi", "tirmidhi": "tɪɹmˈɪði", "nasa'i": "nɐsˈɑːʔi",
    "makkah": "mˈɐkkɐ", "madinah": "mɐdˈiːnɐ", "musa": "mˈuːsɑː", "ibrahim": "ʔɪbɹɑːhˈiːm",
    "ka'bah": "kˈɑʔbɐ", "akhirah": "ʔˈɑːχɪɹɐ", "zakah": "zɐkˈɑː", "ramadan": "ɹɐmɐdˈɑːn",
    "hajj": "hˈɐdʒ", "hijrah": "hˈɪdʒɹɐ", "'umar": "ʔˈʊmɐɹ", "umar": "ʔˈʊmɐɹ",
    "'aishah": "ʔˈɑːʔɪʃɐ", "aishah": "ʔˈɑːʔɪʃɐ", "'ali": "ʔˈɐli", "uthman": "ʔʊθmˈɑːn",
    "mundhir": "mˈʊnðɪɹ", "bin": "bɪn", "ibn": "ˈɪbn", "rasul": "ɹɐsˈuːl",
    "dunya": "dˈʊnjɑː", "du'a": "dʊʔˈɑː", "dua": "dʊʔˈɑː", "zakat": "zɐkˈɑːt",
    "shirk": "ʃˈɪɹk", "kufr": "kˈʊfɹ", "taqwa": "tˈɐqwɑː", "mushrikin": "mʊʃɹɪkˈiːn",
    "quraysh": "kʊɹˈɑɪʃ", "an-nas": "ɐnnˈɑːs", "al-falaq": "ɐlfˈɐlɐq", "jinn": "dʒˈɪnn",
    "al-ikhlas": "ɐlʔɪχlˈɑːs", "al-kawthar": "ɐlkˈɑwθɐɹ", "al-mulk": "ɐlmˈʊlk", "al-kahf": "ɐlkˈɐhf",
    "ar-rahman": "ɐɹɹɐχmˈɑːn", "al-waqi'ah": "ɐlwˈɑːqɪʔɐ", "ya-sin": "jɑːsˈiːn", "al-fatihah": "ɐlfˈɑːtɪhɐ",
    "ibn jarir": "ˈɪbn dʒɐɹˈiːɹ", "at-tabari": "ɐttˈɑbɐɹi", "mujahid": "mʊdʒˈɑːhɪd", "qatadah": "qɐtˈɑːdɐ",
    "ikrimah": "ʔˈɪkɹɪmɐ", "al-hasan": "ɐlhˈɐsɐn", "sa'id": "sɐʔˈiːd", "jubayr": "dʒʊbˈɐjɹ",
    "anas": "ʔˈɐnɐs", "malik": "mˈɑːlɪk", "jabir": "dʒˈɑːbɪɹ", "khadijah": "χɐdˈiːdʒɐ", "fatimah": "fˈɑːtɪmɐ", "isra'il": "ʔɪsɹɑːʔˈiːl", "jahannam": "dʒɐhˈɐnnɐm",
}
PRON["subhanahu wa ta'ala"] = "sʊbhˈɑːnɐhuː wɐ tɐʔˈɑːlɑː"
_keys = sorted(PRON, key=len, reverse=True)
_rx = re.compile(r"(?<![\w])(" + "|".join(re.escape(k) for k in _keys) + r")(?![\w'])", re.I)

ARABIC = re.compile(r"[؀-ۿݐ-ݿࢠ-ࣿﭐ-ﷹﷻ-﷿ﹰ-﻿]+")

def clean(t: str) -> str:
    t = t.replace("\r", "")
    t = re.sub(r"\s*ﷺ\s*", ", peace and blessings be upon him, ", t)   # ﷺ
    t = re.sub(r"\s*ﷻ\s*", " ", t)
    t = t.replace("`", "'").replace("’", "'").replace("‘", "'")
    t = ARABIC.sub(" ", t)
    t = re.sub(r"(?<![\w])'(?=[A-Z])", "", t)                              # 'Ubayy -> Ubayy (ayn mark)
    t = re.sub(r"([A-Za-z])\s*$", r"\1.", t)
    t = re.sub(r"\(\s*\d+(?:\s*[-–:]\s*\d+)*\s*\)", " ", t)               # (255), (2:255)
    t = re.sub(r"\[([^\]]*)\]", r"\1", t)                                    # [all] -> all
    t = re.sub(r"\(\s*\)", " ", t)
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" *\n *", "\n", t)
    t = re.sub(r",\s*,", ",", t)
    t = re.sub(r"\s+([,.;:!?])", r"\1", t)
    t = re.sub(r"([,;:])(?=[^\s\d])", r"\1 ", t)
    t = re.sub(r"\n{2,}", "\n\n", t)
    return t.strip()

def paragraphs(t):
    ps = [p.strip() for p in re.split(r"\n+", t) if re.search(r"[A-Za-z]", p)]
    return [p if re.search(r"[.!?:;\"”')]$", p) else p + "." for p in ps]

def sentences(p):
    parts = re.split(r'(?<=[.!?])["”)]?\s+(?=["“(]?[A-Z])', p)
    out = []
    for s in parts:
        s = s.strip()
        if not s: continue
        # keep each piece a comfortable length for natural prosody
        while len(s) > 380:
            cut = max(s.rfind(", ", 0, 300), s.rfind("; ", 0, 300))
            if cut < 120: cut = s.rfind(" ", 0, 300)
            out.append(s[:cut + 1].strip()); s = s[cut + 1:].strip()
        out.append(s)
    return out

class Narrator:
    def __init__(self, voice="am_michael", speed=0.9, model_dir=os.path.dirname(os.path.abspath(__file__))):
        from kokoro_onnx import Kokoro
        self.k = Kokoro(os.path.join(model_dir, "kokoro-v1.0.onnx"), os.path.join(model_dir, "voices-v1.0.bin"))
        self.voice, self.speed = voice, speed
        self.lang = "en-gb" if voice.startswith("b") else "en-us"

    def phonemes(self, s):
        out, pos = [], 0
        for m in _rx.finditer(s):
            if m.start() > pos: out.append(self.k.tokenizer.phonemize(s[pos:m.start()], self.lang))
            out.append(PRON[m.group(1).lower()]); pos = m.end()
        if pos < len(s): out.append(self.k.tokenizer.phonemize(s[pos:], self.lang))
        ph = " ".join(x.strip() for x in out if x.strip())
        ph = re.sub(r"\s+([,.;:!?])", r"\1", ph)
        return ph[:500]

    def speak(self, text, sent_gap=0.42, para_gap=0.9, lead=0.25, tail=0.5):
        import numpy as np
        sr = 24000
        chunks = [np.zeros(int(lead * sr), np.float32)]
        for pi, p in enumerate(paragraphs(clean(text))):
            if pi: chunks.append(np.zeros(int(para_gap * sr), np.float32))
            for si, s in enumerate(sentences(p)):
                if si: chunks.append(np.zeros(int(sent_gap * sr), np.float32))
                a, sr = self.k.create(self.phonemes(s), voice=self.voice, speed=self.speed, is_phonemes=True)
                chunks.append(a.astype(np.float32))
        chunks.append(np.zeros(int(tail * sr), np.float32))
        return np.concatenate(chunks), sr

def save_mp3(audio, sr, path, kbps=32):
    import soundfile as sf
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f: wav = f.name
    sf.write(wav, audio, sr)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", "loudnorm=I=-18:TP=-1.5:LRA=7",
                    "-ar", "24000", "-ac", "1", "-b:a", f"{kbps}k", path], check=True)
    os.unlink(wav)

if __name__ == "__main__":
    voice, inp, out = sys.argv[1], sys.argv[2], sys.argv[3]
    n = Narrator(voice)
    a, sr = n.speak(open(inp).read())
    save_mp3(a, sr, out)
    print(out, round(len(a) / sr, 1), "s")

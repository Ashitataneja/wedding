"""Generate tiny placeholder sounds (synthesised here, so no licence issues).
Replace the files in public/sound/ with real recordings when ready; keep the names.
Usage: python3 scripts/make_placeholder_sounds.py
"""
import os, wave
import numpy as np

SR = 22050
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "sound")
os.makedirs(OUT, exist_ok=True)


def save(name, x):
    x = np.clip(x / (np.abs(x).max() + 1e-9) * 0.8, -1, 1)
    with wave.open(os.path.join(OUT, name + ".wav"), "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def t(sec):
    return np.arange(int(SR * sec)) / SR


def env(tt, decay):
    return np.exp(-tt * decay)


# chime: small temple bell, inharmonic partials
tt = t(1.6)
save("chime", sum(a * np.sin(2 * np.pi * f * tt) for f, a in [(1320, 1), (2640 * 1.01, .5), (3960 * 1.03, .25), (880, .3)]) * env(tt, 3.2))

# petal: soft airy swish
tt = t(0.7)
n = np.random.default_rng(1).standard_normal(len(tt))
n = np.convolve(n, np.ones(30) / 30, "same")
save("petal", n * np.sin(np.pi * tt / tt[-1]) ** 2 * 0.6)


def drum(f0, dur, decay):
    tt = t(dur)
    f = f0 * (1 + 0.6 * env(tt, 30))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(tt, decay)


def seq(hits, total):
    out = np.zeros(int(SR * total))
    for at, x in hits:
        i = int(at * SR); out[i:i + len(x)] += x[: len(out) - i]
    return out


# dholak: dha-ge-na pattern
lo, hi = drum(90, .5, 9), drum(300, .2, 25)
save("dholak", seq([(0, lo), (.22, hi), (.33, hi), (.55, lo), (.66, lo + 0), (.88, hi)], 1.3))

# trumpet: brassy saw blare
tt = t(0.9)
saw = sum(np.sin(2 * np.pi * 466 * k * tt) / k for k in range(1, 12))
save("trumpet", saw * np.minimum(1, tt * 20) * env(tt, 2))

# elephant: rising-falling nasal blare
tt = t(1.2)
f = 300 + 500 * np.sin(np.pi * tt / tt[-1])
ph = np.cumsum(f) / SR * 2 * np.pi
save("elephant", (np.sign(np.sin(ph)) * .4 + np.sin(2 * ph) * .6) * np.sin(np.pi * tt / tt[-1]))

# sangeet: 8-second loop, dholak groove plus a simple melody (placeholder only)
beat = 0.45
hits = []
for i in range(int(8 / beat)):
    hits.append((i * beat, lo if i % 2 == 0 else hi))
groove = seq(hits, 8.2)
notes = [523, 587, 659, 587, 523, 440, 494, 523] * 3
mel = np.zeros_like(groove)
for i, fq in enumerate(notes):
    tt = t(beat * 0.95)
    s = int(i * beat * SR)
    if s + len(tt) > len(mel): break
    mel[s:s + len(tt)] += np.sin(2 * np.pi * fq * tt) * env(tt, 4) * .5
save("sangeet", groove + mel)
print("written to", OUT)

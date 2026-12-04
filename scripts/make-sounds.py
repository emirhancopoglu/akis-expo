"""Synthesises the game's chiptune sounds into assets/sfx/*.wav.

GDD: lo-fi chiptune; an official march-like jingle for the morning bulletin, a
minimal pulse during the shift, rain always, the mother's cough at night. AKIŞ's
notification is the first three notes of the main theme (A C E).
Re-run after tweaking:  python scripts/make-sounds.py
"""
import math
import os
import random
import struct
import wave

RATE = 22050
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "sfx")
random.seed(417)


def note(name):
    names = {"C": -9, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}
    semis = names[name[0]] + (int(name[-1]) - 4) * 12
    return 440.0 * 2 ** (semis / 12)


def silence(sec):
    return [0.0] * int(RATE * sec)


def square(freq, sec, vol=0.3, duty=0.5, decay=6.0, freq_end=None):
    n = int(RATE * sec)
    out, phase = [], 0.0
    for i in range(n):
        t = i / n
        f = freq if freq_end is None else freq + (freq_end - freq) * t
        phase = (phase + f / RATE) % 1.0
        env = math.exp(-decay * t) * min(1.0, i / 60)
        out.append(vol * env * (1.0 if phase < duty else -1.0))
    return out


def triangle(freq, sec, vol=0.3, decay=3.0):
    n = int(RATE * sec)
    out = []
    for i in range(n):
        p = (i * freq / RATE) % 1.0
        env = math.exp(-decay * i / n) * min(1.0, i / 60)
        out.append(vol * env * (4 * abs(p - 0.5) - 1))
    return out


def noise(sec, vol=0.2, decay=20.0, smooth=0.0):
    n = int(RATE * sec)
    out, last = [], 0.0
    for i in range(n):
        last = smooth * last + (1 - smooth) * random.uniform(-1, 1)
        out.append(vol * last * math.exp(-decay * i / n))
    return out


def sine(freq, sec, vol=0.5, decay=8.0):
    n = int(RATE * sec)
    return [vol * math.exp(-decay * i / n) * math.sin(2 * math.pi * freq * i / RATE) for i in range(n)]


def mix(*tracks):
    n = max(len(t) for t in tracks)
    return [sum(t[i] for t in tracks if i < len(t)) for i in range(n)]


def place(track, start_sec, clip):
    s = int(start_sec * RATE)
    need = s + len(clip)
    if len(track) < need:
        track.extend([0.0] * (need - len(track)))
    for i, v in enumerate(clip):
        track[s + i] += v
    return track


def save(name, samples):
    os.makedirs(OUT, exist_ok=True)
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32000)) for s in samples))


# Notification motif: A C E, bright and short.
notify = []
for i, n_ in enumerate(["A5", "C6", "E6"]):
    place(notify, i * 0.09, square(note(n_), 0.12, vol=0.22, duty=0.25, decay=5))
save("notify", notify)

# Morning bulletin jingle: the motif, then a stiff march cadence over a triangle bass and snare.
jingle = []
melody = [("A4", 0.0, 0.18), ("C5", 0.2, 0.18), ("E5", 0.4, 0.36), ("E5", 0.8, 0.14), ("D5", 0.95, 0.14),
          ("C5", 1.1, 0.14), ("D5", 1.25, 0.14), ("E5", 1.4, 0.7)]
for n_, t, d in melody:
    place(jingle, t, square(note(n_), d, vol=0.2, duty=0.5, decay=2.5))
for n_, t in [("A2", 0.0), ("E2", 0.4), ("A2", 0.8), ("E2", 1.1), ("A2", 1.4)]:
    place(jingle, t, triangle(note(n_), 0.35, vol=0.35))
for t in [0.0, 0.4, 0.8, 1.1, 1.25, 1.4]:
    place(jingle, t, noise(0.07, vol=0.12, decay=30))
save("jingle", jingle)

# Shift pulse: a heartbeat (lub-dub) at 75 bpm, 6 beats, loops cleanly.
beat = 60 / 75
pulse = silence(beat * 6)
for i in range(6):
    place(pulse, i * beat, sine(55, 0.18, vol=0.55, decay=9))
    place(pulse, i * beat + 0.22, sine(48, 0.16, vol=0.35, decay=10))
    place(pulse, i * beat + beat / 2, noise(0.03, vol=0.03, decay=40))
save("pulse", pulse[: int(beat * 6 * RATE)])

# Rain loop: soft low-passed noise with scattered drops; the end crossfades into the start.
length = 6.0
base = noise(length + 0.5, vol=0.18, decay=0.0, smooth=0.92)
for _ in range(90):
    place(base, random.uniform(0, length), noise(0.02, vol=random.uniform(0.04, 0.1), decay=60, smooth=0.5))
n = int(length * RATE)
fade = int(0.5 * RATE)
rain = base[:n]
for i in range(fade):
    a = i / fade
    rain[i] = rain[i] * a + base[n + i] * (1 - a)
save("rain", rain)

# Decisions.
save("approve", square(660, 0.07, vol=0.18, duty=0.25, decay=4, freq_end=990))
save("delete", mix(square(440, 0.09, vol=0.18, duty=0.5, decay=4, freq_end=220), noise(0.06, vol=0.08, decay=25)))
save("tag", square(523, 0.08, vol=0.16, duty=0.125, decay=3, freq_end=587))
wrong = square(110, 0.09, vol=0.25, duty=0.5, decay=1)
save("wrong", wrong + silence(0.06) + square(98, 0.12, vol=0.25, duty=0.5, decay=1))
save("tap", noise(0.025, vol=0.15, decay=50))

# The mother's cough at night: three band-limited noise bursts.
cough = []
for t, v in [(0.0, 0.3), (0.28, 0.24), (0.5, 0.18)]:
    burst = noise(0.2, vol=v, decay=9, smooth=0.6)
    place(cough, t, [b * math.sin(math.pi * i / len(burst)) for i, b in enumerate(burst)])
save("cough", cough)

# The radio announcer's "voice": short 8-bit blips, one per letter as the text types out.
# Three pitches picked at random read like speech; the slight downward bend keeps them soft.
for i, f in enumerate([300, 345, 395]):
    save(f"voice_{i + 1}", square(f, 0.055, vol=0.16, duty=0.25, decay=3, freq_end=f * 0.92))

print("sounds:", sorted(os.listdir(OUT)))

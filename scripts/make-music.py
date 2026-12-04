"""Compose the game's 8-bit background music into assets/music/*.wav.

Every track is a seamless loop written note by note with square, triangle and
noise channels, like an old console. The radio tracks go through a narrow
band-pass and get crackle, so they sound like the kitchen radio Deniz's family
listens to. Re-run after tweaking:  python scripts/make-music.py

  title        menu and endings: slow, minor, rain-at-the-window
  shift        under the feed while moderating: barely there, keeps you company
  night        messages at night: a lullaby in D minor
  radio_march  the ministry's morning march, as heard on the radio
  radio_soft   the "light music" the radio sometimes plays at night
"""
import os
import wave

import numpy as np

RATE = 16000
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "music")
rng = np.random.default_rng(417)

NAMES = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3, "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}


def freq(n):
    return 440.0 * 2 ** ((NAMES[n[:-1]] + (int(n[-1]) - 4) * 12) / 12)


def env(n, attack=0.005, decay=4.0, release=0.02):
    t = np.arange(n) / RATE
    e = np.exp(-decay * t / max(t[-1], 1e-3))
    a = np.minimum(1, t / attack)
    r = np.minimum(1, (t[-1] - t) / release)
    return e * a * r


def square(f, n, duty=0.5, decay=2.0):
    phase = (np.arange(n) * f / RATE) % 1.0
    return np.where(phase < duty, 1.0, -1.0) * env(n, decay=decay)


def triangle(f, n, decay=0.6):
    phase = (np.arange(n) * f / RATE) % 1.0
    return (4 * np.abs(phase - 0.5) - 1) * env(n, decay=decay)


def noise(n, decay=18.0):
    return rng.uniform(-1, 1, n) * env(n, attack=0.001, decay=decay)


class Song:
    def __init__(self, bpm, bars, beats=4):
        self.beat = int(RATE * 60 / bpm)
        self.buf = np.zeros(self.beat * beats * bars)

    def seq(self, notes, voice, vol, start=0.0, **kw):
        """notes: list of (pitch or None, length in beats)."""
        pos = int(start * self.beat)
        for p, length in notes:
            n = int(length * self.beat)
            if p:
                clip = voice(freq(p), n, **kw) * vol
                end = min(len(self.buf), pos + n)
                self.buf[pos:end] += clip[: end - pos]
            pos += n
        return self

    def drums(self, pattern, vol, every=0.5, decay=18.0):
        """pattern: string, 'x' hit, '.' rest, one char per `every` beats; loops over the song."""
        step = int(every * self.beat)
        i = 0
        for pos in range(0, len(self.buf), step):
            if pattern[i % len(pattern)] == "x":
                n = min(step, len(self.buf) - pos)
                self.buf[pos : pos + n] += noise(n, decay=decay) * vol
            i += 1
        return self


def radio(x):
    """Small speaker: cut the lows and highs, squash, add crackle and hum."""
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    spec *= (f > 350) & (f < 3200)
    y = np.fft.irfft(spec, len(x))
    y = np.tanh(y * 2.2) * 0.6
    crackle = (rng.random(len(x)) < 0.0015) * rng.uniform(-0.4, 0.4, len(x))
    hum = 0.015 * np.sin(2 * np.pi * 50 * np.arange(len(x)) / RATE)
    return y + crackle + hum + rng.normal(0, 0.012, len(x))


def save(name, x, peak=0.8):
    x = x / max(1e-9, np.abs(x).max()) * peak
    os.makedirs(OUT, exist_ok=True)
    with wave.open(os.path.join(OUT, f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    print(f"{name}: {len(x) / RATE:.1f}s")


def chords(progression, beats_each, octave_shift=0):
    """Broken-chord arpeggio: root, fifth, octave, third for each chord."""
    out = []
    for root, third, fifth in progression:
        tones = [root, fifth, root[:-1] + str(int(root[-1]) + 1), third]
        for k in range(int(beats_each * 2)):
            out.append((tones[k % 4], 0.5))
    return out


# --- title: A minor, 72 bpm, 16 bars ------------------------------------------
s = Song(72, 16)
prog = [("A3", "C4", "E4"), ("F3", "A3", "C4"), ("C3", "E3", "G3"), ("G3", "B3", "D4")] * 4
s.seq(chords(prog, 4), square, 0.09, duty=0.25, decay=3.0)
s.seq([(p[0][:-1] + "2", 4) for p in prog], triangle, 0.35)
melody = [
    ("E5", 1.5), ("D5", 0.5), ("C5", 1), ("A4", 1), ("C5", 2), ("B4", 1), ("A4", 1),
    ("G4", 1.5), ("A4", 0.5), ("B4", 1), ("D5", 1), ("B4", 4),
    ("E5", 1.5), ("D5", 0.5), ("C5", 1), ("E5", 1), ("A5", 2), ("G5", 1), ("E5", 1),
    ("D5", 1.5), ("C5", 0.5), ("B4", 1), ("G4", 1), ("A4", 4),
]
# Theme in the first half, a thinner answer in the second.
s.seq(melody, square, 0.12, duty=0.5, decay=1.2)
answer = [("A4", 2), ("C5", 2), ("E5", 4), ("D5", 2), ("B4", 2), ("G4", 4),
          ("A4", 2), ("C5", 2), ("F5", 4), ("E5", 4), ("B4", 4), ("A4", 4)]
s.seq(answer, square, 0.1, start=32, duty=0.125, decay=1.0)
save("title", s.buf)

# --- shift: barely-there arpeggio, 84 bpm, 8 bars -----------------------------
s = Song(84, 8)
prog = [("A3", "C4", "E4"), ("F3", "A3", "C4"), ("D3", "F3", "A3"), ("E3", "G#3", "B3")] * 2
s.seq(chords(prog, 4), triangle, 0.25, decay=2.5)
s.seq([(p[0][:-1] + "2", 2) for p in prog for _ in range(2)], triangle, 0.22, decay=1.0)
s.drums("x...x...", 0.04, every=0.5, decay=40)
s.seq([(None, 12), ("E5", 2), ("C5", 2), (None, 12), ("B4", 2), ("E5", 2)], square, 0.035, duty=0.25, decay=2.0)
save("shift", s.buf, peak=0.55)

# --- night: D minor lullaby, 64 bpm, 3/4, 16 bars -----------------------------
s = Song(64, 16, beats=3)
lull = [
    ("A4", 1), ("D5", 1), ("F5", 1), ("E5", 2), ("D5", 1), ("C5", 1), ("A4", 1), ("F4", 1), ("A4", 3),
    ("G4", 1), ("A4", 1), ("A#4", 1), ("A4", 2), ("F4", 1), ("E4", 1), ("G4", 1), ("C#5", 1), ("D5", 3),
]
s.seq(lull * 2, square, 0.1, duty=0.25, decay=2.2)
bass = [("D3", 3), ("A#2", 3), ("C3", 3), ("F3", 3), ("G2", 3), ("D3", 3), ("A2", 3), ("D3", 3)] * 2
s.seq(bass, triangle, 0.3, decay=1.5)
s.seq([(p, 1) for p in ["D4", "F4", "A4"] * 48], triangle, 0.06, decay=5.0)
night = s.buf.copy()
save("night", night, peak=0.6)

# --- radio_march: C major, 116 bpm, 8 bars, oom-pah and snare -----------------
s = Song(116, 8)
lead = [
    ("G4", 1), ("C5", 0.75), ("C5", 0.25), ("C5", 1), ("E5", 1), ("D5", 1), ("C5", 1), ("B4", 1), ("G4", 1),
    ("A4", 1), ("B4", 0.75), ("C5", 0.25), ("D5", 1), ("G4", 1), ("E5", 1.5), ("D5", 0.5), ("C5", 2),
    ("G4", 1), ("C5", 0.75), ("C5", 0.25), ("C5", 1), ("E5", 1), ("G5", 1), ("F5", 1), ("E5", 1), ("C5", 1),
    ("F5", 1), ("E5", 1), ("D5", 1), ("B4", 1), ("C5", 2), (None, 2),
]
s.seq(lead, square, 0.16, duty=0.25, decay=1.0)
s.seq([(n, 1) for n in ["C3", "G3", "C3", "G3", "C3", "G3", "C3", "G3", "F2", "C3", "G2", "D3", "C3", "G3", "C3", "G3",
                         "C3", "G3", "C3", "G3", "F2", "C3", "F2", "C3", "F2", "C3", "G2", "D3", "C3", "G2", "C3", "C3"]],
      triangle, 0.4, decay=3.0)
s.drums("x.x.x.xx", 0.12, every=0.5, decay=25)
save("radio_march", radio(s.buf), peak=0.7)

# --- radio_soft: the night lullaby, as if from the kitchen radio --------------
save("radio_soft", radio(night * 1.0), peak=0.5)

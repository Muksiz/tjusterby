# Temp score and effects for the local trailer review, paired with cut.py.
import json
import subprocess as sp
from pathlib import Path

import numpy as np
from cut import F, cuts, ff, frame, root, time, timeline

rate = 48000


def read(f, ss=0, dur=100):
    return np.frombuffer(
        sp.check_output(ff("-ss", ss, "-t", dur, "-i", f, "-ar", rate, "-ac", 2, "-f", "f32le", "-")),
        dtype="f",
    ).reshape(-1, 2)


def samples(t):
    return round(t * rate)


song = next((Path.home() / "Music" / "Pendulum - Hold Your Colour").glob("* - Slam.flac"), None)
if not song:
    raise SystemExit("Missing Slam.flac in ~/Music/Pendulum - Hold Your Colour/")
credits = [start for start, shot in timeline if shot.credit]
music_end = next(start for start, shot in timeline if shot.film == "black")
museum = next(start for start, shot in timeline if shot.film == "buggar")
breach = next(start for start, shot in timeline if shot.film == "masken" and shot.first == 3)
impact = next(start for start, shot in timeline if shot.film == "smallen") + 2.5
total = frame(cuts[-1].end) / F
audio = np.zeros((samples(total), 2), dtype="f")
track = read(song, 66.244 - time(128), time(music_end) + 0.56)


def ramp(t, pairs):
    return np.interp(t, *zip(*pairs))


t = np.arange(len(track)) / rate
audio[: len(t)] = (
    track
    * ramp(
        t,
        [
            (0, 0),
            (0.04, 0.77),
            (time(64), 0.77),
            (time(66), 0.91),
            (time(113), 0.91),
            (time(125), 0.72),
            (time(impact) - 0.12, 0.72),
            (time(impact), 0.12),
            (time(impact + 3), 0.12),
            (time(impact + 7), 0.72),
            (time(music_end - 5), 0.72),
            (time(music_end), 0.45),
            (time(music_end) + 0.48, 0),
        ],
    )[:, None]
)


def add(t, y, amp, fade=0.02, tail=0.1):
    start = samples(t)
    q = np.arange(len(y)) / rate
    env = ramp(q, [(0, 0), (fade, 1), (q[-1] - tail, 1), (q[-1], 0)])
    y = y / (np.max(abs(y)) + 0.00001) * amp
    audio[start : start + len(y)] += y * env[:, None]


rng = np.random.default_rng(42)


def thump(t, amp):
    q = np.arange(samples(0.55)) / rate
    y = np.sin(2 * np.pi * (44 * q - 3 * np.exp(-42 * q))) * np.exp(-8 * q) + 0.28 * rng.normal(
        size=len(q)
    ) * np.exp(-100 * q)
    add(t, np.tile(y[:, None], (1, 2)), amp, 0.002)


for b in (4, 12, 16, 22, *credits, music_end - 12, music_end - 8):
    thump(time(b), 0.26)
for b in credits:
    q = np.linspace(-1, 1, samples(0.65))
    y = rng.normal(size=(len(q), 2))
    y = np.cumsum(y, axis=0)
    y = (y - np.roll(y, 18, axis=0)) * np.exp(-(q[:, None] ** 2) * 6)
    add(time(b) + 0.5, y, 0.13)
thump(time(56) + 0.61, 0.37)
thump(time(60) + 0.81, 0.37)
thump(time(92) + 0.24, 0.23)


# Accelerate using the actual engine loops, crossfading neighbours as RPM rises.
def engine(name, start, curve, amp):
    bank = json.loads((root / f"src/audio/{name}bank.json").read_text())
    sound = read(root / f"public/audio/{name}-exterior.wav").mean(axis=1)
    offset = 0
    regions = [bank["idle"]] + bank["power"]
    q = np.arange(samples(curve[-1][0])) / rate
    rpm = ramp(q, curve)
    phase = np.cumsum(rpm)
    y = np.zeros_like(q)
    for j, (r, d) in enumerate(regions):
        g = ramp(
            rpm,
            [
                (regions[j - 1][0] if j else 0, 0),
                (r, 1),
                (regions[j + 1][0] if j < len(regions) - 1 else 17000, 0),
            ],
        )
        ix = samples(offset) + (phase / r) % samples(d)
        if g.any():
            y += sound[ix.astype(int)] * g
        offset += d
    add(start, np.stack([y, y], axis=1), amp, 0.34, 0.8)


engine(
    "s1000rr",
    time(126) - 0.15,
    [(0, 3800), (0.8, 8800), (1.6, 11900), (1.75, 9100), (3.8, 13000), (4.6, 8500)],
    0.29,
)
for start, shot in timeline:
    if shot.film == "balar":
        for hit in range(1, 7):
            thump(time(start + hit), 0.22 if hit == 6 else 0.13)
    elif shot.film == "omkorning":
        engine(
            "s1000rr",
            time(start - 1),
            [(0, 6200), (time(3), 9200), (time(5), 13800), (time(5.5), 9800), (time(10), 12700)],
            0.31,
        )
    elif shot.film in ("brytning", "svall"):
        thump(time(start + 2), 0.33)
    elif shot.film == "valet":
        thump(time(start + 2), 0.18)
    elif shot.film == "duellen":
        engine(
            "m5",
            time(start - 1),
            [(0, 3100), (time(4), 6600), (time(4.4), 4800), (time(8), 6700), (time(10), 3700)],
            0.22,
        )

# A rising tremor during the break, with a short tail under the first beat of the chase.
q = np.arange(samples(time(8) + 1.4)) / rate
noise = np.cumsum(rng.normal(size=len(q)))
rumble = noise - np.roll(noise, 550)
add(time(breach - 8), np.column_stack((rumble, np.roll(rumble, 163))), 0.35, time(8), 1.35)
thump(time(breach), 0.4)
thump(time(breach + 12), 0.26)

# Use the third fatal collision from the game's bank, with the playback rate and
# exponential chassis kick from src/audio/crashsound.js. The rear axle hits four beats later.
crash = read(root / "public/audio/crashes.wav")
layout = json.loads((root / "src/audio/crashbank.json").read_text())
at = sum(layout["fatal"][:2])
wreck = crash[samples(at) : samples(at + layout["fatal"][2])]
index = np.arange(0, len(wreck), 0.9)
pitched = np.column_stack([np.interp(index, np.arange(len(wreck)), channel) for channel in wreck.T])
add(time(impact) - 0.018, pitched, 0.85, 0.002)
q = np.arange(samples(0.65)) / rate
hz = 72 * (24 / 72) ** np.minimum(1, q / 0.55)
gain = np.exp(ramp(q, [(0, np.log(0.0001)), (0.006, np.log(0.75)), (0.6, np.log(0.0001))]))
kick = np.sin(np.cumsum(hz) * 2 * np.pi / rate) * gain
add(time(impact), np.column_stack((kick, kick)), 0.36, 0.002)

# The museum's loose wheels clatter, then a short mechanical impact on the cut to black.
at = sum(layout["fatal"])
for i, d in enumerate(layout["bump"]):
    y = crash[samples(at) : samples(at + d)]
    if i == 0:
        add(time(impact + 4), y, 0.37, 0.004, 0.28)
        add(time(museum), y, 0.22, 0.004, 0.28)
    if i == 1:
        add(time(museum + 6) - 0.09, y, 0.17, 0.004, 0.25)
    if i == 2:
        add(time(museum + 12) - 0.055, y[: samples(0.62)], 0.27, 0.004, 0.33)
    at += d
for s in [0.05, 0.4, 0.75, 1.1]:
    thump(time(museum) + s, 0.11)
print("peak", abs(audio).max())
audio *= 0.93 / max(0.94, abs(audio).max())
sp.run(
    ff("-f", "f32le", "-ar", rate, "-ac", 2, "-i", "-", "-c:a", "pcm_s24le", "-y", "mix.wav"),
    input=audio.tobytes(),
    check=True,
)

# Temp score and effects for the local trailer review, paired with cut.py.
import json

import numpy as np
from cut import cuts, root, time, timeline
from sound import Mix, first_drop, ramp, rate, read, samples, song

credits = [start for start, shot in timeline if shot.credit]
music_end = next(start for start, shot in timeline if shot.film == "black")
museum = next(start for start, shot in timeline if shot.film == "buggar")
breach = next(start for start, shot in timeline if shot.film == "masken" and shot.first == 3)
impact = next(start for start, shot in timeline if shot.film == "smallen") + 2.5
mix = Mix(cuts[-1].end)
track = read(song, first_drop - time(128), time(music_end) + 0.56)
t = np.arange(len(track)) / rate
mix.audio[: len(t)] = (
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

for b in (4, 12, 16, 22, *credits, music_end - 12, music_end - 8):
    mix.thump(time(b), 0.26)
for b in credits:
    q = np.linspace(-1, 1, samples(0.65))
    y = mix.rng.normal(size=(len(q), 2))
    y = np.cumsum(y, axis=0)
    y = (y - np.roll(y, 18, axis=0)) * np.exp(-(q[:, None] ** 2) * 6)
    mix.add(time(b) + 0.5, y, 0.13)
mix.thump(time(56) + 0.61, 0.37)
mix.thump(time(60) + 0.81, 0.37)
mix.thump(time(92) + 0.24, 0.23)

mix.engine(
    "s1000rr",
    time(126) - 0.15,
    [(0, 3800), (0.8, 8800), (1.6, 11900), (1.75, 9100), (3.8, 13000), (4.6, 8500)],
    0.29,
)
for start, shot in timeline:
    if shot.film == "balar":
        for hit in range(1, 7):
            mix.thump(time(start + hit), 0.22 if hit == 6 else 0.13)
    elif shot.film == "omkorning":
        mix.engine(
            "s1000rr",
            time(start - 1),
            [(0, 6200), (time(3), 9200), (time(5), 13800), (time(5.5), 9800), (time(10), 12700)],
            0.31,
        )
    elif shot.film in ("brytning", "svall"):
        mix.thump(time(start + 2), 0.33)
    elif shot.film == "valet":
        mix.thump(time(start + 2), 0.18)
    elif shot.film == "duellen":
        mix.engine(
            "m5",
            time(start - 1),
            [(0, 3100), (time(4), 6600), (time(4.4), 4800), (time(8), 6700), (time(10), 3700)],
            0.22,
        )

# A rising tremor during the break, with a short tail under the first beat of the chase.
q = np.arange(samples(time(8) + 1.4)) / rate
noise = np.cumsum(mix.rng.normal(size=len(q)))
rumble = noise - np.roll(noise, 550)
mix.add(time(breach - 8), np.column_stack((rumble, np.roll(rumble, 163))), 0.35, time(8), 1.35)
mix.thump(time(breach), 0.4)
mix.thump(time(breach + 12), 0.26)

# Use the third fatal collision from the game's bank, with the playback rate and
# exponential chassis kick from src/audio/crashsound.js. The rear axle hits four beats later.
crash = read(root / "public/audio/crashes.wav")
layout = json.loads((root / "src/audio/crashbank.json").read_text())
at = sum(layout["fatal"][:2])
wreck = crash[samples(at) : samples(at + layout["fatal"][2])]
index = np.arange(0, len(wreck), 0.9)
pitched = np.column_stack([np.interp(index, np.arange(len(wreck)), channel) for channel in wreck.T])
mix.add(time(impact) - 0.018, pitched, 0.85, 0.002)
q = np.arange(samples(0.65)) / rate
hz = 72 * (24 / 72) ** np.minimum(1, q / 0.55)
gain = np.exp(ramp(q, [(0, np.log(0.0001)), (0.006, np.log(0.75)), (0.6, np.log(0.0001))]))
kick = np.sin(np.cumsum(hz) * 2 * np.pi / rate) * gain
mix.add(time(impact), np.column_stack((kick, kick)), 0.36, 0.002)

# The museum's loose wheels clatter, then a short mechanical impact on the cut to black.
at = sum(layout["fatal"])
for i, d in enumerate(layout["bump"]):
    y = crash[samples(at) : samples(at + d)]
    if i == 0:
        mix.add(time(impact + 4), y, 0.37, 0.004, 0.28)
        mix.add(time(museum), y, 0.22, 0.004, 0.28)
    if i == 1:
        mix.add(time(museum + 6) - 0.09, y, 0.17, 0.004, 0.25)
    if i == 2:
        mix.add(time(museum + 12) - 0.055, y[: samples(0.62)], 0.27, 0.004, 0.33)
    at += d
for s in [0.05, 0.4, 0.75, 1.1]:
    mix.thump(time(museum) + s, 0.11)
mix.write()

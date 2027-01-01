# The short Slam cut. Share the review edit's 30 fps picture pipeline and leave its outputs intact.
import os
import subprocess as sp
from pathlib import Path

import numpy as np
from cut import Shot, ff, render, time
from sound import Mix, first_drop, ramp, rate, read, samples, song

drop = 32
pause = drop + 64
breach = pause + 8
title = breach + 8
end = title + 12

cuts = [
    Shot(4, "presents", 0, 3.5),
    Shot(8, "borga", 2.24, 4.0),
    Shot(20, "n", 21.63, 26.23),  # Stay on the refinery from sunset to star trails.
    Shot(24, "i", 69.24, 70.7),
    Shot(30, "bakhjul", 0, 2.25),
    Shot(drop, "wheelie", 0.1, 0.8),
    Shot(40, "wheelie", 0.8, 4.42),
    Shot(48, "avant", 0.47, 4.8),
    # Button down on 50, then follow the green stripe and the white tank into the harbour.
    Shot(52, "valet", 0, 1.5),
    Shot(56, "ostbanan", 1.18, 3),
    Shot(60, "i", 30.46, 32.65),
    Shot(64, "i", 50.15, 52.75),
    Shot(68, "i", 16.4, 18.57),
    Shot(76, "serverhallen", 0, 3),
    Shot(84, "flykten", 0.42, 4.88),
    Shot(90, "i", 78.89, 81.03),
    Shot(pause, "i", 81.04, 83.4),
    Shot(breach, "fikat", 0, 3),
    Shot(title, "masken", 3.06, 5.6),
    Shot(end, "i", 100.17, 104.33),
]
timeline = list(zip([0] + [shot.end for shot in cuts[:-1]], cuts))


def soundtrack():
    mix = Mix(end)
    # Start eight bars before the recorded drop. On the cup, go straight to
    # the eight-beat break, blending the room tone just before the downbeat.
    join = samples(time(pause))
    overlap = samples(0.035)
    first = read(song, first_drop - time(drop), time(pause))
    last = read(song, first_drop + time(256) - overlap / rate, time(end - pause) + 0.1)
    mix.audio[:join] = first[:join]
    mix.audio[join:] = last[overlap : overlap + len(mix.audio) - join]
    fade = np.linspace(0, 1, overlap)[:, None]
    mix.audio[join - overlap : join] += (last[:overlap] - first[join - overlap : join]) * fade

    # End on the next downbeat and let the hit ring over the hilltop sign.
    stop = time(title + 8)
    t = np.arange(len(mix.audio)) / rate
    mix.audio *= ramp(
        t,
        [
            (0, 0),
            (0.18, 0.86),
            (time(20), 0.86),
            (time(29), 0.68),
            (time(drop), 0.75),
            (time(pause), 0.75),
            (time(breach) - 0.18, 0.56),
            (time(breach), 0.77),
            (stop + 0.065, 0.77),
            (stop + 0.22, 0),
        ],
    )[:, None]
    hit = mix.audio[samples(stop) : samples(stop + 0.22)].copy()
    attack = samples(0.004)
    hit[:attack] *= np.linspace(0, 1, attack)[:, None]
    for i in range(1, 7):
        a = samples(stop + time(i / 2))
        mix.audio[a : a + len(hit)] += hit * (0.57**i)

    # The upshift cuts from the rear wheel to the wide shot, two beats before lift-off.
    mix.engine(
        "s1000rr",
        time(23),
        [
            (0, 4800),
            (time(1), 6500),
            (time(7), 14100),
            (time(7.4), 10850),
            (time(9), 11500),
            (time(14), 13950),
            (time(14.4), 11600),
            (time(17), 12300),
        ],
        0.33,
    )
    mix.thump(time(20), 0.21)
    mix.thump(time(50), 0.24)

    # Soft ceramic chatter on the two ripples. The ground starts to move beneath it.
    q = np.arange(samples(0.24)) / rate
    for beat in (pause + 1, pause + 5):
        clink = sum(np.sin(2 * np.pi * f * q) for f in (1620, 2465, 3940)) * np.exp(-27 * q)
        mix.add(time(beat), np.column_stack((clink, clink)), 0.11, 0.001)
    q = np.arange(samples(time(8) + 1.25)) / rate
    noise = np.cumsum(mix.rng.normal(size=len(q)))
    rumble = noise - np.roll(noise, 550)
    mix.add(time(pause), np.column_stack((rumble, np.roll(rumble, 163))), 0.4, time(8), 1.22)
    mix.thump(time(breach), 0.37)
    mix.thump(time(title), 0.27)
    mix.thump(stop, 0.34)
    mix.write()


if __name__ == "__main__":
    out = Path(__file__).resolve().parents[1] / "out/teaser"
    out.mkdir(parents=True, exist_ok=True)
    os.chdir(out)
    soundtrack()
    render(timeline)
    sp.run(
        ff(
            "-i",
            "picture.mp4",
            "-i",
            "mix.wav",
            "-map",
            "0:v",
            "-map",
            "1:a",
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-b:a",
            "256k",
            "-movflags",
            "+faststart",
            "-metadata",
            "title=Tjusterby Tycoon · Teaser · Slam",
            "-y",
            "../trailer2-teaser.mp4",
        ),
        check=True,
    )

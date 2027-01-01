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
date = title + 12
end = date + 8

cuts = [
    Shot(4, "presents", 0, 3.5),
    # Green on 7, the speed camera flashes on 12 and shows its picture from 13, the boat leaves the
    # wave on 16 with the song's second layer and the van hits the bollard on 20. The Golf is still in the air at the cut to the tyre.
    Shot(8, "signalen", 0, 1.5),
    Shot(11, "duellen", 1, 2.1),
    Shot(15, "fartkamera", 0, 1.5),
    Shot(19, "svall", 0.2, 1.85),
    Shot(21, "smallen", 0.5, 1.3),
    Shot(24, "i", 90.5, 91.8),
    Shot(30, "bakhjul", 0, 2.25),
    Shot(drop, "wheelie", 0.1, 0.8),
    Shot(40, "wheelie", 0.8, 4.42),
    Shot(48, "avant", 0.47, 4.8),
    # The key turns by 49 and the button goes down on 50, then follow the green stripe and the white tank into the harbour.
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
    Shot(date, "i", 100.17, 104.33),
    Shot(end, "date", 0, 3.5),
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

    # Both rev at the line and spin their tyres on green. The M5 pulls past the Supra, then they
    # go by the speed camera on 12: the pitch drops and the sound crosses from left to right.
    mix.engine(
        "m5",
        time(4.2),
        [
            (0, 1400),
            (time(0.6), 4600),
            (time(1.2), 2400),
            (time(1.8), 5200),
            (time(2.4), 3000),
            (time(2.8), 4300),
            (time(4.6), 6700),
            (time(4.8), 4700),
            (time(7.7), 6600),
            (time(8.1), 5500),
            (time(10), 4300),
        ],
        0.36,
        [(0, -0.3), (time(6), 0.1), (time(7.5), -0.2), (time(8.2), 0.8)],
    )
    mix.engine(
        "supra",
        time(4.7),
        [
            (0, 1300),
            (time(0.5), 4900),
            (time(1.1), 2600),
            (time(2.3), 4700),
            (time(4.3), 6500),
            (time(4.5), 4400),
            (time(7.4), 6300),
            (time(7.8), 5200),
            (time(9.4), 3900),
        ],
        0.3,
        [(0, 0.4), (time(5), -0.3), (time(7.2), -0.3), (time(7.9), 0.8)],
    )
    mix.squeal(time(6.9), time(2.1), 0.17)
    mix.passing(time(12), 0.26)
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
    mix.thump(time(7), 0.2)
    # The flash pops and its capacitor whines up again. The picture lands a beat later.
    q = np.arange(samples(0.07)) / rate
    pop = mix.rng.normal(size=len(q)) * np.exp(-75 * q)
    mix.add(time(12), np.column_stack((pop, pop)), 0.3, 0.001, 0.02)
    q = np.arange(samples(0.5)) / rate
    whine = np.sin(2 * np.pi * (2600 * q + 2900 * q * q)) * np.exp(-3 * q)
    mix.add(time(12) + 0.02, np.column_stack((whine, whine)), 0.035, 0.05, 0.2)
    mix.thump(time(13), 0.24)
    mix.thump(time(16), 0.3)
    mix.crash(time(20), 0.27, 0.16)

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

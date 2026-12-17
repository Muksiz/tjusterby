"""Rebuild the Supra inline-6 turbo banks with Python 3, NumPy and FFmpeg.

python3 scripts/supraaudio.py ~/Downloads/supra.webm
The timestamps and engine orders are specific to this 660.36 s recording,
capturing the high-revving inline-6 howl from 800 RPM idle up to 8,000+ RPM.
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "audio"


BANK = json.loads((OUTPUT.parents[1] / "src/suprabank.json").read_text())


def loop(audio, centre, hz, slope, cycles, rpm, seconds, rng, cutoff):
    # The inline-6 fires six times per two crank revolutions. Fit the local
    # cycle frequency and its change in Hz/s from the recorded harmonics.
    # Invert phase = hz*t + slope*t²/2 to remove the original acceleration.
    period = RATE * 120 / rpm
    n = round(period)
    phase = np.arange(n * (cycles + 1)) / n - (cycles + 1) / 2
    times = centre + 2 * phase / (hz + np.sqrt(hz**2 + 2 * slope * phase))
    start = int(times[0] * RATE)
    segment = audio[start:int(times[-1] * RATE) + 2]
    samples = np.interp(times * RATE - start, np.arange(len(segment)), segment)

    # Roll off low mic rumble while keeping the singing inline-6 upper harmonics.
    f = np.fft.rfftfreq(len(samples), 1 / RATE)
    response = np.minimum(1, (f / 42)**3) / (1 + (f / cutoff)**6)
    samples = np.fft.irfft(np.fft.rfft(samples) * response, len(samples))

    # Overlap grains at whole engine cycles, preserving inline-6 firing order
    # while varying their start and duration. Wrap the overlaps around both ends.
    count = round(seconds * rpm / 120)
    data = np.zeros(count * n)
    weight = np.zeros_like(data)
    at = 0
    while at < count:
        size = int(rng.integers(max(3, cycles // 2), cycles + 2))
        offset = int(rng.integers(0, cycles + 2 - size))
        grain = samples[offset * n:(offset + size) * n]
        window = np.hanning(len(grain))
        idx = (at * n + np.arange(len(grain))) % len(data)
        data[idx] += grain * window
        weight[idx] += window
        at += max(1, size // 2)
    result = np.interp(np.arange(round(RATE * seconds)) * n / period,
                       np.arange(len(data)), data / weight, period=len(data))
    # Place the wrap at a low-slope sample to limit interpolation error.
    start = np.argmin(np.abs(np.diff(result[:n]))) + 1
    return np.roll(result, -start) * (.19 / result.std())


def pop(audio, start, cutoff):
    pos = round(start * RATE)
    samples = audio[pos:pos + round(RATE * BANK["popSeconds"])]
    f = np.fft.rfftfreq(len(samples), 1 / RATE)
    response = np.minimum(1, (f / 95)**2) / (1 + (f / cutoff)**4)
    samples = np.fft.irfft(np.fft.rfft(samples) * response, len(samples))
    t = np.arange(len(samples)) / RATE
    samples *= np.minimum(1, t / .004) * np.exp(-t / .048)
    samples[-500:] *= np.linspace(1, 0, 500)
    return samples / np.max(np.abs(samples))


# In bank order: centre (seconds), cycles per second (rpm / 120), slope, usable cycles.
# Exterior uses bright, screaming exhaust/open-air passages up to 8,000+ RPM;
# cabin uses distinct interior passages with crisp upper-mid inline-6 presence.
EXTERIOR = [
    (82.30, 8.13, 0, 9),
    (25.73, 9.69, 2.7, 3), (568.48, 14.56, 1.5, 5), (608.48, 21.12, 5.0, 7),
    (656.28, 26.97, 0.8, 18), (656.98, 27.45, 0.9, 20), (57.18, 37.13, 3.0, 12),
    (303.73, 39.33, 3.0, 19), (165.12, 43.35, 2.8, 15), (63.08, 45.91, 6.5, 12),
    (108.28, 51.89, 21.6, 18), (108.73, 57.62, 17.8, 16), (107.73, 59.23, 12.1, 16),
    (653.18, 66.44, 5.0, 18),
    (219.23, 11.34, -2.0, 4), (386.38, 21.28, -1.5, 14), (57.83, 29.96, -4.3, 12),
    (393.68, 36.76, -5.1, 20), (303.23, 44.45, -20.1, 12), (109.98, 55.92, -5.9, 15),
    (109.48, 60.88, -20.0, 17),
]
CABIN = [
    (325.70, 6.95, 0, 10),
    (324.83, 11.23, 1.0, 3), (606.98, 15.77, 3.0, 14), (340.62, 19.35, 4.3, 18),
    (375.23, 26.31, 5.0, 20), (375.73, 29.07, 6.7, 20), (56.73, 35.77, 2.7, 20),
    (33.48, 37.98, 7.3, 20), (100.88, 42.17, 23.1, 14), (463.62, 48.75, 14.6, 13),
    (474.78, 52.15, 4.2, 20), (62.38, 55.64, 13.0, 15), (102.12, 59.82, 2.6, 20),
    (101.58, 60.73, 3.8, 17),
    (515.93, 11.77, -4.4, 4), (658.78, 20.70, -0.5, 13), (187.78, 28.93, -3.2, 10),
    (357.88, 37.79, -6.7, 10), (187.03, 41.03, -10.0, 14), (102.53, 59.52, -5.4, 16),
    (333.73, 50.86, -17.7, 14),
]
# Transient onsets in the exhaust crackles and shift pops.
POPS = [39.52, 40.15, 63.48, 125.97, 126.60, 163.16, 227.82, 231.89,
        254.59, 255.41, 333.30, 430.91, 454.40, 455.79, 457.14, 500.42]


def bake(audio, cabin):
    layers = [BANK["idle"], *BANK["power"], *BANK["coast"]]
    sources = CABIN if cabin else EXTERIOR
    assert len(layers) == len(sources) and len(POPS) == BANK["pops"]
    rng = np.random.default_rng(2090)
    # Keep cabin cutoff higher (4200 Hz vs M5's 2200 Hz) so the inline-6 scream
    # and turbo induction remain crisp inside the lighter sports coupe.
    clips = [loop(audio, *source, rpm, duration, rng, 4200 if cabin else 16000)
             for source, (rpm, duration) in zip(sources, layers)]
    if cabin:
        # Keep the steady inline-6 firing harmonics (rpm / 20 Hz), damping
        # off-order rumble while preserving crisp sports-coupe cabin texture.
        idle = clips[0]
        f = np.fft.rfftfreq(len(idle), 1 / RATE)
        firing = BANK["idle"][0] / 20
        harmonics = np.exp(-.5 * ((f / firing - np.rint(f / firing)) * firing / 1.5)**2)
        response = (.24 + .76 * harmonics) / (1 + (f / 260)**4)
        idle = np.fft.irfft(np.fft.rfft(idle) * response, len(idle))
        energy = np.fft.irfft(np.fft.rfft(idle**2) * np.exp(-.5 * (f / 2)**2), len(idle))
        idle /= np.sqrt(energy + .1 * energy.mean())
        clips[0] = idle * (.14 / idle.std())
    clips.extend(pop(audio, t - .012, 950 if cabin else 16000) for t in POPS)
    name = "cabin" if cabin else "exterior"
    pcm = .97 * np.tanh(np.concatenate(clips))
    with wave.open(str(OUTPUT / f"supra-{name}.wav"), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", ""))
        wav.writeframes((pcm * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", sys.argv[1],
                                   "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"])
    recording = np.frombuffer(raw, "<f4")
    OUTPUT.mkdir(exist_ok=True)
    bake(recording, False)
    bake(recording, True)

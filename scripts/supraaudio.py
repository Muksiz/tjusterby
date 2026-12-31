"""Rebuild the Supra inline-6 turbo banks with Python 3, NumPy and FFmpeg.

python3 scripts/supraaudio.py ~/Downloads/supra_sound.m4a ~/Downloads/supra_low.m4a
Mid/high revs (3000-6840 rpm) and exhaust pops come from the 224.1 s AutoTopNL
GR Supra (A90 3.0 B58) recording (YouTube ID IRSOhLklUdc). Low revs (idle and
1200-2640 rpm power/coast) come from the 177.7 s FiExhaust GR Supra 3.0 B58
recording (YouTube ID FUHmCCVDsYk), whose low-rev passages carry natural
120-500 Hz inline-6 harmonics audible even on small speakers.
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "audio"


BANK = json.loads((OUTPUT.parents[1] / "src/audio/suprabank.json").read_text())


def loop(audio, centre, hz, slope, cycles, rpm, seconds, rng, cutoff, sub_tilt=1.0):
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

    # Roll off mic rumble, reduce wind/road hiss, and optionally balance sub-bass (<125 Hz)
    # against midrange harmonics so low-rev layers match the upper bank seamlessly.
    f = np.fft.rfftfreq(len(samples), 1 / RATE)
    tilt = 1.0 if sub_tilt == 1.0 else (sub_tilt + (1.0 - sub_tilt) / (1.0 + (125.0 / np.maximum(f, 1.0))**4))
    response = tilt * np.minimum(1, (f / 42)**3) / (1 + (f / cutoff)**6)
    samples = np.fft.irfft(np.fft.rfft(samples) * response, len(samples))

    # The source accelerates through most bands in less than a second.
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
    response = np.minimum(1, (f / 85)**2) / (1 + (f / cutoff)**4)
    samples = np.fft.irfft(np.fft.rfft(samples) * response, len(samples))
    t = np.arange(len(samples)) / RATE
    samples *= np.minimum(1, t / .005) * np.exp(-t / .052)
    samples[-500:] *= np.linspace(1, 0, 500)
    return samples / np.max(np.abs(samples))


# In bank order: (source 0=main / 1=low, centre s, cycles/s = rpm/120, slope Hz/s, usable cycles, cutoff Hz, sub_tilt).
# Exterior low revs (idle, 1200-2640 power, 1200-2160 coast) draw from FUHmCCVDsYk (on-board exhaust & idle);
# mid/high revs draw from IRSOhLklUdc rear bumper-mic runs (112-126 s).
EXTERIOR = [
    (1, 105.20, 6.22, -0.24, 5, 2200, 0.72),
    (1, 90.40, 8.62, 0.08, 8, 2200, 1.0),    (1, 113.65, 14.99, 5.39, 6, 2200, 0.52),
    (1, 118.25, 18.12, 1.54, 10, 2000, 0.85), (1, 120.20, 21.94, 2.22, 12, 1800, 1.0),
    (0, 112.02, 25.80, 17.4, 7, 15000, 1.0), (0, 112.18, 29.86, 35.8, 6, 15000, 1.0),
    (0, 112.32, 33.84, 21.4, 8, 15000, 1.0), (0, 112.50, 38.15, 25.5, 8, 15000, 1.0),
    (0, 124.72, 42.00, 9.1, 14, 15000, 1.0), (0, 125.18, 45.74, 10.7, 14, 15000, 1.0),
    (0, 122.50, 50.18, 30.7, 9, 15000, 1.0), (0, 122.68, 54.69, 21.7, 10, 15000, 1.0),
    (0, 123.35, 56.93, -1.1, 26, 15000, 1.0),
    (1, 71.70, 7.46, -0.16, 7, 1600, 0.9),   (1, 130.50, 16.53, -0.4, 12, 440, 1.0),
    (0, 116.55, 26.63, -9.2, 8, 15000, 1.0), (0, 115.85, 33.94, -5.8, 10, 15000, 1.0),
    (0, 114.90, 40.92, -4.6, 16, 15000, 1.0), (0, 125.95, 46.67, -0.8, 14, 15000, 1.0),
    (0, 123.98, 55.35, -36.7, 7, 15000, 1.0),
]
# Cabin low revs draw from FUHmCCVDsYk interior runs (138-161 s), warmly filtered to match
# IRSOhLklUdc interior Autobahn pulls and coastdowns (35-48, 89-99, 168-196 s).
CABIN = [
    (1, 159.90, 7.48, -0.14, 7, 460, 0.72),
    (1, 138.80, 9.33, 1.37, 4, 420, 1.25),   (1, 140.55, 13.92, 3.47, 6, 420, 1.75),
    (1, 141.60, 17.74, 3.91, 7, 430, 1.85),  (1, 148.70, 21.41, 3.11, 8, 450, 1.60),
    (0, 168.18, 26.52, 32.4, 6, 2400, 1.0),  (0, 35.42, 29.93, 42.0, 6, 2400, 1.0),
    (0, 168.38, 34.71, 40.0, 7, 2400, 1.0),  (0, 35.60, 39.15, 45.0, 6, 2400, 1.0),
    (0, 89.65, 43.22, 1.4, 10, 2400, 1.0),   (0, 176.40, 46.37, 2.6, 18, 2400, 1.0),
    (0, 186.40, 50.19, 0.8, 26, 2400, 1.0),  (0, 191.00, 54.11, 0.6, 28, 2400, 1.0),
    (0, 195.60, 56.78, 0.5, 28, 2400, 1.0),
    (1, 157.30, 13.20, -1.5, 6, 400, 1.25),  (1, 152.90, 19.05, -2.18, 10, 420, 1.35),
    (0, 47.65, 29.00, -3.5, 10, 2400, 1.0),  (0, 44.50, 33.92, -1.0, 16, 2400, 1.0),
    (0, 41.80, 37.05, -1.1, 18, 2400, 1.0),  (0, 39.32, 48.97, -9.0, 8, 2400, 1.0),
    (0, 99.28, 52.22, -45.0, 7, 2400, 1.0),
]
# Transient onsets in the stationary exterior revs and exhaust crackles.
POPS = [12.31, 20.60, 21.75, 23.01, 25.84, 128.65, 129.48, 130.94,
        131.41, 132.27, 133.71, 134.99, 137.41, 138.84, 147.92, 150.07]


def decode(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path,
                                   "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"])
    return np.frombuffer(raw, "<f4")


def bake(main_audio, low_audio, cabin):
    layers = [BANK["idle"], *BANK["power"], *BANK["coast"]]
    sources = CABIN if cabin else EXTERIOR
    assert len(layers) == len(sources) and len(POPS) == BANK["pops"]
    rng = np.random.default_rng(2090)
    clips = [loop(low_audio if src else main_audio, centre, hz, slope, cycles, rpm, duration, rng, cutoff, tilt)
             for (src, centre, hz, slope, cycles, cutoff, tilt), (rpm, duration) in zip(sources, layers)]
    if cabin:
        # Smooth cabin idle while preserving inline-6 firing harmonics up to ~420 Hz for small speakers.
        idle = clips[0]
        f = np.fft.rfftfreq(len(idle), 1 / RATE)
        firing = BANK["idle"][0] / 20
        harmonics = np.exp(-.5 * ((f / firing - np.rint(f / firing)) * firing / 2.2)**2)
        response = (.35 + .65 * harmonics) / (1 + (f / 420)**4)
        idle = np.fft.irfft(np.fft.rfft(idle) * response, len(idle))
        clips[0] = idle * (.155 / idle.std())
    clips.extend(pop(main_audio, t - .012, 620 if cabin else 15000) for t in POPS)
    name = "cabin" if cabin else "exterior"
    pcm = .97 * np.tanh(np.concatenate(clips))
    with wave.open(str(OUTPUT / f"supra-{name}.wav"), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", ""))
        wav.writeframes((pcm * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit("usage: python3 scripts/supraaudio.py <IRSOhLklUdc.m4a> <FUHmCCVDsYk.m4a>")
    main_rec = decode(sys.argv[1])
    low_rec = decode(sys.argv[2])
    OUTPUT.mkdir(exist_ok=True)
    bake(main_rec, low_rec, False)
    bake(main_rec, low_rec, True)

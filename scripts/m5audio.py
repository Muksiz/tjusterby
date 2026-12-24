"""Rebuild the M5 banks with Python 3, NumPy and FFmpeg.

python3 scripts/m5audio.py ~/Downloads/bmw_m5_sound.m4a
The timestamps and engine orders are specific to this 206.66 s recording.
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "audio"


BANK = json.loads((OUTPUT.parents[1] / "src/audio/m5bank.json").read_text())


def loop(audio, centre, hz, slope, cycles, rpm, seconds, rng, cutoff):
    # The V8 fires eight times per two crank revolutions. Fit the local
    # cycle frequency and its change in Hz/s from the recorded harmonics.
    # Invert phase = hz*t + slope*t²/2 to remove the original acceleration.
    period = RATE * 120 / rpm
    n = round(period)
    phase = np.arange(n * (cycles + 1)) / n - (cycles + 1) / 2
    times = centre + 2 * phase / (hz + np.sqrt(hz**2 + 2 * slope * phase))
    start = int(times[0] * RATE)
    segment = audio[start:int(times[-1] * RATE) + 2]
    samples = np.interp(times * RATE - start, np.arange(len(segment)), segment)

    # Roll off mic rumble and reduce background noise in the cabin.
    f = np.fft.rfftfreq(len(samples), 1 / RATE)
    response = np.minimum(1, (f / 42)**3) / (1 + (f / cutoff)**6)
    samples = np.fft.irfft(np.fft.rfft(samples) * response, len(samples))

    # The source accelerates through most bands in less than a second.
    # Overlap grains at whole engine cycles, preserving firing order while
    # varying their start and duration. Wrap the overlaps around both ends.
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


# In bank order: centre (seconds), cycles per second, slope, usable cycles.
# Separate steady low-speed passages for the two idles. The upper coast
# bands use pitch-corrected lower runs where the recording has no clean lift.
EXTERIOR = [
    (24.04, 11.67, 0, 19),
    (40.14, 12.6, 0, 3), (191.84, 15.9, 10, 4), (192.54, 18.42, 1.3, 8),
    (114.48, 21.8, 24, 4), (114.73, 28.3, 31, 5), (114.94, 34.6, 31, 7),
    (115.06, 38.2, 30, 7), (116.02, 40.7, 11, 7), (116.20, 42.8, 14, 9),
    (116.47, 46.9, 14, 10), (116.72, 50.2, 13, 12), (116.93, 53.1, 13, 9),
    (115.49, 49.8, 28, 8),
    (113.46, 12.5, 0, 5), (112.51, 17.3, -13, 4), (112.06, 24, -15, 6),
    (111.48, 32.8, -15.5, 9), (111.02, 40.3, -16, 11), (110.64, 46.4, -15, 9),
    (110.49, 48.5, -12, 6),
]
CABIN = [
    (36.34, 6.25, 0, 16),
    (66.42, 12.5, 1, 3), (66.67, 15, 12, 3), (66.91, 18.8, 18, 4),
    (67.14, 22.8, 18, 5), (68.35, 26.4, 10, 6), (68.74, 30.3, 9, 8),
    (80.89, 33.8, 14, 9), (81.22, 38.5, 14, 9), (81.55, 42.5, 13, 9),
    (75.04, 45.9, 16, 10), (135.04, 49.7, 1.4, 26), (129.47, 53.7, 2.8, 28),
    (125.94, 57.4, 5, 23),
    (65.81, 8.4, -.1, 3), (79.18, 16.9, 4, 4), (72.79, 23.6, -1.6, 11),
    (78.64, 33.5, -3, 7), (77.88, 39.5, -6, 8), (84.05, 38.2, -3, 10),
    (77.31, 45.1, -5, 7),
]
# Transient onsets in the stationary revs and exhaust runs.
POPS = [46.38, 48.70, 50.14, 51.18, 52.33, 52.89, 104.04, 105.47,
        107.16, 109.42, 161.95, 164.01, 166.39, 169.42, 170.49, 171.59]


def bake(audio, cabin):
    layers = [BANK["idle"], *BANK["power"], *BANK["coast"]]
    sources = CABIN if cabin else EXTERIOR
    assert len(layers) == len(sources) and len(POPS) == BANK["pops"]
    rng = np.random.default_rng(335)
    clips = [loop(audio, *source, rpm, duration, rng, 2200 if cabin else 15000)
             for source, (rpm, duration) in zip(sources, layers)]
    if cabin:
        # Keep the steady firing harmonics, damping off-order beating and
        # the narrow 275 Hz whine. Filtering the whole loop preserves phase
        # across the seam. Leave some broadband texture under the engine.
        idle = clips[0]
        f = np.fft.rfftfreq(len(idle), 1 / RATE)
        firing = BANK["idle"][0] / 15
        harmonics = np.exp(-.5 * ((f / firing - np.rint(f / firing)) * firing / 1.5)**2)
        response = (.22 + .78 * harmonics) / (1 + (f / 175)**4)
        idle = np.fft.irfft(np.fft.rfft(idle) * response, len(idle))
        # Smooth level over several firings without flattening each pulse.
        energy = np.fft.irfft(np.fft.rfft(idle**2) * np.exp(-.5 * (f / 2)**2), len(idle))
        idle /= np.sqrt(energy + .1 * energy.mean())
        clips[0] = idle * (.135 / idle.std())
    clips.extend(pop(audio, t - .012, 580 if cabin else 15000) for t in POPS)
    name = "cabin" if cabin else "exterior"
    pcm = .97 * np.tanh(np.concatenate(clips))
    with wave.open(str(OUTPUT / f"m5-{name}.wav"), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", ""))
        wav.writeframes((pcm * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", sys.argv[1],
                                   "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"])
    recording = np.frombuffer(raw, "<f4")
    OUTPUT.mkdir(exist_ok=True)
    bake(recording, False)
    bake(recording, True)

"""Rebuild the M5 banks with Python 3, NumPy and FFmpeg.

python3 scripts/m5audio.py ~/Downloads/bmw_m5_sound.m4a
The timestamps and engine orders are specific to this 206.66 s recording.
"""
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "audio"


def loop(audio, centre, hz, slope, cycles, rpm, cutoff=15000):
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

    # Roll off mic rumble and soften the shared idle inside the car.
    f = np.fft.rfftfreq(len(samples), 1 / RATE)
    response = np.minimum(1, (f / 42)**3) / (1 + (f / cutoff)**6)
    samples = np.fft.irfft(np.fft.rfft(samples) * response, len(samples))

    # Overlap one whole cycle, then fit the exact (fractional) period.
    fade = np.sin(np.linspace(0, np.pi / 2, n))**2
    samples[:n] = samples[:n] * fade + samples[-n:] * (1 - fade)
    samples = samples[:-n]
    length = round(RATE * (1.5 if rpm == 720 else .5))
    result = np.interp(np.arange(length) * n / period, np.arange(len(samples)),
                       samples, period=len(samples))
    return result * (.19 / result.std())


def pop(audio, start, cutoff):
    pos = round(start * RATE)
    samples = audio[pos:pos + RATE // 4]
    f = np.fft.rfftfreq(len(samples), 1 / RATE)
    response = np.minimum(1, (f / 85)**2) / (1 + (f / cutoff)**4)
    samples = np.fft.irfft(np.fft.rfft(samples) * response, len(samples))
    t = np.arange(len(samples)) / RATE
    samples *= np.minimum(1, t / .005) * np.exp(-t / .052)
    samples[-500:] *= np.linspace(1, 0, 500)
    return samples / np.max(np.abs(samples))


def bake(audio, cabin):
    # Match the order and lengths in src/enginesound.js. The last loop
    # is the engine on a closed throttle, followed by three individual pops.
    clips = [loop(audio, 24.0363, 11.67, 0, 9, 720, 450 if cabin else 15000)]
    if cabin:
        clips.extend([
            loop(audio, 66.6363, 14.55, 11, 4, 1920),
            loop(audio, 68.6363, 29.3, 4, 7, 3360),
            loop(audio, 122.0363, 43.8, 9, 10, 4800),
            loop(audio, 129.0363, 52.4, 2, 13, 6240),
            loop(audio, 72.7363, 23.7, -2, 5, 3600),
        ])
    else:
        clips.extend([
            loop(audio, 192.5363, 18.42, 1.3, 8, 1920),
            loop(audio, 111.6663, 30, -15.5, 7, 3360),
            loop(audio, 111.0263, 40, -16, 10, 4800),
            loop(audio, 116.7163, 50.2, 13, 13, 6240),
            loop(audio, 112.0563, 24, -15, 5, 3600),
        ])
    clips.extend(pop(audio, t, 580 if cabin else 15000)
                 for t in (104.0323, 105.4553, 109.4013))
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

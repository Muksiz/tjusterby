"""Bake the trailer's Volvo 745 diesel bank from two recordings, with Python 3, NumPy and FFmpeg, as
scripts/m5audio.py bakes the game's M5: loops cut at known revs, each pitch-flattened to whole engine cycles and grained
so it loops without a seam, played faster or slower with the revs and crossfaded (cinematics/trailer/sound.js).

python3 cinematics/trailer/bake/dieselaudio.py <idle> <revs>

  idle: "Volvo 740 Diesel D24 engine sound" (YouTube 6wycPednN64, 15.8 s), a D24 idling, from outside
  revs: "1990 Volvo 740 2.4TD Exhaust Sound" (YouTube HtdZeROByd0, 18.9 s), a D24T revved in neutral, at the pipe

The timestamps and seeds are specific to these two recordings. The D24 is a straight six: three firings a revolution,
so the firing line (the brightest in both) is at rpm / 20 Hz and an engine cycle (two revolutions) at rpm / 120 Hz.
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUTPUT = Path(__file__).resolve().parents[1] / "audio"

# (rpm, seconds) of each loop, in the order they lie in the WAV: the idle, then the bands under power (the revs
# climbing), then the bands coasting (the revs falling). Each holds a whole number of engine cycles (rpm * seconds / 120)
# in a whole number of samples, so it loops at the end of a cycle: else each time round it jumps from partway through
# one back to the start of another, a click a second.
IDLE = (800, 3)
POWER = [(r, 1) for r in (1200, 1440, 1800, 2040, 2400, 2640, 3000, 3240, 3600)]
# (the falls end where the next rise starts, at about 2400 rpm: under that the coasting blends into the idle)
COAST = [(r, 1) for r in (2640, 2880, 3240, 3480)]

# The revs' firing line, followed from a seed (seconds, Hz) to an end time: each rise and each fall that is clean (not
# the first rise, at 5.1 s, where the line is too faint at its foot to follow).
RISES = [(6.62, 106, 7.14), (9.78, 57, 10.44), (10.97, 111, 11.44), (12.05, 117, 13.05),
         (14.12, 102, 14.7)]
FALLS = [(5.92, 165, 6.55), (7.16, 189, 7.85), (10.47, 159, 10.93), (11.47, 179, 11.9), (14.73, 188, 15.35)]


def follow(audio, t0, f0, t1):
    # The firing line's frequency from t0 to t1: the spectrum's peak near where it last was, every 5 ms, from a
    # 93 ms window zero-padded for the peak's place between bins.
    win, pad, hop = 4096, 32768, 220
    f = np.fft.rfftfreq(pad, 1 / RATE)
    times, fire, at = [], [], f0
    for c in range(int(t0 * RATE), int(t1 * RATE), hop):
        seg = audio[c - win // 2:c + win // 2]
        s = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), pad))
        near = np.where(np.abs(f - at) < 5)[0]
        k = near[np.argmax(s[near])]
        a, b, d = np.log(s[k - 1:k + 2] + 1e-12)
        bend = a - 2 * b + d
        at = f[k] + (np.clip(.5 * (a - d) / bend, -.5, .5) if bend < 0 else 0) * (f[1] - f[0])
        times.append(c / RATE)
        fire.append(at)
    return np.array(times), np.array(fire)


def bands(audio, stretches, targets, rising):
    # For each rpm: where a stretch passes through it, the slowest (most cycles at about those revs), its engine cycle
    # rate and that rate's change, and how many cycles stay within 6 % of the revs (not at a rev's top or foot, where
    # the line turns and the follower can lose it)
    tracks = [follow(audio, *s) for s in stretches]
    out = []
    for rpm, _ in targets:
        goal, best = rpm / 20, None
        for times, fire in tracks:
            smooth = np.convolve(fire, np.ones(9) / 9, mode="same")
            slope = np.gradient(smooth, times)
            for i in range(5, len(times) - 5):
                if (smooth[i] - goal) * (smooth[i + 1] - goal) <= 0 and (slope[i] > 0) == rising and abs(slope[i]) > 30:
                    if best is None or abs(slope[i]) < abs(best[2]):
                        best = (times[i], smooth[i], slope[i])
        assert best, f"no {'rise' if rising else 'fall'} through {rpm} rpm"
        t, fire, slope = best
        cycles = max(3, int(.12 * goal / abs(slope) * rpm / 120))
        out.append((t, fire / 6, slope / 6, cycles))
        print(f"{'power' if rising else 'coast'} {rpm}: {t:.3f} s, {fire * 20:.0f} rpm, {slope / 6:+.1f} Hz/s, {cycles} cycles")
    return out


def loop(audio, centre, hz, slope, cycles, rpm, seconds, rng, cutoff=9000):
    # (scripts/m5audio.py's loop) Resample about the centre so each engine cycle at the recording's changing rate
    # (phase = hz*t + slope*t²/2) becomes one at the band's revs, then grain whole cycles into a seamless loop.
    period = RATE * 120 / rpm
    n = round(period)
    phase = np.arange(n * (cycles + 1)) / n - (cycles + 1) / 2
    times = centre + 2 * phase / (hz + np.sqrt(np.maximum(hz**2 + 2 * slope * phase, 1e-9)))
    start = int(times[0] * RATE)
    segment = audio[start:int(times[-1] * RATE) + 2]
    samples = np.interp(times * RATE - start, np.arange(len(segment)), segment)
    # (the wind on the microphone under the firing line roll off; the D24's idle fires at 40 Hz, so lower than the M5)
    f = np.fft.rfftfreq(len(samples), 1 / RATE)
    response = np.minimum(1, (f / 28)**3) / (1 + (f / cutoff)**6)
    samples = np.fft.irfft(np.fft.rfft(samples) * response, len(samples))
    count = round(seconds * rpm / 120)
    assert abs(count - seconds * rpm / 120) < 1e-9 and abs(RATE * seconds - round(RATE * seconds)) < 1e-9, "a loop of whole cycles"
    data = np.zeros(count * n)
    weight = np.zeros_like(data)
    at = 0
    while at < count:
        size = int(rng.integers(max(2, cycles // 2), cycles + 1))
        offset = int(rng.integers(0, cycles + 1 - size))
        grain = samples[offset * n:(offset + size) * n]
        window = np.hanning(len(grain))
        idx = (at * n + np.arange(len(grain))) % len(data)
        data[idx] += grain * window
        weight[idx] += window
        at += max(1, size // 2)
    result = np.interp(np.arange(round(RATE * seconds)) * n / period,
                       np.arange(len(data)), data / np.maximum(weight, 1e-3), period=len(data))
    start = np.argmin(np.abs(np.diff(result[:n]))) + 1
    return np.roll(result, -start) * (.19 / result.std())


def read(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"])
    return np.frombuffer(raw, "<f4").astype(float)


if __name__ == "__main__":
    idle, revs = read(sys.argv[1]), read(sys.argv[2])
    rng = np.random.default_rng(745)
    # the idle: steady, so a long stretch of it (its revs measured off its harmonics: 791 rpm, 6.595 Hz a cycle; made a
    # little faster, 800, for whole cycles)
    clips = [loop(idle, 8, 791 / 120, 0, 40, *IDLE, rng)]
    for (centre, hz, slope, cycles), (rpm, seconds) in zip(bands(revs, RISES, POWER, True), POWER):
        clips.append(loop(revs, centre, hz, slope, cycles, rpm, seconds, rng))
    for (centre, hz, slope, cycles), (rpm, seconds) in zip(bands(revs, FALLS, COAST, False), COAST):
        clips.append(loop(revs, centre, hz, slope, cycles, rpm, seconds, rng))
    OUTPUT.mkdir(exist_ok=True)
    pcm = .97 * np.tanh(np.concatenate(clips))
    with wave.open(str(OUTPUT / "745.wav"), "wb") as w:
        w.setparams((1, 2, RATE, 0, "NONE", ""))
        w.writeframes((pcm * 32767).astype("<i2").tobytes())
    (OUTPUT / "745bank.json").write_text(json.dumps({"idle": IDLE, "power": POWER, "coast": COAST}) + "\n")

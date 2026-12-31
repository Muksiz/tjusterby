"""Rebuild the BMW S1000RR inline-4 banks with Python 3, NumPy and FFmpeg.

python3 scripts/s1000rraudio.py <HkVkXrVagS0.m4a> <EpChRdlw_0Q.m4a>
The continuous 1,300-14,200 rpm engine backbone comes from the 481.1 s RAW.DRIVEN
BMW S1000RR Autobahn onboard recording (YouTube ID HkVkXrVagS0), keeping one
consistent inline-4 voice from idle to 305 km/h redline. The 16 quickshifter
upshift pops and overrun crackles (and exterior idle) draw from Schaaf's 486.3 s
BMW S1000RR Akrapovic RAW recording (YouTube ID EpChRdlw_0Q).
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "audio"
BANK = json.loads((OUTPUT.parents[1] / "src/audio/s1000rrbank.json").read_text())


def loop(audio, centre, hz, slope, cycles, rpm, seconds, rng, cutoff, bass_cut=1.0):
    # The inline-4 fires four times per two crank revolutions (cycle_hz = rpm / 120).
    # Fit the local cycle frequency and its change in Hz/s from the recorded harmonics,
    # inverting phase = hz*t + slope*t^2/2 to remove the original acceleration.
    period = RATE * 120 / rpm
    n = round(period)
    phase = np.arange(n * (cycles + 1)) / n - (cycles + 1) / 2
    disc = np.maximum(1e-6, hz**2 + 2 * slope * phase)
    times = centre + 2 * phase / (hz + np.sqrt(disc))
    start = int(times[0] * RATE)
    segment = audio[start:int(times[-1] * RATE) + 2]
    samples = np.interp(times * RATE - start, np.arange(len(segment)), segment)

    # Roll off sub-38 Hz mic rumble, tame proximity boom if needed, and apply perspective cutoff.
    f = np.fft.rfftfreq(len(samples), 1 / RATE)
    shelf = bass_cut + (1.0 - bass_cut) / (1.0 + (110.0 / np.maximum(f, 1.0))**3)
    response = shelf * np.minimum(1.0, (f / 38.0)**3) / (1.0 + (f / cutoff)**6)
    samples = np.fft.irfft(np.fft.rfft(samples) * response, len(samples))

    # Overlap grains at whole engine cycles, preserving inline-4 firing cadence
    # while varying start and duration. Wrap overlaps seamlessly around both ends.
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
    # Place the wrap at a low-slope sample to eliminate any loop seam click.
    start = np.argmin(np.abs(np.diff(result[:n]))) + 1
    return np.roll(result, -start) * (.19 / (result.std() + 1e-9))


def pop(audio, start, cutoff):
    pos = round(start * RATE)
    samples = audio[pos:pos + round(RATE * BANK["popSeconds"])]
    f = np.fft.rfftfreq(len(samples), 1 / RATE)
    response = np.minimum(1.0, (f / 95.0)**2) / (1.0 + (f / cutoff)**4)
    samples = np.fft.irfft(np.fft.rfft(samples) * response, len(samples))
    t = np.arange(len(samples)) / RATE
    samples *= np.minimum(1.0, t / .004) * np.exp(-t / .046)
    samples[-500:] *= np.linspace(1.0, 0.0, 500)
    return samples / (np.max(np.abs(samples)) + 1e-9)


# In bank order: (centre_s, cycle_hz = rpm/120, slope_hz_per_s, usable_cycles).
# Exterior uses the screaming full-load Autobahn pull (215-260 s) and clean decels from HkVkXrVagS0,
# with Schaaf's Akrapovic idle (456.5 s) and sharp quickshifter/overrun pops from EpChRdlw_0Q.
EXTERIOR_IDLE = (456.50, 10.57, -0.5, 6)  # from EpChRdlw_0Q (clean Akrapovic idle)
CABIN_IDLE = (30.40, 11.04, -1.5, 5)      # from HkVkXrVagS0 (onboard idle)

EXTERIOR_LAYERS = [
    # 14 power layers: 2100 -> 14200 rpm
    (28.05, 16.64, 2.9, 6),      # 2100
    (76.45, 25.44, -2.5, 8),     # 2900
    (215.80, 32.30, 2.6, 10),    # 3800
    (217.25, 37.57, 5.4, 10),    # 4700
    (219.50, 47.50, 4.5, 12),    # 5600
    (220.45, 54.41, 8.6, 12),    # 6600
    (221.40, 63.00, 9.0, 14),    # 7600
    (222.25, 69.95, 8.7, 14),    # 8600
    (223.25, 80.98, 16.7, 14),   # 9600
    (224.80, 86.50, 11.0, 16),   # 10600
    (225.50, 92.91, 11.9, 16),   # 11600
    (228.50, 99.86, 8.9, 18),    # 12500
    (234.00, 109.05, 6.4, 22),   # 13400
    (250.00, 115.94, 0.0, 26),   # 14200
    # 7 coast layers: 2100 -> 12800 rpm
    (24.65, 17.70, 0.5, 6),      # 2100
    (193.05, 25.50, -1.0, 8),    # 3400
    (27.65, 37.37, -8.0, 9),     # 4800
    (114.65, 58.06, -1.4, 14),   # 6600
    (154.05, 69.21, -0.4, 16),   # 8600
    (105.05, 83.30, -6.6, 16),   # 10600
    (180.05, 110.18, -5.9, 20),  # 12800
]

CABIN_LAYERS = [
    # 14 power layers (distinct passages for onboard rider perspective): 2100 -> 14200 rpm
    (24.50, 16.56, 2.5, 6),      # 2100
    (13.45, 22.98, 0.7, 7),      # 2900
    (216.25, 33.61, 3.0, 10),    # 3800
    (217.50, 39.50, 5.0, 10),    # 4700
    (41.65, 49.76, 5.1, 12),     # 5600
    (117.85, 58.88, 3.1, 14),    # 6600
    (120.25, 62.71, 4.9, 14),    # 7600
    (303.45, 69.84, 3.9, 16),    # 8600
    (123.05, 77.34, 5.4, 16),    # 9600
    (367.45, 84.05, 0.7, 20),    # 10600
    (83.45, 90.65, 0.4, 22),     # 11600
    (360.25, 102.33, 0.3, 24),   # 12500
    (236.05, 113.55, 2.0, 24),   # 13400
    (257.50, 117.50, 0.0, 26),   # 14200
    # 7 coast layers: 2100 -> 12800 rpm
    (298.85, 18.78, -4.5, 6),    # 2100
    (212.65, 27.49, 1.2, 8),     # 3400
    (22.05, 41.59, -10.0, 9),    # 4800
    (461.25, 55.22, 2.0, 14),    # 6600
    (105.65, 78.34, -8.8, 16),   # 8600
    (191.45, 87.17, -9.0, 16),   # 10600
    (102.85, 103.44, -10.0, 18), # 12800
]

# 16 sharp quickshifter / Akrapovic overrun crackles from EpChRdlw_0Q
POPS = [3.20, 22.97, 23.82, 160.01, 163.26, 167.79, 172.31, 174.75,
        186.71, 189.12, 198.85, 338.57, 348.76, 435.60, 454.22, 480.47]


def decode(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path),
                                   "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"])
    return np.frombuffer(raw, "<f4")


def bake(main_audio, exhaust_audio, cabin):
    layers = [*BANK["power"], *BANK["coast"]]
    sources = CABIN_LAYERS if cabin else EXTERIOR_LAYERS
    assert len(layers) == len(sources) and len(POPS) == BANK["pops"]
    rng = np.random.default_rng(1000 if cabin else 2000)
    # Motorcycle rider view wears a helmet (gentle treble roll-off around 4.2 kHz),
    # whereas chase/exterior gets the full crisp 15 kHz Akrapovic titanium bark.
    cut = 4200 if cabin else 15000

    idle_rpm, idle_dur = BANK["idle"]
    idle_src = main_audio if cabin else exhaust_audio
    idle_anchor = CABIN_IDLE if cabin else EXTERIOR_IDLE
    idle = loop(idle_src, *idle_anchor, idle_rpm, idle_dur, rng, 1800 if cabin else 9500, 0.72)
    # Keep steady inline-4 firing harmonics at idle without mic rumble.
    f = np.fft.rfftfreq(len(idle), 1 / RATE)
    firing = idle_rpm / 30.0
    harmonics = np.exp(-.5 * ((f / firing - np.rint(f / firing)) * firing / 3.0)**2)
    response = (.45 + .55 * harmonics) / (1.0 + (f / (1600.0 if cabin else 6500.0))**4)
    idle = np.fft.irfft(np.fft.rfft(idle) * response, len(idle))
    idle = idle * (.17 / (idle.std() + 1e-9))

    clips = [idle]
    for idx, (source, (rpm, duration)) in enumerate(zip(sources, layers)):
        bass = 0.65 if idx < 2 else 0.85 if idx < 4 else 1.0
        clips.append(loop(main_audio, *source, rpm, duration, rng, cut, bass))

    clips.extend(pop(exhaust_audio, t - .010, 1400 if cabin else 15000) for t in POPS)
    name = "cabin" if cabin else "exterior"
    pcm = .97 * np.tanh(np.concatenate(clips))
    out_path = OUTPUT / f"s1000rr-{name}.wav"
    with wave.open(str(out_path), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", ""))
        wav.writeframes((pcm * 32767).astype("<i2").tobytes())
    print(f"Wrote {out_path} ({len(pcm) / RATE:.2f}s, {out_path.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit("usage: python3 scripts/s1000rraudio.py <HkVkXrVagS0.m4a> <EpChRdlw_0Q.m4a>")
    main_rec = decode(sys.argv[1])
    exhaust_rec = decode(sys.argv[2])
    OUTPUT.mkdir(exist_ok=True)
    bake(main_rec, exhaust_rec, False)
    bake(main_rec, exhaust_rec, True)

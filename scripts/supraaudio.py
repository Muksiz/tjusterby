"""Rebuild the Supra inline-6 turbo banks with Python 3, NumPy and FFmpeg.

python3 scripts/supraaudio.py ~/Downloads/supra_sound.m4a ~/Downloads/supra_low.m4a
All layers and pops keep the 224.1 s AutoTopNL GR Supra (A90 3.0 B58) recording
(YouTube ID IRSOhLklUdc) as the single continuous backbone so the engine never
changes voice across revs. Where IRSOhLklUdc's bumper/cabin mics are sub-bass
heavy (idle and 1200-2640 rpm), proximity bass is balanced and phase-aligned
midrange inline-6 harmonics (120-580 Hz) from the 177.7 s FiExhaust GR Supra
3.0 B58 recording (YouTube ID FUHmCCVDsYk) are fused smoothly into the same
crank cycle, tapering off to zero by 3120 rpm.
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


def loop(audio, centre, hz, slope, cycles, rpm, seconds, rng, cutoff, bass_cut=1.0):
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

    # Roll off mic rumble, reduce cabin wind/road hiss, and optionally tame close-mic
    # proximity bass (<125 Hz) so the recording's own midrange harmonics come through.
    f = np.fft.rfftfreq(len(samples), 1 / RATE)
    shelf = bass_cut + (1.0 - bass_cut) / (1.0 + (125.0 / np.maximum(f, 1.0))**3)
    response = shelf * np.minimum(1, (f / 42)**3) / (1 + (f / cutoff)**6)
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


def fuse(main_clip, low_clip, mix, rpm, lo_cut, hi_cut):
    """Phase-align low_clip to main_clip over one engine cycle via circular
    cross-correlation, then fuse only its warm midrange band (lo_cut..hi_cut)
    into main_clip so both recordings lock into a single engine voice."""
    period = round(RATE * 120 / rpm)
    corr = np.fft.irfft(np.fft.rfft(main_clip) * np.conj(np.fft.rfft(low_clip)), len(main_clip))
    aligned = np.roll(low_clip, int(np.argmax(corr[:period])))
    f = np.fft.rfftfreq(len(aligned), 1 / RATE)
    band = (1.0 / (1.0 + (lo_cut / np.maximum(f, 1.0))**4)) / (1.0 + (f / hi_cut)**4)
    supp = np.fft.irfft(np.fft.rfft(aligned) * band, len(aligned))
    supp *= main_clip.std() / (supp.std() + 1e-9)
    out = main_clip * (1.0 - 0.35 * mix) + supp * mix
    start = np.argmin(np.abs(np.diff(out[:period]))) + 1
    return np.roll(out, -start) * (.19 / out.std())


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


# In bank order: centre (seconds), cycles per second (rpm / 120), slope, usable cycles.
# Exterior draws from IRSOhLklUdc rear bumper-mic runs and idle (111-126 s);
# cabin draws from IRSOhLklUdc interior Autobahn acceleration and coastdown runs (33-48, 89-99, 167-196 s).
EXTERIOR = [
    (119.45, 6.73, 0, 5),
    (120.55, 9.40, 3.6, 4), (121.10, 13.63, 4.2, 4), (121.45, 18.32, 11.3, 6),
    (121.70, 21.49, 18.2, 6), (112.02, 25.80, 17.4, 7), (112.18, 29.86, 35.8, 6),
    (112.32, 33.84, 21.4, 8), (112.50, 38.15, 25.5, 8), (124.72, 42.00, 9.1, 14),
    (125.18, 45.74, 10.7, 14), (122.50, 50.18, 30.7, 9), (122.68, 54.69, 21.7, 10),
    (123.35, 56.93, -1.1, 26),
    (118.60, 8.52, -1.2, 5), (117.30, 18.47, -10.5, 6), (116.55, 26.63, -9.2, 8),
    (115.85, 33.94, -5.8, 10), (114.90, 40.92, -4.6, 16), (125.95, 46.67, -0.8, 14),
    (123.98, 55.35, -36.7, 7),
]
CABIN = [
    (33.60, 5.62, 0, 6),
    (167.31, 9.42, 22.0, 2), (167.46, 14.80, 18.0, 3), (167.62, 17.92, 10.4, 5),
    (167.95, 21.49, 17.0, 6), (168.18, 26.52, 32.4, 6), (35.42, 29.93, 42.0, 6),
    (168.38, 34.71, 40.0, 7), (35.60, 39.15, 45.0, 6), (89.65, 43.22, 1.4, 10),
    (176.40, 46.37, 2.6, 18), (186.40, 50.19, 0.8, 26), (191.00, 54.11, 0.6, 28),
    (195.60, 56.78, 0.5, 28),
    (46.85, 10.40, -1.0, 5), (40.50, 19.30, -2.0, 8), (47.65, 29.00, -3.5, 10),
    (44.50, 33.92, -1.0, 16), (41.80, 37.05, -1.1, 18), (39.32, 48.97, -9.0, 8),
    (99.28, 52.22, -45.0, 7),
]
# Low-rev harmonic supplements from FUHmCCVDsYk: layer index -> (centre, hz, slope, cycles, mix, hi_cut Hz).
# Tapered off smoothly by 2640 rpm so the transition into 3120+ rpm is imperceptible.
EXT_SUPP = {
    0:  (105.20, 6.22, -0.24, 5,  0.65, 580),  # idle 720
    1:  (90.40,  8.62,  0.08, 8,  0.60, 560),  # power 1200
    2:  (113.65, 14.99, 5.39, 6,  0.38, 540),  # power 1680
    3:  (118.25, 18.12, 1.54, 10, 0.52, 540),  # power 2160
    4:  (120.20, 21.94, 2.22, 12, 0.18, 520),  # power 2640
    14: (71.70,  7.46, -0.16, 7,  0.50, 500),  # coast 1200
    15: (130.50, 16.53,-0.40, 12, 0.25, 420),  # coast 2160
}
CAB_SUPP = {
    0:  (159.90, 7.48, -0.14, 7,  0.55, 400),  # idle 720
    1:  (138.80, 9.33,  1.37, 4,  0.48, 380),  # power 1200
    2:  (140.55, 13.92, 3.47, 6,  0.34, 380),  # power 1680
    3:  (141.60, 17.74, 3.91, 7,  0.42, 400),  # power 2160
    4:  (148.70, 21.41, 3.11, 8,  0.15, 420),  # power 2640
    14: (157.30, 13.20,-1.50, 6,  0.35, 360),  # coast 1200
    15: (152.90, 19.05,-2.18, 10, 0.20, 380),  # coast 2160
}
# Proximity-bass attenuation on IRSOhLklUdc's low layers (keeps bass warm without drowning midrange).
BASS_CUT = {0: 0.32, 1: 0.32, 2: 0.50, 3: 0.22, 4: 0.72, 14: 0.32, 15: 0.50}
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
    supps = CAB_SUPP if cabin else EXT_SUPP
    assert len(layers) == len(sources) and len(POPS) == BANK["pops"]
    rng = np.random.default_rng(2090)
    cut = 2400 if cabin else 15000
    clips = []
    for idx, (source, (rpm, duration)) in enumerate(zip(sources, layers)):
        clip = loop(main_audio, *source, rpm, duration, rng, cut, BASS_CUT.get(idx, 1.0))
        if idx in supps:
            sc, shz, ssl, scy, mix, hi_cut = supps[idx]
            low_clip = loop(low_audio, sc, shz, ssl, scy, rpm, duration, rng, hi_cut * 2.5)
            clip = fuse(clip, low_clip, mix, rpm, 115.0 if cabin else 125.0, hi_cut)
        clips.append(clip)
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

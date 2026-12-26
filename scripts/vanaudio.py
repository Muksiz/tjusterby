"""Bake the Näste van's engine as heard from its driver's seat and from behind it, with Python 3 and NumPy.

python3 scripts/vanaudio.py

Its loops are the trailer's Volvo D24 (cinematics/trailer/audio/745.wav, cut from recordings by
cinematics/trailer/bake/dieselaudio.py), heard through the bulkhead or, outside, nearly as they were
recorded, at half the sample rate: a diesel has little above that.
Each loop is filtered as the circle it is, so that it still has no seam. Writes public/audio/van-cabin.wav and
van-exterior.wav and their layout, src/audio/vanbank.json, which src/audio/vansound.js plays.
"""
import json
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "cinematics/trailer/audio"
RATE = 22050

layout = json.loads((SOURCE / "745bank.json").read_text())
with wave.open(str(SOURCE / "745.wav")) as wav:
    rate = wav.getframerate()
    assert wav.getnchannels() == 1 and wav.getsampwidth() == 2 and rate == 2 * RATE
    audio = np.frombuffer(wav.readframes(wav.getnframes()), "<i2") / 32768


def cabin(f, idling):
    # The bulkhead takes the top, the body booms along at 60 to 160 Hz, and the injectors' knock (1 to 3 kHz) comes
    # through it, most of all when idling
    low = np.minimum(1, (f / 26)**2) / (1 + (f / 620)**2)
    boom = 1 + .8 * np.exp(-.5 * (np.log2(np.maximum(f, 1) / 98) / .55)**2)
    knock = (.34 if idling else .2) * np.exp(-.5 * (np.log2(np.maximum(f, 1) / 1700) / .6)**2)
    return (low * boom + knock) / (1 + (f / 6500)**8)


def exterior(f, idling):
    # The rumble of the wind on the microphone taken off, and a soft roll-off up to the new sample rate's edge
    return np.minimum(1, (f / 30)**2) / (1 + (f / (7500 if idling else 6000))**6)


def bake(name, heard):
    clips, at = [], 0
    for i, (_, seconds) in enumerate([layout["idle"], *layout["power"], *layout["coast"]]):
        n = round(seconds * rate)
        clip, at = audio[at:at + n], at + n
        half = round(seconds * RATE)
        spectrum = np.fft.rfft(clip) * heard(np.fft.rfftfreq(n, 1 / rate), i == 0)
        clip = np.fft.irfft(spectrum[:half // 2 + 1], half) / 2
        clip *= .19 / clip.std()
        # (it begins where it is flattest, where a seam of a sample would be heard the least)
        clips.append(np.roll(clip, -(int(np.argmin(np.abs(np.diff(clip)))) + 1)))
    assert at == len(audio)
    pcm = .97 * np.tanh(np.concatenate(clips))
    with wave.open(str(ROOT / f"public/audio/van-{name}.wav"), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", ""))
        wav.writeframes((pcm * 32767).astype("<i2").tobytes())


bake("cabin", cabin)
bake("exterior", exterior)
(ROOT / "src/audio/vanbank.json").write_text(json.dumps(layout) + "\n")

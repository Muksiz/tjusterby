# Measure a local recording for the cut in plan.js. Times are seconds from file start.
import subprocess
import sys
import numpy as np

def measure(path):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path,
                                   '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'])
    samples = np.frombuffer(raw, '<f4')
    windows = np.lib.stride_tricks.sliding_window_view(samples, 1024)[::160]
    spectrum = np.log1p(abs(np.fft.rfft(windows * np.hanning(1024))))
    attacks = np.maximum(0, np.diff(spectrum, axis=0)).sum(axis=1)
    return samples, attacks

def pulse(attacks, start, end):
    # Compare successive onsets, allowing a different tempo in each region.
    a = attacks[round(start*100):round(end*100)]
    a = np.maximum(0, a - np.median(a))
    corr = np.correlate(a, a, 'full')[len(a)-1:]
    peaks = sorted((i for i in range(32, min(101, len(a)-1))
                    if corr[i-1] < corr[i] >= corr[i+1]), key=lambda i: -corr[i])
    if not peaks or not corr[0]:
        return
    print('BPM candidates', [(round(6000/i,1), round(float(corr[i]/corr[0]),2)) for i in peaks[:4]])
    period = peaks[0]
    phase = max(range(period), key=lambda i: a[i::period].sum())
    beats = []
    for i in range(phase, len(a), period):
        lo = max(0, i-6)
        beats.append(round(start + .04 + (lo + a[lo:i+7].argmax()) / 100, 2))
    print('Estimated beats', *beats)

if __name__ == '__main__':
    samples, attacks = measure(sys.argv[1])
    print('Five-second RMS dBFS')
    for i in range(0, len(samples), 80000):
        print(i//16000, round(10*np.log10(1e-12+np.mean(samples[i:i+80000]**2))))
    for start in range(0, len(attacks)//100-5, 20):
        print(start)
        pulse(attacks, start, start+20)

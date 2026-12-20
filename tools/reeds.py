"""Synthesize the stereo reed bed for Walk with NumPy, SciPy and ffmpeg."""
from pathlib import Path
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt

RATE = 32000
N = RATE * 35
rng = np.random.default_rng(6137)


def band(low, high, count):
    filt = butter(2, [low, high], btype='bandpass', fs=RATE, output='sos')
    noise = sosfilt(filt, rng.normal(size=count))
    return noise / np.sqrt(np.mean(noise ** 2))


def breeze(interval):
    times = np.arange(0, N + RATE * interval, RATE * interval)
    return np.interp(np.arange(N), times, rng.uniform(0, 1, len(times)))


def render():
    # Longer sweeps in the distance, crossing the listener from left to right.
    gusts = (0.62 * breeze(3.7) + 0.38 * breeze(0.82)) ** 2
    sound = np.zeros((N, 2))
    for i in range(2):
        movement = np.roll(gusts, i * 7400) * (0.65 + 0.48 * breeze(0.16))
        sound[:, i] = (band(430, 1580, N) + 0.34 * band(2400, 6200, N)) * (0.085 + movement)

    # Dry blades brushing near the ear. Group short scratches in flurries.
    for start in rng.integers(0, N - RATE, 1090):
        pan = rng.uniform(0.16, 1.41)
        count = int(RATE * rng.uniform(0.043, 0.38))
        t = np.linspace(0, 1, count)
        rub = band(rng.uniform(650, 1650), rng.uniform(2800, 6700), count)
        keys = rng.uniform(0, 1, rng.integers(7, 24))
        grains = np.interp(t, np.linspace(0, 1, len(keys)), keys)
        rub *= np.sin(t * np.pi) ** 2 * (0.19 + grains)
        rub *= rng.uniform(0.2, 1.4) * (0.06 + gusts[start])
        sound[start:start + count] += rub[:, None] * [np.cos(pan), np.sin(pan)]

    overlap = RATE * 3
    angle = np.linspace(0, np.pi / 2, overlap)[:, None]
    loop = np.concatenate((sound[overlap:-overlap],
                           sound[-overlap:] * np.cos(angle) + sound[:overlap] * np.sin(angle)))
    loop *= 10 ** (-28 / 20) / np.sqrt(np.mean(loop ** 2))
    return np.tanh(loop).astype('<f4')


if __name__ == '__main__':
    target = Path(__file__).resolve().parents[1] / 'public/audio/reeds.mp3'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(RATE),
                    '-ac', '2', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '112k',
                    '-map_metadata', '-1', str(target)], input=render().tobytes(), check=True)

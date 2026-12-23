"""Render the original Walk ambience layers with NumPy, SciPy and ffmpeg."""
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

RATE = 32000
rng = np.random.default_rng(61123)
uniform = rng.uniform
tau = 2 * np.pi


def band(low, high, n):
    noise = rng.normal(size=n)
    samples = sosfilt(butter(2, [low, high], fs=RATE, btype="bandpass", output="sos"), noise)
    return samples / np.sqrt(np.mean(samples ** 2))


def drift(n, interval):
    keys = np.arange(0, n + interval * RATE, interval * RATE)
    return np.interp(np.arange(n), keys, uniform(0, 1, len(keys)))


def place(track, start, signal, angle):
    i = int(start * RATE)
    block = track[i:i + len(signal)]
    block += signal[:len(block), None] * [np.cos(angle), np.sin(angle)]


def crickets(out):
    # Short trains of wing strokes, with a different rhythm in each patch.
    for j in range(12):
        pitch = uniform(2910, 4610)
        beat = uniform(0.32, 0.84)
        pan = uniform(0.08, 1.47)
        level = 0.84 if j < 3 else 0.26
        t = uniform(0, 1)
        while t < len(out) / RATE:
            volume = level * uniform(0.45, 1)
            for k in range(rng.integers(2, 6)):
                x = np.arange(int(RATE * uniform(0.014, 0.026))) / RATE
                phase = tau * (pitch * x - 2700 * x ** 2)
                pulse = np.sin(phase) + 0.53 * band(pitch - 280, pitch + 180, len(x))
                pulse *= np.sin(np.pi * (x / x[-1])) ** 1.4 * volume
                place(out, t + k * 0.031, pulse, pan)
            t += beat * uniform(0.93, 1.12)
            if uniform() < 0.14:
                t += uniform(0.5, 2.8)
    for c in range(2):
        out[:, c] += band(2800, 5750, len(out)) * (0.015 + 0.042 * drift(len(out), 0.26))


def frogs(out):
    # Bubbly spring calls. The throat pulses accelerate then slow down.
    for c in range(2):
        out[:, c] = band(240, 1020, len(out)) * (0.011 + 0.024 * drift(len(out), 0.54))
    for j in range(9):
        angle = uniform(0.12, 1.45)
        pitch = uniform(220, 469)
        t = uniform(0, 2)
        while t < len(out) / RATE:
            x = np.arange(int(RATE * uniform(0.29, 0.88))) / RATE
            q = x / x[-1]
            freq = pitch * (0.96 + 0.16 * np.sin(q * np.pi) - 0.08 * q + 0.11 * drift(len(x), 0.017))
            phase = tau * np.cumsum(freq) / RATE
            voice = np.sin(phase) + 0.46 * np.sin(2 * phase) + 0.24 * np.sin(3 * phase)
            voice += 0.86 * band(pitch * 0.9, pitch * 2.7, len(x))
            pulses = np.cumsum(uniform(10, 20) + uniform(4, 16) * np.sin(np.pi * q)) * tau / RATE
            voice *= (0.5 + 0.5 * np.cos(pulses)) ** 1.4 * np.sin(np.pi * q) ** 1.2 * (0.4 + drift(len(x), 0.021))
            place(out, t, voice * uniform(0.12, 0.55), angle)
            t += x[-1] + (uniform(0.08, 0.29) if uniform() < 0.58 else uniform(1.6, 5.9))
    echo(out, 0.013)


def leaves(out):
    # Broad canopy sweeps with short, crinkly flurries below them.
    n = len(out)
    gust = (drift(n, 1.7) * 0.71 + drift(n, 0.31) * 0.29) ** 2
    for c in range(2):
        out[:, c] = (band(360, 2140, n) + 0.43 * band(2900, 8200, n)) * (0.08 + np.roll(gust, c * 4200))
    for _ in range(480):
        start = uniform(0, n / RATE)
        angle = uniform(0.04, 1.53)
        volume = (0.21 + gust[int(start * RATE)]) * uniform(0.3, 1.6)
        for _ in range(rng.integers(3, 14)):
            size = int(uniform(0.007, 0.082) * RATE)
            p = np.linspace(0, 1, size)
            brush = band(uniform(790, 3000), uniform(4200, 9300), size)
            brush *= np.sin(np.pi * p ** 0.48) ** 3
            place(out, start + uniform(0, 0.23), brush * volume, angle)


def air(centre, width, n):
    # Noise with one broad, smooth hump, `width` octaves to either side. Narrow
    # bands ring at a fixed note and sound like wind blowing down a pipe.
    freq = np.fft.rfftfreq(n, 1 / RATE)
    freq[0] = freq[1]
    shape = np.exp(-0.5 * (np.log2(freq / centre) / width) ** 2) / np.sqrt(freq)
    samples = np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * shape, n)
    return samples / np.sqrt(np.mean(samples ** 2))


def breathing(n, interval):
    # Like drift, but it eases in and out instead of turning a corner.
    keys = uniform(0, 1, int(n / interval / RATE) + 2)
    t = np.arange(n) / interval / RATE
    i, f = t.astype(int), t % 1
    return keys[i] + (keys[i + 1] - keys[i]) * f * f * (3 - 2 * f)


def frost(out, twigs=0.9, haze=0.2, grains=0.24):
    # Air through bare twigs, and fine dry snow sifting over the crust. Stronger
    # gusts are a little brighter, and nothing in it holds a note.
    n = len(out)
    gust = 0.68 * breathing(n, 5.7) + 0.32 * breathing(n, 1.9)
    for c in range(2):
        blow = np.roll(gust, c * 7400)
        out[:, c] = twigs * ((1 - 0.45 * blow) * air(430, 1.1, n) + 0.8 * blow * air(1050, 1.1, n))
        flutter = np.exp(0.55 * air(9, 0.8, n))
        out[:, c] += haze * (0.15 + blow ** 1.6) * flutter * air(3300, 0.8, n)
        # Single grains, most of them too faint to pick out.
        fall = (rng.random(n) < 0.035 * blow ** 1.5) * rng.exponential(1, n) ** 1.6 * rng.choice([-1, 1], n)
        spray = np.fft.irfft(np.fft.rfft(fall) * np.exp(-0.5 * (np.log2(np.maximum(np.fft.rfftfreq(n, 1 / RATE), 1) / 4000) / 0.6) ** 2), n)
        out[:, c] += grains * spray / np.sqrt(np.mean(spray ** 2))
        out[:, c] *= 0.5 + 0.5 * blow


def owl(out):
    # A distant two-part hoot with a quavering tail and diffuse woodland echo.
    for start, duration, pitch, level in [(0.14, 0.82, 418, 1), (2.07, 0.18, 389, 0.58),
                                           (2.36, 1.19, 438, 0.85)]:
        x = np.arange(round(RATE * duration)) / RATE
        q = x / duration
        wobble = np.sin(tau * 6.2 * x) * np.minimum(1, 2 * q)
        freq = pitch - 66 * np.exp(-31 * x) - 51 * q ** 2 + 5 * wobble
        phase = tau * np.cumsum(freq) / RATE
        note = np.sin(phase) + 0.076 * np.sin(2 * phase) + 0.077 * band(300, 950, len(x))
        note *= level * np.sin(np.pi * q ** 0.72) ** 1.4 * (1 + 0.18 * wobble)
        place(out, start, note, 0.78)
    echo(out, 0.011)


def echo(out, amount):
    for c in range(2):
        t = np.arange(RATE) / RATE
        echo = rng.normal(size=RATE) * np.exp(-t * 6.2) * (t > 0.054)
        out[:, c] += fftconvolve(out[:, c], echo)[:len(out)] * amount


def render(layer, seconds, rms):
    overlap = 0 if layer is owl else RATE * 3
    track = np.zeros((seconds * RATE + overlap, 2))
    layer(track)
    if overlap:
        angle = np.linspace(0, np.pi / 2, overlap)[:, None]
        seam = track[-overlap:] * np.cos(angle) + track[:overlap] * np.sin(angle)
        track = np.concatenate((track[overlap:-overlap], seam))
    track *= 10 ** (rms / 20) / np.sqrt(np.mean(track ** 2))
    track = 0.29 * np.tanh(track / 0.29)
    assert np.isfinite(track).all()
    target = Path(__file__).resolve().parents[1] / "public/audio" / (layer.__name__ + ".mp3")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "2",
                    "-i", "pipe:0", "-c:a", "libmp3lame", "-b:a", "112k", "-map_metadata", "-1",
                    str(target)], input=track.astype("<f4").tobytes(), check=True)


if __name__ == "__main__":
    # Name layers to render only those, for example `season_sounds.py frost`.
    for layer, seconds, rms in [(crickets, 23, -34), (frogs, 29, -30), (leaves, 27, -28), (frost, 33, -27), (owl, 5, -26)]:
        if len(sys.argv) < 2 or layer.__name__ in sys.argv[1:]:
            render(layer, seconds, rms)

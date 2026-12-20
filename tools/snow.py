"""Cut the CC0 recording by xkeril into isolated footfalls for Walk.
https://freesound.org/people/xkeril/sounds/611277/
Usage from the project root: python tools/snow.py path/to/611277_13504080-hq.mp3
"""
from pathlib import Path
import subprocess
import sys

import numpy as np

RATE = 32000
# Seconds in the source, with a little air before each sole touches down.
ONSETS = [19.455, 20.125, 21.535, 23.645, 25.015, 27.055, 28.34, 29.73, 30.38, 31.69, 32.955, 34.31]
fmt = ['-ar', str(RATE), '-ac', '1', '-f', 'f32le']
raw = subprocess.check_output([
    'ffmpeg', '-v', 'error', '-i', sys.argv[1], '-af', 'highpass=f=65,highshelf=f=6000:g=-2', *fmt, '-',
])
take = np.frombuffer(raw, dtype='<f4')
t = np.arange(round(0.4 * RATE)) / RATE
# Leave silent margins around each slot even after MP3 filtering.
envelope = np.clip(np.minimum((t - .004) / .012, (.35 - t) / .085), 0, 1)
steps = []
for onset in ONSETS:
    start = round(onset * RATE)
    step = take[start:start + len(t)] * envelope
    rms = np.sqrt(np.mean(step ** 2))
    # Tame individual sharp ice clicks, keep the lower boot impact.
    steps.append(.75 * np.tanh(step * (.105 / rms / .75)))
subprocess.run([
    'ffmpeg', '-v', 'error', '-y', *fmt, '-i', '-', '-map_metadata', '-1', '-b:a', '96k',
    Path('public/audio/snow.mp3'),
], input=np.concatenate(steps).astype('<f4').tobytes(), check=True)


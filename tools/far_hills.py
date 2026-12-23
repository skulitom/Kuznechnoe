"""Bake the land around the map, for the hills on the horizon.

The game's own ground ends 2.8 km from the station square. Beyond it the Copernicus 30 m
surface model gives the real, low hills and the lakes between them, on a grid of 100 m out
to 6.4 km. Each byte holds the height in steps of 0.6 m, with the top bit set on water.
The model levels its lakes, so water is where the surface is exactly flat.

    python tools/far_hills.py .cache public/geo
"""
import sys
from pathlib import Path

import numpy as np
import rasterio
from scipy import ndimage as nd

extent, reach, step = 2800, 6400, 100

if __name__ == "__main__":
    cache, out = Path(sys.argv[1]), Path(sys.argv[2])
    with rasterio.open(cache / "dem.tif") as source:
        surface, inverse = source.read(1).astype(float), ~source.transform
    flat = nd.maximum_filter(surface, 3) - nd.minimum_filter(surface, 3) < 0.02
    # Single level cells in a bog or on a roof are not lakes.
    label, count = nd.label(flat)
    size = nd.sum(flat, label, np.arange(count + 1))
    water = nd.binary_dilation((size[label] > 25) & flat).astype(float)
    line = np.arange(-reach, reach + 1, step)
    x, z = np.meshgrid(line, line)
    u, v = inverse * (29.86 + x / 53890, 61.123 - z / 111430)
    at = np.stack([v - 0.5, u - 0.5])
    # The highest crowns of a hundred metres shape a skyline, not their mean.
    crest = nd.percentile_filter(surface, 75, size=3)
    height = nd.map_coordinates(crest, at, order=1, mode="nearest")
    wet = nd.map_coordinates(water, at, order=1, mode="nearest") > 0.5
    height[wet] = nd.map_coordinates(surface, at, order=0, mode="nearest")[wet]
    ground = np.fromfile(out / "height.bin", "<i2").reshape(1401, 1401) / 100
    rim = [(j, i) for j in range(len(line)) for i in range(len(line)) if max(abs(line[j]), abs(line[i])) == extent]
    gap = np.array([height[j, i] - ground[(line[j] + extent) // 4, (line[i] + extent) // 4] for j, i in rim])
    print(f"Surface over the game's ground along the edge of the map: median {np.median(gap):.1f} m, from {gap.min():.1f} to {gap.max():.1f} m")
    inside = np.maximum(abs(x), abs(z)) < extent - 2 * step
    height[inside], wet[inside] = 0, False
    print(f"Beyond the map: {np.percentile(height[~inside], [1, 50, 99]).round(1)} m, water {wet[~inside].mean():.0%}")
    code = np.clip(np.rint(height / 0.6), 0, 127).astype("u1") | (wet.astype("u1") << 7)
    code.tofile(out / "far.bin")

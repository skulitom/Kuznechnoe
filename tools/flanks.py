"""Slope the hills east of the church naturally, where the relief pass had stopped at a square edge.

relief.py leaves the places in its matched list as they are. Three of them lie in closed woods:
the church overlook, the clearing of granite sand and the gardens by the forest pond. Around
each, the ground fell 8 to 15 m along a straight line, because tree tops inside the rectangle
met lowered ground outside it. This takes the rest of the stand off there too, and keeps the
parts that were fitted by hand: the overlook with its scarp above the pine hollow, the road
round the bend and the gardens.

Run once, from the root of a git checkout, after relief.py. Needs .cache/arctic.npy,
.cache/offset.npy and .cache/satellite.png. A second run changes nothing.

    python tools/flanks.py .cache
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage as nd
from shapely import distance, points
from shapely.geometry import LineString, Polygon

import relief
from relief import extent, ramp, step
from road_grade import fit_roads
from terrain import mask

# The ground as relief.py first found it, trees included.
crowned = "e8baafd^:public/geo/height.bin"
area = (1440, -110, 2110, 730)  # x, z, X, Z
crest = [
    (1558, 424), (1562, 412), (1573, 407), (1600, 434), (1640, 418), (1684, 384), (1716, 392), (1734, 428),
    (1730, 470), (1694, 500), (1648, 536), (1606, 560), (1574, 556), (1562, 500),
]
bend = [(1917, 25), (1930, 49), (1934, 102), (1929, 165), (1914, 253), (1908, 352), (1905, 420)]
gardens = [(1937, 120), (2030, 130), (2050, 236), (1940, 250)]


def stand(town, before, cache):
    """How far the ground lies below the crowns, with no rectangle left out."""
    relief.window = [1300, -260, 2200, 800]
    surface, clear = relief.forest_floor(town, before, cache, mask)
    drop = np.minimum(surface + np.clip(before - surface, -0.7, 0.9) - before, 0)
    open_ground = nd.distance_transform_edt(~clear) * step
    yards = ramp((nd.distance_transform_edt(~mask([Polygon(b[1]) for b in town["buildings"]])) * step - 16) / 34)
    return nd.gaussian_filter(drop * ramp(open_ground / 7) * yards, 1.1) * ramp(open_ground / 5)


def slope(height, town, before, drop):
    z, x = np.mgrid[-extent:extent + 1:step, -extent:extent + 1:step].astype(float)
    a, b, c, d = area
    near = (x > a - 40) & (x < c + 40) & (z > b - 40) & (z < d + 40)
    here = points(x[near], z[near])

    def away(shape):
        gap = np.full(x.shape, np.inf)
        gap[near] = distance(shape, here)
        return gap

    # Irregular edges, so that no straight bank stands where the two grounds meet.
    wave = 16 * np.sin(0.031 * x + 0.017 * z + 1) + 12 * np.sin(0.043 * z - 0.027 * x) + 7 * np.sin(0.081 * x + 0.06 * z + 2)
    keep = 1 - ramp((away(Polygon(crest)) + 0.55 * wave - 4) / 62)
    beside = np.minimum(away(LineString(bend)) - 7, away(Polygon(gardens)) + 8)
    keep = np.maximum(keep, 1 - ramp((beside + 0.3 * wave) / 34))
    inside = ramp(np.minimum(np.minimum(x - a, c - x), np.minimum(z - b, d - z)) / 30)
    change = nd.gaussian_filter(np.minimum(before + drop - height, 0) * (1 - keep) * inside, 1.4)
    after = height + change
    for level, shore, *_ in town["lakes"]:
        if len(shore) < 3:
            continue
        water = away(Polygon(shore).buffer(0))
        bank = (water > 0) & (water < 26)
        after[bank] = np.maximum(after[bank], np.minimum(height[bank], level + 0.35))
        after[water == 0] = height[water == 0]
    # Level the tracks from side to side again where the ground moved.
    moved = ramp(nd.grey_dilation(abs(after - height), size=7) / 0.15)
    for _ in range(2):
        level = after.copy()
        fit_roads(level, town, mask, step, [])
        after += (level - after) * moved
    return after


if __name__ == "__main__":
    cache = Path(sys.argv[1] if len(sys.argv) > 1 else ".cache")
    out = Path("public/geo/height.bin")
    height = np.fromfile(out, "<i2").reshape(1401, 1401) / 100
    town = json.loads(Path("public/geo/town.json").read_text(encoding="utf8"))
    blob = subprocess.run(["git", "show", crowned], capture_output=True, check=True, stdin=subprocess.DEVNULL).stdout
    before = np.frombuffer(blob, "<i2").reshape(1401, 1401) / 100
    after = slope(height, town, before, stand(town, before, cache))
    if abs(after - height).max() < 4:
        sys.exit("The slopes are already in place.")  # smoothing alone would move them a little further
    np.round(after * 100).astype("<i2").tofile(out)
    print(f"Changed {np.mean(abs(after - height) > 0.3) * 31.36:.2f} km2, by up to {abs(after - height).max():.1f} m")

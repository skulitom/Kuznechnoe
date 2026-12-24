"""Give every tree of the forest the height the survey measured there.

geography.py scatters trees over the mapped woods with heights drawn at random between 9
and 20 m. ArcticDEM measures the crowns, so with the ground from relief.py it tells how tall
each stand is: old wood of 15 to 20 m, felled squares growing back at 6 to 8 m, and the low
scrub round the station, the causeway and the ponds, where a quarter of the tall trees stood.

Satellite views read in December 2026 show what grows where the survey finds no crowns: birch
and willow bushes with grassy glades and a few tall trees near the town, small pines on the
bogs further off. The share of each, and the growth added since the survey, are estimates.

Run from the project root after relief.py and lovers_rock.py. Needs .cache/arctic.npy and
.cache/offset.npy. A second run gives the same trees. Rows keep their order, and a tree that
is left out keeps its row with a height of 0, so that nothing else in the game moves.

The shade under the crowns is painted into ground.jpg, so it follows the new heights, and
the ground of the scrub becomes grass in cover.png. src/glades.js plants the glades.

    python tools/crowns.py .cache
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

from relief import extent, matched

# Woods already compared with photographs: x, z, X, Z.
kept = matched + [
    (880, -640, 1250, 255),  # granite hill, school rock and the streets between them
    (1290, 15, 1910, 700),  # church ridge, pine basin and granite field
    (700, 1070, 1060, 1480),  # birches along the sidings
    (-1000, -1650, -300, -560),  # beach and road to Okunovka
    (-2800, -1100, -2300, -560),  # Ho Chi Minh trail
]


def chance(x, z, k):
    """An even number from 0 to 1 that belongs to the place, not to the run."""
    n = np.sin(x * (12.9898 + k) + z * (78.233 - 3 * k)) * 43758.5453
    return n - np.floor(n)


def canopy(cache, height):
    """Metres from the ground to the crowns on the 2 m grid of the survey, NaN where it fails."""
    raw = np.load(cache / "arctic.npy").astype("f8")
    raw -= nd.zoom(np.load(cache / "offset.npy"), raw.shape[0] / 2, order=1)
    ground = nd.zoom(height, raw.shape[0] / height.shape[0], order=1)
    bad = ~np.isfinite(raw) | (abs(raw - ground) > 30)
    above = nd.median_filter(np.where(bad, ground, raw), 3) - ground
    # Single tips are lost in the survey. Take the higher returns within 5 m of the stem.
    crowns = nd.percentile_filter(np.maximum(above, 0), 90, size=5)
    crowns[nd.binary_dilation(bad, iterations=3)] = np.nan
    return crowns


def grown(trees, crowns, cover):
    x, z = trees[:, 0] / 10 - extent, trees[:, 1] / 10 - extent
    # Above the height are the bits of the kind, which stands.py sets. Leafy kinds are odd.
    old, kind = (trees[:, 2] % 256) / 10, trees[:, 2] >> 8
    broad = kind % 2
    tall = crowns[np.rint((z + extent) / 2).astype(int), np.rint((x + extent) / 2).astype(int)]
    # Gardens and yards have single trees, too small for the survey. Closed woods were planted
    # one tree to 35 m2, and thinner beyond the part one can walk in.
    near = np.maximum(abs(x), abs(z)) < 1840
    spots = cKDTree(np.column_stack([x, z]))
    crowd = spots.query_ball_point(np.column_stack([x, z]), 15, return_length=True)
    wood = crowd >= np.where(near, 9, 2)
    # At its edge a wood has fewer neighbours. There the map tells it from a garden.
    i, j = ((trees[:, k] / 10 * len(cover) / (2 * extent)).astype(int).clip(0, len(cover) - 1) for k in (1, 0))
    wood |= (cKDTree(np.column_stack([x, z])[wood]).query(np.column_stack([x, z]))[0] < 12) & (cover[i, j] < 2)
    known = np.isfinite(tall)
    for a, b, c, d in kept:
        known &= ~((x > a) & (x < c) & (z > b) & (z < d))
    a, b, c = (chance(x, z, k) for k in range(3))
    town = x > 100
    h = old.copy()
    # Crowns stand above the smoothed surface, and the woods have grown a little since.
    stand = known & (tall >= 4)
    h[stand] = (1.12 * tall[stand] + 1.8) * (0.86 + 0.28 * a[stand])
    young = known & wood & (tall < 4)
    h[young] = (2.4 + 1.05 * tall[young] + 2.6 * b[young] ** 2) * (0.85 + 0.3 * a[young])
    broad = np.where(young, c < np.where(town, 0.88, 0.34), broad)
    # Glades run through the scrub.
    glade = np.sin(x * 0.043 + z * 0.021) + np.sin(z * 0.057 - x * 0.018 + 1.7) + 0.9 * np.sin(x * 0.11 - z * 0.083)
    open_ground = young & (tall < 1.6)
    single = open_ground & (b > 0.975)
    h[single] = 9 + 7 * a[single]
    gone = open_ground & ~single & (c * 0.999 + 0.45 * np.clip(glade, -1, 1.4) > 0.52)
    h[gone] = 0
    kind = np.where(broad == kind % 2, kind, broad)
    return np.where(gone, 0, np.clip(np.rint(h * 10), 15, 255)) + 256 * kind, young, gone


def light(trees, n):
    """The light under the crowns, as geography.py paints it."""
    i, j = ((trees[:, k] / 10 * n / (2 * extent)).astype(int).clip(0, n - 1) for k in (1, 0))
    shade = np.zeros((n, n), "f4")
    np.add.at(shade, (i, j), trees[:, 2] % 256 / 10 * 0.063)
    shadow, soft = nd.gaussian_filter(shade, 2.6) * 25, nd.gaussian_filter(shade, 1.65)
    for k in (0.2, 0.45, 0.7, 1):
        shadow += nd.shift(soft, (-4.1 * k, 7 * k), order=1) * 7
    return 0.99 - np.minimum(0.52, shadow * 0.27)


def grass(trees, scrub, crowns, n):
    """Ground that lies nearer to glades and young growth than to standing woods, and the
    strips without any trees, such as those below the power lines."""
    left, there = np.zeros((n, n), "f4"), np.zeros((n, n), "f4")
    i, j = ((trees[:, k] / 10 * n / (2 * extent)).astype(int).clip(0, n - 1) for k in (1, 0))
    np.add.at(left, (i[scrub], j[scrub]), 1)
    np.add.at(there, (i[~scrub], j[~scrub]), 1)
    there = nd.gaussian_filter(there, 2.4)
    bare = np.array(Image.fromarray(nd.binary_opening(crowns < 4, iterations=2)).resize((n, n), 0))
    line = np.arange(n) * 2 * extent / n - extent
    for a, b, c, d in kept:
        bare[np.ix_((line > b) & (line < d), (line > a) & (line < c))] = False
    return (nd.gaussian_filter(left, 3) - 0.8 * there > 0.004) | (bare & (there < 0.004))


if __name__ == "__main__":
    cache, out = Path(sys.argv[1] if len(sys.argv) > 1 else ".cache"), Path("public/geo")
    height = np.fromfile(out / "height.bin", "<i2").reshape(1401, 1401) / 100
    trees = np.fromfile(out / "trees.bin", "<u2").reshape(-1, 3).astype(int)
    before = trees[:, 2] % 256 / 10
    old = trees.copy()
    crowns = canopy(cache, height)
    cover = np.array(Image.open(out / "cover.png"))
    trees[:, 2], young, gone = grown(trees, crowns, cover)
    trees.astype("<u2").tofile(out / "trees.bin")
    after = trees[:, 2] % 256 / 10
    n = len(cover)
    meadow = grass(trees, young, crowns, n) & (cover == 1)
    if meadow.any() or (after != before).any():
        ground = np.asarray(Image.open(out / "ground.jpg").convert("RGB")).astype("f4")
        ground *= (light(trees, n) / light(old, n))[..., None]
        # From the green of the woods towards the yellower green of a field.
        ground *= 1 + nd.gaussian_filter(meadow.astype("f4"), 1.5)[..., None] * np.array([0.3, 0.14, -0.06], "f4")
        Image.fromarray(np.clip(np.rint(ground), 0, 255).astype("u1")).save(out / "ground.jpg", quality=88, subsampling=0)
        cover[meadow] = 0
        Image.fromarray(cover).save(out / "cover.png", optimize=True)
    print(f"{meadow.sum() * (2 * extent / n) ** 2 / 1e4:.1f} ha of woodland ground turned to grass")
    print(f"{len(trees)} rows, {gone.sum()} left out, {young.sum() - gone.sum()} young, mean height {before[before > 0].mean():.1f} -> {after[after > 0].mean():.1f} m")

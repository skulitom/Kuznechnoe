"""Bring the wooded hills down from the tree tops to the ground, across the whole map.

ArcticDEM returns crowns in closed woods. The filters in terrain.py remove single
trees, but whole stands still stood six to twelve metres above the roads beside them.
Fit a stiff surface to the lowest returns, hold it to open ground, and subtract the
height of the stand where no gap shows the forest floor. The stand height comes from
the step between crowns and open ground along the edges of the woods.

Two checks do not enter the fit. Clearings left out of it are predicted to about
0.7 m, median (run with --check). The surveyed 1:50,000 map marks tops of 52 and 60 m
west of the town. The fit gives 50.5 and 60.2 m, where the old ground gave 62.4 and 60.3.

Run from the project root after geography.py and canopy.py. Needs .cache/arctic.npy,
.cache/offset.npy and .cache/satellite.png. Replaces public/geo/height.bin.
With --window x z X Z only that part of the map changes, blended in over 30 m.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import scipy.sparse as sp
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from scipy.sparse.linalg import lsqr, splu
from shapely.geometry import LineString, Polygon, box

extent, step = 2800, 4
# Places fitted to photographs by hand. Their ground stays as it is: x, z, X, Z.
matched = [
    (1040, -70, 1180, 255),  # granite hill and the forest ruins
    (890, -640, 1020, -480),  # rock above the school
    (930, 30, 1050, 200),  # hospital grounds and drives
    (1100, 310, 1245, 485),  # church hill
    (1520, 385, 1700, 670),  # church overlook and the woodland track
    (335, -60, 445, 100),  # gravel fork and climb on Zelyonaya
    (1640, 350, 1745, 500),  # scarp of the church ridge above the pine basin
    (1535, -25, 1850, 135),  # granite sand clearing
    (1435, -640, 1560, -470),  # shelves above Maloye Volkovskoye
    (1902, -20, 2015, 340),  # forest pond gardens and the southern climb
    (-960, -1620, -590, -1340),  # beach, turnout and descent at Okunovka
    (470, -200, 665, -20),  # causeway between the ponds and its fork
    (240, -150, 330, -60),  # marsh footbridge
    (-420, -470, 60, 20),  # upper courtyards, bus stop and No. 10
]

# Ground about twenty metres into the woods, above the road beside it: x, z on the
# road, compass bearing into the woods, height. Read from the horizon in the 2025
# street panoramas, with the camera 2.2 m above the road.
banks = [
    (2199, -196, 162, 2.5), (437, 1670, 266, 0.3), (415, 1941, 278, 0.8), (372, 1382, 242, 1.7),
    (886, 490, 268, 3.7), (1147, 264, 323, 1.8), (2151, -1424, 207, 1.0), (1551, -1897, 56, 8.0),
    (-350, -734, 66, 0.8), (1473, -351, 200, 6.5),
]

# Part of the map to change, or all of it.
window = None


def curvature(k):
    d = sp.diags([1, -2, 1], [0, 1, 2], shape=(k - 2, k))
    return d.T @ d


def solve(tile):
    low, crown, level, hold, stand, stiffness = tile
    n, m = low.shape
    rough = stiffness * (sp.kron(sp.eye(n), curvature(m)) + sp.kron(curvature(n), sp.eye(m)))
    y, target = low.ravel(), (crown - stand).ravel()
    tie, known, stood = hold.ravel(), level.ravel(), stand.ravel() > 0
    share = np.full(y.size, 0.04)
    for _ in range(9):
        below = np.where(tie > 0, 0, share)
        floor = np.where((tie > 0) | ~stood | (y < target), 0, 0.1)
        surface = splu((sp.diags(below + tie + floor) + rough).tocsc(), permc_spec="MMD_AT_PLUS_A",
                       options=dict(SymmetricMode=True)).solve(below * y + tie * known + floor * target)
        above = y - surface
        share = np.where(above > 0, np.where(above > 2, 0.01, 0.04), 0.96)
    return surface.reshape(n, m)


def fit(low, crown, level, hold, stand, stiffness=12, size=100, pad=22):
    """Solve overlapping tiles of the 8 m grid and blend them. A window needs only the tiles it touches."""
    n = low.shape[0]
    spans = [(max(0, i - pad), min(n, i + size + pad)) for i in range(0, n, size)]
    tiles = [(np.s_[a:b, c:d]) for a, b in spans for c, d in spans]
    if window:
        x, z, X, Z = ((v + extent) / 8 for v in window)
        tiles = [(j, i) for j, i in tiles if j.start < Z and j.stop > z and i.start < X and i.stop > x]
    total, weight = np.zeros((n, n)), np.zeros((n, n))
    taper = lambda k: np.clip(np.minimum(np.arange(k) + 1, k - np.arange(k)), 1, 2 * pad).astype(float)
    with ProcessPoolExecutor(4) as pool:
        jobs = [(low[t], crown[t], level[t], hold[t], stand[t], stiffness) for t in tiles]
        for t, part in zip(tiles, pool.map(solve, jobs, chunksize=2)):
            w = np.minimum.outer(taper(part.shape[0]), taper(part.shape[1])) ** 2
            total[t] += w * part
            weight[t] += w
    return np.where(weight > 0, total / np.maximum(weight, 1e-9), level)


def ramp(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def survey(cache, height):
    raw = np.load(cache / "arctic.npy").astype("f8")
    raw -= nd.zoom(np.load(cache / "offset.npy"), raw.shape[0] / 2, order=1)
    raw = np.where(np.isfinite(raw), raw, np.kron(height, np.ones((2, 2)))[:2801, :2801])
    low = nd.percentile_filter(nd.median_filter(raw, 3), 25, size=3)[::2, ::2]
    return raw, np.where(abs(low - height) > 16, height, low)


def cover(town, cache, mask):
    photo = np.asarray(Image.open(cache / "satellite.png").convert("RGB")).astype("f")
    light = sum(nd.zoom(photo[:, :, i], 1401 / photo.shape[0], order=1) for i in range(3))
    houses = mask([Polygon(b[1]).buffer(12) for b in town["buildings"]])
    water = mask([Polygon(l[1]).buffer(0) for l in town["lakes"] if len(l[1]) > 2])
    ways = mask([LineString(p).buffer(w / 2 + 1) for p, w, *_ in town["roads"] if w >= 4.5]
                + [LineString(p).buffer(3) for p, *_ in town["rails"]])
    rock = mask([Polygon(r).buffer(-2) for k, r in town["areas"] if k == 4 and len(r) > 2])
    ways &= light > 108
    # Closed woods are dark from above. Fields, yards and rock are not.
    # The survey starts to climb about eight metres before the first trees.
    clear = nd.binary_erosion(nd.binary_opening((light > 150) & ~houses), iterations=2)
    clear |= water | ways | (rock & (light > 118))
    return light, clear, water, ways


def beside_road(height):
    """Position and ground height of each reading in banks."""
    x, z, bearing, rise = np.array(banks, float).T
    there = np.stack([z - 23 * np.cos(np.radians(bearing)), x + 23 * np.sin(np.radians(bearing))])
    road = nd.map_coordinates(height, (np.stack([z, x]) + extent) / step, order=1)
    return there, road + rise


def stands(crown, level, clear, light, readings):
    """Height of the woods above open ground, spread inwards from their edges."""
    away, (i, j) = nd.distance_transform_edt(~clear, return_indices=True)
    beside = nd.gaussian_filter(level[i, j], 1.5)
    edge = (away > 2) & (away < 6) & (light < 112)
    rise = np.clip(crown - beside, -3, 22)
    # Tall stands hide low ground, so weigh the taller edges in each neighbourhood.
    height, near = np.full_like(crown, rise[edge].mean()), np.zeros_like(crown)
    for reach in (45, 18, 7):
        share = nd.gaussian_filter(edge.astype(float), reach)
        local = (nd.gaussian_filter(np.where(edge, np.maximum(rise, 0) ** 3, 0), reach) / np.maximum(share, 1e-9)) ** (1 / 3)
        near = np.clip(share / 0.05, 0, 1)
        height += (local - height) * near
    there, ground = readings
    trees = nd.map_coordinates(crown, (there + extent) / 8, order=1) - ground
    j, i = np.mgrid[:crown.shape[0], :crown.shape[1]] * 8.0 - extent
    pull = np.exp(-((j[..., None] - there[0]) ** 2 + (i[..., None] - there[1]) ** 2) / 2 / 110**2)
    known = nd.map_coordinates(height, (there + extent) / 8, order=1)
    height += (pull @ (trees - known)) / np.maximum(1, pull.sum(-1))
    return nd.minimum_filter(np.where((light < 118) & ~clear, height, 0), 3) * (away > 2)


def forest_floor(town, height, cache, mask, check=False):
    raw, low4 = survey(cache, height)
    light4, clear4, water, ways = cover(town, cache, mask)
    low, crown = nd.minimum_filter(low4, 2)[::2, ::2], nd.median_filter(raw, 7)[::4, ::4]
    level, clear, light = height[::2, ::2], clear4[::2, ::2], light4[::2, ::2]
    there, ground = beside_road(height)
    stand = stands(crown, level, clear, light, (there, ground))
    hold = np.where(clear, 4.0, 0)
    j, i = np.rint((there + extent) / 8).astype(int)
    level, hold = level.copy(), hold.copy()
    level[j, i], hold[j, i] = ground, 4.0
    if check:
        lab, n = nd.label(clear & ~water[::2, ::2] & ~ways[::2, ::2])
        size, rng = nd.sum(clear, lab, np.arange(n + 1)), np.random.default_rng(3)
        left = np.array([k for k in range(1, n + 1) if 6 <= size[k] <= 400 and rng.random() < 0.5])
        out = np.isin(lab, left)
        found = fit(np.where(out, nd.maximum_filter(low, 9) + 6, low), crown, level,
                    np.where(out, 0, hold), np.where(out, 0, stand))
        miss = np.array(nd.mean(found - level, lab, left))
        print(f"{len(left)} clearings left out: median error {np.median(abs(miss)):.2f} m, "
              f"mean {np.mean(abs(miss)):.2f} m, bias {miss.mean():+.2f} m")
        return None, None
    fine = np.linspace(0, 700, 1401)
    surface = nd.map_coordinates(fit(low, crown, level, hold, stand), np.meshgrid(fine, fine, indexing="ij"), order=3)
    return surface, clear4


def level_climb(height, before, line, start, stop):
    """Keep the graded profile of a climb, level from edge to edge."""
    along = np.r_[0, np.hypot(*np.diff(line, axis=0).T).cumsum()]
    s = np.arange(start - 30, stop + 30, 1.0)
    x, z = np.interp(s, along, line[:, 0]), np.interp(s, along, line[:, 1])
    profile = nd.map_coordinates(before, (np.stack([z, x]) + extent) / step, order=1)
    profile = nd.gaussian_filter1d(profile, 9, mode="nearest")
    lo, hi = [(np.array([z.min(), x.min()]) - 24 + extent) // step, (np.array([z.max(), x.max()]) + 24 + extent) // step]
    j, i = np.mgrid[int(lo[0]):int(hi[0]) + 1, int(lo[1]):int(hi[1]) + 1]
    away, near = cKDTree(np.c_[z, x]).query(np.c_[j.ravel(), i.ravel()] * step - extent)
    ends = ramp(np.minimum(s[near] - s[0], s[-1] - s[near]) / 24)
    keep = (1 - ramp((away - 11) / 9)) * ends
    j, i = j.ravel(), i.ravel()
    height[j, i] += (profile[near] - height[j, i]) * keep
    # Bends twist the four-metre cells slightly. Fit the nodes to the kerbs as well.
    dz, dx = np.gradient(z), np.gradient(x)
    across = np.array([-3.75, -1.9, 0, 1.9, 3.75])[:, None] / np.hypot(dx, dz)
    v, u = ((np.stack([z + dx * across, x - dz * across]) + extent) / step).reshape(2, -1)
    q, p = np.floor(v).astype(int), np.floor(u).astype(int)
    node = np.stack([q * height.shape[1] + p, q * height.shape[1] + p + 1, (q + 1) * height.shape[1] + p, (q + 1) * height.shape[1] + p + 1])
    v, u = v - q, u - p
    part = np.stack([(1 - v) * (1 - u), (1 - v) * u, v * (1 - u), v * u])
    used, index = np.unique(node, return_inverse=True)
    rows = np.tile(np.arange(len(v)), 4)
    fit = sp.csr_matrix((part.ravel(), (rows, index.ravel())), (len(v), len(used)))
    sure = np.tile(ramp(np.minimum(s - s[0], s[-1] - s) / 24), 5)
    gap = (np.tile(profile, 5) - fit @ height.flat[used]) * sure
    height.flat[used] += lsqr(fit, gap, damp=0.12)[0]


def lower(height, town, cache, mask, fit_roads, seats):
    surface, clear = forest_floor(town, height, cache, mask)
    drop = np.minimum(surface + np.clip(height - surface, -0.7, 0.9) - height, 0)
    # Keep the step of a mapped cliff: take its top and foot down together.
    cliffs = nd.distance_transform_edt(~mask([LineString(c) for c in town["cliffs"]])) * step
    whole = nd.gaussian_filter(drop, 9)
    drop += (whole - drop) * ramp((44 - cliffs) / 24)
    # Open ground was measured. Do not pull its edges into the woods.
    drop *= ramp(nd.distance_transform_edt(~clear) * step / 7)
    apart = np.ones_like(height)
    z, x = np.mgrid[-extent:extent + 1:step, -extent:extent + 1:step]
    # Yards and entrances were levelled with their houses.
    yards = ramp((nd.distance_transform_edt(~mask([Polygon(b[1]) for b in town["buildings"]])) * step - 16) / 34)
    for a, b, c, d in matched:
        gap = np.hypot(np.maximum(np.maximum(a - x, x - c), 0), np.maximum(np.maximum(b - z, z - d), 0))
        apart *= ramp((gap - 4) / 36)
    drop = nd.gaussian_filter(drop * apart * yards, 1.1) * ramp(nd.distance_transform_edt(~clear) * step / 5)
    before = height.copy()
    height += drop
    for surface_level, shore, *_ in town["lakes"]:
        if len(shore) < 3:
            continue
        bank = mask([Polygon(shore).buffer(26)]) & ~mask([Polygon(shore).buffer(0)])
        height[bank] = np.maximum(height[bank], np.minimum(before[bank], surface_level + 0.35))
    # Level the paths and streets from side to side again where the ground moved.
    moved = ramp(nd.grey_dilation(np.abs(height - before), size=7) / 0.15)
    for _ in range(2):
        level = height.copy()
        fit_roads(level, town, mask, step, seats)
        height += (level - height) * moved * np.maximum(apart, 0.5)
    # The upper highway climbs 21 m between the flats and the quarry turning.
    level_climb(height, before, np.array(town["route"], float), 1935, 2168)
    return before


if __name__ == "__main__":
    from road_grade import apron_seats, fit_roads
    from terrain import mask

    cache = Path(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else ".cache")
    out = Path("public/geo/height.bin")
    height = np.fromfile(out, "<i2").reshape(1401, 1401) / 100
    town = json.loads(Path("public/geo/town.json").read_text(encoding="utf8"))
    if "--check" in sys.argv:
        forest_floor(town, height, cache, mask, True)
        sys.exit()
    if "--window" in sys.argv:
        k = sys.argv.index("--window") + 1
        window = [float(v) for v in sys.argv[k:k + 4]]
    before = lower(height, town, cache, mask, fit_roads, [])
    if window:
        z, x = np.mgrid[-extent:extent + 1:step, -extent:extent + 1:step]
        a, b, c, d = window
        inside = ramp(np.minimum(np.minimum(x - a, c - x), np.minimum(z - b, d - z)) / 30)
        height = before + (height - before) * inside
    np.round(height * 100).astype("<i2").tofile(out)
    change = height - before
    print(f"Changed {np.mean(abs(change) > 0.3) * 31.36:.1f} km2, typically {np.median(change[change < -0.3]):.1f} m, "
          f"from {change.min():.1f} to {change.max():.1f} m")

"""Take tree crowns and roofs off the terrain beside the highway in the old centre.

ArcticDEM returns the tops of dense woods. The general filter in terrain.py keeps
crowns wider than its window, so whole groves stood on plateaus five to eight
metres high and Priozerskoye Shosse climbed over them. Fit a smooth surface to
the lowest returns instead and hold it to levels measured in street panoramas.

Run from the project root after geography.py. Needs .cache/arctic.npy and
.cache/offset.npy. The result replaces the area in public/geo/height.bin.
"""
import json
import sys
from pathlib import Path

import numpy as np
import scipy.sparse as sp
from scipy import ndimage as nd
from scipy.sparse.linalg import splu
from shapely import LineString, distance, line_merge, MultiLineString, points

from road_grade import apron_seats, fit_roads
from terrain import mask

extent, step = 2800, 4
box = (-520, 520, -520, 520)  # x and z limits of the fit, wider than the area that changes

# Priozerskoye Shosse, metres from its southern end and height. Opposite views from
# one camera cancel its tilt. From (30, -25) and (92, 55) they show no crest within
# ninety metres, so the climb to 35 m in the survey is tree crowns. The hill at
# (218, 190) is real: the road rises towards it from (195, 158) at any likely tilt.
highway = [(905, 25.9), (930, 26.2), (980, 26.3), (1030, 26.6), (1080, 27.0), (1140, 27.1), (1200, 26.9), (1230, 26.7),
           (1300, 26.7), (1325, 27.4), (1350, 28.2), (1380, 28.7), (1440, 29.2), (1500, 30.0), (1560, 32.0)]
# The side street down to Tsentralnaya. Four cameras between (-25, -178) and
# (22, -213) see the level eaves of the workshop at No. 1. With its wall foot at
# 24.2 m, the street passes 0.4 m below it by the porch and 1.7 m at the crossing.
street = [(-65.4, -148.5, 26.7), (-45, -165.2, 25.1), (-26, -180.9, 23.9), (1, -203, 22.8), (15.7, -215.1, 22.5)]
# Tsentralnaya itself is nearly level where it passes the junction.
centre = [(33.2, -192, 22.4), (24, -204, 22.4), (4, -230, 22.8), (-7.5, -245.1, 23.3), (-19.6, -261.4, 23.7)]
# Ground beside Nos. 14 and 16, seen from the highway.
houses = [(-65.8, -198.4, 26.15), (-50, -200, 25.9), (-104, -228, 26.8), (-90, -240, 26.4), (-79, -218, 26.6)]
# Centre and radius of the bus stop, of No. 23 with the shelf in front of it
# and of the house beside it.
shelves = [(-50, -119, 26), (-93, -157, 35), (-124, -180, 32)]


def sample(height, p):
    return nd.map_coordinates(height, (np.asarray(p, float)[:, ::-1].T + extent) / step, order=1)


def curvature(k):
    d = sp.diags([1, -2, 1], [0, 1, 2], shape=(k - 2, k))
    return d.T @ d


def ground(raw, control, stiffness=200, share=0.04):
    """Asymmetric smoothing: weigh returns above the surface at a small share."""
    x0, x1, z0, z1 = box
    i, j = [slice((a + extent) // 2, (b + extent) // 2 + 1) for a, b in ((z0, z1), (x0, x1))]
    low = nd.percentile_filter(nd.median_filter(raw, 3)[i, j], 25, size=3)[::2, ::2]
    n, m = low.shape
    rough = stiffness * (sp.kron(sp.eye(n), curvature(m)) + sp.kron(curvature(n), sp.eye(m)))
    x, z, level, weight = np.array(control).T
    # Bilinear weights tie the measured points to the four grid nodes around them.
    u, w = (x - x0) / step, (z - z0) / step
    a, b = np.floor(u).astype(int), np.floor(w).astype(int)
    rows = np.repeat(np.arange(len(x)), 4)
    cols = np.stack([b * m + a, b * m + a + 1, (b + 1) * m + a, (b + 1) * m + a + 1], 1).ravel()
    f, g = u - a, w - b
    tie = sp.csr_matrix((np.stack([(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g], 1).ravel(), (rows, cols)), shape=(len(x), n * m))
    hold = tie.T @ sp.diags(weight)
    y, share_of = low.ravel(), np.ones(low.size)
    for _ in range(8):
        surface = splu((sp.diags(share_of) + rough + hold @ tie).tocsc()).solve(share_of * y + hold @ level)
        above = y - surface
        share_of = np.where(above > 0, share, 1 - share) * np.where(above > 2, 0.25, 1)
    return surface.reshape(n, m)


def ramp(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def clear(height, raw, town):
    road = line_merge(MultiLineString([r[0] for r in town["roads"] if r[3] == "Приозерское шоссе"]))
    road = max(getattr(road, "geoms", [road]), key=lambda g: g.length)
    if road.coords[0][1] < road.coords[-1][1]:
        road = LineString(road.coords[::-1])
    along = np.arange(highway[0][0], highway[-1][0] + 1, 8)
    line = [(p.x, p.y, h, 24) for p, h in ((road.interpolate(d), np.interp(d, *zip(*highway))) for d in along)]
    path = LineString([p[:2] for p in street])
    marks = [path.project(points(p[:2])) for p in street]
    side = [(p.x, p.y, np.interp(d, marks, [q[2] for q in street]), 14)
            for d in np.arange(0, path.length, 8) for p in [path.interpolate(d)]]
    surface = ground(raw, line + side + [(*p, 6) for p in houses + centre])

    x0, x1, z0, z1 = box
    area = np.s_[(z0 + extent) // step:(z1 + extent) // step + 1, (x0 + extent) // step:(x1 + extent) // step + 1]
    z, x = np.mgrid[z0:z1 + 1:step, x0:x1 + 1:step].astype(float)
    here = points(x, z)
    gap, reach = distance(road, here), road.project(here)
    east = np.interp(z, *zip(*sorted((p[1], p[0]) for p in road.coords if z0 <= p[1] <= z1)))
    # All the woods and gardens southwest of the road, the first blocks on its
    # other side and the side street as far as Tsentralnaya.
    inside = np.where(x < east, ramp((x + 430) / 60), np.maximum(ramp((95 - gap) / 45), ramp((52 - distance(path, here)) / 34)))
    inside *= ramp((345 - z) / 70)
    # Photographs already fix the southern hill, the rink and the courts at 5 to 11.
    hill = ramp((reach - 885) / 45)
    inside *= hill + (1 - hill) * ramp((gap - 70) / 60) * (x < east)
    inside *= ramp((np.hypot(x - 104.8, z + 74) - 28) / 10) * ramp((np.hypot(x - 71.7, z + 57.1) - 13) / 8)
    inside *= ramp((302 + 0.604 * x + 0.797 * z) / 52)
    old = height[area]
    # Keep modest relief from the survey. Only crowns, roofs and pits stand out further.
    new = nd.gaussian_filter(surface + np.clip(old - surface, -0.7, 1.3), 0.8)
    # The highway, the bus stop and the shelf before No. 23 are already level from
    # side to side. Move them down together by the correction of the road itself.
    along = np.arange(highway[0][0], highway[-1][0] + 1, 4.0)
    centre_line = np.array([road.interpolate(d).coords[0] for d in along])
    lower = nd.gaussian_filter1d(np.interp(along, *zip(*highway)) - sample(height, centre_line), 1.5)
    near = ramp((17 - gap) / 11)
    shift = np.interp(reach, along, lower)
    for a, b, r in shelves:
        shelf = ramp((r - np.hypot(x - a, z - b)) / 10)
        near = np.maximum(near, shelf)
        # Away from the kerb a house goes down in one piece.
        whole = np.interp(road.project(points(a, b)), along, lower)
        shift += (whole - shift) * shelf * ramp((gap - 5) / 8)
    new += (old + shift - new) * near
    # Bring the street and the two houses to the levels measured in the photographs.
    known = np.array([(p.x, p.y, np.interp(d, marks, [q[2] for q in street]))
                      for d in np.arange(4, path.length + 1, 8) for p in [path.interpolate(d)]] + centre + houses)
    spread = np.exp(-((x[..., None] - known[:, 0]) ** 2 + (z[..., None] - known[:, 1]) ** 2) / 2 / 15**2)
    for _ in range(6):
        there = nd.map_coordinates(new, (known[:, 1::-1].T - [[z0], [x0]]) / step, order=1)
        new += (spread @ (known[:, 2] - there)) / np.maximum(1, spread.sum(-1))
    before = height.copy()
    height[area] = old + (new - old) * inside
    # Level the streets from side to side again, as terrain.py does, and keep
    # the result where the ground moved.
    seats = [(*p, a, *size, y + float((sample(height, [p]) - sample(before, [p]))[0])) for p, a, *size, y in [
        (row[:2], *row[2:]) for row in apron_seats]]
    level = height.copy()
    fit_roads(level, town, mask, step, seats)
    moved = nd.grey_dilation(np.abs(height[area] - before[area]), size=5)
    height[area] += (level - height)[area] * ramp(moved / 0.6)


if __name__ == "__main__":
    cache = Path(sys.argv[1] if len(sys.argv) > 1 else ".cache")
    out = Path("public/geo/height.bin")
    raw = np.load(cache / "arctic.npy").astype("f8")
    raw -= nd.zoom(np.load(cache / "offset.npy"), raw.shape[0] / 2, order=1)
    height = np.fromfile(out, "<i2").reshape(1401, 1401) / 100
    before = height.copy()
    clear(height, raw, json.loads(Path("public/geo/town.json").read_text(encoding="utf8")))
    np.round(height * 100).astype("<i2").tofile(out)
    change = height - before
    print(f"Changed {np.mean(abs(change) > 0.05) * 31.36:.2f} km2, from {change.min():.1f} to {change.max():.1f} m")

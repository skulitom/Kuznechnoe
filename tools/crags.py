"""Cut the quarry benches and natural cliffs into the ground as steps.

Four-metre cells round a rock face into a grassy slope. Trace the steepest line of
each face in the corrected survey, add the cliffs mapped in OpenStreetMap, and move
the slope outwards from that line, so the brow and the foot meet at a sharp step.
src/crags.js builds the jointed granite over the step.

Only faces at least 3.5 m high are kept. Embankments, spoil heaps and places already
matched to photographs are left alone. Run from the project root after relief.py.
Changes public/geo/height.bin, geology.png and the crags and outcrops in town.json.
With --window x z X Z it cuts nothing and only updates the bare rock inside that box.
"""
import json
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image
from contourpy import contour_generator
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Polygon, box

extent, step = 2800, 4
# Terraces of tipped sand and gravel, the railway causeway and garden banks.
loose = [(-60, -1360, 440, -940), (430, -240, 700, 60), (-1000, -120, -560, 160), (120, 760, 330, 1160),
         (660, 1360, 800, 1560), (330, 1060, 440, 1160), (1860, 1080, 2300, 1340), (150, -200, 320, 60)]


def ramp(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def sample(a, points):
    points = np.asarray(points, float)
    return nd.map_coordinates(a, (points[..., ::-1].reshape(-1, 2).T + extent) / step, order=1, mode="nearest")


def even(line, gap):
    """Points at equal distances along a line."""
    line = np.asarray(line, float)
    along = np.r_[0, np.hypot(*np.diff(line, axis=0).T).cumsum()]
    s = np.linspace(0, along[-1], max(2, round(along[-1] / gap) + 1))
    return np.stack([np.interp(s, along, line[:, 0]), np.interp(s, along, line[:, 1])], 1)


def soften(line, sigma):
    ends = line[[0, -1]].copy()
    line = nd.gaussian_filter1d(line, sigma, axis=0, mode="nearest")
    line[[0, -1]] = ends
    return line


def downhill(line):
    """Unit normals to the right of the line."""
    d = np.gradient(line, axis=0)
    d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    return np.stack([-d[:, 1], d[:, 0]], 1)


def faces(height, pit, bare, allowed):
    """Steepest lines of the faces, from the zero of the second derivative downhill."""
    smooth = nd.gaussian_filter(height, 1.0)
    gz, gx = np.gradient(smooth, step)
    pitch = np.hypot(gx, gz)
    gzz, gzx = np.gradient(gz, step)
    gxz, gxx = np.gradient(gx, step)
    turn = (gx * gx * gxx + 2 * gx * gz * gxz + gz * gz * gzz) / np.maximum(pitch**2, 1e-6)
    drop = nd.maximum_filter(height, 5) - nd.minimum_filter(height, 5)
    grid = np.arange(len(height)) * step - extent
    found = []
    for line in contour_generator(grid, grid, turn).lines(0):
        if len(line) < 4:
            continue
        steep = (sample(pitch, line) > 0.46) & (sample(drop, line) > 4.2) & (sample(allowed, line) > 0.5)
        steep = nd.binary_closing(np.pad(steep, 3), iterations=2)[3:-3]
        parts, count = nd.label(steep)
        for k in range(1, count + 1):
            part = line[parts == k]
            if np.hypot(*np.diff(part, axis=0).T).sum() < 14:
                continue
            part = soften(even(part, 3), 1.6)
            side = downhill(part)
            if np.mean(sample(height, part + side * 5) - sample(height, part - side * 5)) > 0:
                part = part[::-1]
            cut = sample(pit, part).mean() > 0.32
            if cut or sample(bare, part).mean() > 0.3:
                found.append((part, int(cut)))
    return found


def cut_steps(height, lines, still):
    """Stretch the slope away from each line. The step falls about two metres behind it.

    Broken rock lies against the quarry faces in the 2008 photograph, so parts of the
    surveyed slope stay in place below them.
    """
    reach, half = 17.0, 6.6
    rng = np.random.default_rng(2008)
    points = np.concatenate([p for p, _ in lines])
    normal = np.concatenate([downhill(p) for p, _ in lines])
    ends = np.concatenate([np.minimum(np.arange(len(p)), np.arange(len(p))[::-1]) * 3.0 for p, _ in lines])
    piles = np.concatenate([np.interp(np.arange(len(p)) * 3.0, np.arange(0, 3.0 * len(p) + 30, 17), rng.random(len(np.arange(0, 3.0 * len(p) + 30, 17))))
                            for p, _ in lines])
    cut = np.concatenate([np.full(len(p), k) for p, k in lines])
    clear = np.where(cut == 1, 0.12 + 0.88 * ramp((piles - 0.25) / 0.6), 0.55 + 0.45 * piles) * half
    j, i = np.mgrid[: len(height), : len(height)]
    x, z = i * step - extent, j * step - extent
    far, near = cKDTree(points).query(np.stack([x, z], -1).reshape(-1, 2), distance_upper_bound=reach + 6)
    hit = np.isfinite(far)
    where, near = np.flatnonzero(hit), near[hit]
    p = np.stack([x.flat[where], z.flat[where]], 1).astype(float)
    d = np.sum((p - points[near]) * normal[near], 1)
    # Behind the foot of the face by two metres, so no slope shows in front of it.
    d += 2.2
    away = np.abs(d)
    gap = np.where(d > 0, clear[near], half)
    target = np.where(away < reach, gap + away * (reach - gap) / reach, away)
    moved = p + normal[near] * ((target - away) * np.sign(d) * ramp(ends[near] / 9))[:, None]
    new = sample(height, moved)
    mix = still.flat[where] * ramp((reach + 5 - far[hit]) / 5)
    height.flat[where] += (new - height.flat[where]) * mix


def window(bounds, town, height, cache, out):
    """After relief.py corrects one place, read its bare rock and outcrops again there only."""
    from geology import surface

    west, north, east, south = bounds
    inside = lambda x, z: west <= x <= east and north <= z <= south
    pools = [Polygon(l[1]).buffer(0) for l in town["lakes"] if len(l[1]) > 2]
    houses = [Polygon(b[1]).buffer(0) for b in town["buildings"]]
    before = town["outcrops"]
    # The stored lines are flat lists in decimetres.
    fresh = {**town, "crags": [(c[0], (np.array(c[1:], float) / 10).reshape(-1, 4)) for c in town["crags"]]}
    with tempfile.TemporaryDirectory() as folder:
        surface(fresh, height.copy(), houses, pools, town["cliffs"], [o[:2] for o in before if o[4] == 2], cache, Path(folder), lift=False)
        new = np.asarray(Image.open(Path(folder) / "geology.png"), float)
    old = np.asarray(Image.open(out / "geology.png"), float)
    x = np.arange(1401) * step - extent
    side = lambda v, a, b: ramp(np.minimum(v - a, b - v) / 24)
    mix = (side(x, north, south)[:, None] * side(x, west, east)[None, :])[:, :, None]
    Image.fromarray(np.rint(old + (new - old) * mix).astype("uint8")).save(out / "geology.png")
    kept = [o for o in before if not inside(*o[:2]) or o[4] == 2]
    added = [o for o in fresh["outcrops"] if inside(*o[:2]) and o[4] != 2]
    town["outcrops"] = kept + added
    (out / "town.json").write_text(json.dumps(town, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(f"{len(before) - len(kept)} rock groups here became {len(added)}")


if __name__ == "__main__":
    from geology import surface
    from relief import matched
    from terrain import mask

    cache = Path(next((a for a in sys.argv[1:] if not a.startswith("-")), ".cache"))
    out = Path("public/geo")
    height = np.fromfile(out / "height.bin", "<i2").reshape(1401, 1401) / 100
    town = json.loads((out / "town.json").read_text(encoding="utf8"))
    if "--window" in sys.argv:
        window([float(a) for a in sys.argv[sys.argv.index("--window") + 1 :][:4]], town, height, cache, out)
        sys.exit()
    rock = np.asarray(Image.open(out / "geology.png"), float) / 255
    distance = lambda shapes: nd.distance_transform_edt(~mask(shapes)) * step

    pools = [Polygon(l[1]).buffer(0) for l in town["lakes"] if len(l[1]) > 2]
    ways = distance([LineString(p).buffer(w / 2) for p, w, *_ in town["roads"]] + [LineString(p).buffer(3) for p, *_ in town["rails"]]
                    + [LineString(town["route"]).buffer(2)] + [LineString(p).buffer(1) for p in town["streams"]])
    homes = distance([Polygon(b[1]).buffer(0) for b in town["buildings"]])
    held = distance([box(*b) for b in matched + loose])
    still = ramp((ways - 7) / 9) * ramp((homes - 14) / 14) * ramp((held - 6) / 12)
    pit = nd.gaussian_filter(rock[:, :, 1], 0.7)
    shore = distance(pools)
    bare = mask([Polygon(ring).buffer(5) for kind, ring in town["areas"] if kind == 4 and len(ring) > 2]).astype(float)
    # Granite walls of the flooded cut below the quarry, and the steep lake shores north of Okunovka.
    known = mask([box(820, -1660, 1450, -1200), box(-2100, -2560, -560, -880)])
    bare = np.maximum(bare, known & (shore < 90))
    found = faces(height, pit, bare, (still > 0.55).astype(float))
    # Keep the surveyed line where a mapped cliff runs beside it.
    traced = cKDTree(np.concatenate([p for p, _ in found]))
    for line in town["cliffs"]:
        line = soften(even(np.array(line, float)[:, :2], 3), 1.2)
        apart = traced.query(line)[0] > 15
        ok = apart & (sample(still, line) > 0.4)
        parts, count = nd.label(ok)
        found += [(line[parts == k], int(sample(pit, line[parts == k]).mean() > 0.32)) for k in range(1, count + 1) if (parts == k).sum() > 2]

    before = height.copy()
    cut_steps(height, found, still)
    wet = mask(pools)
    height[wet] = before[wet]
    for level, ring, *_ in town["lakes"]:
        if len(ring) > 2:
            bank = mask([Polygon(ring).buffer(26)]) & ~mask([Polygon(ring).buffer(0)])
            height[bank] = np.maximum(height[bank], np.minimum(before[bank], level + 0.35))
    crags = []
    for line, cut in found:
        side = downhill(line)
        top, foot = sample(height, line - side * 9), sample(height, line + side * 2.6)
        tall = nd.gaussian_filter1d(top - foot, 1.5, mode="nearest") > 2.6
        parts, count = nd.label(tall)
        for k in range(1, count + 1):
            keep = parts == k
            if keep.sum() < 3:
                continue
            crags.append((cut, np.c_[line, top, foot][keep]))
    long = lambda kind: sum(3 * (len(line) - 1) for cut, line in crags if cut == kind)
    print(f"Quarry faces {long(1)} m, natural cliffs {long(0)} m, {len(crags)} sections")
    np.round(height * 100).astype("<i2").tofile(out / "height.bin")
    # Bare rock follows the corrected slopes. The boulders mapped one by one stay.
    town["crags"] = [(cut, line) for cut, line in crags]
    stones = [o[:2] for o in town["outcrops"] if o[4] == 2]
    houses = [Polygon(b[1]).buffer(0) for b in town["buildings"]]
    surface(town, height.copy(), houses, pools, town["cliffs"], stones, cache, out, lift=False)
    # Decimetres, six metres apart: quarry or natural, then x, z, brow and foot.
    town["crags"] = [[cut, *np.rint(line[sorted({*range(0, len(line), 2), len(line) - 1})] * 10).astype(int).ravel().tolist()]
                     for cut, line in crags]
    (out / "town.json").write_text(json.dumps(town, ensure_ascii=False, separators=(",", ":")), encoding="utf8")

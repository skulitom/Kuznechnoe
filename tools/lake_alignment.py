"""Fit the Novostroyek lakeside curve and its attached pavement.

December 2026 extract, OSM public trackpoints 29.854,61.112,29.885,61.12791.
Only the aggregate estimates from pages 0–5 inform these corrections. Project
to the old centreline, split at jumps >60 m or a gap in the corridor, retain
monotone runs of at least 60 m within 11 m. Take one median per run within
22 m of each control, then average the medians for each travel direction.
Round off the peaks and taper back to the unchanged road at adjacent bends.
Positive is right towards the station. Distances in metres, no road heights.
"""
from math import hypot
import numpy as np
from shapely.geometry import LineString, Point


# Linked vertices of the shore road. No edits to the next intersection.
offsets = {
    (1024.2, 380.8): .45, (998.5, 402.5): .93, (975.9, 418.9): 1.65,
    (964.7, 424.1): 2.1, (952.2, 427.5): 2.13, (925.3, 432.6): 1.61,
    (916.3, 436.): 1.38, (909.2, 440.8): 1.05, (898.5, 450.8): .5,
    (891.4, 460.6): -.31, (885.9, 472.3): -1.22, (883.6, 484.6): -1.99,
    (883.3, 497.2): -2.76, (885.2, 517.4): -4.03, (890.3, 538.9): -4.,
    (892., 553.9): -3.78, (892.1, 576.5): -3.47, (889.5, 606.3): -3.04,
    (885.3, 640.1): -2.4, (879.9, 692.6): -1.85, (878.7, 704.2): -1.26,
    (875.9, 713.2): -.6,
}


def align_shore(features):
    roads = features["roads"]
    core = next(p for p, w, *_ in roads if w == 7.5 and (890.3, 538.9) in map(tuple, p))
    path = next(p for p, w, *_ in roads if w < 2 and (885.6, 606.2) in map(tuple, p)
                and (881., 480.1) in map(tuple, p))
    move = {}
    for a, p, b in zip(core, core[1:], core[2:]):
        if tuple(p) not in offsets:
            continue
        dx, dz = b[0]-a[0], b[1]-a[1]
        k = offsets[tuple(p)] / hypot(dx, dz)
        move[tuple(p)] = [round(p[0]-k*dz, 1), round(p[1]+k*dx, 1)]
    if len(move) != len(offsets):
        raise ValueError("Recheck the Novostroyek curve against the new extract")

    # Keep the separate footway on its own side of the kerb. The path
    # runs in the opposite direction and has extra vertices at crossings.
    new = LineString([move.get(tuple(p), p) for p in core])
    old = LineString(core)
    def distances(line):
        return np.r_[0., np.linalg.norm(np.diff(line.coords, axis=0), axis=1).cumsum()]

    before, after = distances(old), distances(new)
    for p in path:
        if not (867 < p[0] < 1033 and 370 < p[1] < 720):
            continue
        # Keep corresponding vertices together in sharp bends where a
        # nearest-point projection would collapse adjacent pavement nodes.
        d = np.interp(old.project(Point(p)), before, after)
        u, v = new.interpolate(d-3), new.interpolate(d+3)
        dx, dz = v.x-u.x, v.y-u.y
        center = new.interpolate(d)
        s = 4.68 / hypot(dx, dz)
        move[tuple(p)] = [round(center.x-s*dz, 1), round(center.y+s*dx, 1)]
    for line in [features["route"], *(r[0] for r in roads)]:
        for j, p in enumerate(line):
            line[j] = move.get(tuple(p), p)


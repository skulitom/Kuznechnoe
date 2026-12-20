"""Approximate offsets in metres on the forest leg of Priozerskoye Shosse.

The input is the December 2026 extract. Positive offsets point to the right
when travelling towards Okunovka. The API trackpoints bbox was
29.844,61.1278,29.8555,61.1377, pages 0 and 1. Only aggregate displacements
are retained. No trace metadata, tracks or driver identifiers are needed.

For each vertex, project nearby tracks on the original route and take the
median lateral distance per segment within 16 m along the road. Discard
segments shorter than 90 m, split by direction and average the two medians
to reduce lane bias. Use about 75% of the resulting offsets where both
directions agree. Reduce small shifts and preserve the two end junctions.
These are fitting controls, not measured road edges or elevations.
"""
from math import hypot


def align_approach(features):
    """Fit the last residential rise before the garage turn.

    Additional OSM tracks, 29.854,61.112,29.885,61.12791, pages 0–5.
    Keep passes spanning the rise (at least 285–445 m along the way),
    16 m half window. Soften the two main offsets (2.33 and 1.45 m)
    to keep gradients through both joins. The lane between the gables
    crosses uphill from the old node. Use a point on the corrected
    bend for its mouth, preserving shared nodes and the foot route.
    """
    old = (-266.2, -463.9)
    road = next(line for line, w, *_ in features["roads"]
                if w > 6 and old in map(tuple, line))
    shifts = {(-250.6, -401.4): .44, (-255.8, -418.6): .81,
              (-257.3, -424.8): .96, old: 2.03,
              (-279.2, -503.9): 1.34, (-287.9, -530.4): .38}
    move = {}
    for a, p, b in zip(road, road[1:], road[2:]):
        if tuple(p) in shifts:
            dx, dz = b[0] - a[0], b[1] - a[1]
            k = shifts[tuple(p)] / hypot(dx, dz)
            move[tuple(p)] = [round(p[0] - k * dz, 1), round(p[1] + k * dx, 1)]
    if len(move) != len(shifts):
        raise ValueError("Recheck Priozerskoye at the side lane to No. 30")

    # Keep the old station on the main line and insert a junction ~6 m
    # farther up it. Survey traffic from the short lane must not bias the
    # main alignment. Its first part runs between two garden fences.
    a, b = move[old], move[(-279.2, -503.9)]
    junction = [round(i + (j - i) * .144, 1) for i, j in zip(a, b)]
    for line in [features["route"], *(row[0] for row in features["roads"])]:
        if tuple(line[-1]) == old:
            line[-1] = junction
            continue
        for i, p in enumerate(line):
            line[i] = move.get(tuple(p), p)
        if a in line:
            line.insert(line.index(a) + 1, junction)


offsets = {
    (-310.3, -611.7): -1.2,
    (-324.8, -667.4): -.9,
    (-328.2, -677.5): -.5,
    (-339., -708.6): -.3,
    (-364.6, -765.8): .5,
    (-376.9, -790.6): 1.1,
    (-386.3, -815.2): 1.6,
    (-397.9, -837.6): 1.2,
    (-418.5, -873.5): -1.1,
    (-428.3, -888.2): -1.4,
    (-435.4, -898.8): -1.6,
    (-459.9, -935.8): -1.6,
    (-469.9, -958.4): -1.4,
    (-480.7, -989.5): -.8,
    (-501., -1050.9): .4,
    (-536.8, -1117.5): .4,
    (-555.1, -1170.): -3.2,
    (-575.9, -1214.9): -1.4,
    (-592.8, -1265.2): -1.1,
    (-671.5, -1438.7): -.4,
    (-699.8, -1472.8): -1.5,
    (-718.4, -1493.2): -.8,
}


def align(features):
    align_approach(features)
    route = features["route"]
    move = {}
    for a, p, b in zip(route, route[1:], route[2:]):
        if tuple(p) not in offsets:
            continue
        dx, dz = b[0] - a[0], b[1] - a[1]
        k = offsets[tuple(p)] / hypot(dx, dz)
        move[tuple(p)] = [round(p[0]-k*dz, 1), round(p[1]+k*dx, 1)]
    if len(move) != len(offsets):
        raise ValueError("Check forest road controls against the new OpenStreetMap extract")
    for line in [route, *(road[0] for road in features["roads"])]:
        for i, p in enumerate(line):
            line[i] = move.get(tuple(p), p)


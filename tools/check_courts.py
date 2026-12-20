"""Consistency check for the fitted paths at Priozerskoye 4 and 6.

Run from the project directory after regenerating geography. The clicks on
DomoPhoto 186301 and 186273 (3dfxVoodoo3, July 2020, see public/licenses.txt)
are estimates in the original 1500 x 1000 photos. They are fit inputs, not
an independent accuracy measurement. No image files are needed to run it.
"""
import json
from pathlib import Path
import numpy as np
from shapely.geometry import LineString, Point

a = np.fromfile("public/geo/height.bin", "<i2").reshape(1401, 1401) * 0.01
roads = json.loads(Path("public/geo/town.json").read_text(encoding="utf8"))["roads"]

# Same triangle split as landscape.sampler, then iterative ray intersection
# from an estimated 1.77 m camera above the walking surface.


def Y(p):
    u, v = (np.asarray(p).T + 2800) / 4
    i, j = u.astype(int), v.astype(int)
    u %= 1
    v %= 1
    extra = np.maximum(0, u + v - 1)
    return (
        a[j, i] * (1 - u - v + extra)
        + a[j + 1, i] * (v - extra)
        + a[j, i + 1] * (u - extra)
        + a[j + 1, i + 1] * extra
    )


def surface(name, pixels, eyelevel=1.77, height=0.07):
    x, z, theta, tilt, vf = {
        "block4": [160.33, 111.31, 63.6, -5.46, 44.44],
        "block6": [176.35, 81.23, 352.6, -7.6, 41.7],
    }[name]
    f = 500 / np.tan(np.radians(vf / 2))
    co, si = np.cos(np.radians(theta)), np.sin(np.radians(theta))
    c, s = np.cos(np.radians(tilt)), np.sin(np.radians(tilt))
    r, d = (np.array(pixels) - [750, 500]).T / f
    w = c - s * d
    g = np.column_stack((co * r + si * w, si * r - co * w))
    camera = Y([[x, z]]) + eyelevel
    t = np.full(len(r), 10.0)
    for _ in range(18):
        t = np.clip((camera - Y([x, z] + t[:, None] * g) - height) / (s + c * d), 1, 65)
    return [x, z] + t[:, None] * g


def compare(name, start, earlier, left, right):
    line, width, *_ = next(
        row for row in roads if row[0][0] == start and row[1] < 3.2 and row[0][-1] == earlier[-1]
    )
    samples = [
        (surface(name, pixels, height=0.061 if name == "block4" else 0.071), side)
        for pixels, side in [(left, 1), (right, -1)]
    ]
    for label, coords, w in [("original map", earlier, 4.0), ("fitted", line, width)]:
        error = []
        for points, side in samples:
            edge = LineString(coords).offset_curve(side * w * 0.5)
            error.extend(edge.distance(Point(p)) for p in points)
        print(
            name,
            label,
            len(error),
            "fit points, median and max offsets in metres",
            np.round([np.median(error), np.max(error)], 2),
        )


compare(
    "block4",
    [150.2, 106.1],
    [[150.2, 106.1], [171.7, 112.6], [204.4, 126.8]],
    [[837, 989], [1066, 932], [1260, 896], [1345, 870], [1436, 842]],
    [[541, 985], [850, 923], [1100, 893], [1229, 856], [1341, 825], [1412, 797]],
)
compare(
    "block6",
    [203.0, 2.2],
    [[203.0, 2.2], [178.1, 61.8], [171.7, 77.2], [155, 86.5], [150.2, 106.1]],
    [[589, 992], [784, 945], [981, 886], [1130, 835], [1214, 793]],
    [[1286, 881], [1368, 824], [1393, 763]],
)

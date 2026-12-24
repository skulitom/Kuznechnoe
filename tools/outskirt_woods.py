"""Read the woods beside the ways that leave the old walking limits.

geography.py planted those woods thinly, because nobody could walk there. ArcticDEM shows how high
the stands are. This writes their heights beside the ways of src/outskirts.js, one letter for each
square of 8 m, to src/outskirtWoods.json. src/outskirtWoods.js plants them. The woods round the
granite steps of src/climbPlan.js are read in the same way.

With --ground it first takes crowns off the ground that relief.py had read as small hills. The
satellite view shows closed woods on all of them. The hole is filled from its rim, so the slope on
one side runs through to the other.

Run from the project root after crowns.py. Needs .cache/arctic.npy and .cache/offset.npy.

    python tools/outskirt_woods.py .cache --ground
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage as nd
from shapely import points
from shapely.geometry import LineString

from crowns import canopy
from relief import extent

cell, room = 8, 62
# Round the granite steps east of the town only the nearest trees matter. West of this line the wood is dense.
crag_room, thin = 46, 1836
# Crowns that stood as hills: middle x, z and half axes, then the turn in degrees.
bumps = [
    (314, 2706, 34, 38, 0),  # by the cottage at 2A Kooperatsii
    (99, 2673, 66, 36, 0),  # behind and beside the yard of No. 1 Shkolnaya
    (-877, 2686, 32, 32, 0),  # west of the blue house
]


def flatten(height):
    """Replace each bump by the smooth surface that spans its rim."""
    line = np.arange(height.shape[0]) * 4 - extent
    x, z = np.meshgrid(line, line)
    for a, b, long, wide, turn in bumps:
        c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
        u, v = (x - a) * c + (z - b) * s, (z - b) * c - (x - a) * s
        hole = (u / long) ** 2 + (v / wide) ** 2 < 1
        i, j = np.where(hole)
        box = np.s_[i.min() - 1 : i.max() + 2, j.min() - 1 : j.max() + 2]
        part, inner = height[box].copy(), hole[box]
        before = part[inner].copy()
        part[inner] = part[nd.binary_dilation(inner) & ~inner].mean()
        for _ in range(4000):
            part[inner] = nd.convolve(part, np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]]) / 4)[inner]
        print(f"({a}, {b}): ground changes by {(part[inner] - before).min():.1f} to {(part[inner] - before).max():.1f} m")
        height[box] = part
    return height


if __name__ == "__main__":
    cache, out = Path(sys.argv[1] if len(sys.argv) > 1 else ".cache"), Path("public/geo")
    height = np.fromfile(out / "height.bin", "<i2").reshape(1401, 1401) / 100
    if "--ground" in sys.argv:
        height = flatten(height)
        np.rint(height * 100).astype("<i2").tofile(out / "height.bin")
    # Beside the garden streets the game takes further crowns off the ground. They stand as trees here.
    grade = (
        "const fs = await import('node:fs'), { gradeGardens } = await import('./src/gardenStreetsPlan.js');"
        "const file = fs.readFileSync('public/geo/height.bin'), raw = new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));"
        "gradeGardens(raw, JSON.parse(fs.readFileSync('public/geo/town.json')).lakes); fs.writeSync(1, Buffer.from(raw.buffer))"
    )
    graded = subprocess.run(["node", "--input-type=module", "-e", grade], capture_output=True, check=True).stdout
    height = np.frombuffer(graded, "<i2").reshape(1401, 1401) / 100
    crowns = np.nan_to_num(canopy(cache, height))
    code = (
        "Promise.all([import('./src/outskirts.js'), import('./src/climbPlan.js')])"
        ".then(([m, c]) => console.log(JSON.stringify({ ...m.ways, crags: c.climbLines.map(l => [l, 0]) })))"
    )
    ways = json.loads(subprocess.run(["node", "-e", code], capture_output=True, check=True, text=True).stdout)
    pieces = []
    for name, lines in ways.items():
        shapes = [(LineString(line), half + (crag_room if name == "crags" else room)) for line, half in lines]
        if name == "crags":
            shapes = [(g, r) for g, r in shapes if g.bounds[2] > thin]
        west, north = (min(g.bounds[k] - r for g, r in shapes) for k in (0, 1))
        east, south = (max(g.bounds[k] + r for g, r in shapes) for k in (2, 3))
        west, north = max(west, -extent) // cell * cell, max(north, -extent) // cell * cell
        x, z = np.meshgrid(np.arange(west, min(east, extent), cell) + cell / 2, np.arange(north, min(south, extent), cell) + cell / 2)
        close = np.any([g.distance(points(x, z)) < r for g, r in shapes], axis=0)
        if name == "crags":
            close &= x > thin
        i, j = np.rint((z + extent) / 2).astype(int), np.rint((x + extent) / 2).astype(int)
        tall = np.rint(nd.percentile_filter(crowns, 70, size=5)[i, j]).astype(int).clip(0, 25)
        rows = ["".join("0123456789abcdefghijklmnop"[h] if c else "." for h, c in zip(*row)) for row in zip(tall, close)]
        pieces.append({"name": name, "west": int(west), "north": int(north), "cell": cell, "rows": rows})
        print(name, x.shape, f"{close.sum() * cell**2 / 1e4:.0f} ha, {(tall[close] > 3).mean():.0%} wooded")
    Path("src/outskirtWoods.json").write_text(json.dumps(pieces, separators=(",", ":")) + "\n", encoding="utf8")

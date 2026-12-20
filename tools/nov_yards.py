"""Small buildings on the woodland side of Novostroyek.

Register the Microsoft Global ML Building Footprints extract used by
allotments.py with nearby OSM buildings. Keep the roof estimates separate
from inferred outbuildings. Usage from project root: python tools/nov_yards.py
"""
import math
import json
from pathlib import Path

import numpy as np
from shapely import Polygon, LineString, STRtree
from shapely.affinity import translate

from allotments import buildings


def main():
    data = json.loads(Path("public/geo/town.json").read_text(encoding="utf8"))
    roofs = list(buildings((29.879, 61.119, 29.888, 61.125)))
    outlines = [Polygon(ring).buffer(0) for _, ring, *_ in data["buildings"]]
    tree = STRtree(roofs)
    matches = []
    for p in outlines:
        x, z = p.centroid.coords[0]
        if not (1100 < x < 1510 and -207 < z < 438 and p.area > 50):
            continue
        r = roofs[tree.nearest(p.centroid)]
        if .59 < r.area/p.area < 1.55 and p.intersection(r).area > .5*p.area:
            matches.append([x-r.centroid.x, z-r.centroid.y])
    if len(matches) < 10:
        raise ValueError("Insufficient local controls")
    dx, dz = np.median(matches, axis=0)
    print("Controls and shift", len(matches), dx, dz)
    # Exclude the street, larger neighbouring houses and the forest ridge.
    zone = Polygon([(1399,4),(1445,21),(1454,153),(1360,219),(1310,227),
                    (1314,368),(1237,372),(1217,222),(1269,136),(1326,40)])
    ways = [LineString(line).buffer(width/2) for line,width,*_ in data["roads"]
            if LineString(line).distance(zone) < 10]
    keep = []
    for roof in roofs:
        r = translate(roof, dx, dz)
        if not zone.contains(r.centroid) or not 6 < r.area < 350:
            continue
        rect = r.minimum_rotated_rectangle
        if r.area/rect.area < .68 or min(q.distance(rect) for q in ways + outlines) < .55:
            continue
        side = np.diff(np.asarray(rect.exterior.coords), axis=0)
        lengths = np.linalg.norm(side, axis=1)
        a, b = side[lengths.argmax()]
        angle = (math.degrees(math.atan2(b, a)) + 90) % 180 - 90
        x, z = rect.centroid.coords[0]
        keep.append([round(x, 2), round(z, 2), round(float(lengths.max())-.28, 2),
                     round(float(lengths.min())-.28, 2), round(angle, 1)])
    rows = sorted(keep, key=lambda r: r[1])
    Path("src/novRoofs.json").write_text("[\n  " + ",\n  ".join(map(json.dumps, rows)) + "\n]\n", encoding="utf8")
    print("Roof estimates", len(rows))


if __name__ == "__main__":
    main()


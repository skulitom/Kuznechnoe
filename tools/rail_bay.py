"""Complete the clipped Bogatyrsky Bay and the station approaches after the town bake."""
import json
from pathlib import Path
from xml.etree import ElementTree

import numpy as np
from PIL import Image
import rasterio
from rasterio.features import rasterize
from scipy import ndimage
from shapely import contains_xy
from shapely.geometry import LineString, Polygon, box
from shapely.ops import linemerge


def bay_shape(root, ways):
    # OSM 11493399 is natural=bay. Both ends of its local outer chain
    # continue south, beyond even the 800 m scenery margin. Close it there
    # before clipping. Never put a straight closing segment across the view.
    relation = root.find("relation[@id='11493399']")
    lines = [LineString(ways[m.get("ref")]) for m in relation.findall("member")
             if m.get("role") == "outer" and m.get("ref") in ways]
    coast = linemerge(lines)
    if coast.geom_type != "LineString" or min(coast.coords[i][1] for i in (0, -1)) <= 2800:
        raise ValueError("Recheck the extent and continuity of the bay shore")
    bay = Polygon(coast).intersection(box(-2800, -2800, 2800, 2800))
    if bay.geom_type != "Polygon" or not bay.is_valid or not 600000 < bay.area < 610000:
        raise ValueError("Unexpected station shoreline")
    return bay


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def grade_bay(grid, bay, level, inlet):
    # Work in the same four-metre vertex grid as the renderer. Signed
    # distance at the bank keeps the water edge close to the mapped contour.
    transform = rasterio.Affine(4, 0, -2802, 0, 4, -2802)
    def mask(geometry):
        return rasterize([geometry], out_shape=grid.shape, transform=transform, dtype="uint8") > 0

    inside = mask(bay)
    d = 4 * (ndimage.distance_transform_edt(~inside) - ndimage.distance_transform_edt(inside))
    # ArcticDEM drops below the lake up the wooded inlet. Ease that hollow
    # up to an open stream with a shallow fall into the bay.
    distance = 4 * ndimage.distance_transform_edt(~mask(LineString(inlet)))
    z = np.arange(-2800, 2801, 4)[:, None]
    bank = level + 0.31 + np.maximum(1236 - z, 0) * 0.0028
    grid += smooth(1 - (distance - 9) / 37) * np.maximum(0, bank - grid)
    target = level + np.clip(d * 0.105, -1.13, 0.64)
    grid += smooth((18 - d) / 13) * (target - grid)
    grid += smooth((48 - d) / 34) * np.maximum(0, level + 0.4 - grid) * (~inside)


def station_grade(grid):
    # The original narrow grade only followed the through line. Beyond
    # the platforms the raster carries a 3 m ridge between parallel roads.
    # Use the station datum through the straight, then follow the OSM
    # turnout fan into the rising grade around the lakeside curve.
    z, x = np.mgrid[-2800:2801:4, -2800:2801:4]
    a = np.arctan2(141.6, 99.9)
    u = (x - 777.1) * np.cos(a) + (z - 1066.1) * np.sin(a)
    w = (z - 1066.1) * np.cos(a) - (x - 777.1) * np.sin(a)
    lo = np.interp(u, [0, 360, 410, 470, 500, 550, 600], [-1, -1, 0, -5, -10, -24, -41])
    hi = np.interp(u, [0, 330, 395, 450, 500, 550, 600], [44, 44, 43, 40, 32, 20, 4])
    amount = smooth((u + 42) / 32) * smooth((615 - u) / 90)
    amount *= smooth((w - lo + 12) / 9) * smooth((hi + 12 - w) / 9)
    grid += amount * (10.12 + 1.09 * smooth((u - 380) / 185) - grid)


def finish_bay(out, root, ways):
    data = json.loads((out / "town.json").read_text(encoding="utf8"))
    bay = bay_shape(root, ways)
    if any([618.8, 1240.8] in ring for _, ring, _ in data["lakes"]):
        return
    level = 8.0  # Copernicus GLO-30 across the open water
    ring = [[round(x, 1), round(z, 1)] for x, z in bay.exterior.coords[:-1]]
    data["lakes"].append([level, ring, []])
    # A river centreline in open water would generate its own banks.
    for i in reversed(range(len(data["streams"]))):
        if bay.covers(LineString(data["streams"][i])):
            del data["streams"][i]
            del data["waterways"][i]
    inlet = next(l for l in data["streams"] if l[-1] == [643.5, 1237.2])
    grid = np.fromfile(out / "height.bin", "<i2").reshape(1401, 1401) / 100
    grade_bay(grid, bay, level, inlet)
    station_grade(grid)

    # Filter after placement so heights and species in the rest of the
    # settlement retain the same random samples as in the existing bake.
    trees = np.fromfile(out / "trees.bin", "<u2").reshape(-1, 3)
    wet = contains_xy(bay.buffer(1.2), trees[:, 0] / 10 - 2800, trees[:, 1] / 10 - 2800)
    shore = np.array(Image.open(out / "shore.png"))
    transform = rasterio.transform.from_bounds(-2800, 2800, 2800, -2800, *shore.shape)
    lake = rasterize([bay], out_shape=shore.shape, transform=transform, dtype="uint8")
    shore[lake > 0] = (np.minimum(ndimage.distance_transform_edt(lake)[lake > 0], 64) * 3.95).astype("uint8")
    Image.fromarray(shore).save(out / "shore.png")
    trees[~wet].tofile(out / "trees.bin")
    np.round(grid * 100).astype("<i2").tofile(out / "height.bin")
    (out / "town.json").write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False), encoding="utf8")
    print("Bay area", round(bay.area), "sq m. Removed", wet.sum(), "tree positions")


if __name__ == "__main__":
    root = ElementTree.parse(".cache/map.osm").getroot()
    nodes = {n.get("id"): (round((float(n.get("lon")) - 29.86) * 53890, 1),
                            round((61.123 - float(n.get("lat"))) * 111430, 1))
             for n in root.findall("node")}
    ways = {w.get("id"): [nodes[v.get("ref")] for v in w.findall("nd")] for w in root.findall("way")}
    finish_bay(Path("public/geo"), root, ways)

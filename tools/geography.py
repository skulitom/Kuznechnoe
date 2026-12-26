"""Bake a small local OSM extract and Copernicus GLO-30 tile for the static viewer.
Run from the project root. Keep source files (including edit history) out of the build.
Coordinates in metres: x east, z south from 61.123 N, 29.86 E.
"""
import json
import math
from pathlib import Path
import xml.etree.ElementTree as ET

import networkx as nx
import numpy as np
from PIL import Image
import rasterio
from rasterio.features import rasterize
from rasterio.transform import from_bounds
import requests
from scipy import ndimage as nd
from shapely import get_parts
from shapely.geometry import box, Polygon, LineString
from shapely.ops import polygonize, unary_union

cache = Path(".cache")
cache.mkdir(exist_ok=True)
out = Path("public/geo")
out.mkdir(exist_ok=True, parents=True)
extent = 2800
size = 2 * extent
bounds = box(-extent, -extent, extent, extent)
rng = np.random.default_rng(861)


def fetch(file, url):
    if not (cache / file).exists():
        r = requests.get(
            url, headers={"User-Agent": "Kuznechnoe3D/1.0 (local town visualization)"}, timeout=180
        )
        r.raise_for_status()
        (cache / file).write_bytes(r.content)
    return cache / file


tile = "Copernicus_DSM_COG_10_N61_00_E029_00_DEM"
dem = fetch("dem.tif", f"https://copernicus-dem-30m.s3.amazonaws.com/{tile}/{tile}.tif")
osm = fetch("map.osm", "https://api.openstreetmap.org/api/0.6/map?bbox=29.8,61.097,29.92,61.149")
root = ET.parse(osm).getroot()
nodes = {
    n.get("id"): (
        round((float(n.get("lon")) - 29.86) * 53890, 1),
        round((61.123 - float(n.get("lat"))) * 111430, 1),
    )
    for n in root.findall("node")
}
ways = {w.get("id"): [nodes[v.get("ref")] for v in w.findall("nd")] for w in root.findall("way")}


def tags(n):
    return {v.get("k"): v.get("v") for v in n.findall("tag")}


def polygons():
    for r in root.findall("relation"):
        t = tags(r)
        if t.get("type") != "multipolygon":
            continue

        def rings(role):
            return list(
                polygonize(
                    [
                        ways[m.get("ref")]
                        for m in r.findall("member")
                        if m.get("role") == role and m.get("ref") in ways
                    ]
                )
            )

        outer = unary_union(rings("outer"))
        if not outer.is_empty:
            yield outer.difference(unary_union(rings("inner"))), t, int(r.get("id"))
    for w in root.findall("way"):
        points = ways[w.get("id")]
        if len(points) >= 4 and points[0] == points[-1]:
            yield Polygon(points).buffer(0), tags(w), int(w.get("id"))


def coords(points):
    return [[round(x, 1), round(z, 1)] for x, z in points]


features = {k: [] for k in ("buildings", "roads", "rails", "lines", "lakes", "areas", "streams")}
# Retain the public entrance positions, never individual flat numbers.
entries = {nodes[n.get("id")]: tags(n)["entrance"] for n in root.findall("node") if "entrance" in tags(n)}
former_entries = {nodes[n.get("id")] for n in root.findall("node")
                  if tags(n).get("was:entrance") == "staircase"}
features["architecture"] = {}
land = []
houses = []
water = []
barriers = []
features["waterways"] = []
cliffs = []
stones = [nodes[n.get("id")] for n in root.findall("node") if tags(n).get("natural") in ("stone", "rock")]
palette = {
    "wood": 1,
    "forest": 1,
    "scrub": 2,
    "wetland": 3,
    "bare_rock": 4,
    "quarry": 5,
    "industrial": 6,
    "railway": 6,
    "garages": 6,
    "residential": 7,
    "allotments": 7,
    "meadow": 8,
    "farmland": 8,
    "grassland": 8,
    "grass": 8,
    "heath": 8,
    "logging": 8,
    "park": 9,
    "pitch": 10,
    "playground": 10,
    "beach": 11,
    "substation": 12,
    "parking": 12,
}
for geom, t, ref in polygons():
    if not geom.intersects(bounds):
        continue
    for p in get_parts(bounds.intersection(geom)):
        if p.geom_type != "Polygon" or p.area < 3:
            continue
        ring = coords(p.exterior.coords[:-1])
        # The crossing in the 2010s. Keep this former footprint available
        # to the map, collision grid and renderer. Its roof still shows up
        # in the elevation mosaic, handled locally by terrain.ground.
        if ref == 58278299 and t.get("demolished:building") == "apartments":
            features["buildings"].append(
                [ref, ring, "apartments", 2, "plaster", t["addr:housenumber"], "historical"]
            )
            continue
        # Three former two-storey houses opposite the school, visible in
        # the 2013 reference. Keep the four former staircase nodes.
        if ref in {183583307, 183583311, 183583313} and t.get("demolished:building") == "apartments":
            features["buildings"].append(
                [ref, ring, "apartments", 2, "plaster", t["addr:housenumber"], "historical"]
            )
            features["architecture"][ref] = {
                "addr:street": t["addr:street"], "roof:shape": "hipped",
                "entrances": [[j, "staircase"] for j, pt in enumerate(ring)
                              if tuple(pt) in former_entries],
            }
            continue
        if "building" in t:
            if t["building"] not in ["collapsed", "ruins"]:
                features["buildings"].append(
                    [
                        ref,
                        ring,
                        t["building"],
                        int(t.get("building:levels", 0)),
                        t.get("building:cladding", t.get("building:material", "")),
                        t.get("addr:housenumber", ""),
                    ]
                )
                if t["building"] in ("apartments", "school") or ref in (60770959, 60382270, 39472086):
                    details = {key: t[key] for key in ("design:ref", "height", "roof:shape", "roof:height",
                               "building:material", "addr:street") if key in t}
                    details["entrances"] = [[j, entries[tuple(pt)]] for j, pt in enumerate(ring)
                                            if tuple(pt) in entries]
                    features["architecture"][ref] = details
                houses.append(p)
            continue
        if t.get("natural") == "water" or t.get("landuse") == "reservoir":
            water.append(p)
            continue
        kind = next(
            (
                t.get(k)
                for k in ["power", "leisure", "amenity", "landuse", "natural"]
                if t.get(k) in palette
            ),
            None,
        )
        if kind:
            land.append((p, palette[kind]))
            if p.area > 500 or kind == "substation":
                features["areas"].append([palette[kind], coords(p.simplify(2).exterior.coords[:-1])])

# Route along the public street and path network, including the foot crossing.
G = nx.Graph()
widths = {
    "trunk": 10,
    "tertiary": 7.5,
    "residential": 5.8,
    "unclassified": 5.2,
    "service": 4,
    "track": 3,
    "footway": 1.55,
    "path": 1.35,
    "steps": 1.4,
}
for w in root.findall("way"):
    ref = w.get("id")
    points = ways[ref]
    t = tags(w)
    road, rail, power = (t.get(k) for k in ["highway", "railway", "power"])
    if road in widths:
        for a, b in zip(points, points[1:]):
            G.add_edge(a, b, length=math.dist(a, b))
    for segment in get_parts(LineString(points).intersection(bounds)):
        if segment.geom_type != "LineString" or segment.length < 0.5:
            continue
        line = coords(segment.coords)
        if road in widths:
            width = widths[road]
            # Seed tree heights and ground noise from the original road mask.
            # forestPlacement.js culls trunks alongside locally corrected centre lines.
            barriers.append(segment.buffer(width / 2 + 1.75))
            gravel = t.get("surface", "") in [
                "gravel",
                "compacted",
                "dirt",
                "ground",
                "unpaved",
                "fine_gravel",
                "sand",
            ] or road in ["track", "path"]
            if ref == "38483439":
                gravel = True
                width = 3.4  # shared by ground, map, verge clearance and road rendering
            # One mapped service way spans two different cross-sections.
            # Photograph 186273 shows the kerb and turn beside 6. The wheel
            # strip at 4 (186301) is much narrower. These are fitted local
            # offsets, not changes to OSM or to the through route. Endpoints
            # and the footpath junction are shared with connecting streets.
            if ref == "1304723635":
                bend = [180.9, 61.8]
                lane = [line[0], [196.9, 15.1], [186.6, 45.2], bend,
                        [177.8, 70.5], [175.4, 74.9], [172.2, 78.0],
                        [168.7, 80.1], *line[3:5]]
                link = [line[4], [159.4, 108.4], [165.6, 108.6], [171.4, 110.7],
                        [176.5, 111.9], [181.8, 112.8], [185.5, 114.9],
                        [200.7, 120.2], line[-1]]
                for path, span in [(lane, 3.15), (link, 1.61)]:
                    features["roads"].append([path, span, False, "", False, None])
                continue
            # Short S bend round the north gable of No. 9. Round the
            # approach to the shared forecourt, keeping all three junctions
            # and the entrance to the drive at 13 fixed.
            if ref == "58123325":
                line = [*line[:3], [-292.0, -449.0], [-289.9, -447.1], line[3],
                        [-288.6, -442.9], line[4], [-286.4, -437.4],
                        [-281.7, -435.4], [-264.4, -428.9], [-259.9, -427.2], line[-1]]
            if ref == "58881463":
                line = [[180.9, 61.8], *line[1:]]
                segment = LineString(line)
            stairs = None
            if road == "steps":
                stairs = [int(t.get("step_count", 0)), t.get("incline", ""), t.get("handrail") == "yes"]
            features["roads"].append(
                [line, width, gravel, t.get("name", ""), t.get("bridge") == "yes", stairs]
            )
        if rail in ["rail", "platform"]:
            features["rails"].append([line, rail == "platform", t.get("usage") == "main", int(ref)])
            barriers.append(segment.buffer(4.3))
        if power in ["line", "minor_line"]:
            features["lines"].append([line, power == "line"])
            barriers.append(segment.buffer(6 if power == "line" else 1))
        if t.get("natural") == "cliff":
            cliffs.append(line)
        if t.get("waterway") in ["stream", "river", "canal", "ditch"]:
            features["streams"].append(line)
            features["waterways"].append([t["waterway"], t.get("tunnel") in ("yes","culvert"),
                                           t.get("intermittent") == "yes"])
            barriers.append(segment.buffer(2))
route = []
for via in [(1105, -150), (644, -86), (284, -113), (-65, -149), (-597, -1303), (-822, -1533)]:
    end = min(G, key=lambda pt: math.dist(via, pt))
    if not route:
        route.append(end)
    else:
        route.extend(nx.shortest_path(G, route[-1], end, "length")[1:])
tree_reference = LineString(route)
# Surveyed tower 6 stands within a metre of a long unsampled path chord.
# Approximate the bend beside its footprint consistently in the map and tour.
if any([175.6, -183.7] in line for line, high in features["lines"] if high):
    for line in [route, *(road[0] for road in features["roads"] if road[1] < 2)]:
        for i, p in enumerate(line):
            if tuple(p) == (172.5, -184.3):
                line[i] = (173.0, -180.2)
features["route"] = route
from north_alignment import align
from lake_alignment import align_shore
from zelyonaya import align_south
align(features)
align_shore(features)
align_south(features)
from central import align_central
align_central(features)
from kni import align_bend, WEST
align_bend(features)

# Yubileynaya at the kiosk. Five eastbound cameras are 1.9–3.0 m
# south of the line in May 2019 and both earlier views by the kiosk
# lie even farther south. Opposite-direction median GPS tracks also put
# the road farther south (up to 2.4 m). Allow for lane position and
# taper the correction west of 7 and east of 1. Share every junction.
avenue = next(p for p, _, _, name, *_ in features["roads"]
              if name == "Юбилейная улица" and [1265, -114.1] in p)
east_shift = {}
for a, b in avenue:
    if not 1120 < a < 1350:
        continue
    dz = np.interp(a, [1120, 1147, 1174, 1213, 1265, 1283, 1310, 1324, 1350],
                   [0, .45, .73, 1.21, 1.92, 1.81, 1.04, .85, 0])
    slope = np.interp(a, [1120, 1283, 1310, 1340], [.37, .38, .24, .05])
    east_shift[a, b] = [round(float(a - dz * slope), 1), round(float(b + dz), 1)]
for line, *_ in features["roads"]:
    for i, p in enumerate(line):
        if tuple(p) in east_shift:
            line[i] = east_shift[tuple(p)]

# The drive north of Yubileynaya 4 has a kerb on the playground side
# and a worn verge towards the rock. Five May 2019 camera positions are
# 2.1–2.7 m to the right of the old axis. Allow for the car travelling on
# the right. Move shared nodes together, retaining the steps and junctions.
drive_correction = {
    (1088.1, -70.8): [1087.6, -69.4],
    (1104.2, -63.9): [1103.7, -62.6],
    (1117.2, -58.3): [1116.7, -57.1],
    (1127.7, -53.8): [1127.1, -52.4],
    (1174.3, -35.8): [1173.7, -34.3],
}
for road in features["roads"]:
    line = road[0]
    drive = tuple(line[0]) == (1229.5, -14.3) and tuple(line[-1]) == (1067.3, -78.5)
    for i, p in enumerate(line):
        line[i] = drive_correction.get(tuple(p), p)
    if drive:
        line.insert(-1, [1072.8, -75.1])
        line.insert(2, [1207.3, -21.1])
        road[1] = 5.3

# Mapped furniture and access points are nodes, so they would otherwise
# disappear when exporting polygons. Retain the beach fence as a line.
beach = {"fence": coords(ways["114689933"])}
for node in root.findall("node"):
    xy = nodes[node.get("id")]
    if not (-857 < xy[0] < -740 and -1590 < xy[1] < -1504):
        continue
    t = tags(node)
    kind = t.get("amenity") or t.get("sport") or t.get("tourism") or t.get("barrier")
    if kind in {"parking", "waste_disposal", "bench", "dressing_room",
                "picnic_site", "beachvolleyball", "entrance"}:
        beach.setdefault(kind, []).extend(coords([xy]))
features["beach"] = beach
print("Route", len(route), round(LineString(route).length), route[-1])
print({k: len(v) for k, v in features.items()})


def burn(shapes, n, value=1):
    return rasterize(
        shapes,
        out_shape=(n, n),
        transform=from_bounds(-extent, extent, extent, -extent, n, n),
        dtype="uint8",
        default_value=value,
        skip_invalid=True,
    )


from terrain import ground

elevation = ground(dem, features, houses, water)
# The village stretch has two narrow lanes without centre or edge lines.
# Carry that estimated width past the garages and through the woods to the beach.
# The western branch of the fork is a separate, compacted road.
# Keep the existing grade sampling swath. Share the narrower visible width
# with the street lookup and the map, retaining the same centreline and nodes.
for idx, (line, width, *meta) in enumerate(features["roads"]):
    if width > 7 and line[0] == WEST[-55.4, -138.7]:
        j = next(k for k, pt in enumerate(line) if tuple(pt) == (-299.2, -571.9))
        features["roads"][idx:idx+1] = [[line[:j+1], 6.05, *meta], [line[j:], 6.05, *meta]]
        break
for road in features["roads"]:
    if tuple(road[0][0]) == (-597.4, -1303.4) and tuple(road[0][-1]) == (-842.0, -1710.1):
        road[1] = 6.05
from novostroyek import refine
refine(features["roads"], elevation)
from courtyard_roads import correct_courts
correct_courts(features["roads"])
from placement import align_town
align_town(features)
from geology import surface as geological_surface
geological_surface(features, elevation, houses, water, cliffs, stones, cache, out)
from beach_grade import beach_approach, shore_crest, east_paths
beach_approach(elevation, features, cache)
shore_crest(elevation)
east_paths(elevation, features)
from pond_grade import pond_turn
pond_turn(elevation, features, cache)
from pine_grade import pine_lane
pine_lane(elevation)
print("Height range", elevation.min(), elevation.max())
np.round(elevation * 100).astype("<i2").tofile(out / "height.bin")
(out / "town.json").write_text(
    json.dumps(features, separators=(",", ":"), ensure_ascii=False), encoding="utf8"
)
print("Now run tools/canopy.py, tools/relief.py and tools/crags.py, in that order, to correct the wooded ground and cut the cliffs")

# Store terrain colour and lighting independently of season. Tree positions are
# deterministic samples of mapped land cover, excluding transport and buildings.
N = 4096
cover = burn(sorted(land, key=lambda item: item[1]), N)
wet = burn(water, N)
no_tree = burn(
    barriers
    + [tree_reference.buffer(6.1), box(244, -133, 304, -84)]
    + [p.buffer(2.2) for p in houses]
    + [p.buffer(0.8) for p in water],
    N,
)
density = np.array([0.68, 0.99, 0.73, 0.17, 0.09, 0.015, 0.034, 0.21, 0.045, 0.23, 0.004, 0, 0])
densitymap = density[cover]
# Leave a sightline to the gilded dome and the wooden station.
for cx, cz, r in [(1204, 426, 22), (803, 1070, 17)]:
    iz, ix = [round((t + extent) * N / size) for t in (cz, cx)]
    rr = int(r * N / size)
    densitymap[iz - rr : iz + rr, ix - rr : ix + rr] = 0
step = 5.8
cells = int(size / step)
z, x = np.mgrid[0:cells, 0:cells]
x = (x + rng.uniform(0.02, 0.98, x.shape)) * step
z = (z + rng.uniform(0.02, 0.98, z.shape)) * step
i, j = (z * N / size).astype(int), (x * N / size).astype(int)
ok = (rng.uniform(size=i.shape) < densitymap[i, j]) & (no_tree[i, j] == 0)
x, z = x[ok], z[ok]
i, j = i[ok], j[ok]
types = cover[i, j]
h = rng.uniform(9, 20, len(x)) * np.where(types == 2, 0.52, np.where(types == 7, 0.8, 1))
broadleaf = rng.random(len(h)) < np.choose(
    types, [0.28, 0.2, 0.73, 0.51, 0.24, 0.35, 0.45, 0.68, 0.52, 0.7, 0.5, 0.5, 0.5]
)
# Thin far forest. Only a few vista trees need geometry past the play area.
dist = np.maximum(np.abs(x - extent), np.abs(z - extent))
keep = (dist < 1840) | (rng.random(len(h)) < 0.22)
trees = np.column_stack((x[keep] * 10, z[keep] * 10, np.round(h[keep] * 10) + 256 * broadleaf[keep]))
trees.astype("<u2").tofile(out / "trees.bin")
print(len(trees), "trees")

base = np.array(
    [
        [132, 151, 86],
        [90, 119, 70],
        [122, 148, 78],
        [127, 135, 77],
        [155, 149, 133],
        [158, 150, 135],
        [157, 151, 130],
        [161, 167, 100],
        [169, 175, 93],
        [137, 161, 79],
        [141, 161, 91],
        [240, 215, 160],
        [166, 160, 138],
    ],
    dtype="uint8",
)
shade = np.zeros((N, N), np.float32)
np.add.at(shade, (i, j), h * 0.063)
shadow = nd.gaussian_filter(shade, 2.6) * 25
for factor in [0.2, 0.45, 0.7, 1]:
    shadow += nd.shift(nd.gaussian_filter(shade, 1.65), (-4.1 * factor, 7 * factor), order=1) * 7
walls = burn(houses, N).astype("float32")
shadow += nd.gaussian_filter(walls, 2) * 1.7
shadow += nd.shift(nd.gaussian_filter(walls, 1.3), (-3, 4), order=1)
light = 0.99 - np.minimum(0.52, shadow * 0.27)
# Colour mottling at multiple scales, add pale beach ribbons near water.
for k, v in [(32, 0.06), (128, 0.065), (512, 0.05), (2048, 0.04)]:
    light += nd.zoom(rng.standard_normal((k, k)).astype(np.float32), N / k, order=1) * v
colour = base[cover].astype(np.float32)
# True-colour Sentinel-2 underlay, much stronger over exposed rock and gravel.
if not (cache / "satellite.png").exists():
    import satellite
sat = nd.zoom(
    np.asarray(Image.open(cache / "satellite.png"), dtype=np.float32), (N / 560, N / 560, 1), order=1
)
weight = np.where((cover == 5) | (cover == 6), 0.75, 0.46)[:, :, None]
colour = colour * (1 - weight) + weight * np.clip(sat * 1.29 + 16, 0, 235)
colour[wet > 0] = [68, 133, 136]
Image.fromarray(cover).save(out / "cover.png")
Image.fromarray(np.clip(colour * light[:, :, None], 0, 255).astype("uint8")).save(
    out / "ground.jpg", quality=89, subsampling=0
)
Image.fromarray((np.clip(nd.distance_transform_edt(wet), 0, 64) * 3.95).astype("uint8")).save(
    out / "shore.png"
)

from rail_bay import finish_bay
finish_bay(out, root, ways)

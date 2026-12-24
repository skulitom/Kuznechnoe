"""Tell what the trees of the forest are: spruce, pine, birch, aspen, alder or rowan.

geography.py drew lots for every tree. Three in ten became leafy, on bare granite as well as
in the birch woods on old fields, and three conifers in four a spruce. The real woods differ
from hill to hill, and it shows from above. Needles are still there in early May, when leafy
trees stand bare. In summer light a spruce wood is much darker than a pine wood, most of all in
the short infrared. So this script takes clear days of Sentinel-2 from ten years, finds woods
of one kind only, and works out for every 10 m how much of the ground lies under spruce, pine
and leafy crowns. The 1 m map of tree heights by Meta and the World Resources Institute tells
where there are crowns at all.

Leafy trees are harder to tell apart. Birches come into leaf first and turn gold. Aspens are
a week later. Alders like wet hollows and drop their leaves green. The shares of the three in
all leafy woods are an estimate, and those signs decide only where each of them is likelier.

Run from the project root after crowns.py:

    python tools/stands.py          gives the trees their kinds from tools/stands.png
    python tools/stands.py .cache   makes that picture again first, from about 100 MB of views

The picture has five maps below one another, 280 cells of 20 m wide: spruce, pine, birch,
aspen and alder. White means that such crowns cover the whole cell. A second run gives the
same trees, and only their kinds change, never their places or heights.
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.optimize import nnls
from scipy.spatial import cKDTree

extent, cells = 2800, 560
picture = Path(__file__).with_name("stands.png")
# The bits above the height in trees.bin. src/treeKinds.js reads them. Leafy kinds are odd.
kinds = {"spruce": 0, "birch": 1, "pine": 2, "alder": 3, "aspen": 5, "rowan": 7}
mapped = ["spruce", "pine", "birch", "aspen", "alder"]

tile = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/35/V/PH/"
crowns = "https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/120121012.tif"
bands = ["B03", "B04", "B05", "B8A", "B11", "B12"]
# Where a wood is as much spruce as pine on the scale of the first guess, and how fast that changes.
even, steep = 0.84, 7.0
# Clear days without snow. `bare` is before the leaves, and the last ones are for telling
# leafy trees apart: just before the leaves are out, a week later, and mid October.
days = {
    "bare": "A20180507_0 B20200421_0 A20200423_0 A20210418_1 B20210419_1 A20240428_0 C20260502_0",
    "june": "A20200602_1 A20200612_1 B20210618_1 B20230612_0 A20230613_0 B20230615_0 A20250614_1",
    "july": "B20200717_1 A20210703_1 B20230807_0 B20240722_0 B20240726_0 B20250714_0 C20250716_0",
    "september": "A20240905_0 B20240907_0 A20240909_0 B20240910_0 A20240919_0 C20250907_0 A20260907_1",
    "budding": "A20180514_0 B20180515_0 B20240517_0 A20240518_0",
    "leafing": "A20180527_1 B20180529_0 A20240522_0 B20240523_0",
    "october": "A20181014_0 C20251017_0 A20231021_0 C20261022_1",
}


def chance(x, z, k):
    """An even number from 0 to 1 that belongs to the place, not to the run."""
    n = np.sin(x * (12.9898 + k) + z * (78.233 - 3 * k)) * 43758.5453
    return n - np.floor(n)


def places(step):
    """Longitude and latitude of each cell of the map."""
    line = (np.arange(2 * extent / step) + 0.5) * step - extent
    x, z = np.meshgrid(line, line)
    return 29.86 + x / 53890, 61.123 - z / 111430


def cut(url, step, order=1):
    """One band of a view, brought onto the map."""
    import rasterio
    from rasterio.warp import transform
    from rasterio.windows import from_bounds

    lon, lat = places(step)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="4", GDAL_HTTP_RETRY_DELAY="1"):
        with rasterio.open(url) as view:
            e, n = (np.array(v).reshape(lon.shape) for v in transform("EPSG:4326", view.crs, lon.ravel(), lat.ravel()))
            pad = 6 * view.res[0]
            window = from_bounds(e.min() - pad, n.min() - pad, e.max() + pad, n.max() + pad, view.transform)
            window = window.round_offsets().round_lengths()
            values, at = view.read(1, window=window).astype("f4"), view.window_transform(window)
    rows, columns = (n - at.f) / at.e - 0.5, (e - at.c) / at.a - 0.5
    return nd.map_coordinates(values, [rows, columns], order=order, mode="nearest")


def survey():
    """The usual brightness in each season and band, and how much of each cell has crowns."""
    names = {season: [f"S2{d[0]}_35VPH_{d[1:]}_L2A" for d in list_.split()] for season, list_ in days.items()}
    wanted = {s: ["B03", "B04", "B08"] if s in ("budding", "leafing", "october") else bands + ["B08"] * (s == "bare") for s in days}
    jobs = [(name, band) for s in days for name in names[s] for band in wanted[s] + ["SCL"]]

    def read(job):
        name, band = job
        date = name.split("_")[2]
        return cut(f"{tile}{date[:4]}/{int(date[4:6])}/{name}/{band}.tif", 10, 0 if band == "SCL" else 1)

    with ThreadPoolExecutor(24) as pool:
        tall = pool.submit(cut, crowns, 2.5, 0)
        views = dict(zip(jobs, pool.map(read, jobs)))
        tall = tall.result()
    season = {}
    for s in days:
        for band in wanted[s]:
            clear = [np.where(np.isin(views[name, "SCL"], (0, 1, 3, 8, 9, 10)), np.nan, views[name, band]) for name in names[s]]
            usual = np.nanmedian(clear, 0)
            season[s, band] = np.where(np.isfinite(usual), usual, np.nanmedian(usual))
    four = tall.reshape(cells, 4, cells, 4)
    return season, (four >= 4).mean((1, 3)), four.mean((1, 3))


def under_crowns(season, cover, tall, height):
    """How much of each cell lies under spruce, pine and leafy crowns."""
    view = {key: season[key].copy() for key in season if key[0] in ("bare", "june", "july", "september") and key[1] in bands}
    leafy = np.clip((view["july", "B8A"] - view["bare", "B8A"] - 680) / 1170, 0, 1.2)
    # A slope that faces north is darker at noon. Take that out, or it passes for spruce.
    north = np.clip(-np.gradient(nd.gaussian_filter(height, 1), 10.0)[0], -0.35, 0.35)
    needles = (cover > 0.9) & (leafy < 0.1) & (tall > 8)
    for key, v in view.items():
        tilt = np.polyfit(north[needles], v[needles] / v[needles].mean(), 1)[0]
        view[key] = v / np.clip(1 + tilt * north, 0.6, 1.4)
    nir, short, red = view["july", "B8A"], view["july", "B11"], view["july", "B04"]
    lake = nd.binary_opening((nir < 900) & (short < 700))
    shore = nd.binary_dilation(lake, iterations=2)
    # Woods of one kind, and open ground. They show how each of them looks on its own.
    closed = (cover > 0.95) & (nd.minimum_filter(cover, 3) > 0.85) & ~nd.binary_dilation(lake, iterations=3)
    dark = np.quantile(short[closed & (leafy < 0.05) & (tall > 8)], 0.05)
    pure = [
        closed & (leafy < 0.05) & (tall > 13) & (short < dark),  # spruce
        closed & (leafy < 0.05) & (tall > 9) & (short > 1190) & (short < 1320) & (red < 330),  # pine
        closed & (leafy > 0.95) & (tall > 9),  # leafy
        (cover < 0.03) & (leafy > 0.7) & (red < 700) & (height > 6),  # grass
        (cover < 0.03) & (leafy < 0.35) & (nir > 1500) & (height > 6),  # stone, sand and roofs
    ]
    look = np.stack(list(view.values()), -1)
    own = np.stack([look[p].mean(0) for p in pure], 1)
    weight = 1 / np.stack([look[p].std(0) for p in pure]).mean(0)
    # Shares of the five that add up to the cell. The last row holds their sum to one.
    left = np.vstack([own * weight[:, None], np.full(5, 60.0)])
    share = np.zeros((cells * cells, 5), "f4")
    look = look.reshape(-1, look.shape[-1]) * weight
    for i in np.flatnonzero(cover > 0.12):
        share[i] = nnls(left, np.append(look[i], 60.0))[0]
    share = share.reshape(cells, cells, 5)[..., :3]
    # Between the two ends lie pines on shaded or mossy ground as well as mixed woods. Photographs
    # of plants from here show only pines where this first guess says half spruce. The Komarov
    # Institute mapped 35 km2 round the village and found twice as much pine wood as spruce
    # wood. Both put the even point at about 0.84.
    needle = share[..., 0] + share[..., 1]
    dark = share[..., 0] / np.maximum(needle, 1e-6)
    share[..., 0] = needle / (1 + np.exp(-steep * (dark - even)))
    share[..., 1] = needle - share[..., 0]
    # Water darkens the trees of a shore, so they count little. Their neighbours tell more.
    trust = np.where(shore, 0.02, 1.0) * np.clip(cover, 0, 1)
    share = share / np.maximum(share.sum(-1, keepdims=True), 0.15) * np.minimum(share.sum(-1, keepdims=True) + 0.15, 1)
    return share * trust[..., None], [int(p.sum()) for p in pure]


def leafy_kinds(season, cover, tall, share, height):
    """How likely a leafy tree is a birch, an aspen or an alder."""
    def green(s):
        return (season[s, "B08"] - season[s, "B04"]) / (season[s, "B08"] + season[s, "B04"] + 1)

    early = (green("budding") - green("bare")) / np.maximum(green("leafing") - green("bare"), 0.05)
    gold = (season["october", "B04"] - season["october", "B03"]) / (season["october", "B04"] + season["october", "B03"] + 1)
    above = height - nd.uniform_filter(height, 25)  # over the middle of the 250 m around
    pure = (share[..., 2] > 0.8 * share.sum(-1)) & (cover > 0.85) & (tall > 6)

    def rank(v):
        """From 0 for the lowest of all leafy woods to 1 for the highest."""
        order = np.sort(nd.uniform_filter(v, 3)[pure])
        return np.searchsorted(order, nd.uniform_filter(v, 3)) / len(order)

    early, gold, above = rank(early), rank(gold), rank(above)
    wet = 0.5 * (1 - gold) + 0.5 * (1 - above)
    alder = 0.62 * np.clip((wet - 0.35) / 0.55, 0, 1) ** 1.5
    # The photographs show aspens nearly everywhere, by their leaves on the ground, few of them tall.
    aspen = (1 - alder) * (0.16 + 0.4 * np.clip((0.6 - early) / 0.5, 0, 1) * np.clip((gold - 0.1) / 0.4, 0, 1))
    return np.stack([1 - alder - aspen, aspen, alder], -1)


def draw(height):
    season, cover, tall = survey()
    share, pure = under_crowns(season, cover, tall, height)
    print("cells of pure spruce, pine, leafy trees, grass and stone:", *pure)
    leafy = leafy_kinds(season, cover, tall, share, height)
    maps = np.concatenate([share[..., :2], share[..., 2:] * leafy], -1)
    maps = maps.reshape(cells // 2, 2, cells // 2, 2, 5).mean((1, 3))
    # Sixteen steps are finer than the measurement and make a small file.
    levels = np.rint(np.clip(maps, 0, 1) * 15) * 17
    Image.fromarray(np.concatenate(list(np.moveaxis(levels, -1, 0))).astype("u1")).save(picture, optimize=True)


def shares(x, z):
    """What part each mapped kind has round a spot, and how much of the ground there is wooded."""
    maps = np.asarray(Image.open(picture)).reshape(5, cells // 2, cells // 2) / 255.0
    at = [(z + extent) / 20 - 0.5, (x + extent) / 20 - 0.5]
    total, known = np.zeros((5, len(x))), np.zeros(len(x))
    # Where the map has no crowns, look further and further round.
    for reach in (0.6, 1.5, 3.5, 9, 25):
        near = np.stack([nd.map_coordinates(nd.gaussian_filter(m, reach), at, order=1, mode="nearest") for m in maps])
        crowns = near.sum(0)
        take = np.clip(crowns / 0.25, 0, 1) * (1 - known)
        total += take * near / np.maximum(crowns, 1e-6)
        known += take
        if reach == 0.6:
            wooded = crowns
    return total / np.maximum(known, 1e-6), wooded


def name(trees, cover):
    """The kind of each tree. Rows are x and z in tenths of a metre, and height with the kind."""
    x, z = trees[:, 0] / 10 - extent, trees[:, 1] / 10 - extent
    part, wooded = shares(x, z)
    spruce, pine, birch, aspen, alder = part
    leafy = birch + aspen + alder
    # Trees of gardens and yards are too few to be seen from space. geography.py knew better
    # which of them are leafy. More of those are rowans.
    crowd = cKDTree(np.column_stack([x, z])).query_ball_point(np.column_stack([x, z]), 15, return_length=True)
    i, j = ((trees[:, k] / 10 * len(cover) / (2 * extent)).astype(int).clip(0, len(cover) - 1) for k in (1, 0))
    garden = (crowd < np.where(np.maximum(abs(x), abs(z)) < 1840, 9, 2)) & (cover[i, j] >= 2) & (wooded < 0.5)
    was = (trees[:, 2] >> 8) & 1
    broad = np.where(garden, was == 1, chance(x, z, 11) < leafy)
    lot, other = chance(x, z, 12), chance(x, z, 13)
    needles = np.where(lot * (spruce + pine) < pine, kinds["pine"], kinds["spruce"])
    of_leafy = np.maximum(leafy, 1e-6)
    leaves = np.where(lot < alder / of_leafy, kinds["alder"], np.where(lot < (alder + aspen) / of_leafy, kinds["aspen"], kinds["birch"]))
    leaves = np.where(other < np.where(garden, 0.2, 0.05), kinds["rowan"], leaves)
    return np.where(broad, leaves, needles)


if __name__ == "__main__":
    out = Path("public/geo")
    if len(sys.argv) > 1:
        height = np.fromfile(out / "height.bin", "<i2").reshape(1401, 1401) / 100
        draw(nd.zoom(height, cells / 1401, order=1))
    trees = np.fromfile(out / "trees.bin", "<u2").reshape(-1, 3).astype(int)
    kind = name(trees, np.array(Image.open(out / "cover.png")))
    trees[:, 2] = trees[:, 2] % 256 + 256 * kind
    trees.astype("<u2").tofile(out / "trees.bin")
    standing = trees[:, 2] % 256 > 0
    print(", ".join(f"{100 * (kind[standing] == k).mean():.0f}% {name_}" for name_, k in kinds.items()), "of", standing.sum(), "trees")

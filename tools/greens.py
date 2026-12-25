"""See from above how green and how damp the open ground is in summer.

A closed hay meadow is bright green in July. Where the soil is thin the grass is short, straw
shows between it, and mats of mouse-ear hawkweed close the gaps. Satellites see the difference.
Where photographs of plants from here show a sward that is 93, 78 and 55 % green, the first
number is 0.84, 0.84 and 0.80, and it lies between 0.66 and 0.68 at three places where they
show a third or less. A fourth such place is the trodden edge of a road, too narrow to be seen
from above. Plants of dry and of damp ground were found in places that differ in the second one.

The script takes fifteen clear days between the end of June and early August, from 2018 to
2026, and keeps the usual value of each. Trees are left out with the 1 m map of tree heights
by Meta and the World Resources Institute, and roads, tracks, rails and houses with the town
map, so a glade or a garden is as green as its own grass.

Run from the project root. It reads about 20 MB:

    python tools/greens.py

public/geo/greens.bin holds two maps of the land within 1960 m of the middle, a byte for each
cell, from the north-west corner eastwards. The first has cells of 10 m with the greenness,
(infrared - red) / (infrared + red), in steps of 0.04 from 0.3. The second has cells of 20 m
with the moisture, the same with the short infrared, in steps of 0.025 from 0. src/greenness.js
reads them.
"""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

from stands import cells, crowns, cut, tile

days = """A20180716_0 B20180731_1 A20190704_0 A20190807_0 B20200717_1 A20210703_1 A20210717_1 B20220630_0
B20230807_0 B20240722_0 B20240726_0 B20250714_0 C20250719_0 B20260712_0 B20260716_0""".split()
bands = ["B04", "B08", "B8A", "B11", "SCL"]


def survey():
    """The usual greenness, moisture and infrared of every 10 m, and how much of it has crowns."""
    names = [f"S2{d[0]}_35VPH_{d[1:]}_L2A" for d in days]

    def read(job):
        name, band = job
        date = name.split("_")[2]
        return cut(f"{tile}{date[:4]}/{int(date[4:6])}/{name}/{band}.tif", 10, 0 if band == "SCL" else 1)

    jobs = [(name, band) for name in names for band in bands]
    with ThreadPoolExecutor(24) as pool:
        tall = pool.submit(cut, crowns, 2.5, 0)
        views = dict(zip(jobs, pool.map(read, jobs)))
        tall = tall.result()
    green, damp, light = [], [], []
    for name in names:
        red, wide, near, short, scene = (views[name, band] for band in bands)
        hidden = np.isin(scene, (0, 1, 3, 8, 9, 10))
        for list_, value in (green, (wide - red) / (wide + red + 1)), (damp, (near - short) / (near + short + 1)), (light, near):
            list_.append(np.where(hidden, np.nan, value))
    usual = [np.nan_to_num(np.nanmedian(v, 0)) for v in (green, damp, light)]
    return (*usual, (tall.reshape(cells, 4, cells, 4) >= 2.5).mean((1, 3)))


def built_over(town):
    """The share of every 10 m that lies under roads, tracks, rails and houses."""
    side = cells * 10
    drawing = Image.new("L", (side, side))
    pen = ImageDraw.Draw(drawing)
    place = lambda line: [(x + side / 2, z + side / 2) for x, z in line]
    for line, width, *_ in town["roads"]:
        pen.line(place(line), fill=1, width=max(1, round(width)), joint="curve")
    for line, *_ in town["rails"]:
        pen.line(place(line), fill=1, width=4)
    for house in town["buildings"]:
        pen.polygon(place(house[1]), fill=1)
    # A satellite sees a little of the neighbouring cells too.
    return nd.gaussian_filter(np.asarray(drawing).reshape(cells, 10, cells, 10).mean((1, 3)), 0.6)


def open_ground(value, light, cover, built):
    """What the ground shows between trees, roads and houses. Under them the nearest open ground counts."""
    trust = np.clip(1 - 1.8 * cover, 0, 1) ** 2 * np.clip(1 - 2.5 * built, 0, 1) ** 2 * (light > 700)
    known, total = np.clip(trust / 0.5, 0, 1), np.clip(trust / 0.5, 0, 1) * value
    for reach in (1, 2.5, 6, 15, 40):
        weight = nd.gaussian_filter(trust, reach) + 1e-9
        take = np.clip(weight / 0.3, 0, 1) * (1 - known)
        total += take * nd.gaussian_filter(trust * value, reach) / weight
        known += take
    return total / np.maximum(known, 1e-6)


if __name__ == "__main__":
    green, damp, light, cover = survey()
    built = built_over(json.loads(Path("public/geo/town.json").read_text(encoding="utf8")))
    edge = (cells - 392) // 2
    green, damp = (open_ground(v, light, cover, built)[edge:-edge, edge:-edge] for v in (green, damp))
    damp = damp.reshape(196, 2, 196, 2).mean((1, 3))
    maps = [np.clip(np.rint((green - 0.3) / 0.04), 0, 15), np.clip(np.rint(damp / 0.025), 0, 15)]
    np.concatenate([m.astype("u1").ravel() for m in maps]).tofile(Path("public/geo/greens.bin"))
    print("greenness", np.quantile(green, (0.1, 0.5, 0.9)).round(2), "moisture", np.quantile(damp, (0.1, 0.5, 0.9)).round(2))

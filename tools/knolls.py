"""Let the granite knolls be as bare as they are from above, and no barer.

OpenStreetMap and geology.py mark whole hills as bare rock. Clear July days of Sentinel-2 show
most of that ground nearly as green as a meadow, and the 1 m map of tree heights by Meta and the
World Resources Institute finds crowns over half of it. Open rock without any crown keeps a
greenness (NDVI) near 0.6, because lichen, moss and heather cover most of the stone. So the
crowns and the greenness set a limit for how bare the ground may be: the open domes stay as they
were, pine woods on granite get a forest floor with stone showing through, and green hollows
lose the stone altogether. Steep ground keeps its rock, since 10 m views do not see a cliff.

Both limits are estimates, fitted by eye to the pale spots of the satellite view.

Run from the project root after geology.py, crags.py, lovers_rock.py and trail_wood.py:

    python tools/knolls.py          limits the rock in geology.png with tools/knolls.png
    python tools/knolls.py .cache   makes that picture again first, from about 10 MB of views

The picture has the limit for every 4 m, white where the rock may lie quite bare. The quarry is
left alone. A second run gives the same map.
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from stands import crowns, cut, days, tile

extent, nodes = 2800, 1401
picture = Path(__file__).with_name("knolls.png")


def ramp(v):
    v = np.clip(v, 0, 1)
    return v * v * (3 - 2 * v)


def at_nodes(cells, step):
    """Cells of `step` metres read at the corners of the ground, 4 m apart."""
    line = np.arange(nodes) * 4 / step - 0.5
    return nd.map_coordinates(cells, np.meshgrid(line, line, indexing="ij"), order=1, mode="nearest")


def draw(height, rock):
    names = [f"S2{d[0]}_35VPH_{d[1:]}_L2A" for d in days["july"].split()]
    jobs = [(name, band) for name in names for band in ("B04", "B08", "SCL")]

    def read(job):
        name, band = job
        date = name.split("_")[2]
        return cut(f"{tile}{date[:4]}/{int(date[4:6])}/{name}/{band}.tif", 10, 0 if band == "SCL" else 1)

    with ThreadPoolExecutor(12) as pool:
        tall = pool.submit(cut, crowns, 2.5, 0)
        views = dict(zip(jobs, pool.map(read, jobs)))
        tall = tall.result()
    red, near = (
        np.nanmedian([np.where(np.isin(views[n, "SCL"], (0, 1, 3, 8, 9, 10)), np.nan, views[n, band]) for n in names], 0)
        for band in ("B04", "B08")
    )
    green = at_nodes(np.nan_to_num((near - red) / (near + red), nan=1), 10)
    cover = at_nodes(nd.gaussian_filter((tall >= 3).astype("f4"), 2.4), 2.5)
    limit = np.minimum(1 - 0.78 * ramp((cover - 0.18) / 0.42), 1 - 0.92 * ramp((green - 0.67) / 0.13))
    slope = np.hypot(*np.gradient(nd.gaussian_filter(height, 0.7), 4.0))
    limit = np.maximum(limit, ramp((slope - 0.6) / 0.5))
    # Only the ground round the rock is worth keeping, and sixteen steps are fine enough.
    limit[~nd.binary_dilation(rock > 0, iterations=1)] = 0
    Image.fromarray((np.rint(limit * 15) * 17).astype("u1")).save(picture, optimize=True)


if __name__ == "__main__":
    out = Path("public/geo")
    mask = np.array(Image.open(out / "geology.png").convert("RGB"))
    if len(sys.argv) > 1:
        draw(np.fromfile(out / "height.bin", "<i2").reshape(nodes, nodes) / 100, mask[..., 0])
    limit = np.asarray(Image.open(picture))
    before = mask[..., 0].copy()
    natural = mask[..., 1] < 13
    mask[..., 0] = np.where(natural, np.minimum(before, limit), before)
    Image.fromarray(mask).save(out / "geology.png", optimize=True)
    line = np.arange(nodes) * 4 - extent
    walk = np.ix_(abs(line) < 1840, abs(line) < 1840)
    for name, part in (("on the whole map", np.s_[:, :]), ("where one can walk", walk)):
        was, now = ((r[part][natural[part]] > 127).sum() * 16 / 1e4 for r in (before, mask[..., 0]))
        print(f"{name}: {was:.1f} ha of mostly bare rock before, {now:.1f} ha now")

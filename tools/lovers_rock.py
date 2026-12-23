"""Raise the granite dome of Lovers' Rock to the surface that was surveyed on its bare rock.

relief.py brings wooded hills down from the tree tops to the ground. This hill, 400 m from
the station, is bare on top, so the pass took up to 5.5 m of rock away with the trees.
Its open granite shows from above in twelve patches. The survey is held there, a stiff
surface joins them, and the ground stays below every surveyed return around them. Roads and
yards keep their level. The patches also become natural rock in the ground mask.

Run once from the project root, after relief.py and crags.py. Needs .cache/arctic.npy and
.cache/offset.npy. The rock lands on the same heights again, but a second run moves the soil
between the patches by up to 0.4 m.

    python tools/lovers_rock.py .cache
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
import scipy.sparse as sp
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse.linalg import spsolve
from shapely.geometry import LineString, Polygon

extent, step = 2800, 4
west, north, east, south = 600, 340, 868, 640
# Foot of the steep side: x, z. Low birches stand there, so the ground lies a little deeper
# than the survey. How much deeper is an estimate.
foot = [(752, 420), (758, 430), (762, 440), (765, 448), (769, 456), (778, 462), (780, 472), (772, 484)]
below = 1.3


def patches():
    """The outlines of the bare rock, shared with the game: name, metres of scrub on it, ring."""
    text = (Path(__file__).parent.parent / "src/loversRockPlan.js").read_text(encoding="utf8")
    text = re.search(r"export const bareRock = \[(.*?)\n\]", text, re.S)[1]
    rows = re.findall(r"\{ scrub: ([\d.]+), ring: \[(.*?)\] \}", text)
    found = [(float(s), [(float(a), float(b)) for a, b in re.findall(r"\[(-?[\d.]+), (-?[\d.]+)\]", ring + "]")]) for s, ring in rows]
    assert len(found) == 12 and all(len(ring) > 3 for _, ring in found)
    return found


def curvature(k):
    d = sp.diags([1, -2, 1], [0, 1, 2], shape=(k - 2, k))
    return d.T @ d


def dome(height, town, survey):
    from terrain import mask

    cut = np.s_[(north + extent) // step : (south + extent) // step + 1, (west + extent) // step : (east + extent) // step + 1]
    ground, top = height[cut], survey[cut]
    n, m = ground.shape
    known, weight = np.zeros((n, m)), np.zeros((n, m))
    for scrub, ring in patches():
        rock = mask([Polygon(ring).buffer(-1)])[cut]
        known[rock], weight[rock] = top[rock] - scrub, 1 if scrub == 0 else 0.4
    for x, z in foot:
        j, i = round((z - north) / step), round((x - west) / step)
        known[j, i], weight[j, i] = top[j, i] - below, 1
    ways = [LineString(p).buffer(w / 2 + 6) for p, w, *_ in town["roads"] if w >= 4.5]
    yards = [Polygon(b[1]).buffer(18) for b in town["buildings"]]
    held = mask(ways + yards)[cut]
    held[:3], held[-3:], held[:, :3], held[:, -3:] = True, True, True, True
    known[held], weight[held] = ground[held], 40
    away = nd.distance_transform_edt(~((weight > 0) & ~held)) * step
    rough = 3 * (sp.kron(sp.eye(n), curvature(m)) + sp.kron(curvature(n), sp.eye(m)))
    # Back to the ground of the woods away from the rock.
    rest = 0.002 + 0.25 * np.clip((away - 14) / 40, 0, 1) ** 2
    for _ in range(12):
        a = sp.diags((weight + rest).ravel()) + rough
        found = spsolve(a.tocsc(), (weight * known + rest * ground).ravel()).reshape(n, m)
        high = (found > top - 0.25) & (weight == 0)
        if not high.any():
            break
        known[high], weight[high] = np.minimum(top[high] - 0.5, found[high]), 0.6
    out = height.copy()
    out[cut] = np.where(held, ground, found)
    return out


if __name__ == "__main__":
    from terrain import mask

    cache, out = Path(sys.argv[1] if len(sys.argv) > 1 else ".cache"), Path("public/geo")
    height = np.fromfile(out / "height.bin", "<i2").reshape(1401, 1401) / 100
    town = json.loads((out / "town.json").read_text(encoding="utf8"))
    raw = np.load(cache / "arctic.npy").astype("f8")
    raw -= nd.zoom(np.load(cache / "offset.npy"), raw.shape[0] / 2, order=1)
    survey = nd.median_filter(raw[(north + extent) // 2 - 4 : (south + extent) // 2 + 6, (west + extent) // 2 - 4 : (east + extent) // 2 + 6], 3)
    whole = np.full_like(height, np.nan)
    whole[(north + extent) // step - 2 : (south + extent) // step + 3, (west + extent) // step - 2 : (east + extent) // step + 3] = survey[::2, ::2]
    after = dome(height, town, whole)
    change = after - height
    np.round(after * 100).astype("<i2").tofile(out / "height.bin")
    rock = np.array(Image.open(out / "geology.png"))
    bare = nd.gaussian_filter(mask([Polygon(ring).buffer(0.6) for _, ring in patches()]).astype(float), 0.45)
    rock[..., 0] = np.maximum(rock[..., 0], np.rint(255 * np.clip(bare * 1.15, 0, 1)).astype("uint8"))
    Image.fromarray(rock).save(out / "geology.png", optimize=True)
    print(f"Ground changed by {change.min():.1f} to {change.max():.1f} m over {np.sum(abs(change) > 0.1) * 16} m2; top {after[(north+extent)//step:(south+extent)//step, (west+extent)//step:(east+extent)//step].max():.1f} m")

"""Raise the rocky knoll across the road from the garden steps to the height in the 2017 panorama.

The survey pass brought this bank down with the trees on it. In the January 2017 view from the
landing the yellow house stands about 3.6 m above the camera and the booth below it 1 m, so the
brow gains up to 3 m. The road, the steps and the gardens keep their level. The amounts are
estimates from the picture.

Run once from the project root, after relief.py and lovers_rock.py. A second run adds the rise
again, so the tool stops when it finds the brow already raised.

    python tools/garden_knoll.py
"""
from pathlib import Path

import numpy as np

# The garden frame of src/pondGardens.js: u uphill along the road, w across it, hill side negative.
ox, oz, axis = 641.6, -87.95, 0.53
top_u, top_w = -5.6, -19.0
out = Path("public/geo/height.bin")


def main():
    height = np.fromfile(out, "<i2").reshape(1401, 1401) / 100
    k = np.arange(1401) * 4 - 2800
    x, z = np.meshgrid(k, k)
    c, s = np.cos(axis), np.sin(axis)
    u = (x - ox) * c + (z - oz) * s
    w = (z - oz) * c - (x - ox) * s
    near = (np.abs(u - top_u) < 4) & (np.abs(w - top_w) < 4)
    if height[near].max() > 33.6:
        raise SystemExit("The knoll is raised already.")
    across = np.where(w > top_w, 11.5, 17)
    rise = 3.0 * np.exp(-(((u - top_u) / 12.5) ** 2) - ((w - top_w) / across) ** 2)
    # Nothing moves beside the road.
    t = np.clip((-w - 4.6) / 5.2, 0, 1)
    rise *= t * t * (3 - 2 * t)
    # A shelf with a steeper face below the brow, as in the picture.
    rise += 0.35 * np.exp(-(((u + 1) / 9) ** 2) - ((w + 11.5) / 2.6) ** 2)
    rise[rise < 0.02] = 0
    after = height + rise
    print("raised", int((rise > 0).sum()), "nodes, up to %.2f m" % rise.max())
    np.round(after * 100).astype("<i2").tofile(out)


if __name__ == "__main__":
    main()

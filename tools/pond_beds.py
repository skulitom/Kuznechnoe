"""Take the flat teal of the water mask out of the ground picture.

The map used to paint every pond and lake into public/geo/ground.jpg. The edge of that paint
showed on the banks, up to two metres from the water. Paint a dark, muddy bed there instead,
which takes on the colour of the bank beside it. Run it once after tools/geography.py, then node tools/pack_pictures.mjs ground.
"""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

Image.MAX_IMAGE_PIXELS = None
geo = Path(__file__).resolve().parents[1] / "public" / "geo"
ground = np.asarray(Image.open(geo / "ground.jpg").convert("RGB")).astype(np.float32)
wet = np.asarray(Image.open(geo / "shore.png")) > 0
r, g, b = (ground[:, :, i] for i in range(3))
teal = (b > r + 14) & (g > r + 14) & nd.binary_dilation(wet, iterations=4)
painted = nd.binary_dilation(teal | wet, iterations=2)
if teal.sum() < 1000:
    raise SystemExit("The ground picture has no teal water left")
rows, cols = nd.distance_transform_edt(painted, return_distances=False, return_indices=True)
bank = ground[rows, cols]
inside = nd.distance_transform_edt(painted)
soft = np.stack([nd.gaussian_filter(bank[:, :, i], 3) for i in range(3)], axis=2)
rng = np.random.default_rng(41)
grain = sum(nd.zoom(rng.standard_normal((k, k)).astype(np.float32), 4096 / k, order=1) * v for k, v in ((512, 0.09), (2048, 0.07)))
mud = np.array([63, 53, 35], np.float32) * (1 + grain[:, :, None])
share = np.clip((inside - 2) / 5, 0, 0.9)[:, :, None]
bed = soft * (1 - share) + mud * share
ground = np.where(painted[:, :, None], bed, ground)
# Wet, lush ground for the first few metres on land.
damp = np.exp(-((nd.distance_transform_edt(~painted) / 2.4) ** 2))[:, :, None] * ~painted[:, :, None]
ground = ground * (1 - damp * np.array([0.26, 0.12, 0.26], np.float32))
Image.fromarray(np.clip(np.rint(ground), 0, 255).astype("u1")).save(geo / "ground.jpg", quality=88, subsampling=0)
print(f"{painted.sum()} pixels of water bed repainted")

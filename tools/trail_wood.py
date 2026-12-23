"""Add the woods along the old quarry track and the Ho Chi Minh trail to the map data.

It also marks the service roads of the quarry and the crushing plant as unpaved. Most of them
have no surface in OpenStreetMap, and the satellite view shows pale crushed stone.

They are not in OpenStreetMap, so the ground there counted as open grass, and as quarry floor
beside the track. The satellite view shows closed forest south of the track and on both sides
of the trail, to the edge of the map, and a pale spoil basin beside the track. The outlines are
`hikeWood` in src/hikePlan.js, and `quarryWood` and `spoilBasin` in src/quarryWood.js.
Running this twice is harmless.

    python tools/trail_wood.py public/geo
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = Path(sys.argv[1])
src = Path(__file__).parent.parent / "src"


def outline(file, name):
    text = re.search(rf"export const {name} = \[(.*?)\n\]", (src / file).read_text(encoding="utf8"), re.S)[1]
    ring = [[float(x), float(z)] for x, z in re.findall(r"\[(-?[\d.]+), (-?[\d.]+)\]", text)]
    assert len(ring) > 10
    return ring


woods = [outline("hikePlan.js", "hikeWood"), outline("quarryWood.js", "quarryWood")]
basin = outline("quarryWood.js", "spoilBasin")

town = json.loads((out / "town.json").read_text(encoding="utf8"))
plain = [[1, [[int(v) if v == int(v) else v for v in p] for p in ring]] for ring in woods]
missing = [area for area in plain if area not in town["areas"]]
paved = [
    road for road in town["roads"]
    if road[1] == 4 and not road[2] and not road[3]
    and all(x < -600 and -1450 < z < 640 for x, z in road[0])
]
if missing or paved:
    town["areas"] += missing
    for road in paved:
        road[2] = True
    print(f"{len(missing)} woods added, {len(paved)} roads unpaved")
    (out / "town.json").write_text(json.dumps(town, ensure_ascii=False, separators=(",", ":")), encoding="utf8")


def mask(size, rings, hole=None):
    image = Image.new("L", (size, size))
    scale = size / 5600
    draw = ImageDraw.Draw(image)
    for ring, value in [(r, 255) for r in rings] + ([(hole, 0)] if hole else []):
        draw.polygon([((x + 2800) * scale, (z + 2800) * scale) for x, z in ring], fill=value)
    return image


# Land cover: 0 is unmapped ground, 1 wood and 5 the quarry.
cover = np.array(Image.open(out / "cover.png"))
inside = np.array(mask(cover.shape[0], woods, basin)) > 0
cover[inside & np.isin(cover, (0, 5))] = 1
Image.fromarray(cover).save(out / "cover.png")

# The quarry's bare floor ends at the trees. The basin has the same crushed stone.
rock = np.array(Image.open(out / "geology.png"))
soft = np.array(mask(rock.shape[0], woods, basin).filter(ImageFilter.GaussianBlur(0.7))) / 255
limit = np.round(255 * (1 - soft)).astype("uint8")
rock[..., 1] = np.minimum(rock[..., 1], limit)
rock[..., 2] = np.minimum(rock[..., 2], limit)
stone = np.array(mask(rock.shape[0], [basin]).filter(ImageFilter.GaussianBlur(0.9)))
rock[..., 1] = np.maximum(rock[..., 1], stone)
Image.fromarray(rock).save(out / "geology.png", optimize=True)

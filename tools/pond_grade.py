"""Small two-track road leaving the causeway on the way to Okunovka."""
import numpy as np
from scipy import ndimage as nd

# Approximate the sweep of the ruts between existing map nodes. The offset
# is visible between the twin poles and the concrete collar on the east side.
BEND = [
    (580.1, -118.6), (581.6, -120.4), (582.34, -122.4), (582.93, -125.3),
    (583.3, -128.3), (583.16, -130.8), (582.64, -133.2), (581.25, -138.2),
    (580.7, -142.2), (580.37, -151.2), (578.9, -167.8),
]


def pond_turn(level, features, cache):
    lane = next(p for p, w, *_ in features["roads"]
                if w == 3 and tuple(p[0]) == BEND[0] and tuple(p[-1]) == (580.1, -219.8))
    join = next(i for i, point in enumerate(lane) if tuple(point) == BEND[-1])
    lane[:join] = BEND[:-1]

    # The through-road fit in terrain.ground flattens the first few metres
    # of this climbing track. Re-sample just the open part of the spur.
    raw = np.load(cache / "arctic.npy", mmap_mode="r")
    geoid = np.load(cache / "offset.npy")
    x, z = np.array(BEND)[::-1].T
    along = np.arange(-168, -117, 2.)
    centres = np.interp(along, z, x)
    profiles = []
    for shift in [-1.5, 0., 1.5]:
        rc = np.array([along, centres + shift]) + 2800
        height = nd.map_coordinates(raw, rc / 2, order=1)
        offset = nd.map_coordinates(geoid, rc / 5600, order=1)
        profiles.append(height - offset)
    samples = np.nanmedian(profiles, axis=0)
    samples = nd.gaussian_filter1d(samples, .78)
    # Interpolate across the wheel tracks without pulling the pond or
    # the gravel lane south of the fork onto this second profile.
    Z, X = np.mgrid[-168:-119:4, 572:593:4]
    rows, cols = (Z + 2800) // 4, (X + 2800) // 4
    centre = np.interp(Z, z, x)
    bed = np.interp(Z, along, samples)
    weight = np.clip((6.5 - np.abs(X - centre)) / 4, 0., 1.)
    weight *= np.clip((-Z - 120.) / 4., 0., 1.) * np.clip((Z + 168.) / 11., 0., 1.)
    current = level[rows, cols]
    level[rows, cols] = current + weight * np.clip(bed - current, -.46, .46)


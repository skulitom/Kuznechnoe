"""Join the Okunovka turnout, forest road and gate paths on the 4 m mesh."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import spsolve


def shore_crest(level):
    """Recover the low crest at the two footpath junctions before the beach.

    The winter view puts the top about 5 pixels above the smoothed grade
    132 m ahead (460 px focal length). The ArcticDEM road strip also rises
    here, but includes branches. Use +1.4 m, below the surface return.
    The road turns slightly at the first path. Use its mean direction
    through the bend and carry the rise across both path mouths.
    """
    k = len(level) // 2
    rows, cols = slice(-390, -364), slice(-198, -171)
    patch = level[k + rows.start:k + rows.stop, k + cols.start:k + cols.stop]
    z, x = np.mgrid[rows, cols] * 4
    dx, dz = x + 741.3, z + 1509.8
    along = -0.754 * dx - 0.657 * dz
    across = -0.657 * dx + 0.754 * dz
    # The forest side has room to taper slowly. Protect the waterline
    # and fade out before the graded parking loop.
    def ease(t):
        u = np.clip(t, 0, 1)
        return u * u * (3 - 2 * u)

    rise = ease((along + 51) / 54) * ease((48 - along) / 45)
    bank = 6.75 + 6.25 * ease((along + 14.5) / 20)
    verge = ease((across + 26) / 17) * ease((bank - across) / 2.3)
    patch += 1.4 * rise * verge * ease((patch - 47.7) / 2.5)


def bank_fit(level, left, right, top, bottom):
    """Apply measured and estimated tie points on the rendered grid diagonal."""
    step = 4
    extent = step * (len(level) - 1) // 2
    crop = level[int((extent + top) / step):int((extent + bottom) / step) + 1,
                 int((extent + left) / step):int((extent + right) / step) + 1]
    old = np.round(crop.ravel(), 2)
    rows, cols = crop.shape
    equations, desired = [], []
    src = np.arange(crop.size).reshape(crop.shape)

    def add(nodes, weights, height, scale):
        equations.append((np.ravel(nodes), np.ravel(weights) * scale))
        desired.append(height * scale)

    def sample(x, z):
        i, u = divmod((x - left) / step, 1)
        j, v = divmod((z - top) / step, 1)
        if not (0 <= i < cols-1 and 0 <= j < rows-1):
            raise ValueError((x, z))
        k = int(j) * cols + int(i)
        b = max(0, u + v - 1)
        return [k, k + 1, k + cols, k + cols + 1], np.array([1-u-v+b, u-b, v-b, b])

    # Tie into the existing forest floor at the perimeter, especially the
    # lake side. Penalise sharp changes in slope on both grid diagonals.
    for j, i in np.ndindex(rows, cols):
        k = src[j, i]
        edge = min(i, j, cols - i - 1, rows - j - 1)
        add([k], [1], old[k], 1000 if edge < 2 else 0.48)
        if edge:
            for d, weight in [(1, 2), (cols, 2), (cols - 1, 0.76), (cols + 1, 0.76)]:
                curve = old[k - d] + old[k + d] - 2 * old[k]
                add([k - d, k, k + d], [1, -2, 1], curve * np.clip((8-edge)/5, 0, 1), weight)

    def solve():
        ids, weights = zip(*equations)
        fit = csr_matrix((np.concatenate(weights), np.concatenate(ids),
                          np.r_[0, np.cumsum(list(map(len, ids)))]), shape=(len(ids), crop.size))
        corrected = spsolve(fit.T @ fit, fit.T @ desired).reshape(crop.shape)
        if not np.isfinite(corrected).all():
            raise ValueError("Invalid beach elevations")
        crop[2:-2, 2:-2] = corrected[2:-2, 2:-2]

    return add, sample, solve, src, old


def east_paths(level, features):
    """Ease the stair-step across the slope below the two small beach gates.

    Tie the ends to the existing terrain. Only the roads and the two short
    paths are mapped. The intermediate gradients are estimates. The narrow
    bank still has to drop about eight metres between the road and water.
    """
    left, right, top, bottom = -796, -728, -1544, -1488
    add, sample, solve, nodes, old = bank_fit(level, left, right, top, bottom)
    for (j, i), k in np.ndenumerate(nodes):
        # Pin the toe of the bank. The runtime mesh resolves its final
        # transition to water at a finer spacing than the height file.
        if old[k] <= 43.8:
            add([k], [1], old[k], 120)

    def inside(x, z):
        return left < x < right and top < z < bottom

    # Hold the crest and shoulders at the same levels along the road.
    road = next(p for p, width, *_ in features['roads']
                if width > 5 and (-741.3, -1509.8) in map(tuple, p))
    for a, b in zip(road, road[1:]):
        if not (inside(*a) or inside(*b)):
            continue
        vec = np.subtract(b, a)
        length = np.linalg.norm(vec)
        normal = vec[::-1] * [-1, 1] / length
        for t in np.linspace(0, 1, round(length) + 1):
            for w in (-3.36, -1.7, 0, 1.7, 3.36):
                p = a + t * vec + w * normal
                if inside(*p):
                    ids, weights = sample(*p)
                    add(ids, weights, old[ids] @ weights, 78)

    def path(points):
        pos = np.asarray(points)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pos[:, :2], axis=0), axis=1))]
        height = PchipInterpolator(s, pos[:, 2])
        prev = None
        for t in np.linspace(0, s[-1], 1 + round(s[-1] * 5)):
            x, z = (np.interp(t, s, col) for col in pos.T[:2])
            k, w = sample(x, z)
            add(k, w, height(t), 3)
            if prev:
                u, v, h = prev
                add(k + u, np.r_[w, -v], height(t) - h, 62)
            prev = k, w, height(t)

    path([(-741.3, -1509.8, 52.21), (-746.2, -1509.6, 52.14),
          (-752.2, -1509.8, 51.33), (-755.3, -1511.6, 50.75),
          (-758.9, -1514.6, 50.03), (-761.5, -1517.7, 49.37),
          (-766.4, -1519.3, 47.56), (-771.5, -1521.7, 45.96),
          (-777.4, -1522.8, 44.71), (-784, -1522.4, 44.04)])
    path([(-751.3, -1518.3, 51.64), (-755.1, -1517.8, 51.39),
          (-761.5, -1517.7, 49.37)])
    solve()


def beach_approach(level, features, cache):
    step = 4
    # All differences below are local to the same 40 m of unmasked sand.
    # The geoid correction is constant to centimetre precision here.
    raw = np.load(cache / "arctic.npy", mmap_mode="r")
    # Open ground in the 2 m surface model has a different vertical datum
    # from the lake mask. Use relative heights *within* that opening. Never
    # take the surface in the crowns above the two side paths for ground.
    left, right, top, bottom = -916, -756, -1668, -1536
    extent = step * (len(level) - 1) // 2
    add, sample, solve, src, old = bank_fit(level, left, right, top, bottom)

    def transect(z):
        row = raw[int((extent + z) / 2)]
        return np.nanmedian(row[int((extent - 826) / 2):int((extent - 814) / 2)])

    shore = transect(-1546)
    toe = old[src[int((-1548-top)/step), int((-820-left)/step)]]
    for z in range(-1586, -1548, 2):
        # Stay inside the triangle of exposed ground, away from trees.
        if z < -1570:
            band = range(-828, -819, 2)
            profile = np.nanmedian(raw[int((extent+z)/2), int((extent-828)/2):int((extent-822)/2)])
        else:
            band = range(-826, -813, 2) if z < -1566 else range(-824, -813, 2)
            profile = transect(z)
        h = toe + np.clip(profile - shore, 0, 3.3)
        if not np.isfinite(h):
            continue
        for x in band:
            add(*sample(x, z), h, 0.96)

    def road(start, stations, heights, width, weight, trim=False):
        line = next(p for p, *_ in features["roads"] if start in map(tuple, p))
        pts = np.asarray(line)
        if trim:
            pts = pts[(pts[:, 1] > -1655) & (pts[:, 1] < -1541)]
        else:
            pts = pts[(pts[:, 0] > left + 3) & (pts[:, 1] > top + 3)]
        s = np.r_[0., np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
        t = np.linspace(0, s[-1], 1 + round(s[-1]))
        path = np.array([np.interp(t, s, axis) for axis in pts.T]).T
        normal = np.gradient(path, axis=0)[:, ::-1] * [-1, 1]
        normal /= np.linalg.norm(normal, axis=1, keepdims=True)
        target = PchipInterpolator(stations, heights)(-path[:, 1] if trim else t)
        prev = []
        for p, n, h in zip(path, normal, target):
            k, a = sample(*p)
            add(k, a, h, weight)
            for sign in (-1, 1):
                b, w = sample(*(p + sign * n * width / 2))
                add(k + b, np.r_[a, -w], 0, weight * (4.6 if trim else 3.1))
            prev.append((k, a))
            if len(prev) > 2:
                (b, w), (c, v) = prev[-3:-1]
                add(k + b + c, np.r_[a, w, -2*v], 0, weight * 15)
            if len(prev) > 4:
                (b, w), (c, v) = prev[-5], prev[-3]
                add(k + b + c, np.r_[a, w, -2*v], 0, weight * 4)

    # Targets are interpolated tie points, not absolute observations. Ease
    # the sustained climb through both mouths of the loop and into the cut.
    road((-777.7, -1543.5), [1543, 1553, 1569, 1583, 1591, 1621, 1637, 1650],
         [48.79, 48.68, 47.57, 48.28, 49.29, 54.41, 56.49, 56.47], 6.05, 2.35, True)
    road((-822.9, -1588.4), [0, 6, 16, 29, 38, 47, 56],
         [49.07, 48.72, 47.65, 46.85, 46.52, 46.94, 47.58], 4, 2.51)
    road((-866.8, -1594.3), [0, 9, 39, 60, 84],
         [47.66, 49.03, 56.53, 61.54, 61.72], 2.85, 1.69)
    road((-845.2, -1613.3), [0, 9, 34, 57, 83],
         [48.2, 49.67, 55.62, 58.61, 60.3], 1.3, 0.88)

    solve()


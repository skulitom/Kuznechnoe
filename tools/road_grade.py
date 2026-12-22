"""Road cross sections on the triangular ground mesh used by the browser.

Solve for a small displacement of the existing DEM. A road edge and its
centre are two samples of the same lattice. Constraining samples instead of
overwriting a swath avoids seams at bends and solves both streets at a junction
together. All weights are fitting parameters, not engineering specifications.
"""
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import spsolve
from shapely.geometry import LineString, Polygon


def sections(roads, radius):
    xy, across, lengths = [], [], []
    for line, width, gravel, _, bridge, steps in roads:
        if width < 3 or gravel or bridge or steps:
            continue
        p = np.asarray(line)
        distances = np.r_[0.0, np.linalg.norm(np.diff(p, axis=0), axis=1).cumsum()]
        if distances[-1] < 2:
            continue
        t = np.linspace(0, distances[-1], 1 + int(np.ceil(distances[-1] / 1.8)))
        spine = np.stack([np.interp(t, distances, axis) for axis in p.T], axis=1)
        tangent = np.gradient(spine, axis=0)
        normal = tangent[:, ::-1] * [-1, 1]
        normal *= width * 0.5 / np.maximum(0.1, np.linalg.norm(normal, axis=1))[:, None]
        # Avoid joining samples across a discontinuity at the edge of the DEM.
        inside = np.max(np.abs(spine), axis=1) < radius - 38
        for part in np.split(np.arange(len(t)), np.flatnonzero(np.diff(inside)) + 1):
            if len(part) < 3 or not inside[part[0]]:
                continue
            xy.append(spine[part])
            across.append(normal[part])
            lengths.append(len(part))
    return np.vstack(xy), np.vstack(across), lengths


# Centre, direction, half length, half depth and height before canopy.py runs.
apron_seats = [
    (-56.7, -118.1, .80, 3.4, 1.5, 29.19),
    (-142.8, -251.6, .012, 7.6, .95, 29.45),
]


def fit_roads(level, features, mask, cell, seats=apron_seats):
    n = len(level)
    radius = cell * (n - 1) / 2
    pos, normal, lengths = sections(features["roads"], radius)
    marks = np.zeros_like(level, bool)
    marks[tuple(np.rint((pos[:, ::-1] + radius) / cell).astype(int).T)] = True
    gap = nd.distance_transform_edt(~marks) * cell
    active = gap < 22
    idx = np.flatnonzero(active)
    ids = np.full(level.size, -1, np.int32)
    ids[idx] = np.arange(len(idx))
    current = level.ravel()[idx]

    def sample(p):
        # Same two triangles (u + v <= 1, u + v > 1) as landscape.sampler.
        q = (p + radius) / cell
        col, row = np.floor(q).astype(int).T
        u, v = (q % 1).T
        k = row * n + col
        nodes = ids[np.column_stack((k, k + 1, k + n, k + n + 1))]
        if np.any(nodes < 0):
            raise ValueError("Road sample outside the fitting band")
        tail = np.maximum(0.0, u + v - 1.0)
        w = np.column_stack((1.0 - u - v + tail, u - tail, v - tail, tail))
        return csr_matrix(
            (w.ravel(), nodes.ravel(), np.arange(0, nodes.size + 1, 4)), shape=(len(p), len(idx))
        )

    # Hold the water level, rail beds, stairs and entrance elevations. The
    # outside rows of the band taper into the unmodified hillside.
    lock = [Polygon(ring, holes) for _, ring, holes in features["lakes"]]
    lock.extend(LineString(p).buffer(3.4) for p, platform, main, _ in features["rails"] if not platform)
    # The 20 steps by the Zavodskaya bend cross the road mask on a
    # diagonal. Locking the whole flight to the smoothed DSM pushes its
    # crest into the carriageway and buries half of the descent.
    station_steps = next((line for line, *_, stair in features["roads"]
                          if stair and tuple(line[0]) == (972.4, 1032.0)), None)
    lock.extend(LineString(p).buffer(4.0) for p, *_, stair in features["roads"]
                if stair and p is not station_steps)
    weight = 0.195 + 0.18 * np.clip((gap[active] - 8) / 8, 0, 1)
    weight[gap[active] > 18] = 10.0
    residential = {int(k) for k in features["architecture"]}
    buildings = [Polygon(p) for i, p, *_ in features["buildings"] if i in residential]
    weight[mask(buildings)[active]] = 1.7
    weight[mask(lock)[active]] = 80.0
    penalty = diags(weight**2, format="csr")
    # Doors can be on the edge of a masked cell. Sample the actual wall
    # corners and thresholds, so the level beneath an entrance is retained.
    anchors = np.array([p for i, ring, *_ in features["buildings"] if i in residential for p in ring])
    bins = np.rint((anchors[:, ::-1] + radius) / cell).astype(int)
    near = gap[tuple(bins.T)] < 14
    at_wall = sample(anchors[near])
    penalty += 150 * (at_wall.T @ at_wall)
    # Retain the fitted camera-to-plinth differences and the level
    # across the historic Pionerskaya terraces. The street profile
    # in the upper cutting already has the tree canopy removed.
    viewpoints = np.array(
        [
            [-173.55, -233.55],
            [-90.88, -184.36],
            [-111.17, -217.87],
            [-115.32, -224.18],
            [-208.53, -344.0],
            [-355.03, -406.95],
            [160.33, 111.31],
            [176.35, 81.23],
            [135.93, 53.71],
            [916.64, 1048.13],
            [927.02, 1127.32],
            [959.78, 1078.37],
            [948.18, 1117.42],
            [860.56, -22.67],
            [887.96, -6.28],
            [977.52, 3.07],
            [969.43, -8.92],
            [1044.14, -93.72],
            [1050.75, -77.64],
            [989.26, -109.41],
            [1162.95, -48.49],
            [1180.83, 102.72],
            [1188.92, 108.57],
            # Lower approach to Gagarina 2 and the parking strip below.
            # Prevent the cross-slope fit from transferring the bank
            # separating them onto the two paved drives.
            [1045.8, 24.33], [1053.4, 27.26], [1059.5, 29.6],
            [1064, 31.45], [1056, 38.3], [1065, 45.8],
            # Keep the open road at school level where short cross
            # streets descend to the gardens (open samples 22.0–22.4 m).
            [998.3, -265.4], [1014.3, -307.2], [1022.2, -327.8],
            [1041.66, -291.8], [1029.39, -255.23], [951.66, -163.71],
        ]
    )
    # A view from an unpaved lawn may lie beyond the support of this
    # pass. Its original terrain is already retained there.
    bins = np.rint((viewpoints[:, ::-1] + radius) / cell).astype(int)
    control = sample(viewpoints[gap[tuple(bins.T)] < 15])
    penalty += 160 * (control.T @ control)
    route = LineString(features["route"])
    upper = LineString([route.interpolate(t).coords[0] for t in range(1932, 2170, 2)])
    fixed = [upper.buffer(8.0)]
    fixed.extend(
        Polygon(p).buffer(3.8) for i, p, *_ in features["buildings"] if i in (183583311, 183583313, 183583307)
    )
    penalty += diags(120 * mask(fixed)[active].astype(float))

    # Preserve terrain away from the carriageway, spreading the adjustment
    # gently into the shoulders. Penalise differences of the correction, so
    # a pre-existing slope remains free to rise or descend.
    for stride in (1, n):
        j = ids[idx + stride]
        i = np.flatnonzero(j >= 0)
        pairs = np.column_stack((i, j[i]))
        delta = csr_matrix(
            (np.tile([1.0, -1.0], len(i)), pairs.ravel(), np.arange(0, 2 * len(i) + 1, 2)),
            shape=(len(i), len(idx)),
        )
        penalty += 0.27 * (delta.T @ delta)
    middle = sample(pos)
    penalty += 0.46 * (middle.T @ middle)
    # Wider streets take precedence at intersections with small drives.
    w = np.minimum(1.66, np.linalg.norm(normal, axis=1) * 0.46)
    # A T junction on the steep Gagarina approach crosses a 4 m
    # triangle diagonally. Spread the grade change through both legs.
    fork = (np.abs(pos[:, 0] - 1061) < 18) & (np.abs(pos[:, 1] - 28) < 13)
    w[fork] *= 2.14
    w[fork & (normal[:, 0]**2 > normal[:, 1]**2)] *= 1.4
    crest = (np.abs(pos[:, 0] + 289) < 12) & (np.abs(pos[:, 1] + 439) < 10)
    w[crest] *= 1.72
    dormitory = (np.abs(pos[:, 0] + 226) < 12) & (np.abs(pos[:, 1] + 258) < 12)
    w[dormitory] *= 1.8
    kni = (np.abs(pos[:, 0] + 42) < 27) & (np.abs(pos[:, 1] + 115) < 30)
    drives = (np.abs(pos[:, 0] + 236) < 29) & (np.abs(pos[:, 1] + 282) < 37)
    w[kni] *= 1.43
    w[drives & ~dormitory] *= 1.78
    elbow = (np.abs(pos[:,0]+224) < 10) & (np.abs(pos[:,1]+286) < 11)
    w[elbow] *= 1.7
    aisle = (np.abs(pos[:, 0] - 1093) < 17) & (np.abs(pos[:, 1] + 132) < 8)
    w[aisle] *= 1.28
    # The inside shoulder at Zavodskaya shares a grid cell with the stairs.
    w[(np.abs(pos[:, 0] - 976) < 9) & (np.abs(pos[:, 1] - 1030) < 9)] *= 3.2
    cross = diags(w)
    stiffness = csr_matrix(penalty.shape)
    for side in (-1, 1):
        for offset, strength in ((1.0, 5.8), (0.52, 3.9)):
            diff = cross @ (sample(pos + side * offset * normal) - middle)
            stiffness += strength**2 * (diff.T @ diff)

    # The corner of Gagarina 2 sits less than two cells from the
    # road. Regularise the verge as well as the road so a constraint
    # at a threshold cannot lift a single triangle into a mound.
    row, col = np.divmod(idx, n)
    verge = (np.abs(col * cell - radius - 1069) <= 7) & (np.abs(row * cell - radius - 23) <= 9)
    for delta in (1, n):
        nodes = ids[idx[verge, None] + np.array([-delta, 0, delta])]
        nodes = nodes[(nodes >= 0).all(axis=1)]
        bend = csr_matrix((np.tile([1., -2., 1.], len(nodes)), nodes.ravel(),
                           np.arange(0, nodes.size + 1, 3)), shape=(len(nodes), len(idx)))
        stiffness += 1.1 * (bend.T @ bend)

    # Centre profile curvature at two scales. Omit samples either side of a
    # break between streets, even when two OSM ways share the same name.
    # Turns onto Gagarina and between the two Pionerskaya terraces.
    # Smooth the changes of slope into both arms of these junctions
    # without moving the footings on opposite sides of the hill.
    join = ((np.abs(pos[:, 0] - 1037) < 10) & (np.abs(pos[:, 1] - 21) < 10)) | (
        (np.abs(pos[:, 0] - 1062) < 14) & (np.abs(pos[:, 1] + 337) < 9)
    )
    # A second steep drive climbs out of the hollow behind the
    # dormitory. Carry its slope change through the side-road junction.
    # Preserve the steep side approaches while easing their last few
    # metres onto the through road. Include the bus loop and forecourt.
    forecourt = (np.abs(pos[:, 0] + 166) < 14) & (np.abs(pos[:, 1] + 239) < 13)
    join |= drives | aisle | kni | forecourt
    sector = np.repeat(np.arange(len(lengths)), lengths)
    for sep, strength in ((1, 5.2), (3, 1.73)):
        start = np.flatnonzero(sector[: -2 * sep] == sector[2 * sep :])
        curve = middle[start] + middle[start + 2 * sep] - 2 * middle[start + sep]
        weight = np.where(dormitory, 4.5, np.where(fork | join, 4.12, 1.0))
        curve = diags(weight[start + sep]) @ curve
        stiffness += strength**2 * (curve.T @ curve)
    # The diagonal of a cell can be between the regular samples. At
    # the steep junctions, constrain short changes of grade across each
    # triangle, preserving a constant uphill gradient exactly.
    for t in (.25, .5, .75):
        start = np.flatnonzero((sector[:-3] == sector[3:]) & (fork | join | crest)[1:-2])
        left, centre, right = [
            sample((1 - t) * pos[start + k] + t * pos[start + k + 1]) for k in range(3)
        ]
        bend = left - 2 * centre + right
        bend = diags(np.where(crest[start + 1], 5.0, 11.8)) @ bend
        stiffness += bend.T @ bend
    # Suppress short steep ramps from residual roof and tree heights. Keep
    # a real sustained climb, including the upper cut on the Okunovka road.
    start = np.flatnonzero(sector[:-2] == sector[2:])
    length = np.linalg.norm(pos[start + 2] - pos[start], axis=1)
    rise = middle[start + 2] - middle[start]
    allowed = length * np.where(fork[start + 1], .134, .15)
    # Retain the sustained climb to the upper courtyard. Its end levels
    # and length already imply an average gradient above 15 percent.
    uphill = (np.abs(pos[:, 0]+274.) < 15.) & (np.abs(pos[:, 1]+432.) < 8.)
    allowed[uphill[start+1]] = length[uphill[start+1]] * .212
    # The filled-in 4 m lattice can resolve the long ramp but not
    # a sharp turn beside a doorway. Hold the lower part of the slope
    # and the level fork, so smoothing cannot push the rise downhill.
    ramp = middle[uphill | crest]
    penalty += 2.25 * (ramp.T @ ramp)
    coeff = penalty + stiffness
    rhs = -(stiffness @ current)
    # The bus stop and noticeboard sit on the far edge of two aprons.
    # Sample the seats as well as the road, so the bank cannot run through
    # their feet. The target is an interpolation from the adjoining lane.
    for x0, z0, angle, half, depth, y in seats:
        u, v = np.mgrid[-half:half:15j, -depth:depth:4j].reshape(2,-1)
        edge = sample(np.column_stack((x0 + u*np.cos(angle) - v*np.sin(angle),
                                       z0 + u*np.sin(angle) + v*np.cos(angle))))
        coeff += 2.7 * (edge.T @ edge)
        rhs += 2.7 * (edge.T @ (y - edge @ current))
    # Keep the common foot of each flight level along the entire span.
    # Constrain contact lines on the triangles, not just the grid points.
    a = np.arctan2(-8.52, -23.04)
    for lo, hi, depth, y, strength in (
        (3.8, 15.6, 0.8, 20.99, 10),
        (4., 15.6, 2.7, 20.92, 38),
        (-5.8, 20., 6.6, 20.74, 7),
        (-5.8, 20., 12.6, 20.166, 65),
        (-5.8, 20., 16.4, 20.085, 9),
    ):
        u = np.arange(lo, hi + .01, .2)
        at = sample(np.column_stack([1102.54 + u*np.cos(a) - depth*np.sin(a),
                                     -121.26 + u*np.sin(a) + depth*np.cos(a)]))
        coeff += strength * (at.T @ at)
        rhs += strength * (at.T @ (y - at @ current))
    if station_steps:
        # The road is at 25.0–25.5 m in the open 2 m returns. Estimate
        # roughly 13 cm risers, matching the lower path at its first turn.
        # Leave room for the concrete slabs above the triangular mesh.
        # The shallow upper landing shares its east edge with the road.
        # The lower landing meets the existing fall towards No. 5.
        for x, z, h in [(969.9, 1040., 22.38), (966., 1042.5, 22.06),
                        (976., 1030.2, 25.18), (972., 1036., 24.47),
                        (972., 1032., 25.04), (968., 1032., 23.35),
                        (968., 1036., 22.13), (968., 1040., 22.30),
                        (972., 1040., 22.55), (964., 1044., 21.93)]:
            at = sample(np.array([[x, z]]))
            coeff += 180 * (at.T @ at)
            rhs += 180 * (at.T @ (h - at @ current))

    shift = spsolve(coeff.tocsc(), rhs)
    for _ in range(2):
        delta = rise @ (current + shift)
        chosen = np.abs(delta) > allowed
        limit = np.sign(delta[chosen]) * allowed[chosen]
        constraint = rise[chosen]
        target = limit - constraint @ current
        shift = spsolve(
            (coeff + 16 * (constraint.T @ constraint)).tocsc(), rhs + 16 * (constraint.T @ target)
        )
    # A quarry bench edge may be sharper than the resolution of
    # the road, so cap the displacement there instead of levelling
    # the cliff to the adjacent service track.
    level[active] += np.clip(shift, -3.4, 3.4)

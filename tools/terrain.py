"""Estimate ground on a 4 m lattice from ArcticDEM v4.1. All distances in metres."""
import numpy as np
import rasterio
from rasterio.features import rasterize
from scipy import ndimage as nd
from shapely.geometry import LineString, box
from shapely import line_merge, MultiLineString
from pathlib import Path

cache = Path(".cache")
step = 4
extent = 2800
n = 2 * extent // step + 1
affine = rasterio.Affine(step, 0, -extent - step / 2, 0, step, -extent - step / 2)


def mask(shapes):
    return rasterize(shapes, out_shape=(n, n), transform=affine, dtype="uint8") > 0


def window(p, pad):
    x, z, X, Z = p.bounds
    return tuple(
        slice(max(0, int((a + extent - pad) / step)), int((b + extent + pad) / step) + 1)
        for a, b in [(z, Z), (x, X)]
    )


def garden_terrace(level):
    # The garden gate, low glasshouse and green gable can be aligned in
    # two views from the road and landing. Keep the sill about 1.9 m
    # below eye level on the landing. The terrace edges are inferred.
    area = window(box(610, -89, 655, -50), 0)
    rows, cols = np.mgrid[area]
    x = cols * step - extent - 641.6
    z = rows * step - extent + 87.95
    u = x * np.cos(.53) + z * np.sin(.53)
    w = z * np.cos(.53) - x * np.sin(.53)
    gap = np.maximum.reduce([(-u - 7) / 11, (u - 1) / 8, (16 - w) / 9, (w - 26) / 9])
    t = np.clip(1 - gap, 0, 1)
    target = 28.86 + .048 * u + .011 * (w - 22)
    level[area] += np.maximum(target - level[area], 0) * t * t * (3 - 2 * t)


def siding_crest(level, features):
    """Recover the rise from the marsh without moving the bridge landings."""
    # ArcticDEM blends both beds. Near the crossing it reads 13.9–14.3 m
    # on the lower line and 11.3 m over the water. Use the difference,
    # referenced to our 11.935 m waterline. The summer view fixes the
    # step between lines and the winter view constrains their joint rise.
    lines = {ref: np.array(sorted(path, key=lambda p: p[1])) for path, _, _, ref in features["rails"]
             if ref in (129707329, 149430572)}
    region = window(box(276, -188, 324, -36), 0)
    z, x = np.mgrid[region]
    x, z = x * step - extent, z * step - extent

    def offset(line):
        return x - np.interp(z, line[:, 1], line[:, 0])

    west = offset(lines[129707329])
    east = offset(lines[149430572])

    # The lower track curves away from the landing to the south. Leave
    # the toe of the cut and the first few metres off the bridge alone.
    cross = np.clip((6 + west) / 4, 0, 1) * np.clip((14 - east) / 10, 0, 1)
    cross *= np.clip((x - 279) / 3, 0, 1)
    cross[(x <= 280) & (z >= -108)] = 0
    run = np.clip(np.minimum((z + 188) / 49, (-36 - z) / 55), 0, 1)
    # Hold the lower bench flat across the width of the trail. The
    # sleeper-scale cut and exposed upper lip are built by railFootpath.
    upper = np.clip((2.38 + east) / 1.44, 0, 1)
    target = 14.56 + .006 * (z + 115) + 1.35 * upper
    target -= np.clip((z + 105) * .017, 0, .3) * (1 - upper)
    patch = level[region]
    patch += np.maximum(0, target - patch) * cross * run


def ground(dem, features, houses, water):
    if not all((cache / f).exists() for f in ("arctic.npy", "offset.npy")):
        import arctic
    with rasterio.open(dem) as src:
        z, x = np.mgrid[-extent : extent + 1 : step, -extent : extent + 1 : step]
        i, j = ~src.transform * (29.86 + x / 53890, 61.123 - z / 111430)
        coarse = nd.map_coordinates(src.read(1), [j - 0.5, i - 0.5], order=1)
    # Correct ellipsoidal heights to the EGM2008 geoid used by GLO-30.
    raw = np.load(cache / "arctic.npy")
    raw -= nd.zoom(np.load(cache / "offset.npy"), raw.shape[0] / 2, order=1)
    a = raw
    valid = np.isfinite(a)
    a = nd.uniform_filter(np.where(valid, a, 0), 3)[::2, ::2] / np.maximum(
        0.01, nd.uniform_filter(valid.astype("f"), 3)[::2, ::2]
    )
    a = np.where(valid[::2, ::2] & (abs(a - coarse) < 26), a, coarse)
    # Mask roofs, replace with interpolated neighbouring ground and suppress
    # short positive spikes. A broad median alone would erase the rock ledges.
    roofs = mask([p.buffer(3.2) for p in houses])
    a[roofs] = a[
        tuple(nd.distance_transform_edt(roofs, return_distances=False, return_indices=True)[:, roofs])
    ]
    for _ in range(20):
        a[roofs] = nd.uniform_filter(a, 3)[roofs]
    level = nd.median_filter(a, 3)
    level = np.maximum(level, nd.grey_closing(level, size=4) - 2.0)
    for cells, tol in [(4, 0.4), (8, 1.1), (14, 2.6)]:
        level = np.minimum(level, nd.grey_opening(level, size=cells) + tol)
    # Bound canopy bias on forested ridges with the independent radar surface.
    level = np.minimum(level, coarse + 4)
    level = nd.gaussian_filter(level, 1.03)

    # Fit longitudinal grades to centreline samples. Give the carriageway a
    # level cross-section, blending back to the hillside along the shoulders.
    def grade(lines):
        total = np.zeros_like(a)
        weight = np.zeros_like(a)
        for road, width, sigma in lines:
            length = road.length
            ns = max(2, int(np.ceil(length / 2)) + 1)
            pts = np.linspace(0, length, ns)
            xy = np.array(road.coords)
            t = np.r_[0, np.hypot(*np.diff(xy, axis=0).T).cumsum()]
            px, pz = [np.interp(pts, t, axis) for axis in xy.T]
            heights = nd.map_coordinates(level, [(pz + extent) / step, (px + extent) / step], order=1)
            smooth = nd.gaussian_filter1d(heights, min(sigma / 2, ns * 0.22), mode="nearest")
            # Recover short hills on streets where the original 2 m samples
            # agree across the width of the carriageway. The wider filters
            # needed to suppress tree crowns blur the crests on open roads.
            if sigma in (12, 20) and ns > 7:
                direction = np.arctan2(np.gradient(pz), np.gradient(px))
                offsets = np.linspace(-min(width * .81, 2.5), min(width * .81, 2.5), 5)[:, None]
                cross = nd.map_coordinates(raw, [
                    (pz + extent + offsets * np.cos(direction)) / 2,
                    (px + extent - offsets * np.sin(direction)) / 2
                ], order=1, mode="nearest")
                center = np.percentile(cross, 29, axis=0)
                # Reject gaps, canopy jumps, spurious pits and large side slopes.
                valid = np.isfinite(center) & (np.abs(center - heights) < 1.9)
                confidence = np.where(valid, np.clip(1.42 - np.ptp(cross, axis=0), 0, 1), 0)
                residual = np.where(valid, center - smooth, 0)
                # Avoid moving junctions based on just one short side road.
                confidence *= np.clip(np.minimum(pts, length - pts) / 8, 0, 1)
                delta = nd.gaussian_filter1d(confidence * residual, 2.65)
                support = nd.gaussian_filter1d(confidence, 2.65)
                # A crest correction must not amplify a cliff at a canopy edge.
                steep = nd.maximum_filter1d(np.abs(np.gradient(smooth, pts)), 11)
                confidence = np.clip((.21 - steep) / .09, 0, 1)
                smooth += .92 * delta * np.clip(support * 2.1, 0, 1) * confidence
            if width >= 3.5:
                # Restrict spurious climbs through canopy along the paved highway.
                delta = 0.125 * length / (ns - 1)
                for k in range(1, ns):
                    smooth[k] = min(smooth[k], smooth[k - 1] + delta)
                for k in reversed(range(ns - 1)):
                    smooth[k] = min(smooth[k], smooth[k + 1] + delta)
            # Sample a band on both sides and accumulate in the 4 m grid.
            angle = np.arctan2(np.gradient(pz), np.gradient(px))
            side = np.arange(-width - 6, width + 6.01, 1)[:, None]
            ix = np.rint((px + extent - side * np.sin(angle)) / step).astype(int)
            iz = np.rint((pz + extent + side * np.cos(angle)) / step).astype(int)
            use = (ix >= 0) & (ix < n) & (iz >= 0) & (iz < n)
            w = np.clip((width + 6 - np.abs(side)) / 5, 0, 1) ** 2
            np.add.at(total, (iz[use], ix[use]), (w * smooth)[use])
            np.add.at(weight, (iz[use], ix[use]), np.broadcast_to(w, ix.shape)[use])
        target = nd.gaussian_filter(total, 0.6) / np.maximum(0.00001, nd.gaussian_filter(weight, 0.6))
        level[:] += (target - level) * np.clip(weight / 6, 0, 1)

    grade(
        [(LineString(p), w * 0.5, 6 if w < 4 else 12 if w < 7 else 20) for p, w, *_ in features["roads"]]
    )
    # Keep the railway at a consistent grade through the station and crossing.
    trunk = line_merge(MultiLineString([p for p, _, main, _ in features["rails"] if main]))
    railpaths = [trunk] if trunk.geom_type == "LineString" else trunk.geoms
    grade([(path, 9, 74) for path in railpaths])

    # The path turns west after running beside the cut. A broad rail band
    # otherwise leaves a near-vertical lip where the path leaves that band.
    # Ease the transition on the footpath without changing the railway bed.
    bend = LineString([(229.2, -137.4), (217.4, -161.6), (172.5, -184.3)])
    region = window(bend, 12)
    px, pz = x[region], z[region]
    from shapely import points, distance, line_locate_point
    samples = points(px, pz)
    dist = distance(bend, samples)
    along = line_locate_point(bend, samples)
    rail_dist = distance(trunk, samples)
    anchors = np.array([0., 12., 41., 57., bend.length])
    pts = np.array([bend.interpolate(i).coords[0] for i in anchors])
    alt = nd.map_coordinates(level, [(pts[:, 1] + extent) / step, (pts[:, 0] + extent) / step], order=1)
    surface = np.interp(along, anchors, alt)
    blend = np.clip((8 - dist) / 5, 0, 1) * np.clip((rail_dist - 3) / 4, 0, 1)
    blend *= np.clip(np.minimum(along, bend.length - along) / 12, 0, 1)
    level[region] += (surface - level[region]) * blend
    for footprint in [
        box(375, -114, 535, -26),
        LineString([(639, 874), (891, 1222)]).buffer(34),
        box(1190, 411, 1219, 441),
    ]:
        region = window(footprint, 35)
        m = mask([footprint])[region]
        patch = level[region]
        patch += (np.median(patch[m]) - patch) * np.maximum(
            0, 1 - nd.distance_transform_edt(~m) / 5
        ) ** 2
    # Where survey tags include riser counts and direction, constrain the
    # height change with an estimated 15 cm riser, fading into the surroundings.
    for path, _, _, _, _, stair in features["roads"]:
        if not stair or not stair[0] or not stair[1]:
            continue
        ends = np.array([path[0], path[-1]])
        heights = nd.map_coordinates(level, ((ends[:, ::-1] + extent) / step).T, order=1)
        target = stair[0] * 0.15 * (-1 if stair[1] == "down" else 1)
        correction = target - (heights[1] - heights[0])
        region = window(LineString(path), 26)
        px, pz = x[region], z[region]
        sigma = min(9, np.linalg.norm(ends[0] - ends[1]) * 0.57)
        for (cx, cz), sign in zip(ends, [-1, 1]):
            level[region] += (
                sign * correction * 0.5 * np.exp(-((px - cx) ** 2 + (pz - cz) ** 2) / (2 * sigma**2))
            )
    level = nd.gaussian_filter(level, 0.58)


    # Roof and tree returns bias the narrow gaps beside the flats. Estimate
    # the apron from the entrance side and bend the ground back to the slope
    # outside it. Leave carriageway centrelines and the tour unchanged.
    from shapely.geometry import Polygon
    streets = mask([LineString(p).buffer(width / 2 + 2.9)
                    for p, width, *_ in features["roads"] if width >= 5]
                   + [LineString(features["route"]).buffer(5.8)])
    drives = mask([LineString(p).buffer(width / 2 + 1)
                   for p, width, *_ in features["roads"] if 4 <= width < 5])
    source = level.copy()
    confidence = np.zeros_like(level)
    for ref, ring, kind, *_ in features["buildings"]:
        info = features["architecture"].get(ref)
        if not info or not info["entrances"]:
            continue
        door = np.array([ring[i] for i, t in info["entrances"] if t == "staircase"]
                        or [ring[i] for i, _ in info["entrances"]])
        values = nd.map_coordinates(source, ((door[:, ::-1] + extent) / step).T, order=1)
        foundation = np.percentile(values, 35)
        # At these three street-facing corners the western part of the
        # surface still contains roofs. Anchor to the lower, open drive.
        # 9 and 7 Yubileynaya, then the parking strip at the school.
        drives_at_front = {
            23155801: (1057.7, -179.9),
            23984021: (1188.8, -129.4),
            621965629: (1024.6, -388.7),
        }
        if ref in drives_at_front:
            px, pz = drives_at_front[ref]
            driveway = nd.map_coordinates(source, [[(pz + extent) / step], [(px + extent) / step]], order=1)
            foundation = float(driveway[0]) + .24
        shell = Polygon(ring)
        region = window(shell, 16)
        gap = distance(shell, points(x[region], z[region]))
        ease = np.clip((12 - gap) / 10, 0, 1)
        ease = ease * ease * (3 - 2 * ease)
        ease[streets[region]] = 0
        # Keep genuine basements under the downhill end. A separate
        # cross-section below handles the roof artefact on Ladozhskaya.
        residual = foundation - source[region]
        correction = np.clip(residual, -2.3, 1.45)
        correction[drives[region]] = np.clip(correction[drives[region]], -.52, .52)
        # Adjacent aprons can overlap. Use the closest instead of summing them.
        take = ease > confidence[region]
        level[region][take] = (source[region] + correction * ease)[take]
        confidence[region][take] = ease[take]
    # 51/1 Privokzalnaya has gone from the present-day roof mask. Even
    # after filtering, the old roof raises the yard more than a metre.
    # Fit a shallow plane from low open ground either side, away from
    # the remaining roof returns. Protect the main roads and track bed.
    for ref, ring, *_ in features["buildings"]:
        if ref != 58278299:
            continue
        shell = Polygon(ring)
        region = window(shell, 18)
        px, pz = x[region], z[region]
        gap = distance(shell, points(px, pz))
        probes = np.array([[630, 832], [638, 848], [650, 804], [668, 814],
                           [676, 834], [682, 844], [648, 858]])
        readings = nd.map_coordinates(raw, ((probes[:, ::-1] + extent) / 2).T, order=1)
        valid = np.isfinite(readings)
        if valid.sum() < 4:
            continue
        matrix = np.column_stack([probes - [655, 828], np.ones(len(probes))])
        dx, dz, base = np.linalg.lstsq(matrix[valid], readings[valid], rcond=None)[0]
        grade = base + dx * (px - 655) + dz * (pz - 828)
        f = np.clip((16 - gap) / 13, 0, 1)
        f[streets[region]] = 0
        level[region] += (grade - level[region]) * f * f * (3 - 2 * f)

    # Pionerskaya. In the DEM, a flat return near 37 m extends from
    # the 5-storey roof across both sides of the building. It put the
    # front wall eight metres above the road. Fit the open carriageway
    # first and then the low bank seen beneath the arched balconies.
    # u increases downhill to the east, v south towards the old houses.
    region = window(box(1020, -458, 1207, -286), 3)
    px, pz = x[region] - 1047.4, z[region] + 395.3
    angle = np.arctan2(40.3, 106.7)
    c, s = np.cos(angle), np.sin(angle)
    u, v = px * c + pz * s, pz * c - px * s
    t = np.arange(0, 135, 2)
    def sample(offset):
        sx, sz = 1047.4 + c*t - s*offset, -395.3 + s*t + c*offset
        return nd.map_coordinates(raw, [(sz + extent) / 2, (sx + extent) / 2], order=1)
    profile = np.nanmedian([sample(k) for k in (0, 1, 2)], axis=0)
    usable = np.isfinite(profile)
    profile = np.interp(t, t[usable], profile[usable])
    road = np.interp(u, t, nd.gaussian_filter1d(nd.median_filter(profile, 5), 3))
    def ease(a):
        a = np.clip(a, 0, 1)
        return a * a * (3 - 2 * a)
    # Level front and rear apron bounded by the two open ends of the drive.
    # The precise height behind the building is inferred.
    pad = np.interp(u, [15, 35, 75, 104, 124], [24.3, 24.65, 24.65, 24.28, 23.45])
    bank = road + (pad - road) * ease((-v - 2.7) / 8.3)
    north = ease((u - 6) / 23) * ease((124 - u) / 21)
    north *= ease((v + 64) / 32) * ease((12 - v) / 9)
    level[region] += (bank - level[region]) * north
    # The open strip 20 m south of the road and rear gardens give a
    # crossfall through the historic blocks independent of their roofs.
    open_strip = np.nanmedian([sample(k) for k in (18, 20, 22)], axis=0)
    gardens = np.nanmedian([sample(k) for k in (54, 56, 58)], axis=0)
    def fit(values):
        valid = np.isfinite(values)
        return np.interp(u, t, nd.gaussian_filter1d(np.interp(t, t[valid], values[valid]), 4))
    low = fit(open_strip)
    slope = low + (fit(gardens) - low) * np.clip((v - 20) / 36, 0, 1)
    south = ease((u - 2) / 9) * ease((127 - u) / 14)
    south *= ease((v - 10) / 13) * ease((59 - v) / 9)
    level[region] += (slope - level[region]) * south

    for ref, ring, *_ in features["buildings"]:
        if ref not in {183583311, 183583313, 183583307}:
            continue
        gap = distance(Polygon(ring), points(x[region], z[region]))
        idx = [j for j, _ in features["architecture"][ref]["entrances"]]
        entries = np.array([ring[j] for j in idx])
        approach = nd.map_coordinates(level, ((entries[:, ::-1] + extent) / step).T, order=1)
        level[region] += (.14 + np.mean(approach) - level[region]) * ease((10 - gap) / 8)

    # Priozerskoye. Shade trees on the western bend form two false humps
    # in the stereo surface. Fit through the clear junctions either side.
    # Heights in metres along the existing foot route, starting in town.
    west = window(box(-392, -580, -20, -103), 16)
    wx,wz = x[west],z[west]
    sites = points(wx,wz)
    path = LineString(features["route"])
    chain = line_locate_point(path,sites)
    axis = distance(path,sites)
    base = level[west]
    key = np.array([
        [1410,28.8],[1418,29.16],[1433,28.9],[1460,29.18],[1472,28.98],
        [1494,29.23],[1517,29.98],[1530,30.06],[1549,29.42],[1577,29.17],
        [1591,29.52],[1611,29.93],[1632,30.35],[1657,30.51],[1678,30.42],
        [1696,30.77],[1717,31.56],[1749,32.41],[1765,32.46],[1784,33.76],
        [1808,35.75],[1826,37.12],[1858,36.72],[1889,38.18],[1912,39.18]
    ])
    from scipy.interpolate import PchipInterpolator
    grade_w = PchipInterpolator(*key.T)(np.clip(chain,*key[[0,-1],0]))
    # Reserve the clear-apron side of the shop, the short facades of
    # 14,16,18 and the planted bank below 11. Camera-to-sill differences
    # are based on the 2020 photographs, not measured benchmark heights.
    buildings = {ref:Polygon(ring) for ref,ring,*_ in features["buildings"]}
    targets = np.zeros_like(base)
    strength = np.zeros_like(base)
    for ref,alt,apron,falloff in [
        (38615526,32.52,7.,12.), (60770957,28.59,3.9,15.),
        (34071611,28.72,3.9,14.), (60770951,28.82,5.7,9.),
        (60770959,31.51,4.,8.), (24877938,31.63,4.6,10.)
    ]:
        gap=distance(buildings[ref],sites)
        blend=ease((apron+falloff-gap)/falloff)
        use=blend>strength
        targets[use]=alt
        strength[use]=blend[use]
    # Connect each court to the junction without terracing the slope
    # all the way down to Tsentralnaya below the rear service lane.
    for pts,alts,radius in [
        ([(-98.9,-203.5),(-116.4,-228.7),(-128.,-240.3),(-142.9,-244.9)], [28.63,29.05,29.16,29.19],7.3),
        ([(-92.,-183.5),(-84.3,-195.),(-75.7,-197.7)], [28.84,28.66,28.59],6.3),
        ([(-161.,-236.6),(-174.6,-239.7),(-185.,-224.)], [30.85,32.05,32.63],9.6),
        ([(-143.95,-217.2),(-151.61,-215.9),(-164.2,-214.8)], [31.19,32.51,32.52],5.2),
        ([(-204.,-329.),(-216.,-349.),(-233.,-367.)],[30.27,30.49,30.97],6.),
    ]:
        drive=LineString(pts)
        t=line_locate_point(drive,sites)
        alt=np.interp(t,np.r_[0.,np.hypot(*np.diff(np.array(pts),axis=0).T).cumsum()],alts)
        blend=ease((radius+4-distance(drive,sites))/radius)
        targets+=blend*(alt-targets)
        strength=np.maximum(strength,blend)
        targets[strength==blend]=alt[strength==blend]
    base+=(targets-base)*strength*ease((axis-3.65)/4.7)
    # Hard shoulders blend into gardens within 11–19 metres. Leave short
    # mapped stairs outside the road band, particularly the shop's eight.
    reach=np.interp(chain,[1418,1514,1530,1560,1620,1650,1730,1775,1897],[12,9,9,15,18,19,14,13,12])
    blend=ease((reach-axis)/(reach-4.4))*ease((chain-1410)/14)*ease((1912-chain)/20)
    base+=(grade_w-base)*blend

    # The small houses sit on separate benches. A single roof edge or
    # birch crown in the elevation grid previously raised the plinth of
    # No. 30 by over two metres. Use the per-footprint median and allow
    # a little crossfall at the wall, with the full slope between plots.
    # Keep the road cut and approach grades independent of the yards.
    gardens = window(box(-323, -557, -183, -374), 6)
    garden_pts = points(x[gardens], z[gardens])
    garden_base = level[gardens]
    sum_w = np.zeros_like(garden_base)
    sum_y = np.zeros_like(garden_base)
    for ref in [223392932, 223392933, 223392934, 223392945, 223392947,
                223392948, 223392953, 223392963, 223392967, 621965649]:
        poly = buildings[ref]
        gap = distance(poly, garden_pts)
        target = np.median(garden_base[gap < 1.6])
        w = ease((8.5 - gap) / 7.4)
        sum_y += target * w
        sum_w += w
    grade_mask = ease((distance(path, garden_pts) - 5.8) / 5.7)
    pad = sum_y / np.maximum(sum_w, 1.e-6)
    garden_base += (pad - garden_base) * .868 * np.minimum(1., sum_w) * grade_mask

    # Keep the short three-riser link west of 11 climbing toward 7.
    step_dist=np.hypot(wx+275.8,wz+369.75)
    step_y=32.916+np.clip((-wx-275.8)*.144+(wz+369.75)*.043,-.49,.49)
    base+=(step_y-base)*ease((10-step_dist)/5.)

    # No. 17. ArcticDEM climbs onto the roof immediately behind the
    # service lane. The sill and car park in DomoPhoto 186281 have about
    # the same height. Tie both to the open drive by the first entrance.
    gap = distance(buildings[58881418], sites)
    apron = ease((18.0-gap)/13.0)
    lane = LineString([(-355.,-407.),(-357.,-412.4),(-345.5,-429.9),(-313.8,-478.1)])
    court = ease((15.-distance(lane,sites))/10.)
    rise = .58 * ease((-wz - 429.)/51.)
    target = 39.54 + rise
    base += (target-base) * np.maximum(apron, court)

    # Climb beyond the last courtyards. Tall canopy reaches both sides
    # of the cut. Even after grading, interpolation across a diagonal 4 m
    # cell can pick up over a metre from the bank. Keep a full cell clear
    # outside the pavement and retain the centreline's longitudinal rise.
    cut = window(box(-435, -867, -278, -559), 12)
    sample = points(x[cut], z[cut])
    along = line_locate_point(path, sample)
    cross = distance(path, sample)
    t = np.arange(1880., 2230., 2.)
    spine = np.array([path.interpolate(s).coords[0] for s in t])
    road_y = nd.map_coordinates(level, ((spine[:, ::-1] + extent) / step).T, order=1)
    road_y = nd.gaussian_filter1d(road_y, 3.5)
    target = np.interp(along, t, road_y)
    # Broad level entry aprons inferred from the footprints and drive,
    # tapering before the carriageway and the wooded edge of the cut.
    apron = np.zeros_like(target)
    influence = np.zeros_like(target)
    for ref in (495530483, 495530485, 495530487, 495530489,
                495530490, 495530492, 495530494, 495530496, 495530529):
        house = buildings[ref]
        station = path.project(house.centroid)
        entry_y = np.interp(station, t, road_y) + .26
        w = ease((9. - distance(house, sample)) / 7.) * ease((cross-7.65)/3.4)
        apron = np.where(w > influence, entry_y, apron)
        influence = np.maximum(w, influence)
    strength = ease((21. - cross) / 12.6) * ease((along-1907.)/30.) * ease((2196.-along)/33.)
    level[cut] += (target-level[cut]) * strength
    level[cut] += (apron-level[cut]) * influence

    # The lawn between Priozerskoye 4 and 6 is hidden by pine crowns.
    # An inflated ridge in the DSM runs right across the near service drive.
    # Fit the cross streets from clear lane samples on either side. Preserve
    # the roughly metre-high bank at the 186301 camera and the flatter
    # reverse view along 6 in 186274 (DomoPhoto, July 2020).
    courts = window(box(49, -16, 248, 208), 24)
    sites = points(x[courts], z[courts])
    plane = level[courts]
    for line, elevations, width in [
        ([(122,171),(128.6,147.2),(150.2,106.1)], [28.9,28.17,25.71], 17.),
        ([(133.1,57.4),(136.8,66.1),(150.2,106.1)], [24.84,25.25,25.71], 16.),
        ([(203,2.2),(180.9,61.8),(174.8,76.2),(155,86.5),(150.2,106.1),(171.4,110.7),(204.4,126.8)],
         [24.5,24.97,25.09,25.38,25.71,24.97,23.65], 16.),
        ([(76.4,43.4),(112.4,77.7),(150.2,106.1),(175.5,135.7),(184.7,146.8),(217.3,190.7)],
         [31.03,28.66,25.71,25.79,26.51,31.72], 19.)
    ]:
        drive = LineString(line)
        s = line_locate_point(drive, sites)
        along = np.r_[0.,np.linalg.norm(np.diff(line, axis=0),axis=1).cumsum()]
        grade = PchipInterpolator(along, elevations)(np.clip(s,0.,along[-1]))
        edge = ease((width+7.-distance(drive,sites))/width)
        plane += (grade-plane)*edge
    for ref, ground_y in [(37625546,24.17),(58881462,24.91)]:
        plane += (ground_y-plane)*ease((16.-distance(buildings[ref],sites))/11.)

    # A similar canopy lip runs along the three-door house by the rail path.
    # Taper the estimated plinth levels back into the surrounding streets.
    for ref, ground_y, reach in [(171779352,22.71,7.8),(58881419,34.55,9.8),
                                  (58901616,39.06,9.),(183583310,20.13,7.1)]:
        shell = buildings[ref]
        region = window(shell,reach+3)
        gap = distance(shell,points(x[region],z[region]))
        level[region] += (ground_y-level[region])*ease((reach+2.-gap)/reach)

    # From the lawn in 186276 the sill at 9 and the roof of the car
    # are both below the lens. Retain the shoulder of the upper drive
    # across the wire gate, tapering out above the road between 7 and 9.
    patch = window(box(-347.,-428.,-313.,-406.), 2)
    xx, zz = x[patch], z[patch]
    floor = level[patch]
    w = ease((1.-np.hypot((xx+334.)/13.,(zz+416.8)/10.))/.63)
    floor += (39.18 - .033*(zz+416.8) - floor)*w

    # Service climb at Priozerskoye 9. The open lane rises from about
    # 32 to 39 m. ArcticDEM picks up the eaves near the bend, and the
    # 4 m terrain grid intersects the bank below the north doorway.
    # Carry the building's apron to the fork and retain the steep ramp.
    patch = window(box(-305., -454., -250., -377.), 6)
    xx, zz = x[patch], z[patch]
    floor = level[patch]
    sites = points(xx, zz)
    lane = LineString([(-256.4,-425.), (-264.4,-428.9), (-281.7,-435.4),
                       (-286.4,-437.4), (-289.2,-439.2), (-288.9,-445.7)])
    run = line_locate_point(lane, sites)
    ramp = PchipInterpolator([0., 3., 9., 26., 32., 36., lane.length],
                             [32.64, 32.72, 33.56, 37.13, 38.35, 38.82, 39.02])(run)
    w = ease((10. - distance(lane,sites))/5.) * ease((run-1.5)/5.5)
    floor += (ramp - floor)*w

    # Compacted play area in the hollow below 9 (way 32956092). The
    # open strip between the trees is nearly level. Blend to the steeper
    # bank on the west and leave the highway and northern ditch alone.
    u = .895*(xx+274.) - .446*(zz+400.)
    v = .446*(xx+274.) + .895*(zz+400.)
    w = ease((16.-np.abs(u))/7.) * ease((23.-np.abs(v))/8.)
    w *= ease((distance(path,sites)-4.6)/4.3)
    pad = 32.86 - .009*u + .017*v
    floor += (pad-floor)*w

    # At the Okunovka fork the two ponds are separated by a causeway a
    # couple of output pixels across. The north pond contains bad stereo
    # returns, including trees up to 14 m above the road. Constrain the
    # water by the low point of the open lane rather than raising the lane.
    lane = next(LineString(line) for line, *_ in features["roads"]
                if [644.4, -86.3] in [list(q) for q in line])
    lane_points = np.array([lane.interpolate(t).coords[0] for t in np.arange(0, lane.length, 2)])
    # Median across a 2 m swath rejects isolated high returns. The short
    # longitudinal filter preserves the rise past the junction on the west.
    normal = np.gradient(lane_points, axis=0)[:, ::-1] * [1, -1]
    normal /= np.linalg.norm(normal, axis=1)[:, None]
    profiles = [nd.map_coordinates(raw, ((lane_points + k * normal + extent)[:, ::-1] / 2).T, order=1)
                for k in (-1, 0, 1)]
    heights = np.nanmedian(profiles, axis=0)
    finite = np.where(np.isfinite(heights))[0]
    heights = np.interp(np.arange(len(heights)), finite, heights[finite])
    heights = nd.gaussian_filter1d(nd.median_filter(heights, 5), 2.4)
    saddle = np.percentile(heights[(lane_points[:, 0] >= 540) & (lane_points[:, 0] <= 570)], 10)

    # Flatten each lake independently. Preserve steep banks away from the shore.
    for p in sorted(water, key=lambda p: p.area):
        if p.area < 50:
            continue
        region = window(p, 28)
        cut = mask([p])[region]
        if not cut.any():
            continue
        h = round(float(np.percentile(level[region][cut], 19)), 2)
        # Freeboard is approximate. Distinguish the two small ponds by
        # interior points so that unrelated water polygons are unaffected.
        if p.contains(points(510, -150)):
            h = round(min(h, float(saddle) - .95), 2)
        elif p.contains(points(560, -92)):
            h = round(min(h, float(saddle) - 1.1), 2)
        d = nd.distance_transform_edt(~cut)
        patch = level[region]
        # Only lift the immediate bank. A bounding box around an irregular
        # lake can include dry quarry benches tens of metres below its surface.
        # A minimum applied throughout that box would turn them into a mesa.
        bank = h - .28 + np.maximum(.55, patch - h + .28) * np.minimum(1., d / 2.15)
        patch += (bank - patch) * np.clip((5. - d) / 3., 0., 1.)

        def ring(line):
            return [[round(x, 1), round(z, 1)] for x, z in line.coords[:-1]]

        features["lakes"].append([h, ring(p.exterior), [ring(i) for i in p.interiors]])

    region = window(box(422, -124, 696, -46), 14)
    px, pz = x[region], z[region]
    sample = points(px, pz)
    dist = distance(lane, sample)
    position = line_locate_point(lane, sample)
    profile = np.interp(position, np.arange(len(heights)) * 2, heights)
    weight = np.clip((11 - dist) / 7, 0, 1)
    # Fit the narrow strip first. Leave water pixels inside either pond
    # untouched. Elsewhere let the shoulder grade into the original DEM.
    weight *= np.clip(np.minimum(px - 422, 696 - px) / 22, 0, 1)
    weight[mask(water)[region]] = 0
    level[region] += (profile - level[region]) * weight

    # The industrial sidings have separate beds in the views along the
    # tracks. The filtered DEM collapses these into one ridge. Use the
    # open upper ballast bed as the datum, the estimated step between
    # beds is inferred from sleeper and rail scale, not a surveyed height.
    lines = {ref: LineString(path) for path, _, _, ref in features["rails"]
             if ref in (129707329, 149430572)}
    region = window(box(267, -180, 312, -50), 3)
    px, pz = x[region], z[region]
    sample = points(px, pz)
    west = distance(lines[129707329], sample)
    east = distance(lines[149430572], sample)
    weight = np.clip((62 - abs(pz + 115)) / 33, 0, 1)
    weight *= np.clip((10 - np.minimum(west, east)) / 6, 0, 1)
    weight *= np.clip((distance(trunk, sample) - 5) / 6, 0, 1)
    # Blend across the bank between the two benches. Keep the east end
    # of the footbridge below the nearer track.
    upper = 14.23 + .006 * (pz + 115)
    bed = upper - 1.35 * np.clip(.5 + (east - west) / 5, 0, 1)
    # Looking across from the lower track, the other rail cuts the
    # skyline at about eye height. Keep the foot of the slope at the
    # lower datum until the last few metres. The 4 m cells cannot hold
    # both sleepers and a narrow bank. railFootpath.js adds that section
    # at sleeper spacing, shared with the walker's contact surface.
    ramp = np.clip((44 - abs(pz + 114)) / 18, 0, 1)
    lower = np.clip((east - 1.) / 1.56, 0, 1) * np.clip((east - west + 6.) / 2, 0, 1)
    bed -= ramp * np.maximum(0, bed - (upper - 1.35)) * lower
    bed -= .135 * np.maximum(0, np.minimum(west - 2, 4)) * (east > west) * (px < 286)
    level[region] += (bed - level[region]) * weight
    siding_crest(level, features)
    # The water mask in the source DEM fixes the lake mid-channel at
    # 43.49 m, but the unmasked sandy shore measures about 41 m. A hard
    # lake minimum flattens the entire beach. Use the local cross-shore
    # *slope*, rebasing the strip to the level of this lake.
    lake_h, ring, _ = next(lake for lake in features["lakes"]
                          if Polygon(lake[1]).contains(points(-820, -1499)))
    lake = Polygon(ring)
    region = window(box(-870, -1590, -748, -1490), 12)
    px, pz = x[region], z[region]
    sample = points(px, pz)
    inland = distance(lake.exterior, sample) * np.where(
        distance(lake, sample) > 0, 1, -1)
    section = np.arange(-836, -809, 2)
    def transect(z):
        return nd.map_coordinates(raw, [np.full(len(section), (z + extent) / 2),
                                        (section + extent) / 2], order=1)
    slope = np.clip(np.median(transect(-1556) - transect(-1520)) / 36, .025, .057)
    sand = lake_h + np.clip(inland * slope, -.27, 2.18)
    sand += np.maximum(0, -1552 - pz) * .075
    road = LineString(next(line for line, width, *_ in features["roads"]
                           if width > 6 and any(tuple(q) == (-800.6, -1568.3) for q in line)))
    w = np.clip((distance(road, sample) - 4) / 10, 0, 1)
    w *= np.clip(np.minimum(px + 866, -756 - px) / 22, 0, 1)
    w *= np.clip((inland + 10) / 7, 0, 1) * np.clip((pz + 1588) / 22, 0, 1)
    level[region] += (sand - level[region]) * w
    # The narrow paved strip beside No. 4 descends continuously in the
    # photograph. Blend across the shoulder to avoid a short ramp where
    # the lawn meets the level pad below the building.
    link = LineString([(159.4, 108.4), (165.6, 108.6), (171.4, 110.7),
                       (176.5, 111.9), (181.8, 112.8), (185.5, 114.9)])
    region = window(link, 14)
    sites = points(x[region], z[region])
    d = line_locate_point(link, sites)
    profile = PchipInterpolator([0., 5., 12., 20., link.length],
                                [25.71, 25.49, 24.98, 24.46, 24.19])(d)
    w = ease((11. - distance(link, sites)) / 7.)
    level[region] += w * (profile - level[region])
    from eastern_grades import eastern_grades
    eastern_grades(level, x, z, buildings, window)
    from zelyonaya import creek_grade
    creek_grade(level, x, z, window)
    from kni import grade_bend, grade_house23
    grade_bend(level, x, z, window, buildings)
    from central import central_grade
    central_grade(level, x, z, features, buildings, window)
    # The hall at Yubileynaya 8B has two separate flights. The upper
    # landing carries the service drive, with the square below it. Infer
    # the levels from the threshold, riser count and the mapped stairs.
    # Leave 10 cm for paving. Blend into the two existing side drives.
    front = window(box(1076, -146, 1112, -115), 16)
    angle = np.arctan2(-8.52, -23.04)
    px, pz = x[front] - 1102.54, z[front] + 121.26
    u = px * np.cos(angle) + pz * np.sin(angle)
    w = pz * np.cos(angle) - px * np.sin(angle)
    edge = np.maximum.reduce([-u - 5, u - 21, -w - 1, w - 17])
    surface = 20.95 - .78 * np.clip((w - 5.5) / 6.6, 0, 1)
    surface -= .045 * np.maximum(0, w - 13)
    level[front] += (surface - level[front]) * ease(1 - edge / 11)

    from road_grade import fit_roads
    fit_roads(level, features, mask, step)
    garden_terrace(level)
    grade_house23(level, x, z, window)
    return level

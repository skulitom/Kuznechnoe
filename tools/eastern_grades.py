"""Local ground constraints from open road samples and relative photo heights.

The DEMs are surface models. Neither a dark stereo shadow in the rear yard
nor the roof return opposite it determines the height of the street. Use
a thin-plate fit to interpolate across these gaps and preserve the adjacent
hills. Values are estimates in metres, not surveyed control points.
"""
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import spsolve
from shapely import distance, points, line_locate_point
from shapely.geometry import LineString, Point, box


def eastern_grades(level, x, z, buildings, window):
    def patch(bounds, homes, drives, controls, exclude=()):
        section = window(box(*bounds), 26)
        xx, zz = x[section], z[section]
        old = level[section]
        q = points(xx, zz)
        support = np.zeros_like(old)
        rhs = np.zeros_like(old)
        influence = np.zeros_like(old)

        def add(shape, height, radius, weight=1.0, reach=22.0):
            dist = distance(shape, q)
            w = np.clip(1 - (dist - radius) / 5.0, 0.0, 1.0) ** 2 * weight
            support[:] += w
            rhs[:] += w * height
            influence[:] = np.maximum(influence, np.clip(1 - (dist - radius) / reach, 0.0, 1.0))

        for i, y in homes:
            shell = buildings[i]
            if i == 17857373:
                # The long block at Novostroek 4 and its lower east wing
                # are one OSM ring. The uphill staircases open onto a
                # different terrace from the two eastern doors.
                shell = shell.intersection(box(1200, 6, 1246, 105))
            add(shell, y, 2.8, 8.0)
        for path in drives:
            xy = np.asarray(path)
            line = LineString(xy[:, :2])
            t = np.r_[0.0, np.linalg.norm(np.diff(xy[:, :2], axis=0), axis=1).cumsum()]
            add(line, np.interp(line_locate_point(line, q), t, xy[:, 2]), 3.0, 1.8)
        for a, b, h in controls:
            add(Point(a, b), h, 3.0, 7.0)
        # No low confidence DEM prior inside a confirmed stereo hole.
        prior = 0.033 + 3.3 * (1.0 - influence) ** 3
        for area in exclude:
            prior[distance(area, q) < 0.1] = 0.0
        # Keep the patch boundary attached, including when a driveway is
        # close to the end of the section.
        edge = np.minimum.reduce([xx - xx.min(), xx.max() - xx, zz - zz.min(), zz.max() - zz])
        prior[edge <= 4] = 1e4
        ny, nx = old.shape

        def derivative(n):
            return sparse.diags([1.0, -2.0, 1.0], [0, 1, 2], shape=(n - 2, n))

        def slope(n):
            return sparse.diags([1.0, -1.0], [0, 1], shape=(n - 1, n))

        bend = sparse.vstack(
            [
                sparse.kron(sparse.eye(ny), derivative(nx)),
                sparse.kron(derivative(ny), sparse.eye(nx)),
                np.sqrt(2.0) * sparse.kron(slope(ny), slope(nx)),
            ],
            format="csr",
        )
        # First differences with a weak tension term avoid overshoot in
        # narrow gaps between adjoining yards.
        tension = sparse.vstack(
            [sparse.kron(sparse.eye(ny), slope(nx)), sparse.kron(slope(ny), sparse.eye(nx))], format="csr"
        )
        system = (
            sparse.diags((prior + support).ravel()) + 3.7 * (bend.T @ bend) + 0.36 * (tension.T @ tension)
        )
        fit = spsolve(system.tocsc(), (rhs + old * prior).ravel()).reshape(old.shape)
        t = np.minimum(np.clip(edge / 15, 0, 1), np.clip(2.6 * influence, 0.0, 1.0))
        old += (fit - old) * t * t * (3.0 - 2.0 * t)

    # 186303, 186304, 186305, 186306/7 and 186308 look into the same
    # group of yards. Opposing views of 7 constrain both ends of the cut.
    # The open bend on Gagarina falls to ~20 m. Preserve that low point.
    patch(
        (842, -164, 1291, 135),
        [
            (40810477, 27.69),
            (166152623, 26.03),
            (60382270, 24.58),
            (77045657, 24.33),
            (40810480, 21.82),
            (175525466, 21.32),
            (69713250, 20.9),
            # The lane and both ends of No. 4 sit below the rock shelf.
            # A canopy return in the rear yard used to bury the first
            # storey. The plinth shows the same exposure at either end.
            (75039773, 21.58),
            (166152622, 28.35),
            (132125886, 28.56),
            (17857373, 26.73),
        ],
        [
            [
                (846, -42, 26.45),
                (878, -27, 27.72),
                (898, -14, 26.62),
                (916, -31, 26.12),
                (943.3, -20.1, 25.46),
                (960.9, -13.3, 25.07),
                (995.7, 0.2, 24.39),
                (1033.2, 19.5, 23.27),
            ],
            [
                (933.6, -128.6, 22.35),
                (966.7, -115.8, 22.05),
                (990.1, -106.8, 21.78),
                (1011.2, -98.6, 21.57),
                (1039.4, -87.7, 21.07),
                (1067.3, -78.5, 20.32),
            ],
            [
                (1011.2, -98.6, 21.57),
                (1031.6, -151.6, 21.75),
                (1046.3, -154.2, 21.66),
                (1070.3, -145.0, 20.96),
            ],
            [
                (1033.2, 19.5, 23.27),
                (1046, 30.1, 24.24),
                (1056, 38.35, 24.73),
                (1064, 44.97, 25.15),
                (1076, 54.85, 27.42),
                (1087.5, 64.4, 28.81),
                (1135, 79, 28.94),
                (1186.8, 95.0, 27.61),
                (1220, 102.1, 26.84),
                (1253.8, 102.6, 23.55),
            ],
            [
                (1067.3, -78.5, 20.32),
                (1103.7, -62.6, 20.88),
                (1146, -46.7, 20.83),
                (1173.7, -34.3, 20.36),
                (1202, -25, 19.75),
                (1222.8, -16.9, 19.53),
            ],
            # The service apron runs almost flush with the hall door.
            # A roof return used to raise the edge of the apron above
            # the window sills. Continue the fall to the rear birches.
            [(1076, -120.4, 21.45), (1072.6, -111, 21.51),
             (1069.5, -102.6, 21.49), (1065.8, -93, 21.26)],
            [(1065.8, -93, 21.26), (1076, -89.2, 21.03), (1089, -84.4, 20.94)],
            # Slabs along the top of the play area, between the two
            # housing blocks. Bridge a short stereo trough, keeping the
            # bank down to No. 6 and the dip on the trail west of 5A.
            [(1011.4, -60.6, 23.63), (998, -65.6, 23.75),
             (985, -70.5, 24.09), (965, -78, 24.29)],
            [(985.7, -64.8, 24.17), (999.6, -59.6, 23.82)],
            [(986.1, -64, 24.17), (978, -43.3, 24.53)],
            # The two drives split at the foot of Gagarina 2. At the
            # fork the stereo surface includes trees and the roof. Use
            # the open southern verge for the low parking lane, then
            # retain a distinct uphill access to the two staircases.
            [(1033.2, 19.5, 23.27), (1040, 22, 23.89), (1050, 26, 24.98),
             (1059.5, 29.6, 26.05), (1064.3, 31.5, 26.58), (1077.9, 35.4, 27.89),
             (1091, 35.8, 28.62), (1103.5, 32.9, 29.33), (1125, 41.3, 29.37), (1154.6, 52.7, 28.53)],
            [(1059.5, 29.6, 26.05), (1063.6, 19, 27.36), (1067.9, 8, 28.75), (1070.9, 0, 29.43)],
            # Narrow maintenance strip on the uphill side of No. 4.
            [(1121.1, -26.1, 21.8), (1168.4, -7.7, 21.73), (1215.2, 10.4, 21.58)],
            [(1222.8, -16.9, 19.8), (1239.3, -24.5, 19.22), (1288.3, -24.0, 17.89)],
            [(1232.1, -21.2, 19.85), (1284.5, -0.8, 19.23), (1294.1, 3, 19.53)],
            [(1265.2, 33.2, 23.82), (1273.1, 13.0, 22.9), (1277.7, 1, 22.15)],
            [(1229.5, -14.3, 19.95), (1223.1, 2.8, 20.78), (1220.7, 9.4, 21.14), (1207.8, 42.4, 27.14)],
            [(1196.1, 84.8, 27.14), (1195.2, 87.2, 27.74)],
            [(1177, 100, 27.8), (1193.4, 95.4, 27.33), (1215, 42, 26.76), (1230.1, 7, 25.92)],
            [(906, 30, 27.84), (938, 30, 27.15), (965, 32, 26.72), (993, 39, 25.36)],
        ],
        [
            (1045.8, 24.33, 24.46), (1053.4, 27.26, 25.48),
            (1059.5, 29.6, 26.39), (1064, 31.45, 26.69),
            (1056, 38.3, 24.78), (1065, 45.8, 25.27),
            (860.56, -22.67, 27.85),
            (887.96, -6.28, 26.24),
            (977.52, 3.07, 24.49),
            (969.43, -8.92, 24.98),
            (1044.14, -93.72, 21.59),
            (1050.75, -77.64, 21.72),
            (989.26, -109.41, 21.65),
            (1162.95, -48.49, 20.91),
            (1235.75, 19.4, 27.81),  # opposite the end balconies, 186263
            # Exposed shoulder above Gagarina and the shallow saddle.
            # The separate rock surface adds local relief above this.
            (1088, -24, 27.24),
            (1094, -24, 27.19),
            (1091, -17, 27.52),
            (1099, -15, 27.63),
            (1104, -22, 26.68),
            (1078, -33, 25.63),
            (1070, -40, 24.18),
            (1088, -51, 21.83),
            # The spur north of the bins climbs to the parking shoulder,
            # then drops towards the track behind the brick block. The
            # difference is fitted to the wheel and end-wall sight lines.
            (1180.83, 102.72, 28.04),
            (1183.73, 104.7, 28.42),
            (1191.3, 104.42, 27.59),
            (1188.92, 108.57, 28.04),
        ],
        # Here ArcticDEM drops below 10 m but GLO-30 is 29 m. The blank
        # strip lies directly behind No. 3 and has no mapped watercourse.
        [box(918, -4, 986, 48)],
    )
    # Station approach. The track and the station plaza are well outside
    # this fit. Preserve the downward slope to the southeast on the lane.
    patch(
        (872, 1005, 993, 1178),
        [(138475038, 16.23), (138475042, 16.32), (138475045, 17.04), (138475048, 16.30)],
        [
            [
                (945.9, 1085.8, 16.86),
                (937, 1104, 16.84),
                (928.3, 1124.9, 16.15),
                (942, 1124, 16.25),
                (953, 1128, 16.34),
                (974, 1139, 15.26),
            ]
        ],
        [
            (916.64, 1048.13, 16.75),
            (927.02, 1127.32, 16.13),
            (959.78, 1078.37, 17.31),
            (948.18, 1117.42, 16.52),
        ],
    )

    # Yubileynaya 1–12. The 2 m surface has a false crest over the
    # trees on the upper road, and roof returns over both drives. Use
    # the open strips at either end of the crest and the unobstructed
    # central 34 m of the lower parking lane. The entrance side of 12
    # is above 11, with a bank behind the playground (186270/186271).
    patch(
        (1136, -268, 1396, -63),
        [
            (39472081, 16.96), (39472085, 16.47), (39472082, 19.69),
            (23984016, 16.22), (23984021, 17.03), (23984018, 16.54),
            (1302596858, 15.38),
        ],
        [
            [(1324, -267, 20.87), (1332, -254, 21.01), (1340, -243, 21.45),
             (1350, -231, 21.72), (1363, -217, 21.68), (1371, -210, 21.42),
             (1380, -201, 20.50), (1389.8, -192.8, 19.52)],
            [(1283.7, -242.6, 19.16), (1290.5, -237.3, 19.27),
             (1319.1, -227.2, 19.73), (1342, -215.4, 20.02),
             (1361, -205.6, 19.88), (1389.8, -192.8, 19.52)],
            [(1310, -202.2, 16.85), (1306.8, -193, 16.36),
             (1299.5, -173, 16.15), (1292.3, -152, 16.21)],
            [(1355, -127, 16.38), (1332, -136.2, 16.19), (1292.3, -152, 16.21),
             (1280.9, -147.2, 16.13), (1273.4, -135.1, 15.55), (1265, -114.1, 14.38)],
            [(1310.2, -144.9, 16.19), (1322.9, -178.2, 16.36), (1310, -202.2, 16.85)],
            [(1332, -136.2, 16.19), (1343.3, -165, 16.38), (1327.4, -181.7, 16.4)],
            [(1147.3, -157.5, 17.38), (1143.9, -148.6, 17.64), (1169, -139, 16.98),
             (1187, -132, 16.48), (1194.5, -129, 16.13), (1211.1, -122.6, 15.82),
             (1227, -117, 15.48), (1252.9, -106.4, 15.17)],
            [(1190.3, -69.8, 16.85), (1211.1, -122.6, 15.82), (1212.8, -133.4, 15.68)],
            [(1187.2, -74.3, 16.85), (1206.8, -124.2, 15.84), (1212.8, -133.4, 15.68)],
            [(1163.6, -151.5, 17.19), (1188, -142.5, 16.38),
             (1212.8, -133.4, 15.68), (1247, -120.7, 14.82),
             (1265, -114.1, 14.38), (1294, -103, 14.21)],
        ],
        [(1313, -215, 19.29), (1308.6, -204.9, 17.18), (1334, -174, 16.31),
         (1312, -177, 16.12), (1347, -159, 16.38), (1251, -148, 16.52),
         (1257, -144, 16.34), (1264, -140, 15.34), (1244, -130, 15.25),
         (1359, -225, 21.64), (1346, -239, 21.32), (1373, -210, 21.46),
         (1367, -213, 21.59), (1310, -198, 16.46), (1305, -196, 16.34),
         (1222, -121, 15.54), (1214, -131, 15.63), (1193, -132, 16.12)],
    )

    # The short paved connection to the kiosk spans just one grid cell.
    # Resolve the two landings along the direction of the mapped stair.
    stair = LineString([(1258.7, -142.6), (1262.3, -141.2)])
    part = window(stair, 11)
    u, v = x[part] - 1258.7, z[part] + 142.6
    ramp = 16.37 - np.clip((u * 3.6 + v * 1.4) / stair.length, -.2, 4.2) * .214
    mix = np.clip((8 - distance(stair, points(x[part], z[part]))) / 5, 0., 1.)
    level[part] += (ramp - level[part]) * mix * mix * (3 - 2 * mix)

    # Molodyozhnaya. A 2 m difference between opposite sides of the
    # school street is real. The back lane falls towards the gardens.
    # Low plinths and camera heights in DomoPhoto 186310–15 constrain
    # the relative heights of the six nearby yards and the junction.
    patch(
        (928, -354, 1060, -154),
        [(183583311, 22.24), (183583319, 20.61), (175525469, 20.75), (175525465, 21.59),
         (146972225, 22.25), (146972226, 22.55), (137880257, 22.14)],
        [
            [(964.7, -176.7, 22.28), (981.3, -219.4, 21.87), (998.3, -265.4, 21.96),
             (1014.3, -307.2, 22.08), (1029.1, -348.2, 22.55)],
            [(943, -235.4, 23.7), (957, -230.3, 22.65), (969.2, -225.8, 21.94), (981.3, -219.4, 21.87), (1001.7, -211.3, 21.17)],
            [(969.2, -225.8, 21.94), (983.8, -265.1, 22.19)],
            [(964.7, -176.7, 22.28), (958.8, -178.9, 22.3), (956.7, -188.8, 22.38),
             (960.9, -204.5, 22.37), (966.6, -210.8, 22.21), (981.3, -219.4, 21.87)],
            [(1001.7, -211.3, 21.17), (1009, -231, 21.15), (1019, -257.8, 20.55),
             (1034.6, -299.6, 20.39), (1049.8, -340.4, 21.71)],
        ],
        [(998.3, -265.4, 21.96), (1014.3, -307.2, 22.11), (1022.2, -327.8, 22.19),
         (1041.66, -291.8, 20.33), (1029.39, -255.23, 20.3), (951.66, -163.71, 22.58)],
    )
    # Keep the restored Pionerskaya house on the upper side of the
    # junction, with the same level footing as the rest of that row.
    for house, elevation in [(183583311, 22.24), (183583313, 20.46)]:
        part = window(buildings[house], 10)
        dist = distance(buildings[house], points(x[part], z[part]))
        level[part] += np.clip((6 - dist) / 3.5, 0, 1) * (elevation - level[part])

    # The bathhouse roof on the upper terrace contaminates the grade
    # at its back corners. Follow the approach strip on the east side
    # and let the bank climb behind the building.
    bath = buildings[146972238]
    part = window(bath, 15)
    dist = distance(bath, points(x[part], z[part]))
    dx, dz = x[part] - 917.25, z[part] + 244.25
    along = .355 * dx - .935 * dz
    behind = -.935 * dx - .355 * dz
    pad = 26.69 + np.clip((behind + 2) / 9, 0., 1.) * (
        .019 * along + .032 * np.maximum(0., behind - 3)
    )
    reach = np.clip((13 - dist) / 9, 0., 1.)
    level[part] += reach * reach * (3 - 2 * reach) * (pad - level[part])

    # Bathhouse approach. Open strips of ArcticDEM show a climb from
    # 21.6 m at the junction towards a 26 m upper path. In the August
    # 2013 view the two lower flights have almost the same rise as the
    # upper one. Leave space under the horizontal treads and terrace.
    landing = LineString([(943, -235.4), (930.4, -240.3)])
    part = window(landing, 21)
    dx, dz = x[part] - 943., z[part] + 235.4
    u = -0.934 * dx - 0.357 * dz
    v = 0.357 * dx - 0.934 * dz
    rise = np.interp(u, [-26, -20, -16, -7, -2, 1, 4.5, 7.5, 12.1, 16, 22],
                      [22.03, 22.24, 22.56, 23.41, 23.64, 23.67, 24.73, 24.82, 26.29, 26.46, 26.63])
    reach = np.clip((17 - abs(v)) / 8, 0, 1) * np.clip((u + 23) / 7, 0, 1) * np.clip((23-u) / 6, 0, 1)
    level[part] += reach * reach * (3 - 2 * reach) * (rise + .004 * v - level[part])

    # The upper apron and side exits meet the cross path. A smooth
    # bank continues underneath the masonry and behind the wings.
    part = window(bath, 23)
    dx, dz = x[part] - 943., z[part] + 235.4
    u = -0.934 * dx - 0.357 * dz
    v = 0.357 * dx - 0.934 * dz
    reach = np.clip((20 - abs(v)) / 5, 0, 1) * np.clip((u - 11) / 4, 0, 1) * np.clip((35-u) / 5, 0, 1)
    level[part] += reach * reach * (3 - 2 * reach) * (26.69 - level[part])

    # Open ground at the SW end of the Ladozhskaya dormitory, 186309.
    patch((1160, -475, 1242, -371), [(39472086, 24.96)], [],
          [(1173.12, -387.38, 24.8), (1187, -399, 24.89)])

    # Match the plane along each numbered run. A 4 m cell can contain an
    # entire short flight, so extend the plane just beyond the last tread.
    # Existing drives and threshold heights are fitted in the following pass.
    for a, b, count, low in [
        ((1308.6, -204.9), (1311.6, -212.8), 11, 17.18),
        ((1220.7, 9.4), (1207.8, 42.4), 40, 21.14),
        ((1181.4, -54.0), (1177.0, -42.7), 8, 19.48),
        ((1196.1, 84.8), (1195.2, 87.2), 4, 27.09),
    ]:
        line = LineString([a, b])
        part = window(line, 15)
        dx, dz = np.subtract(b, a) / line.length
        along = (x[part] - a[0]) * dx + (z[part] - a[1]) * dz
        plane = low + np.clip(along, -3.0, line.length + 3.0) * count * 0.15 / line.length
        gap = distance(line, points(x[part], z[part]))
        # At No. 12 the stair lies between two pads only 9 m apart.
        reach = 5.8 if count == 11 else 10.0
        t = np.clip((reach - gap) / (reach - 1.55), 0.0, 1.0)
        level[part] += t * t * (3.0 - 2.0 * t) * (plane - level[part])

    # The turning head is within one cell of the bottom landing. Let
    # the first part of the drive climb gently into that landing before
    # the bank starts. Otherwise the slope of the bank tips the last
    # triangle of the drive up by the width of a tread.
    head = LineString([(1310, -202.2), (1305.7, -190)])
    part = window(head, 8)
    q = points(x[part], z[part])
    along = (x[part] - 1310) * -.3325 + (z[part] + 202.2) * .943
    surface = 16.99 - .055 * np.clip(along, -2.5, 11.7)
    reach = np.clip((5.5 - distance(q, head)) / 2.65, 0., 1.)
    reach *= np.clip((z[part] + 208) / 4, 0., 1.)
    level[part] += reach * reach * (3 - 2 * reach) * (surface - level[part])

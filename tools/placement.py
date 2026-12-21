"""Local corrections to the pinned town extract. All coordinates are east/south in metres.

The five extra roofs are oriented envelopes from Microsoft Global ML Building
Footprints (same tile and terms as allotments.py), rounded after registration
to the local map (+1.1, -5.2 m). Negative IDs are local, never OSM way IDs.
The small service lanes are estimates. Keep the public roads' shared nodes.
"""


# Move the side lanes and footpaths at the same time as the main line.
JUNCTIONS = {
    # Behind Pionerskaya 6 and 8, then the link beside No. 1.
    (1067.7, -336.4): [1067.7, -333.7],
    (1088.6, -328.6): [1088.6, -325.9],
    (1102.2, -324.7): [1102.2, -321.7],
    (1154.1, -305): [1154.1, -302.6],
    (1162.8, -384.1): [1163.5, -386.2],
    (1178.6, -381.9): [1178.8, -382.5],
    # Privokzalnaya, across the station forecourt.
    (784.8, 971.3): [785.5, 970.8],
    (801.2, 994.2): [802.5, 993.3],
    (818.9, 1019): [820.2, 1018.1],
    (832.7, 1038.2): [833.3, 1037.8],
    # Round the gable at No. 9 without moving the junction to the south.
    (-289.9, -447.1): [-289.2, -447.7],
    (-288.9, -445.7): [-287.2, -445.0],
    (-288.6, -442.9): [-288.2, -442.5],
    # Narrow service roads in the western yards.
    (-393.8, -272.0): [-393.1, -273.4],
    (-895.8, -117.8): [-895.8, -116.4],
    (-156.7, -207.7): [-155.6, -207.4],
    (-155.4, -215.3): [-154.1, -215.3],
    # The north-west corner of the kindergarten.
    (1082.8, -229.6): [1082.7, -230.5],
    (1059.4, -238.0): [1059.3, -239.4],
    (1056.3, -236.6): [1055.0, -237.6],
}

ROOFS = {
    -101: [[1557.2, -127.9], [1554.4, -96.3], [1563.8, -95.4], [1566.6, -127.1]],
    -102: [[1497.9, -136.7], [1511.2, -152.3], [1504.4, -158.1], [1491.0, -142.5]],
    -103: [[1594.0, -146.0], [1612.7, -139.2], [1617.0, -151.1], [1598.3, -157.8]],
    -104: [[1587.2, -156.8], [1581.7, -147.9], [1587.2, -144.5], [1592.7, -153.5]],
    -105: [[1635.3, -122.3], [1677.9, -140.4], [1674.9, -147.5], [1632.3, -129.4]],
}

LANES = [
    (4.1, [
        [1542.7, -86.3], [1546.4, -96.8], [1548.7, -112.6], [1549.4, -126.7],
        [1551.2, -136.1], [1566.6, -161.5], [1587.6, -196], [1605.2, -224.9],
        [1609.6, -232.4], [1611.5, -238.2], [1614.1, -245.8],
    ]),
    (3.35, [
        [1549.4, -126.7], [1552.9, -130.8], [1558.4, -131.5], [1566.9, -131.6],
        [1576.8, -137.5], [1585, -141.9], [1592.4, -142.2], [1614.9, -133.5],
        [1621.1, -132.1], [1634.7, -135.1], [1660.5, -146.7], [1681.3, -155.9],
    ]),
    (3.25, [
        [1490, -107.9], [1491.1, -114.1], [1495, -127.2], [1499.4, -133.7],
        [1507.3, -139.7], [1513, -147.1], [1520.3, -186.4],
    ]),
    (3.6, [
        [1667.2, -178.2], [1658, -170.7], [1627.8, -154.7], [1619.7, -153.5],
    ]),
    (3.8, [
        [1650.4, -201.7], [1650.6, -194.6], [1647, -189.9], [1624.7, -176.4], [1616, -175.7],
    ]),
]


# The small red roof at the western works has its own local registration
# (+1.7, -1.5 m). Do not reuse the eastern offset on this side of town.
WORKSHOP = [[-629.1, -340.3], [-613.0, -357.8], [-617.7, -362.1], [-633.8, -344.6]]

# Intermediate points keep the two approaches joined to the same ends.
BENDS = {
    ((-630.8, -316.5), (-577.2, -396.3)): [
        [-619.4, -334.7], [-606.9, -352.3], [-593.7, -375.6], [-586.1, -385.9],
    ],
    ((1019.0, -257.8), (1034.6, -299.6)): [[1023.4, -266.6], [1029.6, -283.3]],
    ((1034.6, -299.6), (1049.8, -340.4)): [[1041.6, -314.2], [1045.8, -326.0]],
    ((1713.9, -103.4), (1668.8, -176.0)): [LANES[1][1][-1]],
    ((1668.8, -176.0), (1629.1, -231.3)): [LANES[3][1][0], LANES[4][1][0]],
    ((1629.1, -231.3), (1524.7, -331.9)): [LANES[0][1][-1]],
}


def align_town(features):
    buildings, roads = features["buildings"], features["roads"]
    if any(ref in ROOFS for ref, *_ in buildings):
        raise ValueError("Expected the original town extract before placement corrections")
    # In this cluster the long sides, spacing and orientation agree across
    # sources. Preserve their spacing as a group except for two detached
    # roofs at the north entrance and in the trees beside the cross lane.
    detached = {621990888: (2.5, -0.9), 621990896: (-4.1, -7.5)}
    for ref, ring, *_ in buildings:
        if 621990888 <= ref <= 621990901:
            dx, dz = detached.get(ref, (4.0, 0.6))
            ring[:] = [[round(x + dx, 1), round(z + dz, 1)] for x, z in ring]
    for ref, ring in ROOFS.items():
        buildings.append([ref, ring, "garages", 1, "brick", ""])

    buildings.append([-106, WORKSHOP, "industrial", 1, "", ""])

    for line, *_ in roads:
        path = []
        for a, b in zip(line, line[1:]):
            path.append(JUNCTIONS.get(tuple(a), a))
            path.extend(BENDS.get((tuple(a), tuple(b)), ()))
        path.append(JUNCTIONS.get(tuple(line[-1]), line[-1]))
        line[:] = path
    for width, line in LANES:
        roads.append([line, width, True, "", False, None])

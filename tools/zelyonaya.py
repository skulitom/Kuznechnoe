"""Southern approach and the gravel lane below the power yard (local metres)."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from shapely import distance, points
from shapely.geometry import LineString, box


def align_south(features):
    # Conservative cross-track shifts where opposite-direction GPS medians
    # agree on the bend. Let the correction decay beyond the through runs.
    shift = {
        (270.9, 390.1): [271.35, 390.16],
        (272.9, 373.6): [273.57, 373.66],
        (273.3, 360.9): [274.08, 360.9],
        (272.7, 345.9): [273.74, 345.85],
        (272.1, 331.2): [273.16, 331.12],
        (270.5, 317.6): [271.48, 317.49],
        (268.7, 301.6): [269.66, 301.45],
        (263.1, 274.5): [263.89, 274.31],
        (259.8, 262.7): [260.5, 262.49],
        (256.1, 251.1): [256.71, 250.88],
        (251.7, 241.1): [252.26, 240.82],
        (242.8, 226.2): [243.66, 225.67],
        (235.3, 214.9): [236.48, 214.07],
        (217.3, 190.7): [217.88, 190.27],
        (338.7, 12.6): [338.7, 11.32],
    }
    # Three August 2013 camera positions, interpolated between the mapped
    # junctions. Preserve the approach to the yard and its existing fork.
    lane = [[419.7, 133.1], [399.7, 81.1], [383.1, 40.7], [375.6, 25.7],
            [371.0, 15.1], [368.97, 9.36], [366.12, -1.82],
            [361.04, -20.1], [356.6, -40.3]]
    roads = features['roads']
    for road in roads:
        line = road[0]
        for i, p in enumerate(line):
            line[i] = shift.get(tuple(p), p)
        if tuple(line[-1]) == (366, -124.4) and tuple(line[0]) == (662.4, 787.2):
            start = line.index(lane[0])
            end = line.index(lane[-1])
            roads.append([lane + line[end+1:], 3.45, *road[2:]])
            road[0] = line[:start+1]
        if tuple(line[-1]) == (347.8, 8.2):
            line[-5:-1] = [[400.9, 23.9], [391.6, 20.6], [382.7, 17.9], lane[4],
                           lane[5], [364.5, 7.22], [359.2, 6.02], [352.7, 6.1]]
    for line in features['streams']:
        if tuple(line[-1]) == (345.4, 14.5):
            line[-2:] = [[344.35, -6.7], [344.0, 9.36], [344.52, 14.5]]


def creek_grade(level, x, z, window):
    # Along the floor of the valley, the 2 m surface picks up the crowns
    # bordering the stream. Fit the sustained grades, omitting the short
    # bumps between the three camera stations. Retain the steep east bank.
    region = window(box(331, -56, 406, 92), 8)
    u, v = x[region], z[region]
    surface = level[region]
    line = np.interp(v, [-56, -40, -20, -2, 9, 15, 26, 41, 81, 92],
                     [353, 356.6, 361, 366, 369, 371, 375.7, 383, 400, 404])
    profile = PchipInterpolator([-64, -40, -20, 0, 20, 41, 64, 81, 104],
                                [13.3, 12.4, 11.62, 11.02, 11.09, 10.83, 10, 10.48, 13.1])(v)
    def smooth(q):
        t = np.clip(q, 0., 1.)
        return t*t*(3-2*t)
    w = smooth((14 - abs(u-line))/10)*smooth((v+56)/16)*smooth((92-v)/19)
    surface += (profile - surface)*w
    # Both northbound views show the lower brace of the white support
    # below the horizon. The bare grassy apron here precedes the bank.
    meadow = smooth((20 - (u-line))/8) * smooth((u-line-3)/5)
    meadow *= smooth((v+48)/19) * smooth((10-v)/18)
    surface += (profile + np.maximum(0, u-line-4)*.053 - surface)*meadow
    # Narrow channel under the raised pedestrian span. Its exact depth
    # cannot be inferred from the DEM. Keep the two bridge seats dry.
    shore = distance(points(u, v), LineString([(344.35, -6.7), (344, 9.36), (344.52, 14.5)]))
    w = smooth((4.7-shore)/3.95) * smooth((v+8)/10) * smooth((18-v)/5)
    surface += (9.24-surface)*w


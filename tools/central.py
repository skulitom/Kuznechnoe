"""Tsentralnaya, in metres east and south of the town origin."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from shapely import distance, line_locate_point, points
from shapely.geometry import box, LineString


# Open drain on the southwest verge opposite the turquoise gable. Wet in
# the spring 2025 view. Stop short of both the junction and the footpath.
verge_ditch = [[14.8, -209.1], [17.2, -206.2], [21.4, -200.66], [24.6, -196.4], [27.87, -192.1]]


def align_central(features):
    if verge_ditch not in features["streams"]:
        features["streams"].append(verge_ditch)
        features["waterways"].append(["drain", False, True])

    # The residential street turns into the narrower transverse lane at
    # the forest path. Round the turn, preserving one common node for all
    # three ways. Sparse GPS traces don't justify moving the whole road.
    corner = [-192.8, -489.6]
    for road in features['roads']:
        path = road[0]
        if path[0] == [-190.9, -490.8]:
            path[0] = corner
            if path[1] == [-202.5, -489.9]:
                path[1:2] = [[-199.1, -488.9], [-220.2, -484.2]]
        if path[0] == [69.2, -144.5] and path[-1] == [-190.9, -490.8]:
            path[-1:] = [[-177.7, -474.1], [-181.1, -482.3], [-184.29, -486.8],
                         [-188.4, -489.25], corner]
            road[1] = 4.8


def smooth(t):
    q = np.clip(t, 0., 1.)
    return q*q*(3.-2.*q)


def central_grade(level, x, z, features, buildings, window):
    region = window(box(-241, -540, 9, -268), 20)
    plane = level[region]
    u, v = x[region], z[region]
    sites = points(u, v)
    roads = {tuple(path[0]): LineString(path) for path, w, *_ in features['roads'] if w >= 3}
    main = roads[69.2, -144.5]
    t = line_locate_point(main, sites)
    gap = distance(main, sites)
    # The raw 2 m strip jumps nearly 8 m onto the crowns above the last
    # two junctions. Follow openings on the west side of the street,
    # retaining the dip below the first fork and a rising wooded bank.
    grade = PchipInterpolator(
        [0, 176, 210, 238, 260, 265, 288, 310, 323, 337, 347, 366, 385, 405, 433, 445],
        [23.5, 22.68, 24.64, 26.46, 26.91, 27.12, 28.6, 29.85, 30.7, 30.49,
         30.83, 32.28, 33.1, 33.4, 33.8, 33.8])(t)
    woods = smooth((t-308)/62)*smooth((81-gap)/46)*smooth((v+550)/42)
    bank = grade + np.maximum(gap-5, 0)*.154
    woods *= smooth((u-.74*v-159)/12)
    plane -= woods*np.maximum(plane-bank, 0.)
    plane += (grade-plane)*smooth((15-gap)/10)*smooth((t-179)/38)
    for first, chain, heights in [
            ((-151.4, -437.1), [0, 8, 16, 24, 44, 70], [32.28, 31.7, 30.98, 30.8, 29.78, 29.8]),
            ((-175.7, -467.4), [0, 10, 24, 34, 56], [33.4, 33, 32.45, 32.2, 32.4]),
            ((-192.8, -489.6), [0, 7, 21, 33], [33.8, 33.74, 33.28, 33.1])]:
        spur = roads[first]
        s = line_locate_point(spur, sites)
        w = smooth((12-distance(spur, sites))/8)*smooth((chain[-1]-s)/16)
        plane += w*(PchipInterpolator(chain, heights)(s)-plane)
    total, weight = np.zeros_like(plane), np.zeros_like(plane)
    for key in (937, 938, 939, 941, 946, 949, 951, 956, 958, 961, 962, 963, 964, 966):
        d = distance(buildings[223392000+key], sites)
        w = smooth((9-d)/7)
        # A wall borders the steep lane on 939. On 963 the footpath
        # climbs along the east gable, between the two upper drives.
        target = {939: 29.12, 963: 34.68}.get(key, np.median(plane[d < 1.6]))
        total += w*target
        weight += w
    plane += (total/np.maximum(weight, 1.e-6)-plane)*np.minimum(weight, 1)*.89*smooth((gap-4)/4)

    # Bare banks seen from the rink and the hollow on the way uphill.
    # A single continuous grade across these footprints can strand the
    # downhill face of a house more than a storey above the grass.
    for ref in [136895476, 171779346, 171779350, 171779353]:
        house = buildings[ref]
        part = window(house, 16)
        gap = distance(house, points(x[part], z[part]))
        base = level[part]
        sill = np.median(base[gap < 1.6])
        base += .894*(sill-base)*smooth((11.-gap)/9.)

    # OSM 37404126, level apron under the boards. The centre samples
    # cluster around 22 m. The DEM rises onto trees behind one goal.
    region = window(box(37, -169, 164, -23), 12)
    plane = level[region]
    u, v = x[region], z[region]
    sites = points(u, v)
    nursery = distance(buildings[139743556], sites)
    plane += (23.54-plane)*smooth((12-nursery)/10)*.91
    # The mapped rubber exercise pad on the far side of the dirt
    # street sits on a shelf of the same bank. Keep the road passable.
    a = (u-71.675)*.517 + (v+57.125)*.856
    b = (v+57.125)*.517 - (u-71.675)*.856
    pad = np.hypot(np.maximum(abs(a)-10., 0), np.maximum(abs(b)-5.8, 0))
    plane += (22.97-plane)*smooth((11-pad)/7.)
    a = (u-104.8)*.5934 + (v+74)*.8049
    b = (v+74)*.5934 - (u-104.8)*.8049
    d = np.hypot(np.maximum(abs(a)-17.35, 0), np.maximum(abs(b)-8.35, 0))-6
    plane += (22.06-plane)*smooth((14-d)/9)


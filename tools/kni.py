"""Priozerskoye west bend, Kuznechnoye–KNI stop and the two waiting areas."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from shapely import distance, line_locate_point, points
from shapely.geometry import LineString, box

# Two batches of OSM through tracks spanning the bend (22 and 21 passes).
# Average the two directional medians in an 18 m window. Near the turning
# loop their midpoints lie 0.7–1.6 m SW of the way, tapering at either end.
# Use partial corrections and keep the stop position and side-road ties.
WEST = {
    (31.1, -21.3): [30.90, -21.17],
    (11.3, -50.9): [10.83, -50.60],
    (-9.9, -83.9): [-10.36, -83.60],
    (-27.1, -109.8): [-27.86, -109.17],
    (-35.3, -117.8): [-36.02, -117.10],
    (-55.4, -138.7): [-56.02, -138.11],
    (-64.9, -148.9): [-65.37, -148.45],
    (-81.6, -166.0): [-81.94, -165.68],
    (-102.7, -189.7): [-102.93, -189.49],
}


def align_bend(features):
    for line in [features['route'], *(road[0] for road in features['roads'])]:
        for i, p in enumerate(line):
            line[i] = WEST.get(tuple(p), p)
    # The sharp change between the last two chords is a bend with the
    # side drive on the inside. Carry the three shared vertices through it.
    main = next(line for line, w, *_ in features['roads']
                if w > 7 and line[-1] == WEST[-35.3, -117.8])
    main[-2:-1] = [[-21.67, -100.71], [-25.22, -105.90], main[-2], [-31.65, -112.98]]
    # A bus enters from the uphill side, passes the stop then leaves on
    # the other arm of the loop. The little island is separate from the
    # paved passenger area. Round the turns without relocating the stop.
    for line, *rest in features['roads']:
        if tuple(line[-1]) == (-52.2, -122.4) and line[0] == WEST[-55.4, -138.7]:
            line[1:-1] = [[-56.39,-135.03],[-56.5,-131.5],[-55.86,-128.01],
                          [-54.3,-124.7]]
        if tuple(line[0]) == (-52.2, -122.4) and line[-1] == WEST[-35.3, -117.8]:
            line[1:-1] = [[-49.3,-119.4],[-46.42,-117.83],[-42.5,-117.0],[-39.,-116.88]]


def grade_bend(level, x, z, window, buildings):
    def blend(t):
        t = np.clip(t, 0., 1.)
        return t*t*(3.-2.*t)

    region = window(box(-71, -145, 32, -17), 14)
    sites = points(x[region], z[region])
    patch = level[region]
    # The stereo strip peaks at 41 m in the canopy but is open and
    # substantially lower towards the two ends. Retain a sustained climb
    # through the trees and roll out of it before the bus loop.
    spine = np.array([[-56.02,-138.11],[-45.,-126.8],[-36.02,-117.1],
                      [-27.86,-109.17],[-20.,-98.3],[-10.36,-83.60],
                      [0.,-67.53],[10.83,-50.6],[30.90,-21.17]])
    axis = LineString(spine)
    chain = np.r_[0., np.linalg.norm(np.diff(spine,axis=0),axis=1).cumsum()]
    y = PchipInterpolator(chain,[29.04,29.00,29.06,29.53,30.65,32.52,34.51,35.06,33.76])
    t = line_locate_point(axis, sites)
    w = (blend((18-distance(axis,sites))/12)*blend(t/12)*blend((axis.length-t)/16))
    w *= blend((distance(buildings[136895476],sites)-3)/6)
    patch += (y(t)-patch)*w
    # The drive above No. 5 runs between two parking spaces in the
    # July view (186272). Cut a narrow sloping shelf into the bank.
    # Blend out before the foot of the gable and the next bend uphill.
    apron = LineString([(-305., -354.), (-301., -356.), (-298., -357.)])
    region = window(apron, 12)
    gap = distance(apron, points(x[region], z[region]))
    surface = 34.61 + np.maximum(0., -z[region]-350.) * .076
    level[region] += (surface-level[region])*blend((10.-gap)/6.)
    # Hold a small shelf at each side of the loop and on the open
    # apron facing No. 18. Leave the hill behind each one intact.
    for line, height, width, reach in [
        ([(-55.85,-135.0),(-56.48,-130.1),(-53.9,-124.2),(-49.3,-119.4),(-42.5,-117)],29.11,3.,6.),
        ([(-59.0,-120.2),(-54.2,-115.4)],29.17,2.1,5.9),
        ([(-151.,-250.6),(-143.,-252.2),(-134.4,-250.8)],29.28,2.2,6.2),
        ([(-113.,-197.5),(-101.,-186.6)],29.07,2.9,6.),
        ([(-86.,-175.),(-77.,-164.)],29.01,3.1,5.),
    ]:
        axis = LineString(line)
        region = window(axis, width+reach+1)
        r = distance(axis,points(x[region],z[region]))
        level[region] += (height-level[region])*blend((width+reach-r)/reach)
    # The rear corner of No. 23 touches the forest edge. Carry the level
    # of the three road-facing wall samples across the building itself.
    house = buildings[223392942]
    region = window(house, 10)
    gap = distance(house, points(x[region],z[region]))
    level[region] += (31.26-level[region])*blend((8.-gap)/6)



def grade_house23(level, x, z, window):
    """Set the two stair toes and the retaining wall on a common shelf."""
    area = window(box(-97, -175, -75, -149), 5)
    # Along and out from the front of the house, in metres. The 4 m
    # elevation grid otherwise leaves a sawtooth along this diagonal gate.
    dx, dz = x[area] + 84.1, z[area] + 149.2
    u = (-16 * dx - 15.3 * dz) / np.hypot(16, 15.3)
    w = (15.3 * dx - 16 * dz) / np.hypot(16, 15.3)
    edge = np.maximum.reduce([-u - 3, u - 26, 1.7 - w, w - 9.8])
    weight = np.clip(1 - edge / 2.8, 0, 1)
    # Keep the foundation level. Ease onto the road before the kerb.
    profile = np.interp(w, [1.4, 4.9, 7.5, 11], [31.26, 29.46, 29.27, 29.16])
    level[area] += (profile - level[area]) * weight * weight * (3 - 2 * weight)


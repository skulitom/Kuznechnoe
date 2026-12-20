"""Short local corrections at the two housing courts. Positions in metres."""
from math import hypot


def correct_courts(roads):
    # Same axes as shopPlan.js. The upper drive curves around the
    # terrace on its way to the bins. Keep the tie to the footway
    # and end the lower drive at the parking bay.
    c, s = (a/hypot(11.2, 4.3) for a in (11.2, 4.3))

    def shop(u, w):
        return [round(1184.7 + c*u - s*w, 2), round(60.9 + s*u + c*w, 2)]

    new_joint = shop(20.47, 31.94)
    for line, width, *_ in roads:
        for i, point in enumerate(line):
            if tuple(point) == (1193.4, 95.4):
                line[i] = new_joint
            # The path beside the railway flats passes outside the red
            # porch frames. Move the shared spur endpoint with the path.
            if tuple(point) == (60.1, -171.9):
                line[i] = [59.02, -171.06]
        if width == 4 and tuple(line[0]) == (1033.2, 19.5):
            at = line.index(new_joint)
            line[at+1:at+1] = [shop(24.84, 33.24), shop(29.14, 32.92), shop(37.7, 29.65)]
        if width == 4 and tuple(line[-1]) == (1200.7, 85.2):
            line[-1] = shop(23.68, 13.14)
        if width < 2 and tuple(line[0]) == (39.3, -198.8) and tuple(line[-1]) == (76.5, -150.7):
            line[1:1] = [[44.09, -190.57]]
            line[-1:-1] = [[70.95, -155.54]]

"""Local relief between Priozerskoye 3 and 11."""
import numpy as np


def pine_lane(height):
    # A low approach from the highway, then a bank cut by the five steps
    # below No. 11. These heights are estimates from the winter panorama.
    axis = np.arange(-2800, 2801, 4)
    rows = slice(*axis.searchsorted([-356, -300]))
    columns = slice(*axis.searchsorted([-260, -200]))
    z, x = axis[rows, None], axis[None, columns]
    local = height[rows, columns]
    c, s = np.cos(np.radians(32)), np.sin(np.radians(32))
    west = -c * (x + 212.6) + s * (z + 334.5)
    north = -s * (x + 212.6) - c * (z + 334.5)

    def ramp(v):
        t = np.clip(v, 0, 1)
        return t * t * (3 - 2 * t)

    approach = ramp((west - 4) / 8) * ramp((30 - west) / 11)
    road = approach * ramp((10 - north) / 5) * ramp((north + 6) / 5)
    bank = (ramp((west - 11) / 5) * ramp((30 - west) / 5)
            * ramp((north - 6) / 4) * ramp((16 - north) / 4))
    local += (30.56 + 0.021 * west - local) * road
    local += (31.86 - local) * bank

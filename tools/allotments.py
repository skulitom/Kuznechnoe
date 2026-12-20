"""Register small roofs near the Okunovka route against local OSM controls.

Data from Microsoft Global ML Building Footprints (2026-11-12 Russia,
level 9 quadkey 120121012), CDLA Permissive 2.0, and OpenStreetMap.
Run from the project root after geography.py. No aerial images are needed.
"""
import gzip
import hashlib
import json
import math
from pathlib import Path

import numpy as np
import requests
from shapely import LineString, Polygon, STRtree, box
from shapely.affinity import translate

TILE = ('https://bfppub.z5.web.core.windows.net/2026-11-12/global-buildings.geojsonl/'
        'RegionName=Russia/quadkey=120121012/part-00079-4b4e6876-7466-49a9-940f-834dab87ccde.c000.csv.gz')
DIGEST = '2e3dd7c7bc9c85a895c6f26f15847637958526922ca9cf225b091642d2ed0ca6'


def buildings(bounds=(29.868, 61.121, 29.882, 61.128)):
    west, south, east, north = bounds
    cache = Path('.cache/microsoft.gz')
    if not cache.exists():
        cache.parent.mkdir(exist_ok=True)
        download = requests.get(TILE,timeout=45)
        download.raise_for_status()
        if hashlib.sha256(download.content).hexdigest() != DIGEST:
            raise ValueError('Unexpected footprint release')
        cache.write_bytes(download.content)
    if hashlib.sha256(cache.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('Unexpected cached footprint release')
    with gzip.open(cache) as data:
        for row in data:
            ring = json.loads(row)['geometry']['coordinates'][0]
            lon,lat = ring[0]
            if west < lon < east and south < lat < north:
                yield Polygon([((x-29.86)*53890, (61.123-y)*111430) for x,y in ring]).buffer(0)


def main():
    town = json.loads(Path('public/geo/town.json').read_text(encoding='utf8'))
    roofs = list(buildings())
    tree = STRtree(roofs)
    osm = [Polygon(p).buffer(0) for _,p,*_ in town['buildings']]
    # Use a local translation only. Relative heights and wall positions
    # within the roof outline are unknown. Reject under-sized matches,
    # merged roofs and large outliers by overlap and component median.
    controls = []
    for p in osm:
        x,y = p.centroid.coords[0]
        if not (650<x<1040 and -400<y<125 and p.area>65):
            continue
        r = roofs[tree.nearest(p.centroid)]
        if .69 < r.area/p.area < 1.45 and p.intersection(r).area > .59*p.area:
            controls.append((x-r.centroid.x,y-r.centroid.y))
    if len(controls)<10:
        raise ValueError('Insufficient registration controls')
    dx,dz = np.median(controls,axis=0)
    print('Common buildings',len(controls),'correction',dx,dz)
    route = LineString(town['route'])
    zone = box(672,-110,851,43)
    roads = [LineString(line).buffer(w/2) for line,w,*_ in town['roads']
             if LineString(line).distance(zone)<12]
    rows = []
    for p in roofs:
        p = translate(p,dx,dz)
        if not zone.contains(p.centroid) or route.distance(p)>47 or not 9<p.area<120:
            continue
        rect = p.minimum_rotated_rectangle
        if p.area/rect.area < .78 or min(r.distance(rect) for r in roads+osm)<.84:
            continue
        edge = np.diff(np.asarray(rect.exterior.coords),axis=0)
        lengths = np.linalg.norm(edge,axis=1)
        a,b = edge[lengths.argmax()]
        angle = math.atan2(b,a) % math.pi
        x,z = rect.centroid.coords[0]
        # Set walls just inside eaves, preserving the observed roof axis.
        rows.append([round(x,2),round(z,2),round(float(lengths.max())-.28,2),
                     round(float(lengths.min())-.28,2),round(angle,4)])
    print('Roof estimates',len(rows))
    Path('src/allotments.json').write_text(json.dumps(sorted(rows),indent=2)+'\n',encoding='utf8')


if __name__ == '__main__':
    main()

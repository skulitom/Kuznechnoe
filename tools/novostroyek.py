"""Round the two eastern junctions through the original OSM control points.
Blend the cut and fill at Novostroyek 1 towards the adjoining road.
"""
import json
from pathlib import Path
import math
import numpy as np


def refine(roads, h):
    for line,width,*meta in roads:
        through = tuple(line[0])
        end = {(1534.8,-60.6):(1299.9,62.7), (1469.3,-53.5):(1441.7,-89.7),
               (1500.6,-70.2):(1500.6,-70.2)}.get(through)
        if end is None:
            continue
        count = next(i for i,p in enumerate(line) if i and tuple(p)==end)
        if count>18:
            continue
        if through == (1469.3,-53.5):
            # May 2019 south-facing approach. A single straight chord put
            # the panorama 4.0 m from the centre, outside the kerb. Round
            # towards it between mapped junctions, allowing lane offset.
            line[1:1] = [[1468.62,-62.18], [1466.94,-68.25]]
            count += 2
        pts = np.array(line,dtype=float)
        out = []
        closed = through==end
        def tangent(i):
            b=pts[i]
            a=pts[-2] if i==0 and closed else pts[i-1] if i else 2*b-pts[1]
            c=pts[1] if closed and i==count else pts[i+1] if i+1<len(line) else 2*b-pts[i-1]
            d=(b-a)/np.linalg.norm(b-a)+(c-b)/np.linalg.norm(c-b)
            return d/np.linalg.norm(d)
        for i in range(count):
            out.append(line[i])
            p,q=pts[i:i+2]
            dist=np.linalg.norm(q-p)
            steps=math.ceil(dist/(1.35 if closed else 3.35))
            m,n=tangent(i)*dist,tangent(i+1)*dist
            for k in range(1,steps):
                t=k/steps
                r=(1-t)**2*((1+2*t)*p+t*m)+t*t*((3-2*t)*q+(t-1)*n)
                out.append(r.round(3).tolist())
        line[:]=out+line[count:]
    # The single flightless entrance and the paved strip are very close
    # to level at the south corner. Retain the fall to the north-east,
    # the higher delivery apron and the profile across both traffic lanes.
    for row in range(698,708):
        for col in range(1026,1036):
            x,z=4*col-2800-1316.6,4*row-2800-16.8
            u,v=(x*19.9-z*22.4)/29.963,(x*22.4+z*19.9)/29.963
            if -8<u<14 and -5<v<9:
                w=min(1.,(u+8)/5,(14-u)/7,(9-v)/4,(v+5)/4)
                w=w*w*(3-2*w)
                h[row,col]+=w*(20.094-max(0,u-3.5)*.027-.011*v-h[row,col])
    # Across the road at No 4, the driveway flattens in front of the
    # single-storey wing, then falls past its fenced terrace to the north.
    # Preserve the higher residential entrances on the other side of the roof.
    length = math.hypot(16.2, 41.6)
    for row in range(698,716):
        for col in range(1012,1026):
            x,z=4*col-2800-1261.5,4*row-2800-42.6
            u,v=(x*16.2-z*41.6)/length,(x*41.6+z*16.2)/length
            if -10<u<44 and -9<v<16:
                w=min(1., (u+10)/10, (44-u)/9, (v+9)/7, (16-v)/9)
                w=w*w*(3-2*w)
                fall=max(0,u-17.)
                y=23.58-.022*v-.0029*fall*fall-.061*max(0,v-4.)
                h[row,col]+=w*(y-h[row,col])
            # Clear the lower treads, including their inside corners
            # where the bank slopes across the stair and up into the wall.
            if 24<u<47 and -1<v<13:
                w=min(1.,(u-24)/5,(47-u)/6,(v+1)/4,(13-v)/5)
                h[row,col]-=.386*w*w*(3-2*w)


if __name__=='__main__':
    # For an incremental rebuild, supply the unmodified geography directory.
    import sys
    src=Path(sys.argv[1])
    town=json.loads((src/'town.json').read_text(encoding='utf8'))
    h=np.fromfile(src/'height.bin',dtype='<i2').reshape(1401,1401)/100.
    refine(town['roads'],h)
    out=Path('public/geo')
    (out/'town.json').write_text(json.dumps(town,separators=(',',':'),ensure_ascii=False),encoding='utf8')
    np.round(h*100).astype('<i2').tofile(out/'height.bin')


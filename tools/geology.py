"""Surface exposure on the 4 m ground grid, plus the smaller mapped rock features.

Mask channels are natural exposure, open excavation and broken rock. They
describe the surface, not mineral assays. Do not infer a cliff from a roof.
"""
import numpy as np
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as nd
from shapely.geometry import LineString, Polygon, box


# Approximate wheel-worn bands from the pale switchbacks in the July
# Sentinel mosaic. They describe the pit surface, not an access network.
# No public routes or road names are inferred from them.
def haul_tracks(out):
    paths = [
        [(330,-1170),(311,-1240),(290,-1310),(311,-1378),(393,-1435),
         (520,-1489),(763,-1553),(928,-1610),(1118,-1710),(1150,-1750),
         (1147,-1785),(1104,-1844),(991,-1943),(780,-2040),(714,-2030)],
        [(1106,-1704),(1041,-1683),(919,-1648),(786,-1623),(627,-1602),
         (401,-1536),(326,-1534),(290,-1566),(244,-1682),(185,-1770),
         (192,-1816),(272,-1859),(402,-1927),(527,-2014),(636,-2120),
         (737,-2157),(810,-2141),(956,-2075),(1100,-2000),(1160,-1930)],
        [(620,-1598),(539,-1571),(422,-1547),(378,-1559),(355,-1594),
         (347,-1640),(290,-1764),(305,-1793),(403,-1846),
         (578,-1966),(706,-2022),(790,-2003),(910,-1950)],
        [(342,-1666),(463,-1670),(667,-1705),(846,-1776),(982,-1791),
         (1013,-1823),(968,-1867),(791,-1941),(741,-1934),(638,-1863),
         (540,-1820),(420,-1784)],
        [(528,-2014),(483,-2052),(491,-2101),(571,-2180),(647,-2221),(714,-2220)]]
    lines=[]
    for path in paths:
        # Round the turns inside each terrace.
        points=np.array(path,dtype='f')
        for _ in range(3):
            a,b=points[:-1],points[1:]
            points=np.vstack([points[0],np.stack([.75*a+.25*b,.25*a+.75*b],axis=1).reshape(-1,2),points[-1]])
        lines.append(LineString(points))
    # Distances, in 1/16 m increments. Image covers x=0..1536, z=-2560..-1024.
    road=rasterize(((p,1) for p in lines), out_shape=(2048,2048),
                   transform=from_origin(0,-2560,.75,-.75),dtype='uint8')
    dist=nd.distance_transform_edt(road==0)*.75
    Image.fromarray(np.rint(np.minimum(dist*16,255)).astype('uint8')).save(out/'haul.png')
    return lines


def surface(features, elevation, houses, water, cliffs, stones, cache, out, lift=True):
    if not (cache / "satellite.png").exists():
        import satellite
    shape = elevation.shape
    assert shape == (1401, 1401)

    def burn(items):
        return rasterize(((g, 1) for g in items if not g.is_empty),
                         out_shape=shape, transform=from_origin(-2802, -2802, 4, -4),
                         dtype="uint8", all_touched=True).astype(bool)

    def field(kind):
        return burn(Polygon(ring).buffer(0) for k, ring in features['areas']
                    if k == kind and len(ring) >= 3)

    def ease(x):
        x = np.clip(x, 0, 1)
        return x*x*(3-2*x)

    def blur(a, radius):
        return nd.gaussian_filter(a.astype('f'), radius / 4)

    def length_to(a):
        return 4 * nd.distance_transform_edt(~a)

    sat = np.asarray(Image.open(cache / "satellite.png").convert("RGB"), dtype='f')
    r, g, b = (nd.zoom(sat[:,:,i], shape[0]/len(sat), order=1) for i in range(3))
    # Sentinel shows the workings within the larger mapped mining leases.
    # Keep the unquarried green islands, railbeds and ponds.
    bare = field(4)
    lease = field(5)
    cliff = burn(LineString(p) for p in cliffs)
    wet = burn(water)
    transport = burn([LineString(p).buffer(w*.5+.55) for p,w,*_ in features['roads']] +
                     [LineString(p).buffer(3.2) for p,*_ in features['rails']] +
                     [LineString(features['route']).buffer(1.6)])
    structures = burn(houses+[LineString(p).buffer(2.1) for p in features['streams']])
    haul = burn([p.buffer(5.4) for p in haul_tracks(out)])
    keep = length_to(transport | structures | wet)
    slope_z, slope_x = np.gradient(elevation, 4)
    pitch = np.hypot(slope_x, slope_z)
    bright = ease((r+g+b-178)/134)
    grey = ease((r-g+12)/17)
    # Two OSM outer rings run off the eastern edge of the extract.
    # Limit that estimate to bright exposed pixels within the pits
    # visible in the local Sentinel mosaic, excluding the wooded saddle.
    east = burn([Polygon([(1910,1010),(2030,625),(2350,382),(2800,407),
                          (2800,1280),(2400,1190),(1930,1130)]),
                 Polygon([(2120,1500),(2520,1230),(2800,1260),
                          (2800,2090),(2330,1990)])])
    pit = blur((lease|east)*ease((r+g+b-169)/119)*grey, 5.4)
    pit *= ease(length_to(wet)/9)
    # Bring out the existing benches where filtering the surface model
    # rounded their breaks. Avoid shifting infrastructure or flat pit floors.
    edge = elevation - blur(elevation, 9.3)
    if lift:
        raised = np.clip(edge*.92, -2.6, 2.6) * ease((pitch-.12)/.24)
        elevation += raised * pit * ease((keep-5)/9)
    slope_z, slope_x = np.gradient(elevation, 4)
    pitch = np.hypot(slope_x, slope_z)
    crest = elevation - blur(elevation, 19)
    shoulder = ease((pitch-.19)/.31)*ease((crest+1.5)/2.25)
    open_rock = ease((pitch-.074)/.22)*bright*grey
    # The smaller outcrops are estimates on positive relief, away from
    # buildings, road cuts and managed ground. Cliff lines take precedence.
    garden = field(6) | field(7) | field(10) | field(11)
    inferred = np.maximum(shoulder*.94,open_rock)*(~garden)
    rocks = np.maximum.reduce([blur(bare,2.5)*1.37, blur(cliff,4)*2.5, blur(inferred,3)])
    rocks *= (1-pit) * ease((keep-2)/8)
    assert np.count_nonzero(pit>.5)>35000, "Check raster alignment with the quarry polygons"
    broken = ease((pitch-.085)/.33)*pit
    broken = np.maximum(broken, blur(broken,7)*.91)
    natural = np.clip(rocks,0,1)
    # Avoid placing random boulders across the hand-modelled yards,
    # matched hill, ruins, beach and other reference compositions.
    reserve = burn([box(1052,-65,1174,249),box(889,-470,1410,112),
                    box(-870,-1576,-730,-1490),box(262,-143,607,92),
                    box(-400,-560,218,158),box(752,925,927,1200),
                    # The tipped sand and gravel south of the quarry has no bedrock.
                    box(-60,-1360,440,-940)])
    keep = np.minimum(keep,length_to(haul))
    # src/crags.js builds these faces and the blocks below them.
    faces = [LineString([p[:2] for p in line]) for _, line in features.get('crags', [])]
    face = length_to(burn(faces)) if faces else np.full(shape, 99.)
    rng = np.random.default_rng(61123)
    blocks = []
    # Each location is a group of fractured ledges, not a polygon perimeter.
    for kind, area, rate in [(0,natural,0.041), (1,broken,0.095)]:
        select = (rng.random(shape)<area*rate) & (area>.19) & (keep>=12) & ~reserve & (face>9)
        for row,col in zip(*np.nonzero(select)):
            x,z = int(col)*4-2800, int(row)*4-2800
            if max(abs(x),abs(z))>2550:continue
            direction = np.arctan2(slope_x[row,col], -slope_z[row,col])
            scale = min(1., (keep[row,col]-6)/10)
            size = scale*rng.uniform(2.5,7.4) * (1.15 if kind else 1.)
            blocks.append([x,z,round(float(direction),3),round(float(size),2),kind])
    # Explicit boulder nodes get an independent scale, even on low slopes.
    for x,z in stones:
        if abs(x)>2780 or abs(z)>2780:continue
        if keep[round((z+2800)/4),round((x+2800)/4)] < 5:continue
        blocks.append([x,z,round(float(rng.uniform(0,3.14)),3),1.46,2])
    features['outcrops'] = blocks
    features['cliffs'] = cliffs
    # Align texel centres with grid vertices. The shader flips Z once.
    mask=np.stack([natural, pit, broken], axis=2)
    Image.fromarray(np.rint(np.clip(mask,0,1)*255).astype('uint8')).save(out/'geology.png')
    print('Rock groups', len(blocks), 'mapped cliff sections', len(cliffs))


"""Bake the crouching stoneworker at the Yubileynaya junction.
Requires scikit-image 0.20.0 in addition to the geography toolchain.
Local +Y is up, +Z outward from the plinth. Distances in metres.
The pose is an interpretation of Пётр Иванов's Кузнечное_Ровное
and the two street approaches. The far side is conjectural.
"""
import struct
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from skimage.measure import marching_cubes

step = .016
origin = np.array([-.94,-.12,-.86])
x,y,z = [axis.astype('f') for axis in np.ogrid[-.94:.96:step,-.12:2.73:step,-.86:1.01:step]]
field = np.full((x.size,y.size,z.size), 3., dtype='f')


def blend(shape, k):
    if k<0:
        delta=np.maximum(-k-np.abs(field+shape),0.)
        field[:] = np.maximum(field,-shape)-delta*delta/(4*k)
    else:
        delta=np.maximum(k-np.abs(field-shape),0.)
        field[:] = np.minimum(field,shape)-delta*delta/(4*k)


def mass(center, radii, k=.07, turn=0, power=2.):
    a,b,c=center
    u,v,w=radii
    X,Z=(x-a)*np.cos(turn)-(z-c)*np.sin(turn),(z-c)*np.cos(turn)+(x-a)*np.sin(turn)
    dist=(np.abs(X/u)**power+np.abs((y-b)/v)**power+np.abs(Z/w)**power)**(1/power)
    blend((dist-1)*min(radii),k)


def line(a,b,r,s,k=.08):
    u,v,w=np.subtract(b,a)
    t=np.clip(((x-a[0])*u+(y-a[1])*v+(z-a[2])*w)/(u*u+v*v+w*w),0,1)
    blend(np.sqrt((x-a[0]-u*t)**2+(y-a[1]-v*t)**2+(z-a[2]-w*t)**2)-r-(s-r)*t,k)


# One folded knee on the slab, heel under the hip. The other leg is
# up, the boot forward and the shin cut away behind the knee.
mass((.23,.19,-.055),(.306,.222,.566),.085,power=2.8)
mass((.316,.317,.355),(.263,.286,.257))
line((.34,.33,.33),(.176,.776,-.246),.253,.304,.12)
mass((.204,.33,-.454),(.256,.29,.23))
mass((.201,.248,-.488),(.267,.236,.239),.035,power=3)
mass((-.302,.138,.21),(.257,.174,.421),turn=-.12,power=2.84)
mass((-.302,.042,.213),(.265,.067,.432),.014,turn=-.12,power=3.52)
mass((-.344,.322,.243),(.191,.063,.218),.02,power=2.51)
line((-.324,.241,.215),(-.413,.927,.422),.169,.23,.097)
mass((-.402,.972,.443),(.234,.258,.26))
line((-.371,.912,.284),(-.171,.72,-.246),.235,.281,.096)
mass((-.007,.771,-.218),(.468,.335,.357),.112,power=2.4)
line((.006,.919,-.184),(-.07,1.48,-.069),.362,.445,.128)
mass((-.063,1.408,-.039),(.453,.356,.344),.13)
# Broad shoulder yoke and crossed forearms.
line((-.373,1.571,-.121),(.307,1.564,.023),.204,.211,.124)
line((-.394,1.56,-.123),(-.581,1.25,.134),.174,.161)
line((-.581,1.25,.134),(-.196,1.236,.434),.172,.116)
mass((-.132,1.214,.422),(.183,.126,.148))
# The top arm drops from the shoulder to the raised knee. Recess
# the underside and tuck the fingertips against the edge of the stone.
line((.309,1.596,.043),(.229,1.539,.381),.184,.19,.084)
line((.239,1.538,.363),(-.265,1.349,.562),.193,.158,.064)
mass((-.338,1.337,.582),(.181,.143,.135),.057,power=2.72)
for j in range(4):
    line((-.453+.063*j,1.398,.68),(-.459+.063*j,1.247-.009*j,.663),.045,.039,.022)
for j in range(3):
    line((-.42+.063*j,1.39,.717),(-.428+.063*j,1.254,.694),.017,.017,-.01)
line((-.238,1.382,.664),(-.348,1.441,.678),.047,.054,.027)
line((.043,1.298,.489),(.326,1.313,.32),.059,.071,-.042)
line((.326,1.313,.32),(.445,1.349,.05),.071,.047,-.037)
# Exposed shoulder beyond the jaw and a small turn of collar.
line((-.444,1.635,.09),(-.185,1.725,.12),.129,.091,.049)
line((-.32,1.719,.074),(-.173,1.68,.205),.022,.028,.019)
line((.136,1.735,.118),(.327,1.695,.079),.025,.018,.013)
line((-.049,1.57,-.033),(-.062,1.944,.012),.247,.179,.074)
# The belt and trouser creases are cut into the waist.
mass((-.012,.99,-.132),(.406,.057,.384),.027,power=2.52)

line((-.579,.803,.581),(-.335,.754,.576),.023,.018,-.014)
# Waist seam, bent thigh and the return into the heel.
waist=np.sqrt((x+.012)**2+1.11*(z+.132)**2)
blend(np.sqrt((waist-.422)**2 + (y-.931)**2)-.026,-.014)
line((.374,.941,.031),(.427,.951,-.199),.024,.033,-.012)
line((.643,.233,.438),(.582,.32,.193),.035,.043,-.026)
line((.582,.32,.193),(.497,.408,-.094),.043,.059,-.028)
line((.497,.408,-.094),(.441,.427,-.304),.059,.042,-.022)
line((.443,.428,-.294),(.419,.395,-.458),.04,.015,-.027)
line((-.487,.352,.443),(-.223,.342,.443),.022,.026,-.013)
# Turned head, angular cheek planes, recessed eyes, brows, nose,
# upper lip, chin and a rounded cap with an incised band.
turn=.64
def head(u,v,w):
    return (-.061+u*np.cos(turn)+w*np.sin(turn),v+.06,.057-u*np.sin(turn)+w*np.cos(turn))
def form(q,r,k=.031,p=2.25):
    mass(head(*q),r,k,turn,p)
def edge(a,b,r,s,k):
    line(head(*a),head(*b),r,s,k)
form((0,2.03,0),(.251,.291,.238),.081)
form((0,1.948,.095),(.189,.215,.175),.049,2.6)
form((0,1.788,.164),(.128,.083,.119))
for s in (-1,1):
    form((s*.235,1.993,.023),(.049,.092,.057))
    form((s*.13,1.949,.195),(.078,.074,.062))
    form((s*.096,2.024,.246),(.089,.067,.098),-.027)
    form((s*.092,2.022,.164),(.052,.023,.03),.012)
    edge((s*.036,2.083,.241),(s*.169,2.072,.195),.043,.034,.021)
    edge((s*.155,1.971,.206),(s*.099,1.91,.255),.016,.021,-.009)
    edge((s*.044,1.919,.316),(s*.051,1.903,.299),.016,.023,-.012)
    form((s*.248,2.007,.036),(.021,.056,.038),-.008)
edge((0,2.067,.232),(0,1.94,.3),.037,.049,.022)
form((0,1.922,.282),(.071,.032,.042),.021)
form((0,1.858,.252),(.093,.032,.047),.021)
form((0,1.828,.247),(.082,.029,.043),.014)
edge((-.076,1.846,.274),(.076,1.846,.274),.021,.021,-.011)
edge((-.077,1.794,.267),(.077,1.794,.267),.017,.018,-.008)
form((0,2.208,-.016),(.264,.207,.268),.016)
form((0,2.151,.003),(.283,.043,.305),.01,3.)

field = gaussian_filter(field,.441)
field = np.maximum(field,-y)
verts, faces, normals,_ = marching_cubes(field,0,gradient_direction='descent')
# A deep crease can leave a sealed pocket inside the stone.
# Check that the extracted surface forms one continuous carving.
edges = (faces.ravel(), np.roll(faces, 1, axis=1).ravel())
graph = coo_matrix((np.ones(faces.size), edges), shape=(len(verts),)*2)
assert connected_components(graph, directed=False, return_labels=False) == 1
# Bake short-range occlusion into one byte per vertex.
ao = np.ones(len(verts))
for t in (1.5,3,7,13):
    hit=map_coordinates(field,(verts-normals*t).T,order=1,mode='nearest')
    ao-=np.clip(1-hit/(t*step),0,1)*.213
verts=verts*step+origin
# Narrow the silhouette as seen from the southwest corner.
verts[:,0]*=.914
assert len(verts)<65535
target=Path('public/geo/stonemason.bin')
with target.open('wb') as out:
    out.write(struct.pack('<I',len(verts)))
    out.write(np.round(verts*10000).astype('<i2').tobytes())
    out.write(faces.astype('<u2').tobytes())
    out.write(np.round(ao*255).astype('u1').tobytes())
print(target,len(verts),'vertices',len(faces),'faces',verts.min(axis=0),verts.max(axis=0))


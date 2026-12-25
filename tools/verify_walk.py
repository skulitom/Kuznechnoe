"""Run the complete town-to-beach path through the first-person controls.

The simulation advances in accelerated time between turns. No route
playback, state injection, collision bypasses or teleports after spawn.
"""
from pathlib import Path
import math
import json
import sys

from playwright.sync_api import sync_playwright
from pointer import ignore_real_mouse

base = next((v for v in sys.argv[1:] if v.startswith('http')), 'http://127.0.0.1:5177/')
points = json.loads(Path('public/geo/town.json').read_text(encoding='utf-8'))['route']
station = '--station' in sys.argv
east = '--east' in sys.argv
woods = '--woods' in sys.argv
hill = '--hill' in sys.argv
lane = '--lane' in sys.argv
north = '--north' in sys.argv
pond = '--pond' in sys.argv
shore = '--shore' in sys.argv
plots = '--plots' in sys.argv
creek = '--creek' in sys.argv
central = '--central' in sys.argv
terraces = '--terraces' in sys.argv
school_street = '--school-street' in sys.argv
bath = '--bathhouse' in sys.argv
upper = '--upper-court' in sys.argv
square = '--square' in sys.argv
fair = '--fair' in sys.argv
office = '--gagarina' in sys.argv
gardens = '--gardens' in sys.argv
monument = '--monument' in sys.argv
wing = '--novostroyek' in sys.argv
kni = '--kni' in sys.argv
local_walk = next((name for name in ('hotel','bar-steps','deliveries','mast','rovnoye','retail','marsh-bridge','pond-fork','fountain','nov-yards','beach-access','beach-east','church-track','granite-field','church-ridge','lower-lane','church') if '--'+name in sys.argv), None)
if local_walk == 'hotel':
    # Follow the drain past the gable, turn onto the highway and walk up to the hotel.
    points=[(16.81,-211.6),(30.9,-195),(33.2,-192),(52.7,-166.3),(69.2,-144.5),
            (45.3,-127.4),(30.5,-122.6),(19.9,-126),(9.8,-124.1),(-12.2,-115.38)]
    drive=[(-1.42,-120.04),(-3.94,-123.14),(-14.68,-136.32)]
    points += drive + [(-13.51,-137.27)] + drive[::-1] + [points[-1],(-27.86,-109.17),(-36.6,-118.23)]
elif local_walk == 'bar-steps':
    # Climb from the lower court to the upper driveway and retrace each tread.
    points=[(1233.46,-36.18)]
    def flight(x,z,dx,dz,count):
        return [(x+dx*(i+.5)/count,z+dz*(i+.5)/count) for i in range(count)]
    points += flight(1233.1,-34.9,-3.3,11.7,16)
    points += [(1229.8,-23.05),(1230.46,-21.02684),(1229.5,-14.3),(1225.1,-3),(1223.1,2.8),(1220.91,8.86)]
    first_long=len(points)-1
    points += flight(1220.7,9.4,-12.9,33,40)
    points += [(1207.63,42.84)]
    points += points[-2::-1]
elif local_walk == 'deliveries':
    # Walk off the verge, use all three service platforms and cross the
    # delivery lane to the bins without teleporting or entering the store.
    angle = math.atan2(-22.4,19.9)
    c,s = math.cos(angle),math.sin(angle)
    path = [(42.03,-20.49),(32.22,-16.69),(30.79,-16.69)]
    landings = []
    def platform(point):
        treads = [point((i+.5)*.281) for i in reversed(range(7))]
        landings.append(len(path)-1)
        path.extend(treads+[point(-.92)]+treads[::-1])
    platform(lambda t: (30.79,-13.905-t))
    path += [(30.79,-16.69),(30.79,-18.76)]
    platform(lambda t: (27.76+t,-18.76))
    path += [(30.79,-18.76),(30.79,-20.39),(23.7,-20.39),(23.7,-24),(12.5,-24),(12.5,-18.76)]
    platform(lambda t: (15.37-t,-18.76))
    path += [(12.5,-18.76),(12.5,-24),(19.13,-24),(19.13,-26.95),(24.97,-26.95),(24.97,-23.8),(-.9,-23.8)]
    points = [(1316.6+c*u-s*v,16.8+s*u+c*v) for u,v in path]
elif local_walk == 'mast':
    # From the island to the blue shelter, brick outbuilding and garage
    # drive, then take the gravel turn and pass between the four piers.
    points = [(1578.7,-58.36),(1588.2,-54.7),(1589.28,-52.22),(1589.28,-50.32),
              (1589.28,-52.39),(1596,-53.85),(1604.32,-54.7),(1606.6,-51.28),
              (1607.07,-48.04),(1608.84,-44.31),(1611.37,-43.12),(1608.84,-44.31),
              (1607.07,-48.04),(1606.6,-51.28),(1604.32,-54.7),(1623,-61.18),
              (1631.75,-65.65),(1632.6,-70.1),(1628.5,-70.55),(1623.5,-69.5),
              (1618,-68.41),(1617.1,-64.42),(1623,-59),(1643,-58),(1663,-58),
              (1683,-58),(1703,-59),(1723,-59.4),(1742,-60),(1750.7,-60.5),
              (1760,-50.9),(1772,-39),(1764,-31),(1762,-27),(1762.7,-22),
              (1763,-17.4),(1763.5,-12),(1763,-17.4),(1762.7,-22),(1762,-27),
              (1766.4,-24.43),(1768.3,-23.86)]
elif local_walk == 'rovnoye':
    # Walk around the three posts, cross the boarding bay into the open
    # side of the shelter and follow the footway up to the millstone.
    points = [(1576.42,-58.87),(1574.6,-63.2),(1573.3,-65.9),(1572.3,-68.9),
              (1568.3,-69.6),(1566,-68.9),(1565.5,-66.7),(1559.2,-65.5),
              (1559,-60.7),(1558.7,-56.3),(1559,-60.7),(1559.2,-65.5),
              (1544,-66.51),(1538,-67.16),(1537.7,-69.18),(1534.75,-69.91),
              (1534.75,-70.82),(1534.75,-69.15),(1531.5,-69.1),(1527.9,-71.5),
              (1517.4,-72.9),(1509.8,-71.4),(1500.6,-70.2),(1490,-75.32),(1483.8,-86.2)]
elif local_walk == 'retail':
    # Three pavilions, the press stand opposite, both flights and benches.
    c,s = math.cos(math.atan2(26.7,67)), math.sin(math.atan2(26.7,67))
    def arcade(u,v):
        return 1280.6+c*u-s*v, -135.2+s*u+c*v
    points = [(1291.5,-92.68),(1290.25,-94.73),(1286.97,-96.36),(1284.45,-97.16),
              (1280.4,-99.2),(1287,-103)]
    for u in [24.28,43.54]:
        if u < 25:
            points += [arcade(18.7,25.2),arcade(18.7,17.28),arcade(23.69,14.7)]
        points += [arcade(u,v) for v in (9,5,3.52,2.81,2.47,2.12,1.77,1.32,4.75,12.44,15.28)]
        if u < 25:
            points += [arcade(26.05,15.28),arcade(30.8,15.25),arcade(34.07,15.32),arcade(38.5,15.54)]
    points += [arcade(46,15.83),arcade(47.4,11.4),arcade(44,15.4),arcade(43.4,23.6)]
elif local_walk == 'marsh-bridge':
    # Line up with the steps from the photo angle. Come back up the longer
    # west flight and step off the three shorter east stairs onto the trail.
    span = math.hypot(10, 2.1)
    marks = [.22, .66, 1.10, 1.54, 4.53, 7.39]
    marks += [span - (6.5 - i) * .37 for i in range(7)]
    crossing = [(278.8-10*u/span, -105.2+2.1*u/span) for u in marks]
    points = ([(279.98, -106.93), (279.70, -105.389)] + crossing +
              [(267.70, -102.87), (264.85, -101.26), (267.70, -102.87)] +
              crossing[::-1] + [(279.70, -105.389), (280.22, -106.09)])
elif local_walk == 'pond-fork':
    # Follow the bend both ways, then turn onto the gravel between the ponds.
    bend = [(581.6,-120.4),(582.34,-122.4),(582.93,-125.3),(583.3,-128.3),
            (583.16,-130.8),(582.64,-133.2),(581.25,-138.2),(580.7,-142.2),
            (580.37,-151.2),(578.9,-167.8)]
    points = [(582.95,-118.46)] + bend + bend[-2::-1] + [(580.1,-118.6),(571.2,-119.5),(554,-119.86)]
elif local_walk == 'fountain':
    # Go around the fountain on both sides. Pass
    # the two beds, cross the upper street and follow the meadow path.
    c,s = math.cos(.36),math.sin(.36)
    path = [(0,19.1),(3.52,17.5),(3.52,7.77),(3.52,0),(3.52,-4.1),
            (0,-4.1),(-4,-4.1),(-4,0),(-4,4),(0,4),(3.52,4),(3.52,0),
            (3.52,-4.1),(0,-4.1),(-4.82,-4.1),(-4.82,-19.7),
            (-6.3,-41.3),(-4.7,-56.3),(-4.5,-72),(-4.4,-80)]
    points = [(1262.52953+c*u-s*v,-173.58565+s*u+c*v) for u,v in path]
    points += [(1302.7,-297),(1296,-299.9),(1293,-307.1),(1294,-312.6),
               (1296.6,-321.9),(1299.7,-330.5),(1301.7,-339.2),(1306.4,-335.5),
               (1309.7,-330.1),(1310.5,-357.8),(1319.3,-354.1)]
elif local_walk == 'nov-yards':
    import subprocess
    code = """import {yardTracks} from './src/novYards.js'
    console.log(JSON.stringify(yardTracks.map(([line])=>line)))"""
    tracks = json.loads(subprocess.check_output(['node','--input-type=module','-e',code]))
    roads = json.loads(Path('public/geo/town.json').read_text(encoding='utf8'))['roads']
    main = next(line for line,*_ in roads if line[0]==[1390.4,24.1])
    middle = next(line for line,*_ in roads if line[0]==[1360.3,171.6])
    # From Novostroyek to both ends of the long block, then follow
    # the street to the next turning and climb to the upper garages.
    points = main[::-1] + main[1:2] + tracks[0][1:] + tracks[0][-2:0:-1] + main[1:]
    points += [[1282.1,90.2]] + middle[:2:-1] + tracks[2][1:] + tracks[2][-2:0:-1]
    points += middle[3::-1] + tracks[1][1:]
elif local_walk == 'beach-east':
    # Enter the two smaller gates on the wooded bank, cross the strip
    # between them, descend to the sand and climb back to the second gate.
    first = [(-741.3,-1509.8),(-746.2,-1509.6),(-752.2,-1509.8),(-755.3,-1511.6),(-758.9,-1514.6)]
    second = [(-751.3,-1518.3),(-755.1,-1517.8),(-761.5,-1517.7)]
    path = [(-766.4,-1519.3),(-771.5,-1521.7),(-777.4,-1522.8),(-784,-1522.4),(-794,-1524.3)]
    points = first + second[::-1] + second[1:] + path + path[-2::-1] + second[::-1]
elif local_walk == 'beach-access':
    # Approach from the high bend. Loop through the short gate path,
    # turn round on the beach side of the fence, then take the main gate.
    roads = json.loads(Path('public/geo/town.json').read_text(encoding='utf8'))['roads']
    turn = next(line for line, *_ in roads if line[0] == [-814.8, -1589.6])
    first = next(line for line, *_ in roads if line[0] == [-823.6, -1571.2])
    second = next(line for line, *_ in roads if line[0] == [-809.9, -1566.3])
    points = [(-829.6,-1621),(-818.2,-1596.5)] + turn[:5] + first + first[-2::-1] + turn[6:-1] + second[:3]
elif local_walk == 'church-track':
    # Leave the church lane, follow the foot of the hill and climb its south shoulder. No road
    # goes on from there, so push through the bushes, round the end of the granite steps, to the
    # rock with the view of the dome.
    import subprocess
    code = """import {readFileSync} from 'node:fs'
    import {eastMap,ledge} from './src/eastRidge.js'
    import {footRoad} from './src/foothillRoad.js'
    const town=eastMap(JSON.parse(readFileSync('public/geo/town.json','utf8')))
    console.log(JSON.stringify([town.roads.find(([line])=>footRoad(line))[0].reverse(),ledge]))"""
    road,rock = json.loads(subprocess.check_output(['node','--input-type=module','-e',code]))
    points = road[::3] + [road[-1],(1624,610),(1626,590),(1614,560),(1612,520),(1612,480),(1598,463),rock]
elif local_walk == 'church':
    def parish(u,w):
        a = .943
        return (1204.8+u*math.cos(a)-w*math.sin(a),425.6+u*math.sin(a)+w*math.cos(a))
    steps = [parish(-11.64+.314*i,0) for i in range(6)]
    points = [(1202.47,392.68),parish(-18,-4),parish(-13,0)] + steps + [parish(-9.32,0)] + steps[::-1]
    points += [parish(u,w) for u,w in [(-13,0),(-13,8),(-3,8),(9,8),(12,5),(13.4,2),(13.4,-3),
               (10,-7.4),(-6,-7.4),(-12,-7.4),(-14,0)]]
    # Descend to the gravel fork and the new road viewpoint, then retrace it uphill.
    approach = [(1193.7,404.9),(1183.5,406.8),(1182.9,403.1),(1177.1,395.1),
                (1166,386.5),(1152.3,376.05)]
    points += approach + approach[-2::-1]
elif local_walk == 'lower-lane':
    roads = json.loads(Path('public/geo/town.json').read_text(encoding='utf8'))['roads']
    points = roads[623][0] + roads[22][0][7:12] + roads[621][0][1:]
    points += roads[621][0][-2::-1] + roads[22][0][10::-1]
elif local_walk == 'granite-field':
    points = [(1594,79),(1601,42),(1617,32),(1636,62),(1654,60),(1674,62),(1696,70),(1713,76)]
elif local_walk == 'church-ridge':
    points = [(1584,460),(1589,456),(1590,451),(1586,456),(1584,460),(1580,459),(1584,460)]
elif kni:
    # Descend Priozerskoye, step inside the shelter, pass the gates, then
    # cross the forecourt and climb from the dormitory to the ridge.
    roads = json.loads(Path('public/geo/town.json').read_text(encoding='utf8'))['roads']
    points = roads[4][0][-9:] + roads[830][0][-2::-1]
    pad = len(points)
    points += [(-54.98,-119.93),(-56.27,-118.54),(-54.98,-119.93)]
    points += roads[816][0][::-1] + roads[831][0][1:4]
    points += roads[93][0][-2::-1] + [(-151,-246.5),(-142.8,-250.3),(-141.8,-246.3),(-154.3,-242.2)]
    points += [(-166,-238.3),(-169.6,-231.4),(-169.4,-225.3),(-165.5,-222.17)]
    points += [(-169.4,-225.3),(-169.6,-231.4),(-166,-238.3)] + roads[21][0][-3:3:-1]
    ridge = len(points)-2
    points += roads[109][0][-2::-1] + roads[109][0][1:]
    points += roads[21][0][5:]
elif wing:
    angle = math.atan2(-41.6,16.2)
    c,s = math.cos(angle),math.sin(angle)
    def annex(u,v):
        return (1261.5+c*u-s*v,42.6+s*u+c*v)
    points = [(1318.01,36.),(1304.6,29),(1300.6,30.3),(1294.1,3),annex(49,6.52)]
    lower = [annex(46.6+.52*(i+.5),6.52) for i in reversed(range(3))]
    lower += [annex(40.8+.35*(i+.5),6.52) for i in reversed(range(14))]
    short_flight = [annex(31.79,3.96+.33*(i+.5)) for i in reversed(range(6))]
    flights = lower+[annex(31.79,6.52)]+short_flight+[annex(31.79,3.71)]
    first = len(points)-1
    points += flights+[annex(31.79,1.12)]+flights[::-1]+[annex(49,6.52)]
    points += [(1294.1,3),(1300.6,30.3),(1297,31.5),(1281.5,43.8),(1276.3,49.9),
               (1269.8,46.1),(1267.3,41.8),(1268.,36.4),annex(14.35,3.7),annex(14.35,1.14)]
elif monument:
    angle = math.atan2(-22.4,19.9)
    c,s = math.cos(angle), math.sin(angle)
    def market(u,v):
        return (1316.6+c*u-s*v,16.8+s*u+c*v)
    points = [market(1.72,v) for v in (12.18,7.4,4.64,3.94,3.35,3.94,5.05)]
    points += [market(u,v) for u,v in [(5.2,5.13),(7.97,3.16),(11.16,2.18),(16.37,2.19),(20.39,3.13),(23,3.77),(23,9.44),(23,13.48)]]
    points += [(1347.9,4.8),(1365.6,-5.3),(1386.5,-16.6),(1411,-28.85),
               (1434.4,-40.6),(1452.7,-48.5),(1469.3,-53.5),(1468.1,-65.1),
               (1461.1,-76.3),(1453.6,-85.4),(1458.5,-91.39),(1465.31,-90.79)]
    stairs = len(points)
    points += [(1479.32-d,-90.79) for d in (11.93,9.09,8.22,6.29,5.83,5.37,4.75)]
    points += [(1476,-90.79),(1477.62,-92.73),(1479.11,-93.02),(1481.24,-92.74)]
    descent = len(points)
    points += [(1479.32+d*math.cos(-.428),-90.79+d*math.sin(-.428)) for d in (4.68,5.38,5.76,6.21,9.55,11.03)]
elif gardens:
    # Follow the footpath from Gagarina 4, turn left at the greenhouses,
    # backtrack to the fork, climb to the north side road and head to the pond.
    points = [(890.6,-55.8),(867.1,-47),(845.5,-41.6),(835.2,-25.6),
              (824.5,-12.7),(806.9,-2.2),(787.1,12.9),(765,21.1),(735,24.4)]
    points += points[-2:4:-1]
    points += [(769.6,-14.1),(742.9,-27.6),(722.5,-37.3),(703.5,-42.2),
               (687.9,-54.8),(686,-74.9),(696.3,-92.4),(700.9,-91.5)]
    points += points[-2:-5:-1] + [(666.6,-69.9),(644.4,-86.3)]
elif office:
    # Enter the service apron, take the diagonal through the fork,
    # walk the two plate paths and climb the 19 steel steps at 5A.
    def office_wing(u,w):
        a = math.atan2(-8.52,-23.04)
        return (1102.54+u*math.cos(a)-w*math.sin(a), -121.26+u*math.sin(a)+w*math.cos(a))
    points = [office_wing(30.1,-24),office_wing(27.9,-28.74),office_wing(25.39,-28.74),office_wing(28,-28.74),
              office_wing(29,-39.96),office_wing(26,-44.89),(1065.79,-78.28),(1058.67,-77.54),
              (1048.7,-74.24),(1038.39,-70.75),(1032.25,-67.82),(1024.26,-66.25),
              (1019.55,-64.51),(1011.4,-60.6),(1006.5,-58.6),(965.6,-15.9),(960.9,-13.3)]
    def stair(u,w=.557):
        a=math.atan2(4.2,11.2)
        return 950.4+u*math.cos(a)-w*math.sin(a),-25.9+u*math.sin(a)+w*math.cos(a)
    points += [stair(9.44,2.27),stair(9.41),stair(8.918)]
    first = len(points)-1
    flight = [stair(8.67-.233*i) for i in range(19)]
    points += flight+[stair(3.82)]+flight[::-1]+[stair(9.41),stair(9.44,2.27),(960.9,-13.3),
               (971.8,-35.3),(985,-70.5),(965,-78),(963.1,-73.1),(939.1,-71.7),
               (913.5,-55.5),(910.1,-58.7),(902.8,-60.7),(896.9,-59.9),(890.6,-55.8)]
elif fair:
    # From the August 2013 camera, weave through the four stalls, then
    # approach both doors and follow the mapped access lane back to town.
    points = [
        (1286.97,-100.755), (1290.2,-96.4), (1291.5,-92.68),
        (1292.35,-87.3), (1294.18,-87.25), (1294.35,-85), (1294.2,-82.1),
        (1298.58,-82.1), (1298.58,-85.4), (1298.65,-87.2), (1296.42,-86.9),
        (1300.51,-86.43), (1302.44,-86.51), (1302.44,-84.1), (1302.44,-81.56),
        (1307.4,-81.82), (1307.4,-80.67), (1307.4,-83.3), (1307,-86.23),
        (1304.55,-85.82), (1306.82,-86.44), (1317,-87.45), (1325.2,-87.4),
        (1325.2,-82.5), (1325.2,-82.03), (1325.2,-81.58), (1325.2,-80.97),
        (1325.2,-87.87), (1331,-90), (1337.6,-94.9),
        (1331,-90), (1323.6,-87.5), (1316.8,-87.4), (1296.3,-92.1),
        (1289.4,-97.3), (1282.2,-105.4),
    ]
elif square:
    # Walk the island paths to the two flights, visit the doors and
    # descend on the other side. Include the last rise onto each landing.
    def plaza(u,w):
        a = math.atan2(-8.52,-23.04)
        return (1102.54+u*math.cos(a)-w*math.sin(a), -121.26+u*math.sin(a)+w*math.cos(a))
    points = [plaza(1.8,38),plaza(2.58,16.4)]
    checks = []
    for u,v in [(-5.47,5.13), (19.31,14.1), (9.5,9.5)]:
        def flight(axis,sequence,step):
            checks.append((len(points)-1,len(sequence),step))
            points.extend(plaza(axis,w) for w in sequence)
        points.append(plaza(u,15.6))
        lower = [12.72,12.25,11.55,10.85,10.15,9.62]
        higher = [2.81,2.475,2.025,1.575,1.18]
        flight(u,lower,.134)
        points.append(plaza(v,4.14))
        flight(v,higher,.15)
        points.extend([plaza(v,1.08),plaza(9.53,1.08),plaza(9.53,.7),plaza(9.53,1.08),plaza(v,1.08)])
        flight(v,higher[::-1],-.15)
        points.append(plaza(v,4.14))
        flight(u,lower[::-1],-.134)
        points.append(plaza(u,15.6))
    points += [plaza(15.7,16.4),plaza(15,38),plaza(14.9,41.6)]
    # Turn back past the bowls and circle the pedestal without a jump.
    points += [plaza(u,w) for u,w in [(14.9,38),(10.91,35),(10.36,30.5),
        (10.36,28.1),(6.52,28.1),(6.52,32.89),(10.36,32.89),(10.36,30.5)]]
elif upper:
    # From the highway climb to 9, loop round the upper court to 17,
    # enter the brick porch, cross the lawn and return through the play area.
    roads = json.loads(Path('public/geo/town.json').read_text(encoding='utf8'))['roads']
    climb = roads[239][0][::-1]
    points = [(-255,-418.8)] + climb[:-1]
    crest = points.index([-289.2,-439.2])-1
    def at(u,w):
        a = math.atan2(-54.6,36.8)
        return (-356.5+u*math.cos(a)-w*math.sin(a), -424.2+u*math.sin(a)+w*math.cos(a))
    door = [at(8.57,d) for d in (6.8,4.6,3.3,2.6,2.05,1.39,.69)]
    points += [roads[244][0][1]] + door
    threshold = len(points)-2
    points += door[-2::-1]
    points += roads[244][0][1:] + roads[107][0][1:-1] + [[-289.2,-439.2]]
    points += roads[107][0][-2::-1] + roads[244][0][-2:0:-1]
    points += roads[813][0][1:] + roads[107][0][3:-1]
    points += [[-292.71,-403.65],[-278.09,-396.01],[-267.23,-390.33],[-251.1,-381.9]]
    points += [[-242.9,-386.3],[-250.2,-401.6],[-255,-418.8],[-256.4,-425]]
elif bath:
    # Walk to both levels, visit the recessed entrance and come down
    # the other arm. Sample every tread to catch buried or floating caps.
    length = math.hypot(26.2, 9.6)
    c, s = -26.2 / length, -9.6 / length
    def local(u, v):
        return (943 + u*c - v*s, -235.4 + u*s + v*c)
    points = [(981.3,-219.4), (969.2,-225.8), local(-7,0), local(-.7,0), local(-.7,-4.89)]
    flights = []
    def treads(off, start, end, count):
        flights.append((len(points)-1,count))
        for i in range(count):
            points.append(local(start + (end-start)*(i+.5)/count, off))
    treads(-4.89,.57,4.05,8)
    points += [local(5.6,-4.89),local(5.6,0)]
    treads(0,7.12,11.39,10)
    points += [local(14,0), local(20,0), local(26.28,-.91), local(14,0)]
    treads(0,11.39,7.12,10)
    points += [local(5.6,0), local(5.6,4.89)]
    treads(4.89,4.05,.57,8)
    points += [local(-.7,4.89),local(-.7,0),local(-10,0),(969.2,-225.8),(981.3,-219.4)]
elif school_street:
    # Cross from the street to the low garden lane via the break by
    # No. 3. Return along the row and continue south to the shop.
    points = [(1029.1,-348.2), (1022.2,-327.8), (1014.3,-307.2), (1017.3,-306.1),
              (1034.6,-299.6), (1019,-257.8), (1001.4,-264.3), (998.3,-265.4),
              (981.3,-219.4), (975.96,-225.63), (973.82,-225.13), (981.3,-219.4),
              (977.8,-210.3), (964.7,-176.7), (958.5,-163.2), (956.1,-160.3),
              (960.8,-156.9), (980,-150.1), (966.7,-115.8), (990.1,-106.8),
              (1011.2,-98.6), (1039.4,-87.7), (1067.3,-78.5), (1066.3,-69.3),
              (1054,-36.3), (1042,-4.1), (1033.2,19.5)]
    junction=len(points)-1
    points += [(1045,24.03), (1059.5,29.6), (1063.46,19.32), (1068.84,19.14),
               (1063.46,19.32), (1069.24,4.34), (1074.37,4.43), (1069.24,4.34),
               (1070.9,0), (1059.5,29.6), (1064.3,31.5), (1077.9,35.4), (1091,35.8),
               (1103.5,32.9), (1126,41.62), (1154.6,52.7), (1191.3,72.1), (1203.9,77)]
    c,s=math.cos(math.atan2(4.3,11.2)),math.sin(math.atan2(4.3,11.2))
    for u,w in [(21,9),(9.3,7),(9.27,4.375),(9.92,2.2),(9.92,1.75),(9.92,1.41),(9.92,.867)]:
        points.append((1184.7+c*u-s*w,60.9+s*u+c*w))
elif terraces:
    # The drive from No. 7 to the kiosk, over the short paved flight
    # then into the court and up all eleven steps beside No. 12.
    points = [(1187.87,-140.591), (1202.2,-137.3), (1212.8,-133.4),
              (1232.46,-123.32), (1239,-130.19), (1246.46,-127.48),
              (1248.27,-132.74), (1246.46,-127.48), (1251.6,-128.8), (1258,-129.1), (1263.6,-136.5), (1262.3,-141.2),
              (1261.85,-141.375), (1260.95,-141.725), (1260.05,-142.075),
              (1259.15,-142.425), (1258.7,-142.6), (1262.3,-141.2), (1273.4,-135.1), (1276.3,-142.4),
              (1280.9,-147.2), (1292.3,-152), (1299.5,-155.6), (1315.4,-158.5),
              (1322.9,-178.2), (1321.8,-180.3), (1311.4,-199.5),
              (1310,-202.2), (1308.6,-204.9)]
    first_tread = len(points)-1
    for i in range(11):
        t = (i+.5)/11
        points.append((1308.6+3*t,-204.9-7.9*t))
    points += [(1311.6,-212.8), (1319.1,-227.2), (1333,-220),
               (1347,-212.79), (1364.4,-203.8), (1376,-197.8), (1389.8,-192.8),
               (1370.97,-210), (1350.82,-230.67)]
elif central:
    # From the upper lane via the common junction, down to the field.
    # Use both openings and circle behind the south-east goal.
    roads = json.loads(Path('public/geo/town.json').read_text(encoding='utf-8'))['roads']
    points = list(reversed(roads[88][0][1:])) + list(reversed(roads[87][0]))
    # Check long straights between road nodes as well. A single rounded
    # mouse turn can drift by ten centimetres over the 88 m straight.
    sampled = [points[0]]
    for a,b in zip(points,points[1:]):
        n = math.ceil(math.dist(a,b)/32)
        sampled.extend([a[k]+(b[k]-a[k])*(j+1)/n for k in (0,1)] for j in range(n))
    points = sampled + [(65,-141.7),(76,-119.3)]
    t = math.atan2(.8049,.5934)
    c,s = math.cos(t),math.sin(t)
    trace = [(-23,19.4),(-10,18.8),(-10,14.35),(-10,11),(-10,0),(-17,0),
             (-21,4),(-21.95,0),(-21,-4),(0,-7),(18,-3),(22,-2),(22,2),
             (16,4),(13,11),(13,14.35),(13,18.8),(13,28.6)]
    points.extend((104.8+c*u-s*v,-74+s*u+c*v) for u,v in trace)
elif creek:
    # South to the gravel fan. Cross the creek and both lines in each
    # direction, climb the rutted track, then follow the lane to the yard.
    path = [(368.97,9.36),(364.5,7.22),(359.2,6.02),(352.7,6.1),(347.8,8.2),
            (343.25,9.76),(338.7,11.32),(326.4,23.58),(322.5,27.4),
            (319,29.17),(316,30.7),(311.8,32.44),(304.9,35.3)]
    ramp = [(371,15.1),(382.7,17.9),(391.6,20.6),(400.9,23.9),(412.6,23.5)]
    points = [(399.7,81.1),(383.1,40.7),(375.6,25.7),ramp[0]] + path + path[-2::-1]
    points += ramp + ramp[-2::-1] + [path[0],(366.12,-1.82),(361.04,-20.1),
              (356.6,-40.3),(349,-74.5),(349.2,-99.6),(353.7,-114.1),(366,-124.4)]
elif plots:
    # Cross the gravel drives between the blocks and the first forest bend.
    # Approach each landing on its local axis, then descend in reverse.
    points = [(-250.2,-401.6),(-255,-418.8),(-256.4,-425),(-263,-457.8)]
    climbs = []
    def visit(approach, flight):
        points.extend(approach)
        climbs.append((len(points)-1, len(flight)))
        points.extend(flight)
        points.extend(flight[-2::-1])
        points.extend(approach[::-1])
    visit([(-256.12,-458.99),(-253.13,-458.08),(-251.35,-458.49)],
          [(-251.11,-458.54),(-250.72,-458.63)])
    points.extend([(-263,-457.8),(-264.2,-464.4),(-266.2,-470.1)])
    visit([(-252,-474.66),(-250.69,-477.44),(-250.89,-478.39)],
          [(-250.94,-478.64),(-251,-478.92),(-251.06,-479.19),(-251.12,-479.46),(-251.2,-479.86)])
    points.extend([(-266.2,-470.1),(-264.2,-464.4),(-263.65,-457.2)])
    visit([(-275.35,-455.42),(-282.27,-452.13),(-289.01,-448.96),(-289.05,-456.59),
           (-288.13,-460.73),(-288.54,-462.22)],
          [(-288.6,-462.46),(-288.67,-462.73),(-288.78,-463.12)])
    points.extend([(-263.65,-457.2),(-266.2,-470.1),(-274,-492.34)])
    visit([(-281.42,-490.14),(-288.74,-487.58),(-299.22,-484.36),(-303.5,-484.82),(-298.16,-494.32),(-298.29,-496.07)],
          [(-298.35,-496.32),(-298.43,-496.59),(-298.5,-496.86),(-298.61,-497.24)])
    points.extend([(-274,-492.34),(-277.9,-504.3),(-287.5,-530.5),(-290.1,-538.8),(-293.4,-550.9),(-299.2,-571.9)])
elif shore:
    # Follow the whole corrected pavement towards the station. Cross
    # over after the barriers, then return on the shore road.
    data = json.loads(Path('public/geo/town.json').read_text(encoding='utf-8'))
    pavement = next(p for p,w,*_ in data['roads'] if p[0] == [620.7,809.2] and w < 2)
    road = next(p for p,w,*_ in data['roads'] if p[0] == [1534.8,-60.6] and w == 7.5)
    points = pavement[pavement.index([871.6,712]):pavement.index([1020.5,377.2])+1][::-1]
    points += road[road.index([1033.9,370.8]):road.index([876.4,713.5])+1][::-1]
elif pond:
    # Follow both flights by the garden, then cross the causeway and
    # the power yard approach. Walk down the bank, cross the bridge,
    # and return over the upper siding in the opposite direction.
    path = points[35:49]
    top = [(641.61,-87.95),(641.65,-85.58),(639.94,-85.47),(617.12,-97.58),
           (616.47,-97.88),(595.48,-106.25),(594.62,-106.57)]
    points = top + path + [(266.5,-102.8)] + path[::-1] + top[::-1]
elif north:
    # Cross the garage lane, try both heights of the first apron, enter the
    # service road and return to the highway through the upper group.
    points = [(-311.5,-611.4),(-317.5,-631.5),(-320.76,-631.89),(-318.68,-632.35),
              (-319.48,-635.95),(-321.56,-635.49),(-319.48,-635.95),(-315.38,-634.85),
              (-308.89,-636.98),(-315.38,-634.85),(-316.53,-638.35),(-310.04,-640.48),
              (-316.53,-638.35),(-319.32,-643),(-325.7,-667.2),(-332.52,-667.33),
              (-327.87,-668.62),(-324.55,-669.25),(-317.87,-671.39),(-324.55,-669.25),
              (-328.7,-677.3),(-351.5,-666.1),(-328.7,-677.3),(-321.56,-680.97),
              (-327.52,-678.91),(-335,-693),(-339.44,-692.5),(-336.07,-693.73),
              (-327.51,-695.08),(-332.34,-693.35),(-333.54,-696.70),(-328.71,-698.43),
              (-333.54,-696.70),(-339.3,-708.5),(-344.45,-707.61),(-341.27,-708.85),
              (-334.39,-710.74),(-337.79,-709.32),(-339.19,-712.67),(-335.79,-714.09),
              (-339.19,-712.67),(-349.2,-733.2)]
elif lane:
    # Enter the drive at Gagarina, climb at entrance four, cross the
    # elevated walkway, then descend to the parked cars at entrance five.
    c, s = math.cos(.36989), math.sin(.36989)
    def lane_point(a, b):
        return (1126+c*a+s*b, -41.8+s*a-c*b)
    points = [(1075.39,-73.22),(1085.2,-69.16),(1094.6,-65.7),(1113.58,-57.62)]
    points += [lane_point(i,10.16) for i in (-6,5,14,25,32,40,51,60)]
    points += [lane_point(60,d) for d in (7.22,5.1,4.717)]
    stair_start = len(points)-1
    points += [lane_point(60,2.64+j*.326-.16) for j in range(6,-1,-1)]
    points += [lane_point(a,1.07) for a in (60,64,74,76)]
    stair_end = len(points)-1
    points += [lane_point(76,2.64+j*.326-.16) for j in range(7)]
    points += [lane_point(76,d) for d in (4.725,5.4,7.4,9.58)]
elif hill:
    # Approach from Gagarina, climb past the pines and up the low end of
    # the outcrop, cross the fissure and descend to the maintenance path
    # at the foot of No. 4.
    points = [(1054.2,-37.3),(1061,-38),(1065,-37),(1070,-35.6),
              (1075,-32),(1078.2,-28.7),(1080.4,-29),(1084,-27),(1089,-24),
              (1093,-24.5),(1096,-24),(1104,-23),(1110,-25),
              (1119,-28.4),(1124,-27.82),(1146.2,-19.21),
              (1186.6,-3.72),(1217.3,8.53),(1220.9,8.35)]
elif woods:
    # Start at the bin pad. Follow the trail over the service road and round
    # the corner of the foundations, into the cut in the bank, through the
    # offset gaps and onto the gravel.
    points = [(1186.881,112.682),(1182.74,110.47),(1181.45,113.62),(1178.9,117.38),
              (1174.1,122.02),(1170,128.2),(1166.08,132.81),(1158.78,137.16),
              (1155.18,140.93),(1149.73,144.63),(1143.62,145.82),(1139.42,149.51),
              (1138.91,154.21),(1131.79,156.18),(1129.1,158.42),(1124.2,162.82),
              (1118.04,164.15),(1114.74,166.28),(1111.37,173.55),(1106.52,177.35),
              (1097.3,183.8)]
    angle = math.radians(-61)
    c,s = math.cos(angle),math.sin(angle)
    path = [(21.1,-16.45),(16,-17.15),(10.74,-18.32),(10.74,-13.6),(10.74,-11.9),
            (8.26,-5.3),(6.75,-4.78),(5.37,-4.78),(3.9,-4.7),(1.5,-4.54),(0,-4.54),
            (-1.6,-4.3),(-3.2,-3.4),(-3.4,-1.5)]
    points += [(1096+c*u-s*v,211+s*u+c*v) for u,v in path]
elif east:
    # Ascend all forty risers, visit the upper entrances at number 4
    # and return to the drive via the four wooden steps.
    points = [(1221.76, 6.62), (1220.91, 8.86)]
    for i in range(40):
        t = (i + .5) / 40
        points.append((1220.7 - 12.9 * t, 9.4 + 33 * t))
    points += [(1207.8, 42.4), (1216.7, 44.3)]
    for u, v in [(1228.3, 42.7), (1222.4, 57.6), (1216.5, 72.6), (1210.7, 87.5)]:
        # The last tree is directly on the straight line across the lawn.
        # Approach the last door on its building side and come back out
        # on the cleared walk, leaving the same two door endpoints.
        approach = (u-5.68,v-2.25) if v==87.5 else (u-6.9,v-2.68)
        points.extend([approach, (u-.82, v-.32), (u-6.9, v-2.68)])
    # Go past the bench by the last door and round the parked hatchback, between
    # the brick pillars and up to the glazed doors, then climb over the buried cover.
    angle = math.atan2(4.3, 11.2)
    c, s = math.cos(angle), math.sin(angle)
    path = [(26, 15.8), (24.88, 12.1), (21, 9), (9.3, 7),
            (9.27, 4.375), (9.92, 2.2), (9.92, 1.75), (9.92, 1.41), (9.92, .867),
            (9.92, 2.25), (9.27, 4.375), (12.4, 9), (19.287, 17.87),
            (19.287, 18.47), (19.287, 19.11), (19.287, 19.75), (19.287, 20.39),
            (19.3, 24), (20.6, 29),
            # Cross the former storage spot and follow the top of the
            # buried cover from the tiled wall back to the crossing.
            (24.45, 29.37), (32.85, 23.6), (32.97, 21.35), (25.86, 21.35),
            (20.79, 21.35), (19.42, 21.35), (20.6, 29), (20.6, 43), (20.6, 47.56)]
    points += [(1184.7+c*u-s*w, 60.9+s*u+c*w) for u, w in path]
elif station:
    # Start on Privokzalnaya and follow the mapped pedestrian approach.
    # Cross both platform levels, return via the north steps, and finish
    # on the short island. The three flights are checked at intermediate treads.
    angle = math.atan2(141.6, 99.9)
    c,s = math.cos(angle),math.sin(angle)
    path = [(9.25,-61.52),(9.4,-55),(9.67,-45.8),(10.25,-25.1),(10.55,-10.79),
            (16.92,-10.46),(16.7,-6.16),(16.7,-4.25),(16.7,0),(31.4,0),(56,0),
            (59,0),(63,0),(91,0),(62,0),(58.8,0),(56.2,0),(5,0),(2.26,0),
            (-1.81,0),(-1.81,3.75),(-1.81,6.56),(13.8,6.56)]
    # Roll up the ramp from the low platform and return to the same landing.
    ramp = [(62,-1.91)] + [(61.29-3.86*i/12,-1.91) for i in range(13)] + [(56.6,-1.91)]
    path[15:15] = ramp + ramp[-2::-1] + [(62,0)]
    points = [(777.1+c*u-s*w,1066.1+s*u+c*w) for u,w in path]
x, z = points[0]
start = f"{base}#walk={61.123-z/111430:.7f},{29.86+x/53890:.7f},202,5"
out = Path('.cache/walk-'+local_walk if local_walk else '.cache/walk-kni' if kni else '.cache/walk-novostroyek' if wing else '.cache/walk-monument' if monument else '.cache/walk-gardens' if gardens else '.cache/walk-gagarina' if office else '.cache/walk-fair' if fair else '.cache/walk-square' if square else '.cache/walk-upper' if upper else '.cache/walk-bathhouse' if bath else '.cache/walk-school' if school_street else '.cache/walk-terraces' if terraces else '.cache/walk-central' if central else '.cache/walk-creek' if creek else '.cache/walk-plots' if plots else '.cache/walk-shore' if shore else '.cache/walk-pond' if pond else '.cache/walk-north' if north else '.cache/walk-lane' if lane else '.cache/walk-hill' if hill else '.cache/walk-woods' if woods else '.cache/walk-east' if east else '.cache/walk-station' if station else '.cache/walk')
out.mkdir(exist_ok=True, parents=True)
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width": 800, "height": 500}, reduced_motion="reduce")
    page.on('pageerror', lambda e: errors.append(str(e)[:250]))
    # The page looks for its files in the browser's cache only (src/downloads.js). One that has left it is no fault.
    page.on('console', lambda m: errors.append(m.text[:256]) if m.type == 'error' and 'ERR_CACHE_MISS' not in m.text else None)
    ignore_real_mouse(page)
    page.goto(start)
    # A busy computer can take over half a minute.
    page.wait_for_selector('#loading', state='detached', timeout=95000)
    page.locator('#world').click(position={"x": 350, "y": 210})
    page.wait_for_function('!!document.pointerLockElement')
    # Sweep through the full turn in mouse samples, as a real swipe would.
    page.evaluate("""() => {
      window.swipe = radians => {
        let pixels = Math.round(radians/.0023)
        while(pixels){
          const dx=Math.sign(pixels)*Math.min(Math.abs(pixels),24)
          document.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',movementX:dx}))
          pixels -= dx
        }
      }
    }""")
    walk = """targets=>{
      const state=()=>JSON.parse(render_game_to_text())
      const key=(event,key)=>window.dispatchEvent(new KeyboardEvent(event,{key}))
      const records=[]
      const run=(x,z,fast=true)=>{
        const a=state(), dx=x-a.x, dz=z-a.z
        if(a.mode!=='walk'||!a.mouseLocked)throw new Error('Walk lost mouse control')
        const yaw=Math.atan2(dx,-dz)-a.heading*Math.PI/180
        const turn=Math.atan2(Math.sin(yaw),Math.cos(yaw))
        swipe(turn)
        if(fast)key('keydown','Shift')
        key('keydown','w')
        advanceTime((fast?125:263)*Math.hypot(dx,dz))
        key('keyup','w')
        key('keyup','Shift')
        advanceTime(480)
        const b=state()
        return {...b,error:Math.hypot(b.x-x,b.z-z)}
      }
      for(const [x,z] of targets){
        let b=run(x,z), error=b.error
        // Bushes slow the walker down. Keep going, but only while it really gets closer.
        for(let more=0;more<12&&error>.42;more++){
          const next=run(x,z), closer=next.error<.85*error
          b=next
          error=next.error
          if(!closer)break
        }
        // A runner skids on gravel and in sand. Walk the last few centimetres.
        for(let more=0;more<4&&error<=.42&&error>.06;more++){
          const next=run(x,z,false)
          if(next.error>=error)break
          b=next
          error=next.error
        }
        records.push({...b,error})
        if(error>.42)break
      }
      return records
    }"""
    records = []
    for i in range(1,len(points),6):
        group = page.evaluate(walk,points[i:i+6])
        records.extend(group)
        j = i+len(group)-1
        if group[-1]['error'] > .42:
            page.screenshot(path=out/'obstruction.jpg')
            raise AssertionError((j,points[j],group[-1]))
        if local_walk or kni or wing or monument or gardens or office or fair or square or upper or bath or school_street or terraces or central or creek or plots or shore or pond or north or hill or woods or lane or j in (30,36,42,48,54,84,108,len(points)-1) or (east and j in (6,12,18,24,60,66,72)):
            page.screenshot(path=out/f'node-{j:03d}.jpg')
    assert len(records)==len(points)-1 and not errors,errors
    if local_walk:
        levels = [r['elevation'] for r in records]
        if local_walk == 'hotel':
            print('Hotel approach, landing and return',levels[9:16])
            assert abs(levels[12]-26.17)<.02,levels
            assert all(abs(a-b)<.025 for a,b in zip(levels[9:12],levels[15:12:-1])),levels
        if local_walk == 'bar-steps':
            for first, count, rise in [(0,16,.154), (first_long,40,.15)]:
                outbound=levels[first:first+count]
                assert all(abs(b-a-rise)<.005 for a,b in zip(outbound,outbound[1:])),outbound
                assert outbound==levels[::-1][first+1:first+1+count], levels
            assert max(r['error'] for r in records)<.10, max(records,key=lambda r:r['error'])
            print('Lane and return, 16 lower and 40 upper steps',levels[0],levels[first_long+39],levels[-1])
        if local_walk == 'deliveries':
            for start in landings:
                flight = levels[start:start+15]
                assert abs(flight[7]-20.203)<.005,flight
                assert all(abs(b-a-.164)<.006 for a,b in zip(flight,flight[1:8])),flight
                assert flight == flight[::-1],flight
            assert max(r['error'] for r in records)<.12,records
        if local_walk == 'marsh-bridge':
            outbound = levels[1:14]
            assert abs(outbound[3]-13.406) < .02 and outbound[3:6] == [outbound[3]] * 3, levels
            assert all(.13 < b-a < .2 for a, b in zip(outbound, outbound[1:4])), levels
            assert all(.13 < a-b < .2 for a, b in zip(outbound[5:], outbound[6:])), levels
            assert outbound == levels[17:30][::-1], levels
            assert max(r['error'] for r in records)<.12, records
        if local_walk == 'retail':
            assert sum(abs(y - 17.024) < .025 for y in levels) >= 2, levels
        if local_walk in ('rovnoye','retail'):
            assert max(r['error'] for r in records) < .16, records
        if local_walk=='pond-fork':
            assert levels[9]-levels[0] > 3.1 and levels[-1] < 17.7, levels
            assert max(r['error'] for r in records) < .12, records
        if local_walk=='fountain':
            assert levels[-1]-levels[0]>3.5, levels
            assert max(r['error'] for r in records)<.12, records
        if local_walk=='nov-yards':
            assert levels[1]<23 and levels[-1]>31, levels
            assert max(r['error'] for r in records) < .12, records
        if local_walk=='beach-east':
            assert levels[0] > 51 and min(levels) < 44.5 and levels[-1] > 51, levels
            assert max(r['error'] for r in records) < .12, records
        if local_walk=='beach-access':
            assert levels[0] > 49 and min(levels) > 44 and levels[-1] < 44.6, levels
            assert max(r['error'] for r in records) < .12, records
        if local_walk=='church-track':
            assert levels[0]<17 and 25<levels[len(points)-9]<27.5 and levels[-1]>36.8, levels
        if local_walk=='church':
            for k in range(6):
                assert abs(levels[2+k]-(26.25+.157*(k+1)))<.02,levels
                assert abs(levels[2+k]-levels[14-k])<.02,levels
            assert levels[-1] - levels[-6] > 6,levels
            # One waypoint is on the very edge of a drawn tread.
            assert all(abs(a-b)<.2 for a,b in zip(levels[-11:-6],levels[:-6:-1])),levels
        if local_walk=='church-ridge':
            assert max(levels)>37 and max(levels)-min(levels)>.3, levels
        if local_walk=='granite-field':
            assert min(levels)>11.6 and max(levels)<14 and max(levels)-min(levels)>.7, levels
        print(local_walk, len(records), 'legs', min(levels), 'to', max(levels), 'm')
    if kni:
        h = [r['elevation'] for r in records]
        # Street panoramas show the highway level from No. 10 to the shelter.
        assert max(h[:pad]) - min(h[:pad]) < .8 and abs(h[pad]-26.9)<.25,h[:16]
        assert 4.1 < h[ridge]-h[ridge+2] < 5.4, h[ridge:ridge+4]
        assert all(abs(h[ridge+i]-h[ridge+6-i])<.055 for i in range(3))
        print("KNI loop, garden gates, Vulkan, dormitory drive and return",h[pad],h[ridge])
    if wing:
        h=[r['elevation'] for r in records]
        up=h[first:first+len(flights)]
        down=h[first+len(flights)+1:first+2*len(flights)+1]
        assert abs(up[0]-20.02)<.01 and abs(up[-1]-23.66)<.01,up
        assert all(abs(a-b)<.012 for a,b in zip(up,down[::-1])),(up,down)
        assert all(abs(a-b)<.013 or .147<a-b<.17 for a,b in zip(up[1:],up)),up
        assert max(r['error'] for r in records)<.08
        print('Novostroyek 4, lower flight, terrace and main door',up[0],up[17],up[-1],h[-1])
    if monument:
        h=[r['elevation'] for r in records]
        assert abs(h[3]-20.227)<.007 and min(h)<14.4,h
        up=h[stairs-1:stairs+6]
        down=h[descent-1:descent+3]
        assert all(abs(v-u-.172)<.012 for u,v in zip(up,up[1:])),up
        assert all(abs(v-u+.153)<.012 for u,v in zip(down,down[1:])),down
        print("Supermarket door, road dip, terrace, two stairways",h[3],min(h),up,down)
    if gardens:
        h = [r['elevation'] for r in records]
        assert h[0] > h[2]+1 and h[15] > h[4]+4, h
        assert abs(h[4]-h[10])<.04 and abs(h[15]-h[21])<.04, h
        assert max(r['error'] for r in records)<.08
        print('Garden road, both spurs and return',h[0],h[4],h[15],h[-1])
    if office:
        heights = [r['elevation'] for r in records]
        assert abs(heights[1]-21.678)<.01
        climb=heights[first:first+19]
        assert all(abs(v-u-.208)<.02 for u,v in zip(climb,climb[1:])),climb
        assert abs(heights[first+19]-climb[-1])<.05
        descent = heights[first+20:first+39]
        assert max(abs(a-b) for a,b in zip(climb,descent[::-1]))<.02, (climb,descent)
        print('Reached the hall door and climbed and descended all 19 treads at 5A')
    if fair:
        steps = [v['elevation'] for v in records[23:26]]
        assert all(.11 < v-u < .16 for u, v in zip(steps, steps[1:])), steps
        assert all(r['mouseLocked'] and r['mode'] == 'walk' for r in records)
        print("Crossed all three openings between stalls and climbed the shop steps", steps)
    if square:
        heights = [r['elevation'] for r in records]
        for start, count, rise in checks:
            flight = heights[start:start+count]
            assert all(abs(v-u-rise)<.03 for u,v in zip(flight,flight[1:])),flight
        assert abs(max(heights)-21.65)<.01 and max(v['error'] for v in records)<.06
        print("Circled the bust and checked both staircases",len(checks),"flights")
    if upper:
        h = [r["elevation"] for r in records]
        assert 5.83 < h[crest] - h[0] < 6.48 and abs(h[0]-h[-1]) < .04, h
        assert all(b>a for a,b in zip(h[:crest], h[1:crest+1])), h[:crest+1]
        assert .07 < h[threshold]-h[threshold-3] < .12
        assert abs(h[threshold]-h[threshold-1])<.01
        assert max(r["error"] for r in records)<.12
        print("Highway, fork, playground and return",h[0],h[crest],h[-7],h[-1])
    if bath:
        h = [r['elevation'] for r in records]
        for idx, (start, count) in enumerate(flights):
            t = h[start:start+count]
            print("Bathhouse treads", t)
            sign = 1 if idx < 2 else -1
            assert all(.135 < sign*(b-a) < .19 for a,b in zip(t,t[1:])), t
        assert 4.75 < max(h)-h[-1] < 5.25 and max(r['error'] for r in records) < .09
    if school_street:
        h=[v['elevation'] for v in records]
        assert h[4]<21.1 and h[1]>21.6, h[:8]
        assert h[junction-1]<24 and 25.9<h[junction+1]<27 and h[junction+8]>28.45, h
        assert max(v['error'] for v in records)<.12
        print("Drive, fork, upper yard",h[junction-1],h[junction+1],h[junction+8])
    if terraces:
        h = [v['elevation'] for v in records]
        steps = h[first_tread:first_tread+11]
        assert all(.105 < b-a < .195 for a,b in zip(steps,steps[1:])), steps
        kiosk = h[11:15]
        assert all(.12 < b-a < .18 for a,b in zip(kiosk,kiosk[1:])), kiosk
        assert .55 < h[15]-h[9] < .95 and h[-1] > 21, h
        print("Kiosk and upper flight", kiosk, steps)
    if central:
        levels = [v['elevation'] for v in records]
        assert all(abs(h-22.17)<.02 for h in levels[-15:-3]), levels
        print("Largest deviation",max((v['error'],points[k+1]) for k,v in enumerate(records)))
        assert min(levels)<22.3 and max(levels)>33.5 and max(v['error'] for v in records)<.1, levels
    if creek:
        heights = [v['elevation'] for v in records]
        assert 10.28 < heights[8] < 10.35 and abs(heights[8]-heights[22]) < .02, heights
        assert heights[11] > 11.63 and heights[13] > 11.66, heights
        assert heights[32] - heights[28] > 4.5 and heights[-1]>17.4, heights
        assert max(r['error'] for r in records) < .1
    if plots:
        heights = [v['elevation'] for v in records]
        for first, n in climbs:
            values = heights[first-1:first+n]
            print("Garden steps",values)
            assert all(.025 < b-a < .225 for a,b in zip(values,values[1:])), values
        assert 6.35 < heights[-1] - heights[0] < 7.3
        assert max(v['error'] for v in records) < .15
    if shore:
        heights = [v['elevation'] for v in records]
        assert max(heights) - min(heights) > 7, heights
        assert max(r['error'] for r in records) < .14, max(records, key=lambda r: r['error'])
        print('Lake road and pavement elevation range', min(heights), max(heights))
    if pond:
        h = [v['elevation'] for v in records]
        assert 8.77 < h[1]-h[4] < 9.26 and 8.77 < h[-3]-h[-6] < 9.26, h
        for entry in (len(top) + 9, len(top) + len(path) + 2):
            assert 1.61 < abs(h[entry]-h[entry+1]) < 1.88, h
        print("Pond stair descent and return climb",round(h[1]-h[4],2),round(h[-3]-h[-6],2))
    if north:
        heights = [v['elevation'] for v in records]
        assert 11.8 < heights[-1]-heights[0] < 14
        print("Garage road climb",round(heights[-1]-heights[0],2))
    if lane:
        levels=[v['elevation'] for v in records]
        print("Lane and entry elevations",levels)
        for first, sign in ((stair_start-1, 1), (stair_end, -1)):
            changes = [sign * (levels[j+1] - levels[j]) for j in range(first, first+7)]
            assert all(.06 < delta < .205 for delta in changes), changes
    if hill:
        levels=[v['elevation'] for v in records]
        print("Rock and rear path elevations",levels)
        assert 28.2 < levels[7] < 28.78 and 20.8 < levels[-1] < 21.9
        assert all(21 < h < 22.65 for h in levels[13:-1])
    if east:
        steps = [v['elevation'] for v in records[1:41]]
        rise = steps[-1] - records[0]['elevation']
        print('Climb in metres', round(rise,2), 'over', len(steps), 'treads')
        assert 5.75 < rise < 6.42 and all(.1 < b-a < .2 for a,b in zip(steps,steps[1:])), steps
        for first, count in [(61,3),(68,4)]:
            levels = [v['elevation'] for v in records[first:first+count]]
            assert all(.11 < b-a < .19 for a,b in zip(levels,levels[1:])), levels
            print('Courtyard treads', levels)
    if woods:
        # No sudden climb onto the end of the rock or through the wall.
        h = [v['elevation'] for v in records]
        assert 28.28 < h[10] < 28.74 and max(h[24:]) < 26.6, h
        print("Ridge bend and inner bay readings", h[10:13], h[-3:])
        # From this room the gravel route ends facing a solid divider.
        # Turn towards it, test the stop, climb its 1.16 m wide top and
        # drop into the next room.
        attempt = page.evaluate("""()=>{
          const read=()=>JSON.parse(render_game_to_text())
          const turn=(29-read().heading)*Math.PI/180
          const send=(event,key)=>window.dispatchEvent(new KeyboardEvent(event,{key}))
          swipe(turn)
          send('keydown','w')
          advanceTime(1180)
          const frames=[read()]
          send('keydown',' ')
          send('keyup',' ')
          for(let i=0;i<14;i++){advanceTime(90);frames.push(read())}
          send('keyup','w')
          advanceTime(470)
          return frames.concat(read())
        }""")
        offset = [c*(v['x']-1096)+s*(v['z']-211) for v in attempt]
        assert -.7 < offset[0] < -.6 and attempt[0]['elevation'] < 26.6 and offset[-1] > 1.45, offset
        assert any(abs(u) < .58 and v['jump'] == 0 and abs(v['elevation']-28.04) < .04
                   for u, v in zip(offset, attempt)), [(v['elevation'], v['jump']) for v in attempt]
        assert attempt[-1]['jump'] == 0 and attempt[-1]['elevation'] < 26.6
        assert all(v['mouseLocked'] for v in attempt) and not errors, errors
        print('Stopped at the wall, stood on top and dropped into the next bay')
        page.screenshot(path=out/'landing.jpg')
    if station:
        h = [v['elevation'] for v in records]
        climb=h[15:28]
        assert all(.061 < b-a < .089 for a,b in zip(climb,climb[1:])),climb
        assert all(abs(a-b)<.01 for a,b in zip(climb,h[29:42][::-1])),h
        h=h[:14]+h[44:]
        assert h[0] > h[4]+1.12 and h[5]<h[6]<h[7],h
        assert h[9]>h[10]>h[11] and h[13]<h[14]<h[15],h
        assert h[16]>h[17]>h[18] and h[18]<h[19]<h[20],h
        print("Platform and island readings",h)
    (out/'positions.json').write_text(json.dumps(records,indent=2))
    print('Walked',len(records),'segments. Largest waypoint error in m',round(max(s['error'] for s in records),3))
    print('Arrived at',records[-1]['x'],records[-1]['z'])
    browser.close()


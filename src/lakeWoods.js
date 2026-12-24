// The wood along the lake road, from the last garages to the trail behind the beach.
// What stands here comes from street views of September 2025, taken every few metres:
// a closed stand of slim pines, spruces and birches right up to the verge, saplings and long
// grass under them, and a boulder where a side track leaves. The exact trees are an estimate.
// Beside the lake, where two views of January 2017 were matched, the older planting stays.
import { streetLine } from './streetLine.js'
import { roadIndex } from './roads.js'
import { beachClearing, shoreOpening } from './shoreAccess.js'
import { vergeCoord } from './okunovkaVerge.js'

const { abs, sin, cos, hypot, min, max, floor } = Math

// The same points as in the map, so that this module needs no map data.
export const lakeRoad = [
  [-299.2, -571.9], [-311.5, -611.4], [-325.7, -667.2], [-328.7, -677.3], [-339.3, -708.5], [-349.2, -733.2],
  [-364.1, -766], [-375.9, -791], [-384.8, -815.9], [-396.8, -838.2], [-419.4, -872.9], [-429.5, -887.4],
  [-436.7, -897.9], [-461.3, -935], [-471.2, -957.9], [-481.5, -989.2], [-500.6, -1051.1], [-536.4, -1117.7],
  [-558.1, -1168.8], [-577.2, -1214.4], [-593.9, -1264.9], [-597.4, -1303.4], [-601.9, -1323.4], [-607.2, -1345.6],
  [-619.3, -1372.9], [-626.8, -1386.5], [-636.2, -1399.8], [-650, -1413.9], [-671.8, -1438.4], [-700.9, -1471.8],
  [-718.9, -1492.6], [-741.3, -1509.8], [-751.3, -1518.3], [-777.7, -1543.5], [-793.6, -1560.3], [-800.6, -1568.3],
  [-808.4, -1578.8], [-814.8, -1589.6], [-829.6, -1621], [-841.3, -1649.1], [-844.3, -1661], [-846, -1672.3],
  [-846.2, -1683.1], [-844.6, -1694.2], [-842, -1710.1],
]
const road = streetLine(lakeRoad)
// Metres from the first garages, and metres to the right of the middle, walking to the lake.
export const { length: woodLength, spot: woodSpot, along: alongWood } = road
// The trail that goes on through the wood behind the car park, as far as the granite.
const trail = streetLine([[-828, -1582.3], [-866.8, -1594.3], [-909.5, -1600.1], [-949.6, -1621.6], [-971.4, -1630.3], [-989.9, -1643.5], [-1031.4, -1692]])
const trailEnd = 196
const reach = 27
export const woodBox = [-1012, -1745, -272, -640]
const [west, north, east, south] = woodBox

// The stretch with the ditch and the view over the lake.
export function lakeView(x, z) {
  if (x < -760 || x > -590 || z < -1520 || z > -1350) return false
  const [u, w] = vergeCoord(x, z)
  return u > -37 && u < 97 && w > -15.5 && w < 40
}

// The survey has one tree every 55 m² here. This wood replaces them.
export function woodClearing(x, z) {
  if (x < west || x > east || z < north || z > south || lakeView(x, z)) return false
  if (x < -828 && besideTrail(x, z, 21)) return true
  const [s, off] = alongWood(x, z)
  return s > 96 && Math.abs(off) < reach - 1 && !beachSide(s, off)
}
function besideTrail(x, z, width) {
  const [s, off] = trail.along(x, z)
  return s > 8 && s < trailEnd && Math.abs(off) < width
}
// Between the ditch and the car park the lake side is the beach.
const beachSide = (s, off) => s > 1018 && s < 1160 && off < 0

function dice(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// How the surface changes on the way: [s, half the width that carries traffic].
// Worn asphalt as far as 740, packed dirt to 1050, old pale asphalt by the beach, then a track.
const widths = [[96, 2.45], [250, 1.95], [420, 2], [620, 2], [715, 2.1], [770, 2.9], [815, 2.9], [925, 2.45], [975, 2.25], [1035, 2.5], [1070, 3.05], [1140, 3.05], [1165, 2.1], [1200, 1.6]]
export function laneHalf(s) {
  if (s <= widths[0][0]) return widths[0][1]
  for (let i = 1; i < widths.length; i++) if (s < widths[i][0]) {
    const [a, p] = widths[i - 1], [b, q] = widths[i]
    return p + (q - p) * (s - a) / (b - a)
  }
  return widths.at(-1)[1]
}
export const surfaceAt = (s) => s < 742 ? 'asphalt' : s < 1048 ? 'gravel' : s < 1146 ? 'asphalt' : 'earth'
export function woodSurface(x, z) {
  if (x < west || x > east || z < north || z > south) return
  const [s, off] = alongWood(x, z)
  if (s < 96 || s > woodLength || Math.abs(off) > 3.6) return
  return Math.abs(off) < laneHalf(s) + .25 ? surfaceAt(s) : 'litter'
}

// Boulders as [s, off, radius]. The pale one and its mossy neighbours stand where the side
// track leaves (2025). The rest are small stones by the road, an estimate.
const big = [[243.2, 5.35, .78], [244.3, 6.75, .72], [242, 6.5, .42], [245.5, 5.6, .3], [240.7, 7.6, .55]]
function lakeBlocks(lanes) {
  const rand = dice(61507), blocks = []
  const add = (s, off, r) => {
    const [x, z] = woodSpot(s, off)
    blocks.push({ x, z, r, spin: 6.283 * rand(), flat: .55 + .28 * rand(), deep: .8 + .3 * rand(), cut: 0 })
  }
  for (const [s, off, r] of big) add(s, off, r)
  while (blocks.length < 74) {
    const s = 180 + (woodLength - 190) * rand(), off = (rand() < .5 ? -1 : 1) * (4.6 + 19 * rand() ** 1.3), r = .14 + .68 * rand() ** 2.8
    const [x, z] = woodSpot(s, off)
    if (!woodClearing(x, z) || beachClearing(x, z, 2) || Math.abs(alongWood(x, z)[1]) < 4.2 + r || lanes.blocked(x, z, null, r + .4)) continue
    add(s, off, r)
  }
  return blocks
}
// The felled birch by the shaded dip, both ends as [s, off].
export const birchLog = { a: [968.4, -3.75], b: [972.5, -4.05], r: .13 }

// What grows where: shares of pine, spruce and birch, the rest being alder, aspen and rowan.
function mixAt(s, right) {
  if (s < 200) return [.34, .16, .38]
  if (s < 560) return [.5, .24, .16]
  if (s < 740) return right ? [.26, .4, .26] : [.36, .42, .14]
  if (s < 870) return right ? [.3, .56, .08] : [.34, .22, .34]
  if (s < 1180) return right ? [.36, .4, .16] : [.2, .3, .3]
  return [.46, .38, .12]
}

// Kinds: 0/1 birch, 2 alder, 3 aspen, -1 to -3 spruce, -4 pine. `stems` stand by the road and
// stop a walker. `near` is how far off a tree is drawn as a model, as a share of the usual.
const plans = new WeakMap()
export function lakeWood(data) {
  const { roads, buildings = [] } = data
  if (plans.has(roads)) return plans.get(roads)
  const plan = { stones: [], stems: [], trees: [], saplings: [], tufts: [], ferns: [] }
  plans.set(roads, plan)
  if (!roads.some(([line]) => line[0][0] === lakeRoad[0][0] && line[0][1] === lakeRoad[0][1])) return plan
  const lanes = roadIndex(roads), rand = dice(33871), { stems, trees, saplings, tufts, ferns } = plan
  const stones = plan.stones = lakeBlocks(lanes), cells = new Map()
  const sheds = buildings.map(([, ring]) => ring).filter((ring) => ring[0][0] > -380 && ring[0][0] < -280 && ring[0][1] < -600 && ring[0][1] > -740)
    .map((ring) => { const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]); return [min(...xs), min(...zs), max(...xs), max(...zs)] })
  const cell = (x, z) => floor(x / 4) * 4096 + floor(z / 4)
  const spaced = (x, z, gap) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      if (cells.get(cell(x + 4 * i, z + 4 * j))?.some(([a, b]) => hypot(a - x, b - z) < gap)) return false
    return true
  }
  const open = (x, z, gap) => !lakeView(x, z) && !beachClearing(x, z, gap) && !shoreOpening(x, z) &&
    sheds.every(([a, b, c, d]) => x < a - gap || x > c + gap || z < b - gap || z > d + gap) &&
    stones.every((b) => abs(b.x - x) > b.r + .3 || hypot(b.x - x, b.z - z) > b.r + .3)
  const step = 2.95
  function stand(line, from, to, narrow, rows) {
    for (let s = from; s < to; s += step) for (const side of [-1, 1])
      for (let row = 0; row < rows; row++) {
        const d = s + step * rand(), pick = rand(), size = rand(), kind = rand(), sort = rand(), turn = rand()
        const track = narrow || s > 1160
        const off = side * ((track ? 2.7 : 4.25) + row * step + step * rand() * (row ? 1 : .7))
        if (!narrow && (s < 180 && turn > .55 || beachSide(d, off))) continue
        // Thinner away from the road, where only the trunks in front are seen.
        if (pick > (row < 2 ? .8 : row < 4 ? .66 : .46)) continue
        const [x, z] = line.spot(d, off)
        if (x < west + 4) continue
        const across = Math.abs(line.along(x, z)[1])
        if (across < (track ? 2.6 : 4.15) || !open(x, z, 1.6) || !spaced(x, z, row < 2 ? 1.5 : 1.9)) continue
        const [pine, spruce, birch] = mixAt(narrow ? 1300 : d, side > 0)
        let k, h, r
        if (kind < pine) { k = -4; h = 16.4 + 5.6 * size; r = .0092 * h }
        else if (kind < pine + spruce) { k = -1 - floor(sort * 3); h = size < .36 ? 1.6 + 9 * size : 8.5 + 10.5 * size; r = .0092 * h }
        else if (kind < pine + spruce + birch) { k = floor(sort * 2); h = 9.6 + 6.4 * size; r = .0095 * h }
        else { k = 2 + floor(sort * 2); h = 5.4 + 6.2 * size; r = .0095 * h }
        if (lanes.blocked(x, z, null, max(1.75, min(2.6, h * .15)))) continue
        // Slim birches let the boulders by the side track be seen.
        if (k < 0 && hypot(x - stones[0].x, z - stones[0].z) < 7.5) { k = floor(sort * 2); h = 9 + 4 * size; r = .0095 * h }
        const id = cell(x, z)
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id).push([x, z])
        const near = row < 2 ? .72 : row < 4 ? .52 : .4
        ;(across < 9.5 && h > 5 ? stems : trees).push({ x, z, h, r, k, near })
      }
  }
  stand(road, 100, woodLength + 6, false, 8)
  stand(trail, 10, trailEnd, true, 6)
  // Saplings of rowan, alder and birch in the light by the road, then ferns, grass and shoots.
  for (let i = 0; i < 17500; i++) {
    const narrow = i >= 15000, line = narrow ? trail : road
    const s = narrow ? 10 + (trailEnd - 10) * rand() : 100 + (woodLength - 98) * rand(), side = rand() < .5 ? -1 : 1, spread = rand(), size = rand(), sort = rand(), pick = rand()
    const track = narrow || s > 1160, from = track ? 1.75 : 3.25
    if (!narrow && beachSide(s, side)) continue
    const off = side * (from + 17 * spread ** 2.1), [x, z] = line.spot(s, off), across = Math.abs(line.along(x, z)[1])
    if (across < from || !open(x, z, .7)) continue
    const patch = sin(x * .19 + z * .27) + cos(x * .13 - z * .22)
    if (pick < .085) {
      if (across < 4.6 || lanes.blocked(x, z, null, 1.3)) continue
      const h = 1 + 3.6 * size ** 1.4
      saplings.push([x, z, h, sort < .24 ? -1 - floor(sort * 12) : floor(sort * 4)])
    } else if (lanes.blocked(x, z, null, .16)) continue
    else if (across < from + 1.7) tufts.push([x, z, .12 + .3 * size, pick < .6])
    else if (patch > .55 && pick < .34) ferns.push([x, z])
    else if (patch > -.9 && pick < .78) tufts.push([x, z, .14 + .34 * size, pick < .5])
  }
  return plan
}

// Blueberry and lingonberry on the mossy floor behind the grass.
export const lakeHeath = [[100, 460], [460, 740], [740, 905], [1160, 1289]].map(([from, to]) => {
  const spots = [from, (from + to) / 2, to].map((s) => woodSpot(min(s, woodLength)))
  const xs = spots.map((p) => p[0]), zs = spots.map((p) => p[1])
  return {
    box: [min(...xs) - 16, min(...zs) - 16, max(...xs) + 16, max(...zs) + 16],
    keep: (x, z) => {
      const [s, off] = alongWood(x, z), d = Math.abs(off)
      return s >= from && s < to && d > (s > 1160 ? 2.4 : 5) && d < 15 && !lakeView(x, z) && !beachClearing(x, z, 1)
    },
    open: .17,
    bare: true,
    low: true,
  }
})

// The strip of road is wider than the lane that is left of it. Needles, soil and grass have
// closed in over the rest. World metres in `place`, metres from the middle in `away`.
export const lakeLane = `
  if(place.y< -636. && place.x< -300.){
    float north=smoothstep(636.,690.,-place.y);
    // How far along, near enough for the change of surface.
    float d=-place.y;
    float dirt=smoothstep(1222.,1246.,d+9.*(stone-.4))*(1.-smoothstep(1503.,1513.,d+5.*(stone-.4)));
    float shaded=smoothstep(1385.,1440.,d);
    float pebbled=smoothstep(1330.,1395.,d)*(1.-smoothstep(1428.,1446.,d));
    float track=smoothstep(1572.,1590.,d);
    float half0=mix(2.42,1.96,smoothstep(690.,790.,d));
    half0=mix(half0,2.9,smoothstep(1215.,1262.,d));
    half0=mix(half0,2.45,smoothstep(1330.,1400.,d));
    half0=mix(half0,3.05,smoothstep(1500.,1522.,d));
    half0=mix(half0,1.58,track);
    float away=abs(uv.x-.5)*6.91;
    vec2 q=place;
    float clods=texture2D(aggregate,q*.31).g;
    float fine=texture2D(aggregate,q*1.27).r;
    float broad=texture2D(map,q*.061).g;
    float ragged=away-half0+.34*sin(uv.y*3.1+step(.5,uv.x)*2.3)*sin(uv.y*1.27)+1.15*(clods-.3)+.5*(fine-.3);
    // Old asphalt, bleached and dusted with sand where the pines lean over it.
    vec3 old=mix(vec3(.35,.327,.298),vec3(.45,.4,.342),smoothstep(.3,.62,broad+.3*(clods-.3)));
    old=mix(old*(.4+.8*coat+.5*fine),tar*vec3(1.75,1.66,1.52),.62)*(.84+.34*dust);
    vec3 pink=mix(vec3(.43,.336,.276),vec3(.42,.366,.316),pebbled);
    pink=mix(pink,vec3(.3,.218,.162),shaded*(1.-pebbled)*.7);
    float ruts=1.-smoothstep(.12,.52,abs(away-.86+.1*sin(uv.y*2.2)));
    pink*=(.56+.92*fine+.5*clods)*(.93+.14*ruts);
    pink=mix(pink,pink*vec3(1.22,1.24,1.26)+.03,smoothstep(.42,.6,clods+.25*fine)*(.3+.5*pebbled));
    vec3 lane=mix(old,pink,dirt);
    vec3 earth=vec3(.24,.17,.112)*(.42+1.25*fine+.6*clods);
    lane=mix(lane,earth,track);
    // Pools of needles blown against the edge, then grass coming through them.
    vec3 needles=mix(vec3(.3,.204,.13),vec3(.4,.29,.19),fine)*(.45+.95*clods+.7*fine);
    float green=smoothstep(.55,1.35,ragged+.9*(broad-.4)+.35*(clods-.3));
    vec3 turf=mix(vec3(.17,.23,.06),vec3(.27,.31,.1),fine)*(.42+1.1*clods+.75*fine);
    turf*=mix(vec3(1.),vec3(1.5,1.02,.62),season.y)*mix(vec3(1.),vec3(.9,1.2,.8),season.x);
    vec3 beside=mix(needles,turf,green*.86);
    vec3 soil=mix(lane,beside,smoothstep(-.12,.3,ragged));
    diffuseColor.rgb=mix(diffuseColor.rgb,soil,north);
    if(ragged>1.12+.5*clods && north>.5)discard;
    worn=mix(worn,.95,north);
  }`

// The floor of the wood: moss and needles, with grass where light comes in by the road.
export const lakeFloor = `
      if(rockP.x> -1040. && rockP.x< -250. && rockP.z> -1770. && rockP.z< -625.){
        vec2 p=rockP.xz;
        // The map leaves most of this wood unmarked. Only sand and bare rock are not its floor.
        float wood=(1.-max(weights.y,weights.z))*(1.-sandFill)*mix(.55,1.,close);
        wood*=smoothstep(-1040.,-1000.,p.x)*(1.-smoothstep(-300.,-250.,p.x))*smoothstep(625.,665.,-p.y)*(1.-smoothstep(1735.,1770.,-p.y));
        float clump=texture2D(grass,p*.131).g;
        float duff=texture2D(floorMap,p*.213).g;
        float fine=texture2D(floorMap,p.yx*.71).r;
        float broad=noise(p*.17)*.6+noise(p*.47+3.)*.4;
        float cushion=noise(p*1.9+11.)*.6+.7*clump;
        // Moss in cushions, brown needles between them, and grass where the light comes in.
        float mossy=smoothstep(.42,.66,.62*broad+.38*cushion+.4*(duff-.3));
        float grassy=smoothstep(.58,.76,noise(p*.061+7.)+.5*(clump-.3)+.25*(broad-.5));
        // Lighter than the soil itself, as the trees overhead are drawn without shade.
        vec3 bed=mix(vec3(.262,.196,.124),vec3(.17,.232,.058),mossy);
        bed=mix(bed,vec3(.258,.3,.09),grassy*.8);
        bed*=clamp(.02+1.35*duff+1.1*fine+.75*clump*(1.-.4*mossy),.26,1.55);
        float near=1.-smoothstep(14.,34.,vViewPosition.z);
        if(near>.0){
          vec3 bits=texture2D(litterMap,p*.37).rgb, more=texture2D(litterMap,mat2(.29,.21,-.21,.29)*p).rgb;
          bed*=mix(1.,.5+.5*bits.r,near*.8);
          bed=mix(bed,vec3(.35,.24,.13)*(.5+fine),near*(1.-.7*mossy)*.6*max(bits.g,more.g));
          bed=mix(bed,mix(vec3(.4,.27,.1),vec3(.74,.35,.06),season.y)*(.6+fine),near*max(bits.b*.45,more.b*season.y));
        }
        bed*=mix(vec3(1.),vec3(1.24,.93,.7),season.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,bed,wood*.88*(1.-season.z*.8));
        woods*=1.-.6*wood;
      }`

export function lakeWoods({ H, data, plants, rod, frame }) {
  const { stems, trees, saplings, tufts, ferns } = lakeWood(data)
  let seed = 90533
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const { x, z, h, k, near } of [...stems, ...trees]) plants.trees.push([x, z, h, k, 0, undefined, near])
  for (const [x, z, h, k] of saplings) {
    if (h > 2.3 || k < 0) plants.trees.push([x, z, h, k, 0, undefined, .3])
    else plants.shrubs.push(x, H(x, z) - .05, z, h * .8, 4 + floor(rand() * 4), rand() * .6, rand() * .7, rand())
  }
  for (const [x, z, h, stalks] of tufts) {
    const y = H(x, z) - .01
    if (stalks) plants.meadow.push(x, y, z, h * .9)
    else plants.grass.push(x, y - .02, z, h)
  }
  for (const [x, z] of ferns) plants.shrubs.push(x, H(x, z) - .06, z, .34 + .36 * rand(), 5, .2 + .4 * rand(), rand() * .5, rand())
  if (!stems.length) return
  // A birch log with its sawn ends, and two stubs of branches.
  const at = ([s, off], rise) => {
    const [x, z] = woodSpot(s, off)
    return frame(x, H(x, z) + rise, z, 0).local(0, 0, 0)
  }
  const { a, b, r } = birchLog
  const from = at(a, r * .74), to = at(b, r * .74)
  rod(from, to, r, 0xc9c3b6)
  rod(from.clone().lerp(to, -.004), from.clone().lerp(to, .004), r * .97, 0xb48a5c)
  rod(from.clone().lerp(to, .996), from.clone().lerp(to, 1.004), r * .97, 0xb48a5c)
  for (const t of [.27, .61]) {
    const foot = from.clone().lerp(to, t)
    rod(foot, foot.clone().add({ x: .06, y: r + .09, z: .1 * cos(t * 9) }), .02, 0x6d6355)
  }
}

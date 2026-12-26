import { site } from './allotmentPlan.js'
import { shedDoor } from './yardDoors.js'

// The little loop off Priozerskoye before the level crossing. Long axes
// follow the mapped corners. In the 2019 view the house has grey sheets
// and a brick chimney. The 2025 view shows the gable beside the track.
const house = site(531.1, 753.05, 10.16, 8.1, -.414)
const shed = site(534.98, 734.22, 10.73, 5.89, 1.184)
const cabin = site(546.55, 758.43, 10, 5.16, 1.188)
export const crossingBuildings = new Map([[883918073, house], [883918072, shed], [1010803497, cabin]])
export const vergeRail = site(518.6, 757.4, 4.09, .095, -1.01)
// Across the fan of four tracks, normal to the western running line.
const span = site(564.6, 760.8, 24, .26, -.384)
export function underContactWire(x, z, margin = 0) {
  return (z - span.z) * Math.cos(span.a) - (x - span.x) * Math.sin(span.a) >= -margin
}
export const spanFeet = [-12, 12].map(u => site(...span.point(u, 0), .42, .42, span.a))

export function inCrossingYard(x, z) {
  return x > 476 && x < 564 && z > 720 && z < 769 + .86 * (x - 509) && x < 555 + .36 * (z - 760)
}

export function pastCrossingYard(road) {
  const [line, width, dirt] = road
  if (dirt || width !== 4 || line[0][0] !== 509.2 || line[0][1] !== 764.7) return road
  const lane = road.slice()
  lane[2] = true
  return lane
}

const trim = 0xeeeae0, glass = 0x38434a, zinc = 0x727778

function windowFrame(box, x, y, z, w, h) {
  box(x, y, z + .035, w + .17, h + .17, .098, trim)
  box(x, y, z + .091, w, h, .042, glass)
  box(x, y, z + .122, .048, h, .033, trim)
  box(x, y + .13 * h, z + .126, w, .052, .036, trim)
  box(x, y - h / 2 - .085, z + .092, w + .25, .058, .21, zinc)
}

// Roof sections run along local Z. Keep the shallow part over the
// west addition and the steep attic in a single, continuous profile.
function gable({ frame, garageBatches, solid, rod }, lot, y, profile, colour) {
  const f = frame(lot.x, y, lot.z, lot.a), { local: p, box } = f
  const end = lot.d / 2, lip = end + .32
  for (let i = 1; i < profile.length; i++) {
    const [u, h] = profile[i - 1], [v, k] = profile[i]
    const slope = (k - h) / (v - u)
    const x = i === 1 ? u - .32 : u, X = i === profile.length - 1 ? v + .32 : v
    const a = z => p(x, h + slope * (x - u), z)
    const b = z => p(X, k + slope * (X - v), z)
    garageBatches.cover(a(-lip), a(lip), b(-lip), zinc)
    rod(a(-lip), a(lip), .066, i === 1 ? zinc : 0x595c5c)
    if (i === profile.length - 1) rod(b(-lip), b(lip), .066, zinc)
    for (const side of [-1, 1]) {
      const z = end * side
      solid.face([p(u, .36, z), p(v, .36, z), p(v, k, z), p(u, h, z)], colour)
      rod(a(side * lip), b(side * lip), .09, trim)
    }
    // Narrow shadow lines along the siding, clipped to each roof plane.
    for (let level = .53; level < Math.max(h, k); level += .185) {
      const left = level > h ? u + (level - h) / slope : u
      const right = level > k ? v + (level - k) / slope : v
      if (right - left > .055) for (const s of [-1, 1])
        box((right + left) / 2, level, s * end, right - left, .018, .026, 0x899395)
    }
  }
  for (const [x, h] of [profile[0], profile.at(-1)]) {
    solid.face([p(x, .36, -end), p(x, .36, end), p(x, h, end), p(x, h, -end)], colour)
    for (let y = .53; y < h; y += .185) box(x, y, 0, .024, .02, lot.d, 0x899395)
  }
  return f
}

function cottage(ctx, y) {
  const { box, local: p } = gable(ctx, house, y, [[-5.08,2.98],[-3.22,3.52],[.66,6.92],[5.08,3.52]], 0xbcc6c4)
  // End facing the railway. The other windows and the door are estimates.
  for (const x of [-1.24, 1.98]) windowFrame(box, x, 1.92, 4.05, 1.42, 1.41)
  windowFrame(box, .66, 4.85, 4.05, .84, 1.18)
  const side = ctx.frame(...p(-5.08, 0, 0), house.a + Math.PI / 2)
  side.box(0, .76, .028, house.d, .81, .096, 0x8d8d87)
  side.box(0, 1.17, .069, house.d + .02, .13, .085, 0x984f40)
  for (let i = -13; i <= 13; i++) side.box(.29 * i, .76, .082, .021, .78, .027, 0x757573)
  windowFrame(side.box, -.68, 2.25, 0, .65, .43)
  const back = ctx.frame(...p(0, 0, -4.05), house.a + Math.PI)
  windowFrame(back.box, -1.94, 1.92, 0, 1.3, 1.41)
  box(-2, 5.56, .43, .51, 2.04, .56, 0x904636)
  box(-2, 6.62, .43, .66, .15, .7, 0x5f5146)
  shedDoor(ctx.frame(...p(-2.65, .26, -4.05), house.a + Math.PI), ctx.garageBatches, 1.04, 2.15, 0x63695e, 1)
}

function workshop(ctx, y) {
  const lot = site(shed.x, shed.z, shed.d, shed.w, shed.a - Math.PI / 2)
  const { local: p } = gable(ctx, lot, y, [[-2.945,2.66],[0,3.64],[2.945,2.66]], 0xb2b6b3)
  const { box } = ctx.frame(...p(-2.945, 0, 0), shed.a)
  box(0, .56, .026, shed.w, .5, .07, 0x626b6c)
  for (const s of [-1, 1]) ctx.rod(p(-3.02, .8, s * .82), p(-3.02, 1.87, 0), .055, 0x756d60)
  shedDoor(ctx.frame(...p(0, .12, shed.w / 2), lot.a), ctx.garageBatches, 3.27, 2.39, 0x757c7a, 2)
}

function portable({ frame, garageBatches, solid }, y) {
  const { box, local: p } = frame(cabin.x, y, cabin.z, cabin.a)
  const blue = 0x375f94, v = cabin.d / 2
  box(0, 1.72, 0, 10, 2.74, cabin.d, 0xd9dddb)
  for (const h of [.39, 3.09]) box(0, h, 0, 10.16, .17, cabin.d + .16, blue)
  // The old level slab cut through the front half of the corrugated
  // sheets. Close the space between their downslope and the top rail.
  const half = cabin.w / 2 + .08, reach = v + .08
  const edge = (x, z) => p(x, z > 0 ? 3.21 : 3.37, z)
  garageBatches.cover(edge(-half, reach), edge(half, reach), edge(-half, -reach), zinc)
  const fascia = (x, z, X, Z) => solid.face([p(x, 3.175, z), p(X, 3.175, Z), edge(X, Z), edge(x, z)], zinc)
  for (const k of [-1, 1]) {
    fascia(-k * half, k * reach, k * half, k * reach)
    fascia(k * half, k * reach, k * half, -k * reach)
  }
  // Carry the existing panel divisions round to the railway side.
  for (let x = -5; x <= 5; x += 2.5) {
    box(x, 1.73, v, .096, 2.69, .11, blue)
    box(x, 1.73, -v, .062, 2.66, .061, blue)
  }
  for (const k of [-1, 1]) box(5 * k, 1.73, 0, .061, 2.66, .05, blue)
  for (const x of [-3.8, 1.2]) {
    box(x, 1.54, v + .045, 1.14, 2.17, .083, blue)
    box(x, 1.54, v + .097, 1, 2.05, .05, 0xcdd4d4)
    box(x, .626, v + .127, .98, .182, .025, 0x939ca0)
    box(x, 2.644, v + .089, 1.21, .062, .221, blue)
    box(x + .4, 1.39, v + .15, .08, .18, .08, 0x464847)
  }
  for (const x of [-2.04, -.88, 3.6]) {
    // Seven pressed louvres set into the blue frame. The folds leave
    // a dark slot visible under each blade from the crossing.
    box(x, 2.13, v + .043, .89, 1.13, .079, 0x223447)
    for (const k of [-1, 1]) {
      box(x + k * .455, 2.13, v + .103, .047, 1.138, .136, blue)
      box(x, 2.13 + k * .548, v + .103, .92, .046, .136, blue)
    }
    for (let i = -3; i <= 3; i++) {
      const at = (k, h, d) => p(x + k * .44, 2.13 + i * .148 + h, v + d)
      const l = at(-1, -.032, .165), r = at(1, -.032, .165)
      solid.face([l, r, at(1, .07, .078), at(-1, .07, .078)], 0x4a739a)
      solid.face([l, at(-1, -.062, .165), at(1, -.062, .165), r], blue)
    }
  }
  for (const s of [-1, 1]) {
    box(5, 1.71, v * s, .118, 2.72, .13, blue)
    box(5.043, 2.64, s * 1.16, .09, .14, 1.26, 0x828e97)
  }
  box(5.04, 1.85, 0, .12, .39, .48, 0xd0aa50)
}

export function crossingPortal({ frame, rod, H }, nodes) {
  const y = H(span.x, span.z)
  const { local: p, box } = frame(span.x, y, span.z, span.a)
  const steel = 0x555854
  for (const u of [-12, 12]) {
    const base = H(...span.point(u, 0)) - y
    box(u, base + .11, 0, .42, .75, .42, 0x96958b)
    box(u, (base + 9.8) / 2, 0, .232, 9.8 - base, .232, 0x837c73)
    box(u, base + .64, 0, .256, .36, .256, trim)
    box(u, base + 1.84, 0, .25, .48, .25, steel)
  }
  for (const h of [8.42, 9.5]) box(0, h, 0, 24.5, .086, .18, steel)
  for (let i = -12; i < 12; i++) {
    rod(p(i, i % 2 ? 9.5 : 8.42, 0), p(i + 1, i % 2 ? 8.42 : 9.5, 0), .044, steel)
    rod(p(i, 8.42, 0), p(i, 9.5, 0), .029, steel)
  }
  for (const [u] of nodes) {
    box(u, 7.63, 0, .051, 1.61, .051, steel)
    box(u, 6.87, 0, 1.14, .057, .074, steel)
    for (let j = 0; j < 4; j++) box(u, 8.04 - j * .104, 0, .18, .064, .18, 0x483730)
  }
  return p
}

function verge({ plants, H, roadLookup, frame, rod }) {
  // Low willows above the ditch, with a single taller tree between the
  // gable and the highway. The gap beside the pipe is the foot entrance.
  plants.trees.push([524.9, 761.35, 6.4, 2], [501.3, 746.3, 7.2, 1], [542.5, 735.8, 8, 1])
  const { x, z, a } = vergeRail
  const { local: p } = frame(x, H(x, z), z, a)
  for (const x of [-2, 0, 2]) rod(p(x, -.32, 0), p(x, .61, 0), .046, 0x945638)
  rod(p(-2, .61, 0), p(2, .61, 0), .044, 0xb0815b)
  let seed = 312
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [cx, cz, rx, rz, ht] of [
    [490, 733, 11, 8, 3.1], [501, 741, 8, 6, 2.6], [514, 735, 7, 5, 2.3],
    [519, 760, 4, 5, .84], [523, 761, 4, 6, 1.09], [522, 767, 5, 6, 1.26],
    [525, 764, 5, 5, 1.23], [532, 769, 7, 5, 1.06], [538, 777, 5, 7, .79],
    [545, 782, 5, 8, .68], [548, 775, 5, 8, .77], [549, 789, 4, 7, .63],
  ]) {
    for (let i = 0; i < 128; i++) {
      const r = Math.sqrt(rand()), x = cx + rx * r * Math.cos(2.4 * i), z = cz + rz * r * Math.sin(2.4 * i)
      const h = ht * (.42 + rand() * .55 + .29 * (1 - r))
      if (roadLookup.blocked(x, z, null, i < 25 ? .71 * h : .24) || house.contains(x, z, .82) || cabin.contains(x, z, .79)) continue
      if (i < 25) plants.shrubs.push(x, H(x, z) - .1, z, h, 5 + i % 3, rand(), rand(), rand())
      else plants.grass.push(x, H(x, z) - .02, z, .36 + rand() * .52)
    }
  }
}

export function crossingYard(ctx, buildings) {
  if (buildings.some(([id]) => id === 883918073)) verge(ctx)
  for (const [id, build] of [[883918073, cottage], [883918072, workshop], [1010803497, portable]]) {
    if (!buildings.some(([key]) => key === id)) continue
    const lot = crossingBuildings.get(id)
    const heights = lot.ring.map(q => ctx.H(...q))
    const y = Math.max(...heights) - .09, base = Math.min(...heights) - y - .42
    ctx.frame(lot.x, y, lot.z, lot.a).box(0, (.37 + base) / 2, 0, lot.w + .045, .37 - base, lot.d + .045, 0x696963)
    build(ctx, y)
  }
}

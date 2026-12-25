import { openBin } from './openBin.js'
import * as T from 'three'
import { paving } from './paving.js'
import { shelter } from './townEntrance.js'
import { bendRoad } from './bendRoad.js'
import { bendSpot, ditch, inDitch, shoulderEdge } from './bendRoadPlan.js'
import { grove, raiseTrees } from './oldTrees.js'
import {
  railStop,
  stopSign,
  returnSign,
  litterBin,
  railZebra,
  sidewalks,
  platformHeight,
  pavementRise,
  bendHouse,
  porch,
  plotScreens,
  bendLamp,
  bendTrees,
  onBendPaving,
  renewed,
} from './railBendPlan.js'

// Keep the original sections beyond the station stops. The crossing
// line on the map is a walking link across the asphalt, not a dirt path.
export function bendFootway(line, strip, asphalt) {
  const [x, z] = line[0]
  if (x === 757.5 && z === 749.1) return true
  if (x === 661.4 && z === 793.9) {
    strip(asphalt, [line[0], [665.5, 791.2], [697.1, 774.61]], 1.72, 0.062, 0x928c86)
    return true
  }
  if (x !== 620.7 || z !== 809.2) return false
  const end = line.findIndex(([u, v]) => u === 817.5 && v === 746.4)
  if (end < 0) return false
  strip(asphalt, [...line.slice(0, 3), [695.52, 764.45]], 1.86, 0.062, 0x928c86)
  // The raised pavement now runs on up to the bend by Zavodskaya.
  const top = line.findIndex(([u, v]) => u === 871.6 && v === 712)
  strip(asphalt, [[861.3, 722.5], [865.6, 718.9], ...line.slice(top)], 1.97, 0.062, 0x928c86)
  return true
}

function platforms(ctx) {
  const { H, frame, asphalt, solid } = ctx
  const top = (x, z) => H(x, z) + pavementRise(x, z)
  const pave = (batch, ring, h, tint, ground = H) =>
    paving(
      batch,
      ring.map(([x, z]) => [x, z, x / 4, z / 4]),
      h,
      new T.Color(tint),
      ground,
    )
  for (const { a, b, side, depth, start, end } of sidewalks) {
    const front = (t, off = 0) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + off * side]
    const quad = [front(0), a.slice(2), b.slice(2), front(1)]
    const fresh = renewed({ a })
    if (!fresh) pave(asphalt, side > 0 ? quad : quad.reverse(), 0, 0x888381, top)
    // Fill the gutter up to the edge of the existing carriageway.
    const gutter = [front(0, -depth), front(0), front(1), front(1, -depth)]
    pave(asphalt, side > 0 ? gutter : gutter.reverse(), 0.094, 0x837e79)
    for (const edge of [start && a, end && b]) {
      if (!edge) continue
      const [x, z, u, v] = edge
      const cap = [
        [x, top(x, z), z],
        [u, top(u, v), v],
        [u, top(u, v) - 0.25, v],
        [x, top(x, z) - 0.25, z],
      ]
      solid.face((edge === a) === side > 0 ? cap.reverse() : cap, 0x807b74)
    }
    if (fresh) continue
    const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.22)
    for (let i = 0; i < count; i++) {
      const at = (t, v, h) => {
        const [x, z] = front(t / count, v)
        return [x, top(x, z) + h, z]
      }
      const A = at(i, 0, 0.009),
        B = at(i + 1, 0, 0.009)
      const C = at(i, 0.158, 0.009),
        D = at(i + 1, 0.158, 0.009)
      const stone = [0xb4aa99, 0x9d9587, 0xaaa391, 0xaaa79d][i % 4]
      solid.face(side > 0 ? [A, C, D, B] : [B, D, C, A], stone)
      const face = [A, B, at(i + 1, 0, -0.16), at(i, 0, -0.16)]
      solid.face(side > 0 ? face : face.reverse(), 0x807b74)
      const outer = (t) => {
        const x = a[2] + (t * (b[2] - a[2])) / count,
          z = a[3] + (t * (b[3] - a[3])) / count
        return [x, top(x, z), z]
      }
      const l = outer(i),
        r = outer(i + 1)
      const rear = [r, l, [l[0], l[1] - 0.26, l[2]], [r[0], r[1] - 0.26, r[2]]]
      solid.face(side > 0 ? rear : rear.reverse(), 0x655f53)
    }
  }
  for (let i = -4; i <= 4; i++) {
    const row = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([x, z]) => railZebra.point(1.8 * x, i * 0.81 + z * 0.202))
    pave(solid, row, 0.116, i % 3 ? 0xdfdbc9 : 0xd2cebf)
  }
  shelter(ctx, railStop, [stopSign, returnSign], platformHeight, 'Кузнечное')
  const { x, z, a } = litterBin
  const { box } = frame(x, H(x, z) + platformHeight, z, a)
  openBin(box, 0, 0, 0.405, 0.38, 0.106, 0.69, 0x285341)
  for (const side of [-1, 1]) {
    box(side * 0.223, 0.34, 0, 0.037, 0.74, 0.06, 0x42483f)
    box(0, 0.7, side * 0.188, 0.43, 0.053, 0.036, 0x3a7452)
  }
}

function house({ H, frame, garageBatches, solid, rod }) {
  const { x, z, a, w, d, ring } = bendHouse
  const height = ring.map((p) => H(...p))
  const y = Math.max(...height) - 0.08
  const low = Math.min(...height) - y - 0.3
  const { local: p, box } = frame(x, y, z, a)
  const eave = 3.67,
    ridge = 6.47,
    end = d / 2
  box(0, (low + 0.42) / 2, 0, w + 0.05, 0.42 - low, d + 0.05, 0x797569)
  // Pale coursed gable, green eaves and a low glazed addition behind
  // the fence. The south-east end is visible between the spring shrubs.
  for (const side of [-1, 1]) {
    const u = (side * w) / 2,
      v = side * end
    const wall = (l, r, width) =>
      garageBatches.stone.face([l(0.41), r(0.41), r(eave), l(eave)], 0xd0c3ba, [
        0,
        0,
        width / 3,
        0,
        width / 3,
        1.2,
        0,
        1.2,
      ])
    wall(
      (h) => p(-u, h, v),
      (h) => p(u, h, v),
      w,
    )
    wall(
      (h) => p(u, h, v),
      (h) => p(u, h, -v),
      d,
    )
    solid.face([p(-u, eave, v), p(u, eave, v), p(0, ridge, v)], 0xc1b4ac, null, [0, 1, 2])
    for (let i = 1; i <= 10; i++) {
      const half = u * (1 - i / 11)
      box(0, eave + ((ridge - eave) * i) / 11, v, Math.abs(half) * 2, 0.036, 0.024, 0x968880)
    }
    const verge = (k, t) => p(t * (w / 2 + 0.42), eave - 0.23, k * (end + 0.4))
    garageBatches.cover(verge(-1, side), verge(1, side), p(0, ridge, -end - 0.4), 0x43624c)
    rod(verge(-1, side), verge(1, side), 0.081, 0x434e44)
    for (const k of [-1, 1]) rod(verge(side, k), p(0, ridge, v + side * 0.4), 0.073, 0x30453c)
    for (const j of [-3.96, 0, 3.96]) {
      box(u, 1.83, j, 0.16, 1.66, 1.29, 0xe2ddc8)
      box(u + side * 0.093, 1.84, j, 0.039, 1.48, 1.11, 0x374443)
      box(u + side * 0.13, 1.84, j, 0.05, 1.5, 0.065, 0xd1cabb)
    }
    box(side * 1.15, 4.38, end, 0.94, 1.14, 0.16, 0xded7c8)
    box(side * 1.15, 4.38, end + 0.092, 0.82, 1.01, 0.04, 0x374340)
    box(side * 1.15, 4.38, end + 0.12, 0.046, 1.01, 0.04, 0xc1c9bd)
  }
  garageBatches.cover(p(-2.02, 3.87, end + 0.59), p(-0.28, 3.87, end + 0.59), p(-2.02, 4.09, end), 0x933f46)
  frame(porch.x, y, porch.z, a).box(0, 1.24, 0, porch.w, 2.53, porch.d, 0x736958)
  for (let i = 0; i < 6; i++) {
    box(-3.65 + i * 1.15, 1.71, end + 1.39, 1.04, 1.29, 0.091, 0xbbbdad)
    box(-3.65 + i * 1.15, 1.71, end + 1.45, 0.92, 1.16, 0.04, 0x384340)
  }
  garageBatches.cover(p(-4.56, 2.51, end + 1.67), p(3.34, 2.51, end + 1.67), p(-4.56, 3.31, end), 0x3d7147)
  for (const panel of plotScreens) {
    const { point, w, a } = panel
    const n = Math.ceil(w / 2.6)
    for (let i = 0; i < n; i++) {
      const [x, z] = point(w * ((i + 0.5) / n - 0.5), 0)
      const { box } = frame(x, H(x, z), z, a)
      box(0, 0.77, 0, w / n + 0.008, 2.13, 0.078, i % 2 ? 0x2b5641 : 0x2a5340)
      box(w / n / 2, 0.83, 0, 0.086, 2.11, 0.121, 0x3c453b)
      box(0, 1.83, 0, w / n, 0.046, 0.098, 0x45624e)
    }
  }
}

// Willow and alder scrub behind the verges. Bushes at the edge are low, those behind them
// close the view. Two outlines on the far side leave the way to the rest house open.
const thickets = [
  { edge: [[758, 764.6], [768, 765.2], [776, 767], [784, 768.2], [791, 768.4], [796, 770.2], [794.2, 775.2], [790.4, 783]], deep: 11, h: 4.1 },
  { edge: [[800.2, 780.4], [801.8, 775.4], [803.4, 771.2], [806.2, 768.6], [811, 765.6], [815.6, 763], [821, 760.4], [828, 757.6], [836, 754.2], [846, 749.4], [856, 745.6], [863, 744]], deep: 12, h: 4.5 },
]
// Rounded willows on the town side, the nearest ones right behind the pavement: middle, reach, height.
const willows = [
  [695, 751, 4.9, 6.7, 4.3], [701, 748, 5, 10, 3.3], [689, 756, 6.1, 3.6, 3.5], [710, 741, 6.8, 8.6, 3.7], [728, 742, 7.1, 5.8, 3.9], [719, 734, 7.4, 6.4, 3.7],
  [751, 736, 8, 8, 3.1], [765, 735, 7, 6, 2.2], [775, 738, 4.6, 4, 2.3], [784.4, 742, 3, 2.6, 2.9], [791.4, 744, 2.2, 2, 2.5], [798.4, 743.4, 2.7, 2.3, 3.2],
  [804.6, 743.2, 2.5, 2.1, 3.3], [809.4, 741.2, 2.6, 2.2, 3.5], [814.6, 738.6, 2.9, 2.4, 3.8], [820.4, 735.8, 2.9, 2.4, 3.7], [826.6, 733, 3, 2.4, 3.5], [833.4, 729.6, 3.4, 2.6, 3.2],
  [806.6, 735, 4.4, 3.2, 4.6], [799, 735.6, 3.6, 3, 3.9], [791, 737.4, 3.6, 2.6, 3.2], [816, 731, 4.4, 3, 4.4], [823.6, 728, 3.6, 2.8, 4],
]

function brush(context) {
  const { scene, season, H, plants, roadLookup, frame, rod, cable } = context
  let seed = 43218
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const fits = (x, z, size) =>
    !roadLookup.blocked(x, z, null, 0.32 + size * 0.75) && !onBendPaving(x, z, size * 0.72) && !bendHouse.contains(x, z, 1.72) &&
    !railStop.contains(x, z, 2.9) && Math.hypot(x - 689.4, z - 755.41) >= size * 0.65 + 1.5
  let n = 0
  // Each rounded bush keeps to one green, so that neighbours stand apart.
  function bush(x, z, size, tone) {
    const y = H(x, z)
    const [hue, shade] = tone ? [tone[0] + 0.16 * random(), tone[1] + 0.22 * random()] : [random(), random()]
    plants.shrubs.push(x, y - 0.095, z, size, tone ? tone[2] : 5 + (n % 3), hue, shade, random())
    if (n++ % 5) return
    const { local } = frame(x, y, z, 0)
    for (let j = 0; j < 4; j++) {
      const dx = random() - 0.5,
        dz = random() - 0.5
      const tip = local(dx * size, size * (0.57 + random() * 0.32), dz * size)
      const fork = local(dx * size * 0.36, size * 0.32, dz * size * 0.43)
      rod(local(0, -0.05, 0), fork, 0.025, 0x514536)
      cable(fork, tip, 0x49432d)
      cable(fork, local(-dz * size, 0.52 * size, dx * size), 0x574a32)
    }
  }
  for (const [cx, cz, rx, rz, h] of willows) {
    const tone = [0.8 * random(), 0.75 * random(), 5 + Math.floor(3 * random())]
    for (let i = 0, count = Math.round(8 + 0.42 * rx * rz); i < Math.min(32, count); i++) {
      const t = 2.4 * i,
        r = Math.sqrt(random())
      const x = cx + rx * r * Math.cos(t),
        z = cz + rz * r * Math.sin(t)
      const size = h * (0.42 + 0.42 * random() + 0.3 * (1 - r))
      if (fits(x, z, size)) bush(x, z, size, tone)
    }
  }
  // Low growth between the ditch and the willows.
  for (let i = 0; i < 85; i++) {
    const [x, z] = bendSpot(3 + 44 * random(), -8.6 - 5.4 * random()), size = 0.7 + 1.1 * random() ** 1.6
    if (fits(x, z, size)) bush(x, z, size)
  }
  for (const { edge, deep, h } of thickets) {
    for (let i = 1; i < edge.length; i++) {
      const [x, z] = edge[i - 1], [a, b] = edge[i], long = Math.hypot(a - x, b - z), u = (a - x) / long, v = (b - z) / long
      for (let row = 0, off = 0.3; off < deep; row++, off += 1.15 + 0.12 * row) for (let s = 0; s < long; s += 1.25 + 0.1 * row) {
        const along = s + random() * 1.2, into = off + 0.8 * (random() - 0.5), X = x + u * along - v * into, Z = z + v * along + u * into
        const want = h * Math.min(1, 0.36 + 0.1 * into) * (0.74 + 0.42 * random())
        const size = [want, want * 0.72, want * 0.5].find((k) => k > 0.7 && fits(X, Z, k))
        if (size) bush(X, Z, size)
      }
    }
  }
  for (const [x, z, h, kind = 1] of [
    [692, 753, 7.1], [697, 750, 6.6], [701, 741, 8], [711, 736, 6.4], [723, 739, 10.4], [732, 743, 7.6], [754, 726, 11],
    // Two old aspens stand over the hollow, with younger ones behind.
    [761.5, 733.5, 22.5], [765.7, 731, 24], [763, 728.4, 20], [773.5, 725.5, 12, 2], [776.8, 723.4, 12.6, 2], [788.4, 722.6, 12.8], [791.4, 720.2, 14.4], [785.8, 719.4, 11, 2],
    [812, 723.6, 10.6, 2], [819, 718, 12, 2], [827, 713.6, 11, 3], [834, 717.4, 9.4, 2],
    // Slim aspens above the scrub towards the crossing.
    [757, 767.6, 15.8], [754.4, 769.4, 15], [760.2, 769.9, 16.2], [751, 768.3, 14.4], [764.4, 771, 13.4], [768.5, 773.4, 9.5, 2], [773, 771.6, 7.8, 2], [777.4, 774.2, 8.6, 3], [781, 780.5, 7.4, 2],
    [789.6, 778.6, 7, 3], [776, 783, 8, 2], [768, 781, 9, 1],
    // Up the hill on the far side, and the great poplar at the turn.
    [825.6, 766.4, 7.4, 2], [831.4, 763.4, 7.8, 3], [836.4, 762.6, 8.4, 2], [842.6, 758.2, 7.6, 2], [848, 756.4, 9, 1], [854.6, 752.6, 8.2, 3], [859.4, 750.2, 10, 1], [816.4, 772.4, 7.6, 2], [810.6, 776.4, 7, 3], [822, 772, 8.6, 1],
    [871.8, 733.4, 24.5],
  ])
    plants.trees.push([x, z, h, kind])
  // Vary the depth of the grass between the rear kerb and scrub line.
  for (const { a, b, side } of sidewalks) {
    for (let i = 0; i < (b[2] - a[2]) * (side < 0 ? 32 : 14); i++) {
      const t = random(),
        x = a[2] + (b[2] - a[2]) * t
      const z = a[3] + (b[3] - a[3]) * t + side * (0.18 + random() ** 1.36 * 4.7)
      if (onBendPaving(x, z, 0.14) || roadLookup.blocked(x, z, null, 0.18) || inDitch(x, z)) continue
      const height = 0.134 + random() * 0.18 + 0.064 * Math.sin(x * 1.1 + z * 1.65)
      plants.grass.push(x, H(x, z) - 0.038, z, height)
    }
  }
  // A green edge between the loose shoulder and the scrub.
  for (let s = 44; s < 108; s += 0.045) {
    const [x, z] = bendSpot(s, shoulderEdge(s) + 0.1 + 1.9 * random() ** 1.2)
    if (!roadLookup.blocked(x, z, null, 0.1)) plants.grass.push(x, H(x, z) - 0.038, z, 0.13 + 0.2 * random())
  }
  // Cut stems and roots left lying along the ditch.
  const stems = []
  for (let i = 0; i < 56; i++) {
    const [x, z] = bendSpot(ditch.from + 2 + (ditch.to - ditch.from - 4) * random(), ditch.near - 0.7 - 1.7 * random())
    const a = random() * 6.28, long = 0.4 + 1.1 * random(), wide = 0.006 + 0.009 * random(), tone = [0x5b5044, 0x6d6050, 0x473c32][i % 3]
    const reach = (along, turn, lift) => { const u = x + along * Math.cos(a + turn), v = z + along * Math.sin(a + turn); return new T.Vector3(u, H(u, v) + lift, v) }
    const from = reach(0, 0, 0.02), knee = reach(long * (0.4 + 0.2 * random()), 0, 0.03 + 0.05 * random()), to = reach(long, 0.7 * (random() - 0.5), 0.02 + 0.3 * random() ** 3)
    stems.push([from, knee, wide, tone], [knee, to, wide * 0.7, tone])
  }
  cutStems(scene, season, stems)
  const near = grove(H, 7703, 0.74)
  for (const [x, z, h, r, form] of bendTrees) near.broad(x, z, h, r, form)
  raiseTrees(context, near.settled(), 95)
}

// They lie flat, so the snow covers them.
function cutStems(scene, season, stems) {
  const wood = new T.MeshLambertMaterial(), up = new T.Vector3(0, 1, 0), turn = new T.Quaternion()
  wood.onBeforeCompile = (shader) => {
    shader.uniforms.season = season
    shader.vertexShader = 'uniform vec3 season;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= 1. - smoothstep(.1, .7, season.z);')
  }
  const mesh = new T.InstancedMesh(new T.CylinderGeometry(0.7, 1, 1, 5), wood, stems.length), matrix = new T.Matrix4(), tint = new T.Color()
  stems.forEach(([from, to, wide, tone], i) => {
    const way = to.clone().sub(from), long = way.length()
    turn.setFromUnitVectors(up, way.normalize())
    mesh.setMatrixAt(i, matrix.compose(from.clone().lerp(to, 0.5), turn, new T.Vector3(wide, long, wide)))
    mesh.setColorAt(i, tint.set(tone))
  })
  mesh.name = 'cut stems by the ditch'
  mesh.receiveShadow = true
  scene.add(mesh)
}

// The overhead line sags from the old lamp to the next post by the crossing.
function wire({ H, frame, cable }) {
  const [x, z] = bendLamp, from = frame(x, H(x, z), z, 0).local(-0.05, 6.88, -0.1), to = frame(745.31, H(745.31, 760.82), 760.82, 0).local(0, 7.04, 0)
  for (let i = 0, n = 10, at = from; i < n; i++) {
    const t = (i + 1) / n, next = from.clone().lerp(to, t)
    next.y -= 1.15 * 4 * t * (1 - t)
    cable(at, next, 0x2b2927)
    at = next
  }
}

export function railBend(context) {
  platforms(context)
  bendRoad(context)
  house(context)
  brush(context)
  wire(context)
}

import { Color } from 'three'
import { gardenPoles, onCentreBay, vergePole, centreCrossing, crossingLift, centreLinks, centreWalkLift } from './centrePlan.js'
import { crossSection, paving, roadSections } from './paving.js'
import { pathLift } from './footpaths.js'
import { linePaint, shoulderTone } from './novostroyekRoad.js'
import { coatWidth, freshTar } from './novostroyekRoadPlan.js'

// The western shore of Lake Kuznechnoe. Use the paired road and pavement
// polylines to keep their surfaces and intersections together through the S.
const { cos, sin, hypot, atan2 } = Math
export const inLakeBend = (x, z) => x > 853 && x < 1040 && z > 369 && z < 716
export const greenHouse = [998.1, 439.75]
const near = (a, b) => hypot(a[0] - b[0], a[1] - b[1]) < 0.31
const point = (p, u, w) => [p.x + cos(p.a) * u - sin(p.a) * w, p.z + sin(p.a) * u + cos(p.a) * w]
const rect = (p, l, w) => [point(p, -l, -w), point(p, l, -w), point(p, l, w), point(p, -l, w)]
function segments(path) {
  let distance = 0
  return path.slice(1).map(([X, Z], i) => {
    const [x, z] = path[i],
      dx = X - x,
      dz = Z - z
    const length = hypot(dx, dz)
    const info = { x, z, a: atan2(dz, dx), length, d: distance, dx: dx / length, dz: dz / length }
    distance += length
    return info
  })
}
// Retain each mapped vertex and shared driveway, round the chord
// between them with unit tangents. This also removes the kinks in paint.
function curve(points) {
  const tangents = points.map((p, i) => {
    const a = points[i - 1] || p,
      b = points[i + 1] || p
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const d = hypot(dx, dz) || 1
    return [dx / d, dz / d]
  })
  const out = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    const d = hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.ceil(d / 2.23)
    for (let j = 1; j < n; j++) {
      const t = j / n,
        f = t * t * (3 - 2 * t)
      out.push(
        a.map(
          (v, k) =>
            v + (b[k] - v) * f + t * (1 - t) * d * ((1 - t) * tangents[i - 1][k] - t * tangents[i][k]),
        ),
      )
    }
    out.push(b)
  }
  return out
}
export function lakeApproach(data) {
  const road = data.roads?.find(([line, w]) => w === 7.5 && near(line[0], [1534.8, -60.6]))
  const walk = data.roads?.find(([line, w]) => w < 2 && near(line[0], [620.7, 809.2]) && line.length > 34)
  if (!road || !walk) return
  const split = (r, start, end) => {
    const [line, ...meta] = r
    const a = line.findIndex((p) => near(p, start)),
      b = line.findIndex((p) => near(p, end))
    if (a < 1 || b <= a) throw Error('Check shore road control points after a map update')
    return {
      line: line.slice(a, b + 1),
      ends: [
        [line.slice(0, a + 1), ...meta],
        [line.slice(b), ...meta],
      ],
    }
  }
  const route = split(road, [1033.9, 370.8], [868, 724.1])
  const shoulder = split(walk, [871.6, 712], [1020.5, 377.2])
  const line = curve(route.line)
  // Join the two road materials on the straight above the stop. Cutting
  // through the turn leaves a triangular gap in the pavement and paint.
  const approach = route.ends[0][0]
  const turn = approach.findIndex(p => near(p, [1113.1, 289.2]))
  if (turn < 1) throw Error('Check the church turn after a map update')
  const join = approach[turn].map((v, i) => (v + approach[turn - 1][i]) / 2)
  const lead = curve([join, ...approach.slice(turn)]).slice(0, -1)
  route.ends[0][0] = [...approach.slice(0, turn), join]
  const path = curve(shoulder.line.slice().reverse())
  const way = segments(line),
    side = segments(path)
  const junction = side.find((p) => near([p.x, p.z], [923.2, 426.7])).d
  const edge = (d) => {
    const s = side.find((t) => t.d + t.length >= d)
    return point(s, d - s.d, 0)
  }
  const gap = 3.89, end = side.at(-1).d + side.at(-1).length
  const walks = [
    [...side.filter((s) => s.d < junction - gap).map((p) => [p.x, p.z]), edge(junction - gap)],
    [edge(junction + gap), ...side.filter((s) => s.d > junction + gap).map((p) => [p.x, p.z]), path.at(-1)],
  ]
  // The 5.8 m gravel lane interrupts the raised walk. Ease both lips
  // down to its shoulders and the southern end to the narrow footpath.
  const lift = d => Math.min(.194,
    .068 + .126 * Math.max(0, Math.abs(d - junction) - gap) / 2.4,
    pathLift + (.194 - pathLift) * Math.max(0, end - d) / 2.8)
  const walkLinks = walks.flatMap((stretch, i) => {
    const sections = roadSections(stretch, 1)
    // The path from the bus stop runs in the opposite direction.
    if (!i) {
      sections[0].nx = -centreLinks[0].a.nx
      sections[0].nz = -centreLinks[0].a.nz
    }
    return segments(stretch).map((s, k) => ({
      ...s, start: s.d + (i ? junction + gap : 0), size: s.length, lift,
      a: sections[k], b: sections[k + 1], capStart: i && !k, capEnd: k === stretch.length - 2,
    }))
  })
  function at(d, w) {
    const a = way.find((p) => p.d + p.length >= d) || way.at(-1)
    const [x, z] = point(a, d - a.d, w)
    return { x, z, a: a.a }
  }
  const poles = [16, 52, 101, 143.7, 179, 219, 263, 310, 349, 391, 434].map((d) => at(d, -5.29))
  const blocks = Array.from({ length: 5 }, (_, i) => at(234.22 + i * 1.79, 5.72))
  const obstacles = [
    ...blocks.map((p) => rect(p, 0.9, 0.263)),
    ...[vergePole, ...poles].map((p) => rect(p, 0.127, 0.127)),
    rect({ x: greenHouse[0], z: greenHouse[1], a: 0.13 }, 3.76, 2.93),
  ]
  function height(x, z, ground) {
    const centre = centreWalkLift(x, z)
    if (centre) return ground + centre
    if (!inLakeBend(x, z)) return ground
    for (const s of side) {
      const u = (x - s.x) * s.dx + (z - s.z) * s.dz
      if (u < -0.92 || u > s.length + 0.92) continue
      const w = (z - s.z) * s.dx - (x - s.x) * s.dz
      if (hypot(w, Math.max(-u, 0, u - s.length)) < 0.985) {
        const d = s.d + u
        if (Math.abs(d - junction) < gap) return ground
        return ground + lift(d)
      }
    }
    return ground
  }
  return {
    line,
    lead,
    path,
    side,
    way,
    at,
    height,
    blocks,
    poles,
    obstacles,
    walks,
    walkLinks,
    roads: data.roads.flatMap(r => {
      if (r === road) return route.ends
      if (r === walk) return [shoulder.ends[0]]
      // Both the lake-side path and the short transverse link are paved below.
      if (near(r[0][0], [1036.3, 381]) || near(r[0][0], [1090.5, 313.7])) return []
      return [r]
    }),
  }
}

// Mitred pavement, with the same terrain facets as the road. Use the
// section normals for both edges of a kerb so the blocks meet on turns.
function centrePavement(grit, roads, solid, H, walkLinks, random) {
  const concrete = [0xc3c1ba, 0xbdbbb4, 0xc9c7c0, 0xb8b6af, 0xc5c2ba]
  const blocks = [0xc3c1ba, 0xbdbbb4, 0xb8b6af, 0xc7c5be]
  for (const [i, link] of [...centreLinks, ...walkLinks].entries()) {
    const { a, b, size, start, lake, lift, capStart, capEnd } = link
    const shore = i >= centreLinks.length
    const edge = (t, k) => {
      const [x, z] = crossSection(a, k), [X, Z] = crossSection(b, k)
      return [x + t * (X - x), z + t * (Z - z)]
    }
    const at = (t, k) => [...edge(t, k), k / 1.84 + 0.5, (start + t * size) / 1.79]
    const grade = (x, z) => H(x, z) + lift(start + (x - a.x) * link.dx + (z - a.z) * link.dz)
    // Sand washes down into the gutter on the forest side.
    if (!lake && !shore) paving(roads, [at(0, 0.9), at(0, 2.1), at(1, 2.1), at(1, 0.9)], 0.074, new Color(shoulderTone), H)
    const colour = new Color(lake ? 0xb1a79f : 0x9c9c9c)
    const count = Math.ceil(size / (shore ? 1.32 : 1.25))
    const pavingEnd = (t, v, depth) => {
      const [x, z] = edge(t, v)
      return [x, grade(x, z) + depth, z]
    }
    // Close the cut ends of both the roadbed and its two kerbs.
    for (const t of [0, 1]) {
      if (!(t ? capEnd : capStart)) continue
      const end = (v, depth) => pavingEnd(t, v, depth)
      solid.face([end(-.835, 0), end(.835, 0), end(.835, -.21), end(-.835, -.21)], 0x74706b)
      for (const k of [-1, 1]) solid.face([end(k * .835, .016), end(k * .995, .016),
        end(k * .995, -.21), end(k * .835, -.21)], 0xb4b2ab)
    }
    for (let j = 0; j < count; j++) {
      const t = j / count, next = (j + 1) / count
      paving(grit, [at(t, -0.92), at(t, 0.92), at(next, 0.92), at(next, -0.92)], 0, colour, grade)
      for (const side of [-1, 1]) {
        const block = (t, offset, y) => pavingEnd(t, side * offset, y)
        const A = block(t, 0.835, 0.016), B = block(next, 0.835, 0.016)
        const C = block(next, 0.995, 0.016), D = block(t, 0.995, 0.016)
        const tone = (i * 3 + j + side + 1) % concrete.length
        solid.face([A, B, C, D], shore ? blocks[Math.floor(random() * 4)] : concrete[tone])
        solid.face([D, C, block(next, 0.995, -0.31), block(t, 0.995, -0.31)], 0xb4b2ab)
      }
    }
  }
  // White bars between two clear landings. Keep the road paint out of
  // the zebra and meet the raised kerbs with short, flush asphalt lips.
  const at = centreCrossing.point
  const quad = (u, v, w, d) => [[-w, -d], [-w, d], [w, d], [w, -d]]
    .map(([a, b]) => [...at(u + a, v + b), 0, 0])
  for (let j = -4; j <= 4; j++)
    paving(solid, quad(0, j * 0.81, 1.8, 0.206), 0.115, new Color(0xe5e0cf), H)
  for (const side of [-1, 1])
    paving(solid, quad(0, side * 4.055, 2.03, 0.31), crossingLift - 0.004, new Color(0x908b81), H)
}

export function lakeRoad(
  plan,
  {
    strip,
    roseRoad,
    northRoad,
    roads,
    solid,
    tops,
    H,
    frame,
    rod,
    cable,
    plants,
    roadLookup,
    rocks,
    scene,
    Batch,
    season,
    assets,
  },
) {
  const { walkLinks, poles, blocks, at } = plan
  const line = [...plan.lead, ...plan.line]
  let seed = 29158
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  strip(roads, line, 3.85, 0.059, shoulderTone, 4.4, -3.6)
  strip(northRoad, line, coatWidth, 0.085, freshTar, 7.2)
  // Interrupt the edge markings at both pull-outs and the church turn.
  const mark = (from, to, offset) => strip(roads, line.slice(from, to + 1), 0.11, 0.119, linePaint, 6, offset)
  const until = x => line.findIndex(p => p[0] <= x)
  const before = until(1089), after = until(1085.4)
  mark(0, before, -3.47)
  mark(0, until(1117), 3.47)
  mark(until(1109), before, 3.47)
  mark(after, until(1081), -3.47)
  mark(until(1074), until(1045), -3.47)
  mark(until(1023), line.length - 1, -3.47)
  // The same opening that separates the raised walks also breaks
  // the edge paint. The centre line remains continuous.
  const drive = line.findIndex(p => near(p, [924.9, 431]))
  mark(until(1058), drive - 2, 3.47)
  mark(drive + 2, line.length - 1, 3.47)
  mark(0, before, 0)
  // In 2019 a single worn line ran on from the crossing and all the way round the bend.
  mark(after, line.length - 1, 0)
  const grit = new Batch()
  centrePavement(grit, roads, solid, H, walkLinks, random)
  // Gravel fans out into the two lowered path ends at the church lane.
  // Carry the same wheel track coordinates out to its narrower neck.
  const mouth = [[2.8, 5.76], [4.7, 4.66], [6.7, 4.03], [8.1, 3.22], [10.6, 2.21]]
  function corner(u, width, side) {
    const v = width * side
    return [1077.4 + 0.791 * u - 0.612 * v, 318 + 0.612 * u + 0.791 * v, 0.5 + side * 0.5, u / 4.25]
  }
  for (let j = 1; j < mouth.length; j++) {
    const a = mouth[j - 1], b = mouth[j]
    paving(roseRoad, [corner(...a, -1), corner(...a, 1), corner(...b, 1), corner(...b, -1)], 0.067, new Color(0xc7a693), H)
  }
  const aggregate = grit.finish(scene, assets.rocky_gravel)
  aggregate.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader =
      'uniform vec3 season;\n' +
      s.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `#include <color_fragment>
          vec3 chips=texture2D(map,vMapUv).rgb;
          float grit=dot(chips,vec3(.26,.59,.15));
          // Fine grey asphalt, the same age as the road.
          float fine=texture2D(map,vMapUv*3.7).g;
          diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.72,.75,.79)*(.7+grit*.45+fine*.5),vec3(.62,.71,.79)*(.67+grit),season.z);`,
      )
  }
  // The white temporary barriers were beside the rock cut in 2019.
  for (const { x, z, a } of blocks) {
    // There is as much as 38 cm of fall along a single block. Tilt
    // the rigid cap and ribs with the cut, then bury the foot at both ends.
    const base = frame(x, 0, z, a).local
    const grade = u => {
      const p = base(u, 0, 0)
      return H(p.x, p.z)
    }
    const lo = grade(-.883), hi = grade(.883)
    const local = (u, h, w) => base(u, h + .032 + lo + (hi - lo) * (u / 1.766 + .5), w)
    const shape = [
      [.33, -.17],
      [.33, .092],
      [.31, .092],
      [0.31, 0.164],
      [0.132, 0.622],
      [0.099, 0.771],
    ]
    for (const sign of [-1, 1]) {
      for (let i = 1; i < shape.length; i++) {
        const [w, h] = shape[i - 1],
          [v, t] = shape[i]
        solid.face(
          [
            local(-0.883, h, sign * w),
            local(0.883, h, sign * w),
            local(0.883, t, sign * v),
            local(-0.883, t, sign * v),
          ],
          i <= 2 ? 0x969589 : i === 3 ? 0xa5a398 : 0xe2e1d9,
        )
        if (h === t) continue
        solid.face(
          [
            local(sign * 0.883, h, -w),
            local(sign * 0.883, h, w),
            local(sign * 0.883, t, v),
            local(sign * 0.883, t, -v),
          ],
          0xc4c5bb,
        )
      }
      for (const off of [-0.53, 0, 0.53])
        rod(local(off, 0.17, sign * 0.306), local(off, 0.622, sign * 0.128), 0.031, 0xd2d1c6)
    }
    solid.face([local(-.883, .771, -.099), local(-.883, .771, .099),
      local(.883, .771, .099), local(.883, .771, -.099)], 0xd9dad2)
  }
  function span(from, to) {
    let last = from
    for (let m = 1; m <= 10; m++) {
      const t = m / 10, q = from.clone().lerp(to, t)
      q.y -= t * (1 - t) * 2.31
      cable(last, q, 0x423931)
      last = q
    }
  }
  let prev
  for (const pole of [vergePole, ...poles]) {
    const { x, z, a } = pole
    const { local, box, lamp } = frame(x, H(x, z), z, a)
    rod(local(0, -0.44, 0), local(0, 7.36, 0), 0.112, 0x726859)
    lamp([0, 7.33, 0], [0, 8.61, 2.56], 0.92)
    box(0, 6.91, 0, 0.137, 0.077, 1.31, 0x444239)
    const pins = [-0.54, 0, 0.54].map((w) => local(0, 7.06, w))
    for (const [k, p] of pins.entries()) {
      rod(p, local(0, 6.89, (k - 1) * 0.54), 0.062, 0x342e2d)
      if (prev) span(prev[k], p)
    }
    if (pole === poles[0]) {
      let from = pins[0]
      for (const [x, z] of gardenPoles) {
        const q = frame(x, H(x, z), z, 0).local
        rod(q(0, -0.28, 0), q(0, 6.7, 0), 0.094, 0x695d4b)
        rod(q(0, 6.49, 0), q(-0.17, 6.49, 0), 0.054, 0x393730)
        const pin = q(-0.17, 6.49, 0)
        span(from, pin)
        from = pin
      }
    }
    prev = pins
  }
  // Dark green timber house on the low garden plot beyond the birches.
  const [x, z] = greenHouse,
    { box, local } = frame(x, H(x, z), z, 0.13)
  box(0, 0.98, 0, 7.5, 4.14, 5.86, 0x26533c)
  for (const k of [-1, 1]) {
    const end = 3.75 * k
    solid.face(
      [local(end, 3.05, -2.93), local(end, 5.54, 0), local(end, 3.05, 2.93)],
      0x255035,
      null,
      [0, 1, 2],
    )
    const roof = (u, v) => local(u, 5.6 - Math.abs(v) * 0.849, v)
    tops.face([roof(-4.06, 0), roof(4.06, 0), roof(4.06, 3.24 * k), roof(-4.06, 3.24 * k)], 0x6e3130)
    for (let i = -4.05; i < 4.06; i += 0.31) rod(roof(i, 0), roof(i, 3.24 * k), 0.018, 0x5d2c2b)
    rod(roof(-4.06, 0), roof(-4.06, 3.24 * k), 0.052, 0x9b9987)
    for (const [h, w] of [
      [1.49, -1.47],
      [1.49, 1.47],
      [3.72, 0],
    ]) {
      box(end, h, w, 0.098, 1.25, 1.13, 0xeeeede)
      for (const t of [-1, 1]) box(end + k * 0.051, h, w + 0.247 * t, 0.031, 1.054, 0.405, 0x354445)
    }
    for (let i = -2.21; i < 3; i += 2.23) {
      box(i, 1.61, 2.93 * k, 1.15, 1.37, 0.095, 0xd9dbca)
      box(i, 1.61, 2.99 * k, 0.975, 1.19, 0.057, 0x354445)
    }
  }
  for (let j = 0; j < 25; j++) box(0, -0.15 + j * 0.133, 0, 7.522, 0.011, 5.88, 0x143528)
  for (let i = 0; i < 3100; i++) {
    const x = 948 + random() * 68,
      z = 422 + random() * 39
    if (roadLookup.blocked(x, z, null, 1.79) || hypot(x - greenHouse[0], z - greenHouse[1]) < 5.34) continue
    const h = H(x, z)
    plants.grass.push(x, h - 0.04, z, 0.31 + random() * 0.46)
    if (i % 9 === 0) plants.meadow.push(x, h, z, 0.48 + random() * 0.36)
    if (i % 47 === 0 && z > 435)
      plants.shrubs.push(x, h - 0.14, z, 1.2 + random() * 2.88, 4 + (i % 4), random(), random(), random())
    if (i % 61 === 0 && z > 444) plants.trees.push([x, z, 5.6 + random() * 4.2, 1])
  }
  // Birch and alder on the inside of the hollow screen the higher road.
  for (let i = 0; i < 175; i++) {
    const x = 868 + random() * 40,
      z = 389 + random() * 50
    if (roadLookup.blocked(x, z, null, 4.8)) continue
    if (i % 5 === 0) plants.trees.push([x, z, 6 + random() * 8, i % 4])
    else
      plants.shrubs.push(
        x,
        H(x, z) - 0.19,
        z,
        1.6 + random() * 3.9,
        (i % 4) + 4,
        random(),
        random(),
        random(),
      )
  }
  for (let i = 0; i < 3700; i++) {
    const d = random() * 428,
      q = i % 2 ? 1 : -1
    const w = (q < 0 ? 5.48 : 6.03) + random() ** 1.63 * 8.56
    const { x, z } = at(d, q * w)
    if (roadLookup.blocked(x, z, null, 0.39)) continue
    const y = H(x, z)
    if (y < 12.58 || hypot(x - greenHouse[0], z - greenHouse[1]) < 5.1) continue
    const grassHeight = 0.22 + random() * 0.71
    if (!onCentreBay(x, z, 0.32)) plants.meadow.push(x, y, z, grassHeight)
    if (q < 0 && d < 135 && d > 33) continue
    // Sample as before so clearing this shoulder doesn't replant the far bend.
    const open = q < 0 && d <= 33
    if (i % 3 === 0 && w > 6.2) {
      const height = Math.min((w - (q > 0 ? 5.59 : 4.92)) * 0.873, 0.87 + random() * 4.36)
      const hue = random() * 0.55, tone = random() * 0.72, variation = random()
      if (!open) plants.shrubs.push(x, y - 0.25, z, height, 4 + (i % 4), hue, tone, variation)
    }
    if (i % 31 === 0 && w > 10.65 && Math.abs(d - 156) > 19) {
      const height = 5.42 + random() * 6.32
      if (!open) plants.trees.push([x, z, height, i % 4])
    }
    if (q > 0 && w < 9.27 && (d < 94 || (d > 220 && d < 278)) && i % 4 === 1)
      rocks(x, z, 0.19 + random() * 0.73)
  }
}

import { roadFurniture } from './roadFurniture.js'
import { dandelion } from './treePlacement.js'
import {
  zaozyornayaName, lane, northLane, southLane, farDrive, longDrive, laneWidth, laneLength, lanes, spot, meterPole, willow, grit, stump, timberPair,
  farPole, northPoles, cutBranches, lanePoles, lampPoles, nameBoard, mintHouse, glasshouses, beds, rows, woodpiles, slabs, rubble, pads, track,
  hedges, plotTrees, corridor, corridorTrees, shoulders, onLakeFloor,
} from './zaozyornayaPlan.js'

const { sin, cos, max, min, sqrt, floor, ceil, hypot, PI } = Math
const same = (line, other) => line.length === other.length && line[0][0] === other[0][0] && line[0][1] === other[0][1]

// Pinkish packed dirt. The highway's old asphalt runs a few metres into every mouth.
// Returns true when it has laid this line of the map.
export function zaozyornayaRoad(line, name, w, { strip, gravel, footway, asphalt, boulder }) {
  if (name === zaozyornayaName && w === 5.8) {
    const street = lanes.find(other => same(line, other.line))
    if (!street) return false
    strip(gravel, line, laneWidth, .087, 0xcf9c88)
    if (line[0][0] === lane[0][0]) {
      strip(asphalt, street.beside(0, 3.4, 0, .6), 7, .092, 0xa3958c)
      strip(asphalt, street.beside(street.length - 15, street.length, 0, 3), 5.4, .092, 0xa39a92)
      for (const stone of rubble) boulder(...stone, 0xb79f92)
    } else strip(asphalt, street.beside(0, line[0][0] === southLane[0][0] ? 13 : 7, 0, 2), line[0][0] === northLane[0][0] ? 6.4 : 6, .092, 0x9d938c)
    return true
  }
  if (same(line, farDrive)) {
    strip(gravel, line.slice(2), 3.1, .07, 0xb8a698)
    strip(footway, line.slice(0, 3), 1.5, .044, 0xa69a80, 2.6)
    return true
  }
  if (same(line, longDrive)) {
    strip(gravel, line, 4, .074, 0xc4b6a9)
    return true
  }
  return false
}

// Strokes of the letters in a box one wide and one high, from the lower left corner.
const strokes = {
  К: [[0, 0, 0, 1], [0, .45, 1, 1], [.3, .6, 1, 0]], У: [[0, 1, .52, .4], [1, 1, .36, 0], [.36, 0, .1, .04]], З: [[0, .9, .5, 1], [.5, 1, .95, .78], [.95, .78, .4, .53], [.4, .53, 1, .26], [1, .26, .5, 0], [.5, 0, 0, .12]],
  Н: [[0, 0, 0, 1], [1, 0, 1, 1], [0, .5, 1, .5]], Е: [[0, 0, 0, 1], [0, 1, 1, 1], [0, .52, .84, .52], [0, 0, 1, 0]], Ч: [[0, 1, 0, .55], [0, .55, 1, .5], [1, 0, 1, 1]],
  О: [[.3, 0, 0, .3], [0, .3, 0, .7], [0, .7, .3, 1], [.3, 1, .7, 1], [.7, 1, 1, .7], [1, .7, 1, .3], [1, .3, .7, 0], [.7, 0, .3, 0]],
}

export function zaozyornayaStreet({ H, V, frame, rod, cable, solid, tops, strip, gravel, plants, petals, garageBatches, roadLookup, Batch, scene, season }) {
  const soil = new Batch()
  let seed = 86111030
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { wire } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, spot)
  const at = (x, z, a = 0) => frame(x, H(x, z), z, a)

  poles({ H, V, at, rod, wire })
  oldWillow({ H, at, rod, plants }, rand)
  mouth({ H, at, rod, heap: soil, plants, roadLookup }, rand)
  mintGable({ H, frame, garageBatches })
  board({ at, rod })
  for (const { points, width } of pads) strip(gravel, points, width, .066, 0xb9a193)
  strip(gravel, track, 2.3, .05, 0xa99680)
  for (const side of shoulders) strip(gravel, side, 1.9, .05, 0xb18f80)

  // Old window frames on a low timber wall, and frames that have lost their glass.
  for (const { x, z, w, d, a, eave, rise, panes } of glasshouses) {
    const { local: p } = at(x, z, a), r = w / 2, l = d / 2, n = ceil(w / 1.1), iron = panes ? 0xb4b6ae : 0x8d8c84
    for (let i = 0; i <= n; i++) {
      const u = -r + w * i / n
      for (const k of [-1, 1]) {
        rod(p(u, -.3, k * l), p(u, eave, k * l), .026, iron)
        rod(p(u, eave, k * l), p(u, eave + rise, 0), .022, iron)
      }
    }
    for (const [h, v] of [[eave, l], [eave, -l], [eave + rise, 0], [.42, l], [.42, -l]]) rod(p(-r, h, v), p(r, h, v), .024, iron)
    for (const u of [-r, r]) { rod(p(u, eave, -l), p(u, eave, l), .024, iron); rod(p(u, 0, 0), p(u, eave + rise, 0), .024, iron) }
    if (!panes) continue
    const glass = [0x93a7a6, 0xa3b5b2, 0x879b9a, 0x9caeab]
    for (let i = 0; i < n; i++) {
      const u = -r + w * i / n, v = u + w / n
      for (const k of [-1, 1]) {
        garageBatches.boards.face([p(u, -.3, k * l), p(v, -.3, k * l), p(v, .42, k * l), p(u, .42, k * l)], 0x7b6d5a, [0, 0, .5, 0, .5, .3, 0, .3])
        solid.face([p(u, .42, k * l), p(v, .42, k * l), p(v, eave, k * l), p(u, eave, k * l)], glass[(i + k + 4) % 4])
        tops.face([p(u, eave, k * l), p(v, eave, k * l), p(v, eave + rise, 0), p(u, eave + rise, 0)], glass[(i + k + 5) % 4])
      }
    }
    for (const u of [-r, r]) {
      garageBatches.boards.face([p(u, -.3, -l), p(u, -.3, l), p(u, .42, l), p(u, .42, -l)], 0x7b6d5a, [0, 0, 1.2, 0, 1.2, .3, 0, .3])
      // Two rows of old window sashes in each gable, with white glazing bars, then the triangle.
      for (let k = 0; k < 4; k++) for (const [j, [low, high]] of [[.42, .96], [.96, eave]].entries()) {
        const [v, q] = [-l + d * k / 4, -l + d * (k + 1) / 4]
        solid.face([p(u, low, v), p(u, low, q), p(u, high, q), p(u, high, v)], glass[(k * 3 + j) % 4])
        rod(p(u, low, v), p(u, high, v), .02, 0xd0d1c8)
      }
      rod(p(u, .96, -l), p(u, .96, l), .02, 0xd0d1c8)
      solid.face([p(u, eave, -l), p(u, eave, l), p(u, eave + rise, 0)], glass[1], null, [0, 1, 2])
      for (const v of [-l / 2, l / 2]) rod(p(u, eave, v), p(u, eave + rise / 2, v), .018, 0xd0d1c8)
    }
  }

  // Raised beds between boards, two of them under black film held down with stones.
  for (const [x, z, a, long, wide, film] of beds) {
    const { local, box } = at(x, z, a), top = .24
    for (const k of [-1, 1]) {
      box(0, top / 2 - .1, k * wide / 2, long, top + .2, .045, 0x8b7a62)
      box(k * long / 2, top / 2 - .1, 0, .045, top + .2, wide, 0x837259)
    }
    soil.face([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([u, v]) => local(u * long / 2, top - .06, v * wide / 2)), film ? 0x232423 : 0x4c3d2f)
    if (film) for (let i = 0; i < 5; i++) box((i - 2) * long / 5.4, top - .03, (rand() - .5) * wide * .7, .2, .09, .13, 0x9b948a, rand() * 3)
    else for (let u = -long / 2 + .3; u < long / 2 - .1; u += .42) {
      const q = local(u, top - .06, (rand() - .5) * wide * .5)
      plants.meadow.push(q.x, q.y, q.z, .14 + .2 * rand())
    }
  }
  for (const [x, z, a, long, count] of rows) {
    const { local } = frame(x, 0, z, a), flat = (u, v) => { const p = local(u, 0, v); return [p.x, p.z] }
    for (let i = 0; i < count; i++) {
      const v = (i - (count - 1) / 2) * 1.06
      // Earthed-up ridges that follow the ground.
      const n = ceil(long / 1.4), edge = (k, side, lift) => { const [p, q] = flat(-long / 2 + long * k / n, v + side * .34); return V(p, H(p, q) + lift, q) }
      for (let k = 0; k < n; k++) for (const side of [-1, 1])
        soil.face([edge(k, side, -.03), edge(k + 1, side, -.03), edge(k + 1, 0, .15), edge(k, 0, .15)], [0x5b4937, 0x63503d, 0x55442f][(i + k) % 3])
      for (let u = -long / 2 + .3; u < long / 2; u += .74) {
        const [p, q] = flat(u, v + .16 * (rand() - .5))
        plants.shrubs.push(p, H(p, q) - .05, q, .24 + .22 * rand(), 5 + i % 3, rand(), rand(), rand())
      }
    }
  }
  for (const [x, z, a, long, tarp] of woodpiles) {
    const { local, box } = at(x, z, a), n = floor(long / .24)
    box(0, .46, 0, long, 1.06, .42, 0x4a3a2c)
    for (let row = 0; row < 5; row++) for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * .24 + (row % 2) * .1, h = .1 + row * .2
      rod(local(u, h, .3 + .05 * rand()), local(u, h, -.3 - .05 * rand()), .106, [0x8b7655, 0x77583a, 0xa98a5e, 0x65503a][floor(4 * rand())])
    }
    box(0, 1.12, 0, long + .24, .05, .86, tarp ? 0x3f6f96 : 0x5a554c)
    if (tarp) for (const k of [-1, 1]) box(0, .92, k * .43, long + .2, .4, .02, 0x3a678c)
  }
  for (const [x, z, a, w, d] of slabs) at(x, z, a).box(0, .06, 0, w, .26, d, 0xb5afa2)

  plant({ H, plants, petals, roadLookup }, rand)
  // The dug earth and the grit take the light of the lamps, and snow from above.
  const earth = soil.finish(scene)
  earth.material.userData.streetObjects = true
  earth.material.onBeforeCompile = s => {
    s.uniforms.season = season
    s.fragmentShader = 'uniform vec3 season;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float cover=season.z*smoothstep(.3,.8,abs(inverseTransformDirection(normalize(vNormal),viewMatrix).y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.94),cover);`)
  }
}

function poles({ H, V, at, rod, wire }) {
  // The concrete pole by the mouth: a yellow band, a grey meter box on its side and a bracket on the other.
  const [mx, mz] = meterPole, a = -.82, { box, local } = at(mx, mz, a), concrete = 0x8f877a, dark = 0x3b3936
  for (const [low, high, wide] of [[-.4, 3.2, .27], [3.2, 6.4, .235], [6.4, 9.3, .2]]) box(0, (low + high) / 2, 0, wide, high - low, wide * .86, concrete)
  box(0, 2.55, 0, .275, .34, .24, 0xd9b52f)
  box(.27, 1.72, .02, .3, .62, .24, 0xb9beba)
  box(.27, 2.05, .02, .34, .05, .28, 0x9ba19d)
  for (const h of [1.92, 1.98, 2.06]) rod(local(-.2, h, .16), local(.24, h + .03, .16), .012, dark)
  rod(local(.14, 2.1, .13), local(.12, 8.4, .11), .018, dark)
  box(-.34, 5.5, 0, .46, .05, .05, dark)
  const insulator = (u, h, v) => { rod(local(u, h - .16, v), local(u, h + .12, v), .02, dark); rod(local(u, h - .02, v), local(u, h + .1, v), .045, 0x4a3b33) }
  for (const h of [5.3, 5.74]) insulator(-.52, h, 0)
  const tops = [[-.36, 7.5], [.36, 7.5], [-.36, 8.3], [.36, 8.3], [0, 9.3]]
  for (const [u, h] of tops) { box(u / 2, h - .08, 0, Math.abs(u) + .05, .045, .045, dark); insulator(u, h, 0) }

  at(mx, mz, 2.6).lamp([.08, 9.1, 0], [.95, 9.24, 0], .8)

  // Bare timber with one cross-arm. The pair by the northern lane leans together at the top.
  const timber = ([x, z, high = 8.4], turn, i, lean = .1 * sin(i * 2.7)) => {
    const pole = at(x, z, turn), wood = [0x9c8a62, 0x867a68, 0x92845f, 0x7f7565][i % 4]
    rod(pole.local(0, -.3, 0), pole.local(lean, high, .3 * lean), .12, wood)
    pole.box(lean, high - .44, 0, .095, .095, 1.2, 0x5f574d)
    const ends = [-.5, .5].map(v => {
      rod(pole.local(lean, high - .4, v), pole.local(lean, high - .2, v), .036, 0xc9ccc6)
      return pole.local(lean, high - .19, v)
    })
    return { ...pole, ends, lean, high }
  }
  const brace = (pole, x, z, share) => rod(V(x, H(x, z) - .3, z), pole.local(pole.lean * share, pole.high * share, 0), .112, 0xa08d64)
  const join = (from, to) => { for (const k of [0, 1]) wire(from[k], to[k]) }
  const angleAt = (street, x, z) => street.spot(max(0, min(street.length, street.along(x, z)[0])))[2]

  const pair = timber([...timberPair.pole, 8.8], angleAt(lanes[1], ...timberPair.pole), 0, 0)
  brace(pair, ...timberPair.brace, .9)
  for (const h of [8.2, 8.5]) pair.box(0, h, 0, .3, .05, .3, dark)
  wire(local(0, 9.3, 0), pair.local(0, 8.6, 0))
  let last = pair
  const far = timber(farPole, angleAt(lanes[1], ...farPole), 1)
  wire(pair.local(0, 8.3, 0), far.local(0, far.high - .2, 0))
  northPoles.forEach(([x, z, high], i) => {
    const [a, b] = northPoles[i - 1] ?? timberPair.pole, pole = timber([x, z, high], Math.atan2(b - z, a - x), i + 2)
    if (!i) brace(pole, x + 2.6, z + .8, .78)
    join(last.ends, pole.ends)
    last = pole
  })
  // The run along the lane starts at the concrete pole. Every other pole carries a lamp.
  let ends = [local(-.36, 7.6, 0), local(.36, 7.6, 0)]
  lanePoles.forEach(([x, z], i) => {
    const turn = angleAt(lanes[0], x, z), pole = timber([x, z], turn, i + 2)
    join(ends, pole.ends)
    ends = pole.ends
    if (!lampPoles.includes(lanePoles[i])) return
    const side = lanes[0].along(x, z)[1] > 0 ? -1 : 1
    pole.lamp([pole.lean, pole.high - 1.05, side * .1], [pole.lean, pole.high - .5, side * 2.1], .86)
  })
  const drop = (from, x, z, high) => wire(from, V(x, H(x, z) + high, z))
  drop(local(.36, 8.4, 0), 417, 1038.6, 3)
  const homes = [[2, 402.4, 1129, 3], [3, 414.6, 1177.4, 3.4], [6, 497.4, 1278, 3.6]]
  for (const [i, x, z, high] of homes) { const [a, b] = lanePoles[i]; drop(V(a, H(a, b) + 7.9, b), x, z, high) }
}

// The crack willow at the corner of the lane: two bowed trunks from one root, both leaning over
// the lane, then steep limbs with thin yellow-green shoots that hang from them. About 13 m tall
// and 9 m wide, with sky between the limbs.
function oldWillow({ H, at, rod, plants }, rand) {
  // u is the way it leans, w points at the highway.
  const { x, z } = willow, { local } = at(x, z, 2.618), bark = [0x6a5d4f, 0x73665a, 0x61554a], crowns = []
  const limb = (points, r0, r1) => {
    for (let i = 1; i < points.length; i++) {
      const t = (i - .5) / (points.length - 1)
      rod(points[i - 1].clone().lerp(points[i], -.04), points[i], r0 + (r1 - r0) * t, bark[i % 3])
    }
  }
  const trunks = [
    { foot: [[-.1, -.4, .05], [.12, .6, .05], [.42, 1.6, 0], [.68, 2.7, -.05], [.76, 3.9, -.1], [.72, 5.1, -.1]], reach: [-3.7, 1.3], limbs: 7 },
    { foot: [[.3, -.4, .15], [.72, .5, .25], [1.18, 1.4, .3], [1.5, 2.5, .35], [1.78, 3.6, .35], [2.3, 4.9, .4]], reach: [-.4, 3.9], limbs: 7 },
  ]
  rod(local(-.5, -.35, .3), local(.3, .5, .15), .27, bark[1])
  for (const { foot, reach: [low, high], limbs } of trunks) {
    limb(foot.map(p => local(...p)), .36, .25)
    for (let j = 0; j < limbs; j++) {
      const t = (j + .3 + .4 * rand()) / limbs, start = foot.at(j % 3 === 1 ? -2 : -1), du = low + (high - low) * t, dw = (rand() - .5) * 5.6
      const top = 12.8 - .34 * du * du - .16 * dw * dw + 1.2 * (rand() - .5), rise = top - start[1]
      const p = [[0, 0], [.42, .3], [.76, .64], [1, 1]].map(([out, up]) => [start[0] + du * out, start[1] + rise * up, start[2] + dw * out])
      limb(p.map(q => local(...q)), .135, .035)
      for (const [i, k] of [[0, .5], [1, .2], [1, .75], [2, .35], [2, .9]]) {
        const [q, r] = [p[i], p[i + 1]], size = 1.25 + .85 * rand(), side = 1.3 * (rand() - .5)
        const tip = local(q[0] + (r[0] - q[0]) * k + side, q[1] + (r[1] - q[1]) * k + .3 * rand(), q[2] + (r[2] - q[2]) * k + 1.3 * (rand() - .5))
        rod(local(...q.map((v, n) => v + (r[n] - v) * k * .8)), tip, .017, bark[2])
        // Thin shoots hang from every branch, and carry the tree in winter.
        for (let n = 0; n < 3; n++) {
          const from = local(...q.map((v, m) => v + (r[m] - v) * (k + .16 * n) * .8)), a = 6.28 * rand(), out = .35 + .5 * rand(), down = .5 + .9 * rand()
          const bend = from.clone(), end = from.clone()
          bend.x += .7 * out * cos(a); bend.z += .7 * out * sin(a); bend.y += .16
          end.x += out * cos(a); end.z += out * sin(a); end.y -= down
          rod(from, bend, .014, 0x7d6c45); rod(bend, end, .01, 0x8d7a48)
        }
        crowns.push([tip.x, tip.y - .7 * size, tip.z, size])
      }
    }
  }
  plants.trees.push([x, z, 12.6, 2, 0, crowns])
  for (let i = 0; i < 70; i++) {
    const a = 6.28 * rand(), d = .5 + 1.8 * rand(), p = x + cos(a) * d, q = z + sin(a) * d
    plants.meadow.push(p, H(p, q) - .03, q, .2 + .34 * rand())
  }
}

// The heap of red grit, the stump and the pile of cut branches.
function mouth({ H, at, rod, heap, plants, roadLookup }, rand) {
  const { local } = at(grit.x, grit.z, grit.a), sides = 18
  let prev
  for (const [r, h] of [[1.06, -.12], [.94, .1], [.7, .56], [.4, .86], [.15, 1], [0, 1.02]]) {
    const ring = Array.from({ length: sides }, (_, j) => {
      const t = j * 2 * PI / sides, scale = r * (1 + (rand() - .5) * .2)
      return local(grit.w * .5 * scale * cos(t), h * grit.h * (1 + .22 * sin(2 * t + 1)) + r * .05 * rand(), grit.d * .5 * scale * sin(t))
    })
    if (prev) for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides, tone = [0x80574c, 0x835a4f, 0x7d554a][floor(3 * rand())]
      if (r) heap.face([prev[j], prev[k], ring[k], ring[j]], tone)
      else heap.face([prev[j], prev[k], ring[j]], tone, null, [0, 1, 2])
    }
    prev = ring
  }
  {
    const { local: p } = at(...stump)
    rod(p(0, -.2, 0), p(.02, .36, 0), .15, 0x5b4c3d)
    rod(p(.02, .35, 0), p(.02, .37, 0), .138, 0xb59a72)
  }
  const { x, z, w, d, a } = cutBranches, pile = at(x, z, a)
  for (let i = 0; i < 74; i++) {
    const u = (rand() - .5) * w, v = (rand() - .5) * d, h = .08 + .5 * rand() * (1 - (2 * u / w) ** 2), t = .5 * (rand() - .5), long = .7 + 1.1 * rand()
    rod(pile.local(u - long * cos(t) / 2, h, v - long * sin(t) / 2), pile.local(u + long * cos(t) / 2, h + .24 * (rand() - .4), v + long * sin(t) / 2), .009 + .014 * rand(), [0x6f5e4d, 0x7f6a55, 0x8a7a66, 0x5f5044][i % 4])
  }
  for (let i = 0; i < 40; i++) {
    const p = x + (rand() - .5) * w * 1.3, q = z + (rand() - .5) * w
    if (!roadLookup.blocked(p, q, null, 1.9)) plants.meadow.push(p, H(p, q) - .03, q, .16 + .3 * rand())
  }
}

// A strip of roof between the windows and the attic runs right across the gable that faces the road.
function mintGable({ H, frame, garageBatches }) {
  const { x, z, w, d, a, ring } = mintHouse
  const y = ring.map(p => H(...p)).sort((p, q) => p - q), sill = max((y[1] + y[2]) * .5 + .565, y[3] + .16), top = sill + 2.72
  const { local, box } = frame(x, 0, z, a), out = -w / 2
  garageBatches.cover(local(out - .5, top - .06, -d / 2 - .1), local(out - .5, top - .06, d / 2 + .1), local(out - .02, top + .26, -d / 2 - .1), 0x7c2c36)
  box(out - .5, top - .1, 0, .05, .1, d + .2, 0xe8e6da)
}

// The white board with the name of the town, on two pipes.
function board({ at, rod }) {
  const { x, z, a, wide, high } = nameBoard, { local, box } = at(x, z, a), y = 2.02, name = 'КУЗНЕЧНОЕ'
  for (const u of [-.36, .36]) rod(local(u, -.3, -.04), local(u, y + .1, -.04), .03, 0x9aa09f)
  box(0, y, 0, wide, high, .022, 0x2b2c2c)
  box(0, y, .003, wide - .03, high - .03, .022, 0xf1f1ec)
  const cell = (wide - .16) / name.length, h = .155
  for (const [i, letter] of [...name].entries())
    for (const [p, q, r, s] of strokes[letter]) {
      const u = -wide / 2 + .08 + (i + .14) * cell, k = cell * .7
      rod(local(u + p * k, y - h / 2 + q * h, .016), local(u + r * k, y - h / 2 + s * h, .016), .0085, 0x1f2020)
    }
}

function plant({ H, plants, petals, roadLookup }, rand) {
  const free = (x, z, margin) => !roadLookup.blocked(x, z, null, margin) && !onLakeFloor(x, z, margin)
  for (const tree of plotTrees) plants.trees.push(tree)
  const bush = (x, z, h) => {
    if (free(x, z, .3 + .5 * h)) plants.shrubs.push(x, H(x, z) - .05 - .1 * h, z, h, 4 + floor(4 * rand()), rand(), rand(), rand())
  }
  const grass = (x, z, h) => { if (free(x, z, .16)) plants.meadow.push(x, H(x, z) - .03, z, h) }
  for (const [[x, z], [a, b], high, wide] of hedges) {
    const n = ceil(hypot(a - x, b - z) / .95)
    for (let i = 0; i <= n; i++) bush(x + (a - x) * i / n + wide * (rand() - .5), z + (b - z) * i / n + wide * (rand() - .5), high * (.6 + .5 * rand()))
  }
  // Undergrowth: the bird cherry behind the pole and on the bank across the lane, both sides of the northern
  // mouth, and the thickets of alder and birch where the lane meets the highway again.
  for (const [x, z, rx, rz, n, high] of [
    [334, 1024, 9, 6, 46, 3], [320.5, 1038, 5, 5, 34, 3.4], [326, 1047, 9, 9, 40, 3], [341, 1055, 9, 8, 26, 2.2], [323, 987, 9, 8, 44, 3.2], [291, 994, 9, 14, 26, 2.2], [352, 1005, 9, 6, 24, 2.6],
    [392, 1384, 9, 12, 46, 3.4], [407, 1402, 14, 5, 34, 3], [398, 1424, 8, 9, 36, 3], [447, 1797, 13, 7, 44, 3.4], [445, 1819, 8, 9, 40, 3.2],
  ]) for (let i = 0; i < n; i++) {
    const t = 2.4 * i, q = sqrt((i + .5) / n)
    bush(x + rx * q * cos(t), z + rz * q * sin(t), high * (.4 + .6 * rand()))
  }
  for (const [x, z, rx, rz, n] of [[396, 1384, 11, 11, 13], [406, 1400, 14, 4, 8], [401, 1427, 9, 10, 11], [452, 1795, 13, 7, 13], [448, 1824, 9, 10, 12]]) for (let i = 0; i < n; i++) {
    const t = 2.4 * i + .7, q = sqrt((i + .5) / n), a = x + rx * q * cos(t), b = z + rz * q * sin(t)
    if (free(a, b, 1.2)) plants.trees.push([a, b, 6.5 + 5.5 * rand(), [0, 1, 2, 1][i % 4]])
  }
  // The corridor of the highway: trees close to the gravel, with bushes at their feet.
  for (const tree of corridorTrees) if (free(tree[0], tree[1], .6)) plants.trees.push(tree)
  for (let i = 0; i < 330; i++) {
    const [x, z] = corridor.spot(52 + (corridor.length - 130) * rand(), (rand() < .5 ? -1 : 1) * (6.6 + 5 * rand()))
    if (hypot(x - 316, z - 1014) > 15) bush(x, z, 1 + 2 * rand())
  }
  // Tall grass and nettles along the lane, and rough grass in the meadow below the road.
  for (let i = 0; i < 2100; i++) {
    const s = 6 + (laneLength - 14) * rand(), side = rand() < .5 ? -1 : 1, [x, z] = spot(s, side * (3 + 4.4 * rand() ** 1.6))
    grass(x, z, .15 + .17 * rand() + .28 * (.5 + .5 * sin(.21 * s + side) * sin(.083 * s + 2)) * rand())
  }
  for (let i = 0; i < 3300; i++) {
    const near = i % 3 === 0, x = near ? 317 + 26 * rand() : 326 + 88 * rand(), z = near ? 1001 + 34 * rand() : 1003 + 60 * rand(), patch = sin(.19 * x + .4 * sin(.13 * z)) + sin(.23 * z)
    if (patch > -.7) grass(x, z, .16 + .26 * rand() + .07 * patch)
    if (i % 60 === 0 && patch > .5 && z > 1050) bush(x, z, .6 + rand())
  }
  for (let i = 0; i < 700; i++) {
    const [x, z] = lanes[1].spot(4 + 180 * rand(), (rand() < .5 ? -1 : 1) * (2.9 + 5 * rand() ** 1.5))
    grass(x, z, .15 + .3 * rand())
  }
  for (let i = 0; i < 130; i++) {
    const s = 16 + (laneLength - 40) * rand(), side = rand() < .5 ? -1 : 1, [x, z] = spot(s, side * (4.4 + 4 * rand()))
    if (sin(.17 * s + 2 * side) > -.1) bush(x, z, .7 + 1.3 * rand())
  }
  // The open field below the northern lane: rough grass in patches.
  for (let i = 0; i < 6400; i++) {
    const [a, b] = lanes[1].spot(60 + 185 * rand(), 3.4 + 42 * rand() ** 1.5), far = i % 3 === 0, x = far ? 276 + 146 * rand() : a, z = far ? 770 + 188 * rand() : b, patch = sin(.11 * x + .7 * sin(.06 * z)) + sin(.13 * z + .05 * x)
    if (patch > -.25 && lanes[1].along(x, z)[1] > 3 && corridor.along(x, z)[1] > 9) grass(x, z, .2 + .24 * rand() + .09 * patch)
  }
  // Short grass on the plots.
  for (let i = 0; i < 1500; i++) {
    const [x, z] = [[397 + 108 * rand(), 1094 + 54 * rand()], [404 + 84 * rand(), 1160 + 36 * rand()], [486 + 78 * rand(), 1218 + 84 * rand()], [384 + 96 * rand(), 1010 + 74 * rand()]][i % 4]
    grass(x, z, .1 + .16 * rand() * (1 + sin(.23 * x) * sin(.19 * z)))
  }
  // Dandelions round the mint house and along the first metres of the lane.
  for (let i = 0; i < 620; i++) {
    const x = i % 4 ? 384 + 50 * rand() : 318 + 34 * rand(), z = i % 4 ? 1022 + 40 * rand() : 1012 + 22 * rand()
    if (sin(.31 * x) + cos(.27 * z + .1 * x) > -.35 && free(x, z, .3)) dandelion(petals, x, H(x, z), z, i, .9 + .4 * rand())
  }
}

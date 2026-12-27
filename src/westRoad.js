import { stationFlight } from './stationGardens.js'
import { kniStreet } from './kniStreet.js'
import { brickLaneTrees, kniStop, shelterPad } from './kniPlan.js'
import { terraceCourt } from './terraceCourt.js'
import { creekBanks } from './creek.js'
import { centralYards } from './central.js'
import { hockey } from './rink.js'
import { powerPoles } from './centralPlan.js'
import { upperGardens, roadsideUtility } from './upperGardens.js'
import { press, blueBooth, seats, frontTrees, stairs } from './retailPlan.js'
import { counters, kioskId, magnitId } from './fairPlan.js'
import { parkedCars } from './parkedCars.js'
import { schoolLane } from './schoolLane.js'
import { eastGardens } from './eastGardens.js'
import { hallBirches, clubPoint } from './plazas.js'
import { hillCourt } from './hillCourt.js'
import { courtGardens } from './courtGardens.js'
import * as T from 'three'
import { paving } from './paving.js'
import { panels } from './projection.js'
import { greenRails, pinePosition, stumpPosition } from './westLayout.js'
import { landings } from './frontage.js'

// Pedestrian links above the highway and on the eastern terraces.
// Use the same horizontal treads for the mesh and for player foot contact.
export function westStairs(H, frame, rod, stone) {
  const steps = landings()
  const [x, z, angle] = kniStop
  steps.add({ x, z }, angle, shelterPad.width, shelterPad.depth, H(x, z) + shelterPad.rise)
  function add(line, w, [count, , rail]) {
    const [x, z] = line[0]
    if (
      ![
        [-144, -217.2],
        [-273.9, -370.3],
        [-195.8, -293.3],
        [1308.6, -204.9],
        [1258.7, -142.6],
        [1181.4, -54],
        [1196.1, 84.8],
        stationFlight[0],
      ].some(([a, b]) => Math.hypot(x - a, z - b) < 0.14)
    )
      return false
    const [a, b] = line.at(-1),
      len = Math.hypot(a - x, b - z),
      ang = Math.atan2(b - z, a - x)
    // Deeper first tread and a low pad where the path turns back below
    // the station bend. The road and the stairs share one terrain cell.
    const station = x === stationFlight[0][0] && z === stationFlight[0][1]
    const landing = station ? 0.46 : 0
    const { local, box } = frame(x, 0, z, ang)
    const start = H(x, z) + (station ? 0.074 : 0),
      end = H(a, b) + (station ? 0.11 : 0)
    if (station) {
      const pad = frame(a, 0, b, 0)
      const top = H(a, b) + 0.06
      pad.box(0, top - 0.27, 0.44, 1.6, 0.54, 1.31, 0x938f85)
      // The path doubles back here. Lay the two halves flush with
      // the square landing, including the apron that meets the path.
      if (stone) for (const side of [-1, 1]) {
        const l = side * .4 - .394, r = side * .4 + .394
        stone.face([pad.local(l, top + .004, -.21), pad.local(l, top + .004, 1.09),
          pad.local(r, top + .004, 1.09), pad.local(r, top + .004, -.21)],
          0xb1ada5, [.04, .025, .04, .471, .31, .471, .31, .025])
      }
      steps.add(pad.local(0, 0, 0.44), 0, 1.6, 1.31, top)
    }
    const n = count || Math.max(2, Math.round(Math.abs(end - start) / 0.145))
    const run = (len - landing) / n
    const timber = x > 0 && count === 4
    if (timber) w = 1.818
    let last
    for (let i = 0; i < n; i++) {
      const span = i ? run : run + landing
      const u = i * run + (i ? landing : 0) + span / 2
      const top = start + ((end - start) * (i + (end >= start ? 1 : 0))) / n + 0.078
      box(u, top - 0.285, 0, span, 0.49, w, timber ? 0x60574a : 0x898581)
      box(u, top - 0.036, 0, span - 0.018, 0.072, w + 0.031, timber ? 0x584634 : 0xb1aca6)
      if (stone) {
        // Keep the grain at the same scale on the long terraces and
        // short station treads. The concrete texture has joints every
        // half repeat, so start each slab just inside a joint.
        const a = w / 2 + .008
        const laid = (l, r, tint, phase) => {
          const t = .018 + phase, v = .019, end = t + (r - l) / 3.4
          const across = v + w / (timber ? 4.1 : 3.1)
          stone.face([local(l, top + .004, -a), local(l, top + .004, a),
            local(r, top + .004, a), local(r, top + .004, -a)],
            tint, [t, v, t, across, end, across, end, v])
        }
        const left = u - span / 2, right = u + span / 2
        if (timber) {
          // Four transverse boards per tread, with the darker wood of
          // the support showing between them. Keep a single walking plane.
          for (let j = 0; j < 4; j++)
            laid(left + span * j / 4 + .01, left + span * (j + 1) / 4 - .01,
              [0xb89b76, 0xa78c6a, 0xad926d][(i + j) % 3], (i * 4 + j) % 6 * .067)
        } else {
          laid(left + .009, right - .009, i % 3 === 0 ? 0xc6c1b9 : 0xb8b4af, (i % 2) * .5)
          const nose = end >= start ? left - .003 : right + .003
          const drop = Math.max(.074, Math.abs(end - start) / n)
          const face = (low, high, tint) => stone.face([
            local(nose, top - low, -a), local(nose, top - low, a),
            local(nose, top - high, a), local(nose, top - high, -a),
          ], tint, [.02, .019, .02, .47, .02 + (low - high) / 3.4, .47, .02 + (low - high) / 3.4, .019])
          face(drop, .048, 0x948f88)
          face(.048, 0, 0xc4beb1)
        }
      }
      steps.add(local(u, 0, 0), ang, span, w, top)
      if (rail && (i % 2 === 0 || i === n - 1)) {
        // Priozerskoye. Seat the posts inside the outer edges of the
        // treads and return the grip to the two end posts.
        const side = w / 2 - .092
        const grip = local(u, top + .882, side)
        rod(local(u, top - .03, side), grip, .036, 0x515452)
        rod(local(u, top + .004, side), local(u, top + .035, side), .078, 0x454342)
        if (last) rod(last, grip, .04, 0x615c51)
        if (!i || i === n - 1) {
          const outer = u + (i ? 1 : -1) * Math.min(.19, span * .38)
          const tip = local(outer, top + .882, side)
          rod(grip, tip, .04, 0x615c51)
          rod(tip, local(u, top + .684, side), .036, 0x515452)
        }
        last = grip
      }
    }
    return true
  }
  return { add, height: steps.height }
}

export function westRoad({
  garageBatches,
  tops,
  footway,
  rocks,
  surface,
  solid,
  H,
  cable,
  strip,
  turnoff,
  season,
  frame,
  rod,
  plants,
  asphalt,
  gravel,
  roadLookup,
  scene,
  assets,
  data,
  Batch,
}) {
  // Ground contact in diffuse light. Keep these patches on the same
  // triangles as the road surface, including on the steeper verges.
  const contact = new Batch()
  function shade(x, z, r, amount, depth = r, angle = 0) {
    const { local } = frame(x, 0, z, angle)
    const quad = [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
    ].map(([u, v]) => {
      const p = local((u * 2 - 1) * r, 0, (v * 2 - 1) * depth)
      return [p.x, p.z, u, v]
    })
    paving(contact, quad, 0.097, new T.Color(amount, 0, 0), H)
  }
  for (const p of [press, blueBooth, ...seats, stairs[4], stairs[9]])
    shade(p.x, p.z, p.w * .81, .84, p.d * .84, p.a)
  for (const p of frontTrees) shade(p.x, p.z, 1.81, .68, 1.43, p.a)
  for (const [id, ring] of data.buildings) {
    if (
      ![
        38615526, 60770957, 34071611, 60770951, 24877938, 58881418, 60770959, 37625546, 58881419, 58881420,
        58881462, 58901616, 171779352, 183583310, 138475045, 138475048, 138475042, 138475038, 223392936,
        magnitId, kioskId, 17857373, 166152622, 166152623, 40810477, 77045657, 60382270, 40810480, 175525466, 69713250,
      ].includes(id)
    )
      continue
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [a, b] = ring[(i + 1) % ring.length]
      const length = Math.hypot(a - x, b - z)
      const angle = Math.atan2(b - z, a - x)
      const n = Math.ceil(length / 3)
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n
        shade(x + (a - x) * t, z + (b - z) * t, 3.92, 0.334, 2.37, angle)
      }
    }
  }
  const start = plants.trees.length
  // Wrap the stump using bark from the very same views.
  const skin = panels(scene, assets.brickwork)
  function bark(local, radius, h) {
    for (let i = 0; i < 4; i++) {
      skin.add(
        (s, t) => {
          const a = ((s + i) * Math.PI) / 2
          const r = radius * (0.81 + 0.16 * t + 0.23 * t ** 11 + 0.046 * Math.cos(7 * a + t))
          return local(
            Math.cos(a) * r + 0.09 * (1 - t),
            h - t * (h + 0.08),
            r * Math.sin(a) - 0.036 * (1 - t),
          )
        },
        (s, t) => [1204 + 39 * s, 960 + 712 + 94 * t],
        6,
        8,
      )
    }
  }
  let seed = 338458
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const shrub = (x, z, h, k = 5 + Math.floor(random() * 3)) => {
    plants.shrubs.push(x, H(x, z), z, h, k, random(), random(), random())
    shade(x, z, h * 0.864, 0.14)
  }
  function clump(x, z, r, h, n = 16) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        d = r * Math.sqrt(random())
      shrub(x + d * Math.cos(a), z + d * Math.sin(a), h * (0.54 + random() * 0.52))
    }
  }
  function painted(x, z, h, k) {
    // Lime wash lies over the bark, whose thickness follows from the hue of the tree.
    const hue = Math.abs(x * 0.37) % 1, ground = H(x, z)
    // The numbers that its branches once took keep everything sown later in place.
    for (let i = 0; i < 6; i++) random()
    plants.trees.push([x, z, h, k, 0, undefined, undefined, hue])
    // A birch, 0 or 1, is white without paint.
    if (k > 1) rod(new T.Vector3(x, ground - 0.12, z), new T.Vector3(x, ground + 1.376, z), h * 0.0187 * (0.82 + 0.36 * hue) + 0.006, 0xc9c7b8)
  }
  function grass(x, z, dx, dz, n) {
    for (let i = 0; i < n; i++) {
      const a = x + (random() - 0.5) * dx,
        b = z + (random() - 0.5) * dz
      if (!roadLookup.blocked(a, b, null, 0.19))
        plants.meadow.push(a, H(a, b) - 0.017, b, 0.076 + random() ** 2 * 0.256)
    }
  }
  const pad = (batch, quad, h, colour) => {
    paving(
      batch,
      quad.map(([x, z]) => [x, z, x / 5.3, z / 5.3]),
      h,
      new T.Color(colour),
      H,
    )
  }
  // Parking court in front of Vulkan. It wraps the west end, with the
  // higher stair landing at the other corner.
  pad(
    asphalt,
    [
      [-184.14, -217],
      [-177.9, -207.6],
      [-165.18, -224.73],
      [-176, -231.53],
    ],
    0.076,
    0x918e89,
  )
  pad(
    asphalt,
    [
      [-174.31, -221.19],
      [-157.5, -212.24],
      [-153.68, -219.1],
      [-170.64, -228.4],
    ],
    0.081,
    0x958f8d,
  )
  pad(
    asphalt,
    [
      [-182.6, -201.3],
      [-177.19, -203.83],
      [-172.65, -215],
      [-180.2, -216],
    ],
    0.074,
    0x898686,
  )
  clump(-154.3, -204.2, 1.9, 1.6)
  clump(-155, -222.6, 1.22, 1.06)
  clump(-172.58, -213, 1.11, 1.16)
  for (const [x, z, h, k] of [
    [-150, -206, 14, 1],
    [-156, -194, 13, 2],
    [-185, -225, 15, -2],
    [-189, -216, 18, -3],
    [-184, -221, 9, 2],
    [-158, -182, 14, 1],
  ])
    plants.trees.push([x, z, h, k])
  grass(-147, -216, 14, 18, 1180)
  // The three low blocks along the service lane. The large pine at 16
  // grows directly in front of the pipes. The stump at 18 stands beside
  // the first pale green rail, just off the path through the lawn.
  clump(-79.71, -189.98, 1.654, 1.91)
  clump(-76.23, -195.89, 1.56, 2.53)
  clump(-73.71, -201.42, 2.22, 2.13)
  clump(-102.6, -221.85, 2.27, 2.02, 24)
  clump(-98.31, -224.37, 1.52, 2.22)
  clump(-94.33, -231.15, 2.71, 2.65)
  clump(-81.28, -209.35, 1.34, 1.41)
  clump(-93.15, -250.74, 1.51, 2.77)
  for (const [x, z, h, k] of brickLaneTrees) plants.trees.push([x, z, h, k])
  plants.trees.push([...pinePosition, 17.4, -4])
  pad(
    gravel,
    [
      [-126.2, -234.2],
      [-116.7, -226.23],
      [-112.4, -230.44],
      [-123.36, -239.37],
    ],
    0.065,
    0xaea59b,
  )
  const mint = 0x83ac8a
  function guard(x, z, a, b) {
    const post = (s, v) =>
      new T.Vector3(x + s * (a - x), H(x + s * (a - x), z + s * (b - z)) + v, z + s * (b - z))
    for (const i of [0, 1]) rod(post(i, -0.14), post(i, 0.851), 0.024, mint)
    for (const i of [0.178, 0.839]) rod(post(0, i), post(1, i), 0.024, mint)
    rod(post(0, 0.166), post(1, 0.839), 0.021, mint)
    rod(post(0.5, 0.51), post(0.5, 0.833), 0.021, mint)
  }
  for (const rail of greenRails) guard(...rail)
  const stump = frame(stumpPosition[0], H(...stumpPosition), stumpPosition[1], 0)
  bark(stump.local, 0.315, 1.04)
  rod(stump.local(0, -0.15, 0), stump.local(0.085, 1.036, -0.036), 0.224, 0x726250)
  skin.finish()
  shade(...stumpPosition, 1.172, 0.59)
  for (let i = 0; i < 6; i++)
    rod(stump.local(0.38 * Math.cos(i), 0, 0.38 * Math.sin(i)), stump.local(0, 0.38, 0), 0.084, 0x5b5144)
  grass(-79.68, -184.04, 14, 12, 1474)
  grass(-100.39, -215.72, 13.2, 14.6, 1425)
  grass(-111.56, -232.6, 12, 9.7, 950)
  // The hedge follows the edge of the road. The apartment block itself
  // is not quite parallel to it. Leave the paths at both ends unobstructed.
  const garden = frame(-229.7, 0, -336.8, Math.atan2(-39.2, -20.5))
  for (let i = 0; i < 136; i++) {
    const u = 2.15 + i * 0.287
    const p = garden.local(u, 0, 8.92 - u * 0.051 + random() * 0.433)
    shrub(p.x, p.z, 1.94 + random() * 0.32, i % 4 === 0 ? 6 : 5)
    const q = garden.local(u, 0, 8.18 - u * 0.051 + random() * 0.381)
    shrub(q.x, q.z, 1.32 + random() * 0.432)
    if (i % 3 === 1) shrub(p.x + 0.36, p.z - 0.23, 0.456 + random() * 0.565, 7)
  }
  for (const [u, w, h, k] of [
    [1.22, 7.14, 12.24, 3],
    [13.87, 5.85, 13.2, 2], // bare in the photo of January 2017, not a spruce
    [21, 4.89, 14.94, 1],
    [30.54, 6.02, 12.42, 0],
    [37, 4.98, 15, 2],
    [42.7, 3.6, 12, 2],
  ]) {
    const p = garden.local(u, 0, w)
    painted(p.x, p.z, h, k)
  }
  for (const [u, w] of [
    [0.76, 3.84],
    [7.47, 4.32],
    [12.3, 4.47],
    [15, 4.33],
    [35, 5.1],
  ]) {
    const p = garden.local(u, 0, w)
    clump(p.x, p.z, 1.43, 1.223)
  }
  const lamp = garden.local(9.58, 7.53, 6.02)
  const stem = frame(lamp.x, H(lamp.x, lamp.z), lamp.z, -0.491)
  rod(stem.local(0, 0, 0), stem.local(0, 5.39, 0), 0.088, 0x878580)
  rod(stem.local(0, 5.36, 0), stem.local(0.12, 8.373, 0), 0.041, 0x564d46)
  stem.lamp([0.12, 8.36, 0], [1.465, 9.41, 0], 0.82)
  grass(-225, -344, 14, 14, 990)
  // No. 17 and the lane serving the red diamond brickwork.
  pad(
    asphalt,
    [
      [-349.7, -407.3],
      [-342.5, -423],
      [-343.9, -429.9],
      [-354.9, -412.8],
      [-353.2, -409.1],
    ],
    0.082,
    0x96918c,
  )
  for (let i = 0; i <= 21; i++) {
    const u = i * 0.349
    shrub(-346.19 + u * 0.56, -433.74 - u * 0.83, 0.744 + random() * 0.18, 5)
  }
  grass(-358.8, -420.07, 12, 9, 1021)
  for (const [x, z, h] of [
    [-341, -415, 15],
    [-336, -417, 11],
    [-372, -424, 16],
    [-376, -417, 14],
  ])
    plants.trees.push([x, z, h, 1])
  clump(-341.3, -418, 2.2, 2.66)
  clump(-369, -427, 2.34, 3.64)
  grass(-237, -362, 15, 19, 1474)
  // Timber garden boundaries across the highway. Setbacks and colours
  // are estimates. Keep the drives and both side-road junctions free.
  function fence([x, z], [a, b], colour) {
    const length = Math.hypot(a - x, b - z),
      angle = Math.atan2(b - z, a - x)
    const segments = Math.ceil(length / 2.18),
      span = length / segments
    const { box } = frame(x, 0, z, angle)
    for (let i = 0; i < segments; i++) {
      const s = (i + 0.5) / segments
      const px = x + (a - x) * s,
        pz = z + (b - z) * s
      if (roadLookup.blocked(px, pz, null, 1.03)) continue
      const y = H(px, pz),
        u = s * length
      box(u, y + 0.639, 0, span, 1.182, 0.089, colour)
      box(u, y + 1.24, 0, span + 0.027, 0.057, 0.144, 0x797268)
      box(u - span / 2, y + 0.582, 0, 0.127, 1.568, 0.165, 0x686359)
      for (let j = 0; j < 8; j++) box(u - span / 2 + (span * j) / 8, y + 0.636, 0, 0.036, 1.17, 0.113, colour)
    }
  }
  for (const [a, b, c] of [
    // The crossroads below this bend uses the shared, walkable garden plan.
    [[-225, -384], [-236, -400], 0x69453e],
    [[-237, -401], [-240, -413], 0x73888b],
  ])
    fence(a, b, c)
  for (const [i, [x, z]] of [
    [-208.33, -347.73],
    [-210, -358],
    [-220, -374],
    [-225, -389],
  ].entries()) {
    if (roadLookup.blocked(x, z, null, 1.15)) continue
    const h = 10.43 + 5 * random()
    // Only currant bushes stand behind the sheds at the crossroads.
    if (i > 1) plants.trees.push([x, z, h, i % 4])
    clump(x, z, 1.766, 1.52)
  }
  for (const stall of counters) {
    shade(...stall.point(0, -.45), stall.w, .96, 1.97, stall.a)
    shade(stall.x, stall.z, stall.w * .83, 1.12, .87, stall.a)
  }
  parkedCars({ scene, season, H, frame, rod, shade, assets, surface })
  // Keep planting in the other districts stable as the western plots change.
  seed = 3738551696
  for (const [u, w] of hallBirches) {
    const [x, z] = clubPoint(u, w)
    shade(x, z, 1.1, 0.46)
    shade(x, z, 4.32, 0.156)
  }
  for (const [x, z, r, d, angle] of [
    [955.84, -23.21, 4.05, 1.87, 0.359],
    [988.46, -59.01, 2.17, 1.54, 1.14],
    [984.67, -52.82, 2.12, 1.48, 0.362],
    [992.56, -59.1, 1.94, 1.52, 0.362],
    [981.72, -48.47, 1.83, 0.941, -1.205],
  ])
    shade(x, z, r, 0.436, d, angle)
  eastGardens({ asphalt, plants, shade, grass, shrub, clump, random, H, frame, rod, roadLookup, pad, gravel })
  courtGardens({ plants, shade, grass, shrub, clump, random, H, frame, rod, roadLookup, pad, gravel })
  upperGardens({
    H,
    frame,
    rod,
    cable,
    strip,
    footway,
    turnoff,
    gravel,
    plants,
    data,
    shade,
    grass,
    shrub,
    clump,
    random,
    scene,
    assets,
    Batch,
    roadLookup,
  })
  creekBanks({ H, frame, rod, cable, plants, shade, random, roadLookup, grass, data, solid })
  centralYards({
    garageBatches,
    scene,
    H,
    frame,
    rod,
    season,
    Batch,
    assets,
    strip,
    gravel,
    plants,
    roadLookup,
    shade,
    grass,
    shrub,
    clump,
    random,
    rocks,
  })
  roadsideUtility(powerPoles, 2.5, { H, frame, rod, cable, shade })
  hockey({ H, frame, rod, cable, scene, Batch, surface, season, assets, strip, footway, shade, random })
  terraceCourt({ frame, rod, cable, shade, H, gravel, asphalt, footway, pad, clump, plants, random })
  schoolLane({
    garageBatches,
    H,
    frame,
    rod,
    cable,
    clump,
    pad,
    asphalt,
    gravel,
    plants,
    grass,
    shade,
    random,
    roadLookup,
  })
  hillCourt({
    frame,
    rod,
    solid,
    H,
    tops,
    shade,
    plants,
    grass,
    clump,
    shrub,
    pad,
    gravel,
    asphalt,
    strip,
    random,
    roadLookup,
  })
  kniStreet({
    H,
    frame,
    scene,
    rod,
    cable,
    shade,
    strip,
    asphalt,
    gravel,
    footway,
    pad,
    solid,
    tops,
    Batch,
    surface,
    plants,
    clump,
    grass,
    random,
    roadLookup,
  })
  for (const [x, z, h] of plants.trees.slice(start)) {
    shade(x, z, h * 0.085, 0.357)
    shade(x, z, h * 0.39, 0.207)
  }
  const shadeMesh = contact.finish(scene)
  shadeMesh.material.dispose()
  shadeMesh.userData.commutes = true // Overlapping tints of one dark colour.
  shadeMesh.matrixAutoUpdate = false
  shadeMesh.material = contactShade()
  shadeMesh.renderOrder = -1
}

// A four-metre patch covers only a few pixels across a distant street,
// and far less from front to back. Fade by world position so a patch
// split between batches still has the same tint on both sides.
const shadeReach = (height, zoom) => zoom > 2 ? Infinity : Math.max(450, 1.1 * height * zoom)
export function contactShade() {
  const falloff = { value: 0 }
  const material = new T.ShaderMaterial({
    // The tint varies, but the contact patches stay on the paving. Their
    // world-space bounds can use the same visibility checks as the roads.
    userData: { still: true, softwareReach: shadeReach },
    uniforms: { shadeFalloff: falloff },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec3 spot;
      attribute vec3 color;
      uniform float shadeFalloff;
      void main(){
        spot=vec3(uv*2.-1.,color.r);
        if (shadeFalloff > 0.) spot.z *= 1. - smoothstep(.7, 1., length(position.xz - cameraPosition.xz) * shadeFalloff);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 spot;
      void main(){
        float weight=max(0.,1.-length(spot.xy));
        gl_FragColor=vec4(.046,.046,.068,weight*weight*spot.z);
      }
    `,
  })
  material.onBeforeRender = (renderer, scene, camera) => {
    falloff.value = renderer.software && camera.near < .2 && !renderer.getRenderTarget()
      ? 1 / shadeReach(renderer.domElement.height, camera.projectionMatrix.elements[5]) : 0
  }
  return material
}

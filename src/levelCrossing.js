import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { crossingPortal } from './crossingYard.js'
import { paving } from './paving.js'
import { datum, railPoint } from './stationPlan.js'

// Four shared road/rail nodes. Positive u runs towards the village, w south
// along the tracks. The slight taper follows the road up onto the panels.
export const crossing = { x: 594.25, z: 823.25, angle: Math.atan2(-7.3, 13.7) }
const c = Math.cos(crossing.angle),
  s = Math.sin(crossing.angle)
export function trackPosition(x, z) {
  const dx = x - crossing.x,
    dz = z - crossing.z
  return [c * dx + s * dz, c * dz - s * dx]
}
// The four tracks fan out at different angles on the station side. Carry
// each pair of rail heads through the road on its own two surveyed tangents.
function mainAxes(data) {
  const street = new Set()
  for (const [line, , , name] of data.roads) if (name === 'улица Новостроек')
    for (const p of line) street.add(p.join(','))
  const nodes = new Map()
  for (const [line, platform] of data.rails) {
    if (platform) continue
    for (const [i, p] of line.entries()) {
      if (Math.abs(p[0] - crossing.x) > 10 || Math.abs(p[1] - crossing.z) > 6) continue
      const key = p.join(',')
      if (!street.has(key)) continue
      const [u, w] = trackPosition(...p)
      if (Math.abs(u) >= 10 || Math.abs(w) >= .25) continue
      if (!nodes.has(key)) nodes.set(key, { point: [u, w], slopes: [0, 0] })
      for (const next of [line[i - 1], line[i + 1]]) {
        if (!next) continue
        const [x, z] = trackPosition(...next)
        if (Math.abs(z - w) > .01) nodes.get(key).slopes[z > w ? 1 : 0] = (x - u) / (z - w)
      }
    }
  }
  return [...nodes.values()].sort((a, b) => a.point[0] - b.point[0])
}
export function crossingTracks(data) {
  return mainAxes(data).map(axis => axis.point)
}
// The western spur is askew to the road. Interpolate separately on the
// two mapped rail segments so the deck retains the change of tangent.
export const spur = trackPosition(555.7, 843.8)
const spurSlopes = [
  [539.6, 836.4],
  [594.6, 867.6],
].map((p) => {
  const [u, w] = trackPosition(...p)
  return (u - spur[0]) / (w - spur[1])
})
const mainDeck = { centre: 0, edge: 4.25, end: 15, flat: 11 }
const spurDeck = { centre: spur[0], edge: 4.22, end: 9, flat: 6 }
const rise = (d, deck) => Math.min(1, (deck.end - d) / (deck.end - deck.flat))

export function crossingFloor(x, z, h) {
  if (Math.abs(x - 578) > 38 || Math.abs(z - 833) > 29) return h
  const [u, w] = trackPosition(x, z)
  const deck = u < -25 ? spurDeck : mainDeck
  const d = Math.abs(u - deck.centre)
  if (Math.abs(w) > deck.edge || d > deck.end) return h
  return h + .091 + .192 * rise(d, deck)
}
export function onRailApproach(x, z) {
  if (Math.abs(x - 594) > 100 || Math.abs(z - 823) > 120) return false
  const [u, w] = trackPosition(x, z)
  return (Math.abs(u) < 24 && Math.abs(w) < 92) || (Math.abs(u) < 56 && w < 13 && w > -27)
}

// South end of the four crossing wires, in platform coordinates.
export const firstPortal = { u: -252.22, tracks: [3.66, 9.55, 14.57, 21.26] }

export const gate = { u: 19.5, verge: 4.53, spindle: .287, height: 1.48 }
const raised = Math.atan2(.054, .465), stripe = Math.hypot(.054, .465), length = stripe * 11

// The short, heavy end swings away from the road as the striped arm
// comes down over the incoming lane. Both booms share one casting.
function movingGates(scene, posts) {
  const parts = []
  function paint(geometry, colour) {
    const tint = new T.Color(colour), n = geometry.attributes.position.count
    const rgb = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) tint.toArray(rgb, 3 * i)
    parts.push(geometry.setAttribute('color', new T.BufferAttribute(rgb, 3)))
  }
  paint(new T.CylinderGeometry(.058, .058, .685, 8).translate(0, -.3425, 0), 0x555659)
  paint(new T.BoxGeometry(.107, .31, .331).translate(0, -.635, 0), 0x464747)
  for (let i = 0; i < 11; i++)
    paint(new T.CylinderGeometry(.071, .071, stripe, 8).translate(0, (i + .5) * stripe, 0), i % 2 ? 0x9e2823 : 0xeeeade)
  const arm = mergeGeometries(parts), enamel = new T.MeshLambertMaterial({ vertexColors: true })
  enamel.userData.streetObjects = true
  const lens = new T.CircleGeometry(.169, 16)
  lens.attributes.position.setZ(0, .023)
  lens.rotateY(Math.PI / 2)
  const lamps = [0, 1].map(() => new T.MeshLambertMaterial({ color: 0x480807, emissive: 0xff210d, emissiveIntensity: 0 }))
  // Self-lit lenses keep their red even under the blue night sky.
  for (const lamp of lamps) lamp.userData.cabin = true
  const arms = posts.map(({ side, origin }) => {
    const root = new T.Group()
    root.position.copy(origin)
    root.rotation.y = -crossing.angle + (side < 0 ? Math.PI : 0)
    const boom = new T.Mesh(arm, enamel)
    boom.position.set(gate.spindle, gate.height, 0)
    boom.rotation.x = raised
    boom.castShadow = boom.receiveShadow = true
    root.add(boom)
    for (const [i, glass] of lamps.entries()) {
      const light = new T.Mesh(lens, glass)
      light.position.set(1.107, 2.46, i ? .34 : -.34)
      root.add(light)
    }
    scene.add(root)
    return boom
  })
  return (angle, phase) => {
    for (const boom of arms) boom.rotation.x = angle
    for (const [i, light] of lamps.entries()) light.emissiveIntensity = phase === i || phase === 2 ? 1 : 0
  }
}

function crossingSignals(draw, reduced) {
  let closed = 0, lit = -1, reach = 0
  let approach, cleared
  // The approach and release detectors are fixed to the track. The
  // motors run on their own clock, even if the diesel brakes to a stop.
  // Signed distances are expressed in seconds at normal yard speed.
  function update(seconds, untilFront, sinceRear) {
    if (untilFront > 15) approach = cleared = undefined
    else {
      approach ??= seconds + untilFront - 15
      // Wait for the tail to clear the far side of the 8.5 m deck.
      if (sinceRear >= .5) cleared ??= seconds - (sinceRear - .5)
    }
    const down = approach == null ? 0 : (seconds - approach - 4) / 6
    const up = cleared == null ? 0 : (seconds - cleared - 2.5) / 6
    const warning = approach != null && up < 1
    const phase = !warning ? -1 : reduced ? 2 : Math.floor(seconds * 2) % 2
    const t = Math.max(0, Math.min(1, down, 1 - up))
    if (closed === t && lit === phase) return false
    closed = t
    lit = phase
    const angle = raised + (Math.PI / 2 - raised) * t * t * (3 - 2 * t)
    // Only the length below head height can stop somebody walking underneath.
    reach = t ? Math.min(length * Math.sin(angle), .5 * Math.tan(angle)) : 0
    draw?.(angle, phase)
    return true
  }
  function blocked(x, z, clearance = 0) {
    if (!reach || Math.abs(x - crossing.x) > 24 + clearance || Math.abs(z - crossing.z) > 16 + clearance) return false
    const [u, w] = trackPosition(x, z), d = Math.sign(u) * w + gate.verge
    return Math.hypot(Math.abs(u) - gate.u - gate.spindle, Math.max(0, -d, d - reach)) < clearance + .071
  }
  return { update, blocked, get warning() { return lit >= 0 } }
}

export function levelCrossing({
  scene,
  reduced,
  data,
  frame,
  H,
  rod,
  cable,
  solid,
  tops,
  apron,
  asphalt,
  roads,
  gravel,
  plants,
}) {
  const { local } = frame(crossing.x, 0, crossing.z, crossing.angle)
  function ground(u, w) {
    const p = local(u, 0, w)
    return H(p.x, p.z)
  }
  // Low things that stop a person. The masts and signs do so already.
  const stand = (p, high, r) => plants.posts.push(p.x, p.y + high, p.z, r)
  function patch(batch, l, r, a, b, y, tint, fn = H) {
    const coords = [
      [l, a],
      [l, b],
      [r, b],
      [r, a],
    ].map(([u, w]) => {
      const p = local(u, 0, w)
      return [p.x, p.z, (w + 4.25) / 8.5, u / 7]
    })
    paving(batch, coords, y, new T.Color(tint), fn)
  }
  // The draper cuts at every terrain triangle. The only additional cuts
  // the ramps need are where the asphalt meets the level panel bedding.
  for (const deck of [mainDeck, spurDeck]) {
    const { centre, edge, end, flat } = deck
    const tone = deck === mainDeck ? 0x78736e : 0x76736e
    const ramp = (x, z) => H(x, z) + .091 + .18 * rise(Math.abs(trackPosition(x, z)[0] - centre), deck)
    patch(asphalt, centre - end, centre - flat, -edge, edge, 0, tone, ramp)
    patch(asphalt, centre - flat, centre + flat, -edge, edge, .271, tone)
    patch(asphalt, centre + flat, centre + end, -edge, edge, 0, tone, ramp)
  }

  // Each outer strip and the centre panel stop short of the flangeway.
  // Measure the gauge perpendicular to the rail even on the skew crossing.
  function panels([u, w], slopes, edge, outer) {
    const scales = slopes.map(k => Math.hypot(1, k))
    const middle = (scales[0] + scales[1]) / 2
    const centre = v => u + (v - w) * slopes[v > w ? 1 : 0]
    const point = (off, v) => {
      // Share one section at the kink, easing into the perpendicular offset.
      const scale = scales[v > w ? 1 : 0]
      const fraction = (v - w) / ((v > w ? edge : -edge) - w)
      const x = centre(v) + off * (middle + (scale - middle) * fraction)
      const p = local(x, 0, v)
      return [p.x, p.z, x / 3, v / 3]
    }
    const band = (batch, l, r, a, b, lift, tint) =>
      paving(batch, [point(l, a), point(l, b), point(r, b), point(r, a)], lift, new T.Color(tint), H)
    for (const [a, b] of [[-edge, w], [w, edge]]) {
      const half = (a + b) / 2
      for (const [l, r] of [[-outer, -.872], [-.642, .642], [.872, outer]]) {
        for (const [from, to] of [[a, half], [half, b]]) {
          const tint = from === -edge || to === edge ? 0xb9b4a7 : 0x8a8984
          band(apron, l, r, from + .018, to - .018, .282, tint)
        }
      }
      for (const v of [-.76, .76]) {
        band(roads, v - .118, v + .118, a, b, .29, 0x373634)
        band(roads, v - .038, v + .038, a, b, .306, 0xbdb8aa)
      }
    }
    return centre
  }
  panels(spur, spurSlopes, spurDeck.edge, 1.34)
  const axes = mainAxes(data)
  const nodes = axes.map(axis => axis.point)
  // Dirt and ballast continue across the narrow gaps in the four-track bed.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const w = side * (4.25 + j * 6)
      const bias = Math.abs(w) * 0.045
      patch(
        gravel,
        -10.7 + bias,
        10.8 + bias,
        Math.min(w, w + 6 * side),
        Math.max(w, w + 6 * side),
        0.062,
        0x73695f,
      )
    }
  }
  for (const { point, slopes } of axes) {
    const centre = panels(point, slopes, mainDeck.edge, 1.51)
    for (const side of [-1, 1]) {
      const w = side * 4.82
      for (let j = 0; j < 8; j++) {
        const u = centre(w) + (j - 3.5) * .181
        const p = local(u, ground(u, w) + 0.238, w)
        frame(p.x, p.y, p.z, crossing.angle).box(0, 0, 0, 0.181, 0.157, 0.13, j % 2 ? 0x403b38 : 0xe1ded4)
      }
    }
  }
  // Counterweighted booms on the driver's side of each approach.
  const posts = [], white = 0xeeeade, dark = 0x37393a
  for (const side of [-1, 1]) {
    const u = side * gate.u,
      w = -side * gate.verge
    const origin = local(u, ground(u, w), w)
    const { box, local: at } = frame(...origin, crossing.angle)
    posts.push({ side, origin })
    box(0, 0.61, 0, 0.46, 1.46, 0.53, 0x7d8586)
    stand(origin, 1.62, 0.3)
    box(0, 1.44, 0, 0.34, 0.35, 0.39, 0x525456)
    box(0, .126, 0, .587, .214, .598, 0x8d887f)
    rod(at(-.339, gate.height, 0), at(.339, gate.height, 0), .104, dark)
    rod(at(side * 0.95, -0.2, 0), at(side * 0.95, 2.86, 0), 0.072, 0x727473)
    rod(at(.95 * side, 2.46, -.34), at(.95 * side, 2.46, .34), .063, 0x545150)
    for (const d of [-0.34, 0.34]) {
      rod(at(0.89 * side, 2.46, d), at(side * 1.06, 2.46, d), 0.307, dark)
      rod(at(1.06 * side, 2.46, d), at(side * 1.1, 2.46, d), 0.209, 0x512122)
      rod(at(1.05 * side, 2.743, d), at(side * 1.3, 2.743, d), .105, 0x272828)
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const pos = side * (10.4 + i * 1.89)
        // The highway turns north at the junction west of the tracks.
        if (side < 0 && sign < 0 && i > 3) continue
        const w = 4.31 * sign
        const p = local(pos, ground(pos, w), w)
        const post = frame(...p, crossing.angle)
        stand(p, 0.84, 0.06)
        post.box(0, 0.382, 0, 0.119, 0.917, 0.119, white)
        post.box(0, 0.635, 0, 0.122, 0.144, 0.123, 0x382d28)
      }
    }
  }
  // First portal north of the road. The station-side frames start beyond
  // the crossing hut. The four wires pass over the road uninterrupted.
  const north = crossingPortal({ frame, rod, H }, nodes)
  for (const [i, [u]] of nodes.entries()) {
    const [x, z] = railPoint(firstPortal.u, firstPortal.tracks.at(-1 - i))
    const south = new T.Vector3(x, datum + 6.796, z)
    for (const upper of [false, true]) {
      const start = north(u, 6.86, 0), end = local(u, ground(0, 0) + 6.86, 0)
      let prev
      for (let j = -10; j <= 10; j++) {
        const contact = end.clone().lerp(j < 0 ? start : south, Math.abs(j) / 10)
        const p = contact.clone()
        if (upper) p.y += 1.08 + (j < 0 ? .605 : .044) * (j / 10) ** 2
        if (prev) cable(prev, p, 0x302b25)
        prev = p
        if (upper && j % 2 === 0) cable(p, contact, 0x3b3833)
      }
    }
  }

  // Raised corrugated cabin on the mapped footprint. Timber gallery and
  // mesh guard, steps, lower equipment boxes and the two mast footings.
  const hut = data.buildings.find(([id]) => id === 171778300)
  if (hut) {
    const [a, b, d, f] = hut[1]
    const angle = Math.atan2(f[1] - d[1], f[0] - d[0])
    const cx = (a[0] + d[0]) / 2,
      cz = (a[1] + d[1]) / 2
    const { box, local: q } = frame(cx, H(cx, cz), cz, angle)
    const iron = 0x837f76,
      grey = 0xcccac1,
      blue = 0x727b83
    box(0, 0.23, 0, 3.32, 1.09, 4.27, 0x86857f)
    box(0, 0.84, 0, 4.65, 0.26, 5.97, dark)
    box(0, 2.3325, -1, 4.45, 2.725, 3.97, grey)
    box(0, 1.38, 1.99, 4.55, 0.96, 2.04, grey)
    for (let j = 0; j < 9; j++) box(0, 1 + j * 0.1, 1.99, 4.59, 0.023, 2.07, j < 2 ? 0xa75455 : 0x9ca4a9)
    box(-0.66, 2.43, 1.04, 2.19, 1.72, 0.14, 0x394143)
    box(0.8, 2.17, 1.05, 0.82, 2.31, 0.14, 0x54575a)
    for (const dir of [-1, 1]) {
      const x = 2.3 * dir
      box(x, 2.25, -0.88, 0.081, 2.45, 4.08, grey)
      for (const z of [-1.8, -0.1]) box(x * 1.02, 2.45, z, 0.09, 1.42, 1.31, 0x475154)
      for (let j = 0; j < 6; j++) box(x, 1 + j * 0.117, -0.98, 0.105, 0.026, 3.98, j ? 0x999c9e : 0xb15f63)
      for (const z of [-2.94, 0.91, 2.96]) box(x, 1.85, z, 0.087, 3.83, 0.087, iron)
      for (let j = 0; j < 8; j++) {
        const y = 1.82 + j * 0.21
        rod(q(x, 1.82, 1.02 + j * 0.23), q(x, 3.49 - y + 1.82, 2.96), 0.011, iron)
        rod(q(x, 1.82, 2.96 - j * 0.23), q(x, 3.49 - y + 1.82, 1.02), 0.011, iron)
      }
    }
    box(0, 3.81, 0, 4.79, 0.88, 6.06, 0xb0b5b3)
    for (let j = -2; j <= 2; j++) box(j * 1.08, 2.65, 3.05, 0.056, 1.61, 0.076, iron)
    for (let j = 0; j < 15; j++) {
      const x = -2.19 + j * 0.3
      for (const dir of [-1, 1]) {
        const end = T.MathUtils.clamp(x + dir * 0.98, -2.24, 2.24)
        rod(q(x, 1.87, 3.06), q(end, 1.87 + Math.abs(end - x) * 1.54, 3.06), 0.008, iron)
      }
    }
    for (const t of [-1, 1]) {
      const x = t * 2.69
      tops.face([q(x, 4.25, -3.4), q(x, 4.25, 3.4), q(0, 4.92, 3.4), q(0, 4.92, -3.4)], 0x59636b)
      solid.face(
        [q(-2.38, 4.22, t * 3.01), q(2.38, 4.22, t * 3.01), q(0, 4.94, t * 3.01)],
        0xb7babc,
        null,
        [0, 1, 2],
      )
      rod(q(t * 0.68, 0.37, 4.92), q(t * 0.68, 1.61, 3.02), 0.029, iron)
    }
    box(0.22, 1.97, 3.064, 0.94, 2.08, 0.05, 0x766e63)
    for (let j = 0; j < 5; j++)
      box(0.22, 0.34 - j * 0.1, 3.18 + j * 0.339, 1.46, 1.04 - j * 0.14, 0.35, 0xaca9a1)
    for (const x of [-0.66, 0.64]) box(x, 0.56, 4, 0.051, 1.24, 0.051, iron)
    for (const z of [-5.82, -7.05, -8.28]) {
      box(-0.61, 1.01, z, 1.03, 2.23, 0.95, 0x9eaaae)
      stand(q(-0.61, 0, z), 2.18, 0.65)
      box(-0.61, 0.71, z, 1.06, 0.095, 0.978, 0x9a4a4a)
      box(-0.61, 2.14, z, 1.15, 0.087, 1.08, 0x76838b)
    }
  }
  for (const u of [-10.21, 11.25]) {
    const w = 6.78
    const { box, local: q, lamp } = frame(...local(u, ground(u, w), w), crossing.angle)
    box(0, 0.31, 0, 1.07, 1.26, 0.95, 0xada797)
    stand(q(0, 0, 0), 0.94, 0.6)
    rod(q(0, 0.75, 0), q(0, 10.45, 0), 0.178, 0x89847b)
    box(0, 1.17, 0, 0.36, 0.088, 0.36, 0xb05349)
    for (const dir of [-1, 1]) lamp([0, 4.57, 0], [0, 5.06, dir * 0.65], 0.56)
  }
  cable(local(-10.21, 18.19, 6.78), local(11.25, 18.19, 6.78))
  for (const side of [-1, 1]) {
    const u = spur[0] + side * 8.82,
      w = -4.68 * side
    const { local: pt, box } = frame(...local(u, ground(u, w), w), crossing.angle)
    box(0, 1.43, 0, 0.11, 3.22, 0.11, 0xd7d6ce)
    for (const dir of [-1, 1]) {
      rod(pt(0, 2.86, 0.66 * dir), pt(0, 3.64, -0.66 * dir), 0.095, 0xe2e0d6)
      rod(pt(side * 0.105, 2.95, 0.55 * dir), pt(side * 0.105, 3.55, -0.55 * dir), 0.038, 0xb34133)
      rod(pt(-0.14, 2.43, dir * 0.28), pt(0.14, 2.43, dir * 0.28), 0.24, 0x37332f)
    }
    // The first black band is on the crossbuck mast itself.
    for (let j = 0; j < 6; j++) {
      const p = local(u + side * (j * 2), ground(u + side * (j * 2), w), w)
      const post = frame(...p, crossing.angle)
      stand(p, 0.84, 0.06)
      if (j) post.box(0, 0.36, 0, 0.125, 0.96, 0.125, white)
      post.box(0, 0.62, 0, 0.133, 0.15, 0.133, dark)
    }
  }
  for (const side of [-1, 1])
    for (let k = 0; k < 104; k++) {
      const u = side * (14.6 + 8.95 * Math.abs(Math.sin(k * 43.71)))
      const w = -84 + k * 1.46
      const p = local(u, 0, w)
      if (Math.abs(w) < 6 || (u < 0 && w < 24)) continue
      plants.shrubs.push(p.x, ground(u, w) - 0.14, p.z, 1.15 + Math.sin(k) ** 2 * 2.89, 5, 0.32, 0.51, 0.36)
    }
  return crossingSignals(scene && movingGates(scene, posts), reduced)
}

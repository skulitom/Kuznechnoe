import { novBuildings, novSheds, byYard } from './novYards.js'
import { onBackyard } from './backyardPlan.js'
import { pondHuts, pondFences, pondTrails, pondBeds } from './forestPondPlan.js'
import { gardens, gardenEdges, panelHeight, inGarden, site, pathBounds, plotPaths } from './allotmentPlan.js'
import { paving } from './paving.js'
import { Color } from 'three'
import { hut, pondGardens } from './pondGardens.js'
import { centreGardens } from './centreGardens.js'
import { cornerHuts } from './crossroads.js'
import { shedDoor } from './yardDoors.js'
import { drawYardGate } from './yardGateView.js'

const { cos, sin, PI, ceil, max, min } = Math
const paints = [0x967963, 0x83504a, 0x709182, 0x8f8c7e, 0x68605a, 0x436561, 0x786556, 0x735645]
const roofs = [0x707271, 0x655c57, 0x8a9494, 0x8c624e, 0x9c9e99, 0x514f4a]
function boards(surface, random, grain) {
  return surface(640, 640, (c, w, h) => {
    c.fillStyle = '#5d564c'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 16; i++) {
      const x = i * 40,
        b = 191 + random() * 59
      c.fillStyle = 'rgb(' + b + ',' + b + ',' + (b - 5) + ')'
      c.fillRect(x + 1, 0, 38, h)
      c.fillStyle = '#fff7e681'
      c.fillRect(x + 2, 0, 1.5, h)
      for (let k = 0; k < 91; k++) {
        c.fillStyle = k % 2 ? '#3a241712' : '#fffde522'
        c.fillRect(x + 2 + random() * 36, random() * 790 - 150, 0.6 + random() * 1.7, random() * 245)
      }
      // Weathered sapwood, knots and checks in the exposed ends.
      const knot = x + 11 + random() * 18,
        y = 80 + random() * 465
      for (let radius = 7; radius > 0; radius -= 1.3) {
        c.beginPath()
        c.ellipse(knot, y, radius, radius * 1.73, 0, 0, 2 * PI)
        c.strokeStyle = '#37261b50'
        c.stroke()
      }
      for (let k = 0; k < 6; k++) {
        const pos = x + 5 + random() * 29,
          start = k % 3 ? h : 0
        c.fillStyle = k % 2 ? '#2718109c' : '#b2937482'
        c.beginPath()
        c.moveTo(pos, start)
        c.lineTo(pos + 1.1 + random() * 2, start)
        c.lineTo(pos + random() * 5 - 2, start + (40 + random() * 127) * (start ? -1 : 1))
        c.fill()
      }
      for (let k = 0; k < 3; k++) {
        c.fillStyle = '#281f1994'
        c.beginPath()
        c.ellipse(x + 20, 74 + k * 244, 2.4, 2.8, 0, 0, 2 * PI)
        c.fill()
      }
    }
    const age = c.createLinearGradient(0, h - 100, 0, h)
    age.addColorStop(0, '#342d2400')
    age.addColorStop(0.85, '#382c20a9')
    age.addColorStop(1, '#30281d61')
    c.fillStyle = age
    c.fillRect(0, h - 100, w, 100)
    c.globalCompositeOperation = 'multiply'
    c.globalAlpha = 0.26
    c.drawImage(grain, 0, 0, w, h)
  })
}

export function allotments({
  asphalt,
  garageBatches,
  fences,
  strip,
  turnoff,
  footway,
  apron,
  frame,
  rod,
  solid,
  tops,
  H,
  plants,
  gravel,
  scene,
  assets,
  Batch,
  surface,
  roadLookup,
  season,
}) {
  let seed = 120121012
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  // Adding plots at the pond must not redraw the older yards and tree lines.
  function* withPond(existing, additions) {
    yield* existing
    const saved = seed
    yield* additions
    seed = saved
  }
  const { boards: wood, stone, cover } = garageBatches
  const mesh = new Batch(),
    glass = new Batch()
  const patch = (q, dy, color) =>
    paving(
      gravel,
      q.map(([x, z]) => [x, z, x / 4.6, z / 4.6]),
      dy,
      new Color(color),
      H,
    )
  for (const [i, row] of plotPaths.entries())
    strip(footway, row, i === 0 ? 2.29 : 1.52, 0.044, 0xaf9e85, 3.21)
  for (const g of withPond([...gardens, ...novSheds], pondHuts)) {
    const { x, z, w, d, a, point, i } = g
    const l = w / 2,
      r = d / 2
    const ground = g.ring.map((p) => H(...p))
    const roof = roofs[(i * 7 + 3) % roofs.length],
      colour = paints[(3 * i) % paints.length]
    const y = H(x, z),
      { local: p, box, on, laid } = frame(x, y, z, a)
    patch(
      [
        point(-l - 0.46, -r - 0.5),
        point(-l - 0.46, r + 0.5),
        point(l + 0.46, r + 0.5),
        point(l + 0.46, -r - 0.5),
      ],
      0.028,
      0x827056,
    )
    if (g.tunnel) {
      // Semi-circular polytunnels follow the longitudinal grade.
      const foot = (t, v) => H(...point(t, v)) - y
      const arch = (u, j) => {
        const angle = (PI * j) / 10,
          v = r * cos(angle)
        return p(u, foot(u, v) + 0.47 + 1.65 * sin(angle), v)
      }
      const steel = 0x94978e
      const count = ceil(w / 1.11)
      const end = (u, v) => p(u, foot(u, v) - 0.075, v)
      for (let j = 0; j <= count; j++) {
        const u = (w * j) / count - l
        for (let k = 0; k < 10; k++) {
          rod(arch(u, k), arch(u, k + 1), 0.019, steel)
          if (j < count) {
            const v = (w * (j + 1)) / count - l
            glass.face([arch(u, k), arch(v, k), arch(v, k + 1), arch(u, k + 1)], k % 3 ? 0xc2d4d0 : 0xc9d9db)
          } else
            for (const t of [-l, l])
              glass.face([arch(t, k), arch(t, k + 1), end(t, 0)], 0xbdccc5, null, [0, 1, 2])
        }
        for (const v of [-r, r]) rod(end(u, v), arch(u, v < 0 ? 10 : 0), 0.024, steel)
      }
      for (const k of [0, 3, 5, 7, 10]) rod(arch(-l, k), arch(l, k), 0.024, steel)
      for (const v of [-r, r]) {
        const k = v < 0 ? 10 : 0
        glass.face([end(-l, v), end(l, v), arch(l, k), arch(-l, k)], 0x9dac9d)
        for (const u of [-l, l]) glass.face([end(u, 0), end(u, v), arch(u, k)], 0xa9bcb1, null, [0, 1, 2])
      }
      for (const u of [-l, l]) {
        for (const v of [-0.398, 0.398]) box(u, foot(u, 0) + 0.924, v, 0.064, 1.883, 0.046, steel)
        box(u, foot(u, 0) + 1.848, 0, 0.064, 0.046, 0.85, steel)
        const outside = Math.sign(u)
        const sill = foot(u, 0)
        box(u, sill + 0.13, 0, 0.07, 0.14, d, 0x766957)
        box(u, sill + 1.46, 0, 0.065, 0.052, 0.815, steel)
        box(u + 0.065 * outside, sill + 0.92, 0.315, 0.092, 0.051, 0.137, 0x343630)
        for (const s of [-1, 1]) rod(end(u, s * r), p(u, sill + 1.37, s * 0.399), 0.019, steel)
      }
      for (const v of [-r * 0.57, r * 0.57]) {
        for (let j = 0; j < count; j++) {
          const b = ((j + 0.5) / count - 0.5) * w
          box(b, foot(b, v) + 0.147, v, w / count, 0.27, r * 0.697, 0x583e29)
          for (let k = 0; k < 4; k++) {
            const t = b + (w / count) * (k - 1.5) * 0.19
            const h = 0.43 + 0.24 * (1 + sin(k * 8.4 + j * 5.1))
            box(t, foot(t, v) + h * 0.5 + 0.2, v, (w / count) * 0.25, h, r * 0.47, 0x4b6428)
          }
        }
      }
      continue
    }
    const high = max(...ground) - y,
      low = min(...ground) - y
    const doorFrame = (u, v, sign = 1) => {
      const [X, Z] = point(u, v)
      return frame(X, y + base, Z, a + (sign === 1 ? 0 : PI))
    }
    const cottage = w * d > 30
    const base = high + 0.11,
      eaves = base + (cottage ? 2.556 : 2.07) + random() * 0.315,
      pitch = min(1.839, r * (0.45 + random() * 0.29))
    // Exposed foundation on the downhill side. Keep stock concrete
    // texture at a constant scale through the steeper plots.
    for (const sign of [-1, 1]) {
      for (const end of [true, false]) {
        const span = end ? r : l
        const surface = (u, t) => (end ? p(sign * (l - 0.04), t, u) : p(u, t, sign * (r - 0.04)))
        const bottom = low - 0.23
        const h = base - bottom,
          s = span * 0.82
        apron.face(
          [surface(-span, bottom), surface(-span, base), surface(span, base), surface(span, bottom)],
          0x948778,
          [0, 0, 0, h * 0.42, s, h * 0.42, s, 0],
        )
        if (h > 0.72) {
          for (let t = base - 0.32; t > bottom; t -= 0.322)
            rod(surface(-span, t), surface(span, t), 0.009, 0x594d42)
          for (let u = -span + 0.69; u < span; u += 1.34)
            rod(surface(u, base - 0.013), surface(u, bottom), 0.009, 0x5b5047)
        }
      }
    }
    if (g.lean) {
      // Retain timber stores between low, pale masonry lock-ups.
      const paint = [0xad4133, 0x188e90, 0x7c6a66, null, 0x147f82][i % 5]
      const masonry = w >= 3.28 && d >= 2.42 && i % 3 !== 0 && paint !== null
      const walls = masonry ? stone : wood
      const tile = masonry ? 4.68 : 2.38
      const tint = masonry ? (i % 2 ? 0xe2dfd5 : 0xe9e6d9) : colour
      const top = (v) => base + 2.14 + (v + r) * 0.118 + (i % 3) * 0.092
      const cap = (u, v) => p(u, top(v) + 0.045, v)
      for (const sign of [-1, 1]) {
        const v = sign * r,
          u = sign * l
        walls.face([p(u, base, -r), p(u, top(-r), -r), p(u, top(r), r), p(u, base, r)], tint, [
          0,
          0,
          0,
          0.89,
          d / tile,
          1.07,
          d / tile,
          0,
        ])
        walls.face([p(-l, base, v), p(-l, top(v), v), p(l, top(v), v), p(l, base, v)], tint, [
          0,
          0,
          0,
          1,
          w / tile,
          1,
          w / tile,
          0,
        ])
        box(0, top(v) - 0.047, v + sign * 0.167, w + 0.41, 0.129, 0.094, 0x645d54)
        box(0, base + 0.09, v, w + 0.067, 0.133, 0.089, masonry ? 0x92877a : 0x544939)
        if (!masonry)
          for (const b of [-l, l]) box(b, (base + top(v)) / 2, v, 0.102, top(v) - base, 0.102, 0x675646)
      }
      const L = l + 0.214,
        R = r + 0.246
      cover(cap(-L, R), cap(L, R), cap(-L, -R), roof)
      if (masonry) {
        const width = min(w - 0.65, 2.87)
        const height = top(r) - base - 0.19
        shedDoor(doorFrame(0, r), garageBatches, width, height, paint, i)
        box(0, base - 0.019, r + 0.105, width + 0.29, 0.096, 0.238, 0x8e857a)
        box(l - 0.22, base + 1.68, r + 0.047, 0.191, 0.244, 0.104, 0x847f71)
        box(l - 0.22, base + 1.712, r + 0.106, 0.092, 0.049, 0.018, 0x352d26)
        rod(p(l - 0.22, base + 1.77, r + 0.048), p(l - 0.22, top(r) - 0.037, r + 0.048), 0.013, 0x39332d)
        continue
      }
      if (i % 3 === 0) {
        // Short log stacks along the blind wall with pale sawn ends. They lie on the ground.
        const length = min(2.5, w - 0.36)
        for (let row = 0; row < 6; row++)
          for (let j = 0; j < 2; j++) {
            const t = (row + 0.51) * 0.132,
              v = -r - 0.12 - j * 0.168
            const end = length * 0.5 - 0.087 * row + 0.02 * sin(i + row * 17)
            rod(on(-end, t, v), on(end, t, v), 0.081, row % 2 ? 0x483124 : 0x604938)
            for (const s of [-1, 1])
              rod(on(s * end, t, v), on(s * (end + 0.009), t, v), 0.069, 0xb1885b)
          }
        laid(0, 0.845, -r - 0.193, length - 0.596, 0.055, 0.48, 0x53483e)
      } else if (i % 3 === 1) {
        const x = l - 0.33,
          v = r + 0.31
        const y0 = H(...point(x, v)) - y
        const barrel = (t) => p(x, y0 + t, v)
        rod(barrel(-0.05), barrel(0.82), 0.261, i % 2 ? 0x476464 : 0x724337)
        for (const h of [0.05, 0.29, 0.57, 0.82]) rod(barrel(h - 0.02), barrel(h + 0.02), 0.275, 0x4b443c)
        rod(barrel(0.816), barrel(0.847), 0.239, 0x2d3431)
      }
      const u = -l * 0.414
      shedDoor(doorFrame(u, r), garageBatches, 1.082, 1.95, paints[(i + 3) % paints.length], i, true)
      if (w > 3.35) {
        box(l * 0.51, base + 1.48, r, 0.882, 0.528, 0.08, 0x38322c)
        for (let j = 0; j < 4; j++)
          box(l * 0.51, base + 1.29 + j * 0.124, r + 0.072, 0.96, 0.089, 0.087, 0x887d6c)
      }
      continue
    }
    const doorSide = H(...point(0, r)) > H(...point(0, -r)) ? 1 : -1
    for (const sign of [-1, 1]) {
      const v = sign * r,
        u = sign * l
      const side = (b, t) => p(b, t, v)
      wood.face([side(-l, base), side(-l, eaves), side(l, eaves), side(l, base)], colour, [
        0,
        0,
        0,
        1,
        w / 2.473,
        1,
        w / 2.473,
        0,
      ])
      wood.face(
        [p(u, base, -r), p(u, eaves, -r), p(u, eaves + pitch, 0), p(u, eaves, r), p(u, base, r)],
        colour,
        [0, 0, 0, 1, r / 2.47, 1 + pitch * 0.412, d / 2.47, 1, d / 2.47, 0],
        [0, 1, 3, 0, 3, 4, 1, 2, 3],
      )
      const roofEdge = (q, t) =>
        p(q * (l + 0.244), eaves + pitch + 0.096 - t * (pitch + 0.146), sign * t * (r + 0.304))
      cover(roofEdge(-1, 0), roofEdge(1, 0), roofEdge(-1, 1), roof)
      box(0, eaves - 0.097, sign * (r + 0.26), w + 0.493, 0.145, 0.116, 0xa29b8c)
      for (let q of [-1, 1]) {
        rod(roofEdge(q, 0), roofEdge(q, 1), 0.069, 0x776e64)
        box(l * q, (base + eaves) / 2, v, 0.108, eaves - base, 0.113, 0xbfb6a4)
      }
      // Paired bargeboards, a high louvred vent or glazed loft
      // light and a weather strip over the exposed sill.
      const out = u + sign * 0.041
      const vent = eaves + pitch * 0.235
      const dark = 0x414341
      box(out, base + 0.06, 0, 0.079, 0.119, d, 0x756453)
      box(out, eaves - 0.042, 0, 0.072, 0.074, d, 0x897a65)
      box(out, vent, 0, 0.118, 0.439, 0.588, 0xada594)
      box(out + 0.041 * sign, vent, 0, 0.08, 0.345, 0.504, dark)
      if (cottage || i % 4 === 1) {
        box(out + 0.082 * sign, vent, 0, 0.028, 0.362, 0.03, 0xb9b9ab)
        box(out + 0.082 * sign, vent - 0.081, 0, 0.024, 0.025, 0.511, 0xb9b9ab)
      } else {
        for (let k = -2; k <= 2; k++)
          box(out + 0.082 * sign, vent + k * 0.064, 0, 0.047, 0.027, 0.518, 0x776e5d)
      }
      if (i % 3 !== 1) {
        const t = base + 1.18
        box(out, t, 0, 0.112, 1.049, 0.875, 0xc6bfaa)
        for (const s of [-1, 1])
          box(out + 0.057 * sign, t, 0.193 * s, 0.065, 0.896, 0.349, s < 0 ? 0x36413f : 0x4c5657)
        box(out + 0.109 * sign, t + 0.171, 0, 0.05, 0.037, 0.817, 0xb8b5a1)
        box(out + 0.084 * sign, t - 0.54, 0, 0.212, 0.061, 1.05, 0xaca28e)
      }
      if (sign === doorSide) {
        const b = -l * 0.468
        shedDoor(doorFrame(b, v, sign), garageBatches, 0.982, 1.95, paints[(3 * i + 2) % 8], i, true)
        const step = base + y - H(...point(b, v + sign * 0.262))
        if (step > 0.108) box(b, base - step * 0.65, v + sign * 0.259, 1.336, step * 0.861, 0.54, 0x7e786c)
      }
      if (sign === doorSide || cottage) {
        const a = l * 0.439,
          t = base + 1.286
        box(a, t, v, 0.991, 1.114, 0.158, 0xc0b5a1)
        for (const m of [-1, 1])
          box(a + m * 0.215, t, v + 0.098 * sign, 0.383, 0.931, 0.064, m < 0 ? 0x344145 : 0x465351)
        box(a, t + 0.219, v + 0.137 * sign, 0.91, 0.038, 0.037, 0xa69c8a)
        box(a, t - 0.579, v + 0.073 * sign, 1.137, 0.062, 0.246, 0xb3a898)
      }
    }
    box(0, eaves + pitch + 0.086, 0, w + 0.478, 0.082, 0.162, roof)
    if (cottage) {
      box(-l * 0.51, eaves + pitch + 0.182, r * 0.263, 0.366, 1.736, 0.396, 0x775649)
      box(-l * 0.51, eaves + pitch + 1.055, r * 0.263, 0.443, 0.111, 0.472, 0x4b4440)
    }
  }

  const runs = new Set(fences.map(f => f.gateFence ?? f))
  for (const { x, z, w, a, i, point, gatePanel } of withPond([...gardenEdges, ...runs], pondFences)) {
    const { local: p, box } = frame(x, 0, z, a),
      n = ceil(w / 2.327),
      h = panelHeight(i)
    const height = (u) => H(...point(u, 0))
    const q = (u, y, v = 0) => p(u, height(u) + y, v)
    const timber = i % 4 === 0 || i === 5 || i === 10
    const col = paints[(i + 3) % paints.length]
    for (let j = 0; j <= n; j++) {
      const u = (w * j) / n - w / 2,
        v = u + w / n
      const high = h + 0.08 + random() * 0.11
      box(u, height(u) + high * 0.5 - 0.063, 0, 0.094, high + 0.126, 0.093, timber ? 0x5c4d40 : 0x514c43)
      if (j === n) continue
      const gate = n > 3 && j === 1 && i < 11
      const pts = [q(u, 0.042), q(u, h), q(v, h), q(v, 0.042)]
      if (j === gatePanel) {
        // Welded hinge plates and the stationary catch on the other post.
        const base = height((u + v) / 2)
        for (const y of [.39, h - .17]) box(u + .05, base + y, 0, .1, .072, .068, 0x614c40)
        box(v - .05, base + .88, 0, .08, .1, .078, 0x463f34)
      } else if (timber || gate) {
        wood.face(pts, gate ? paints[(i + 7) % 8] : col, [
          0,
          0,
          0,
          0.68,
          (v - u) / 2.472,
          0.68,
          (v - u) / 2.472,
          0,
        ])
        for (const y of [0.27, h - 0.16]) rod(q(u, y, 0.058), q(v, y, 0.058), 0.041, 0x544536)
        if (gate) {
          box(v - 0.11, height(v) + h / 2, 0.048, 0.064, h - 0.07, 0.049, 0x584c3f)
          box(v - 0.175, height(v) + 0.788, -0.046, 0.213, 0.061, 0.084, 0x302d29)
        }
      } else {
        mesh.face(pts, 0x514d42, [0, 0, 0, h / 0.924, (v - u) / 1.03, h / 0.924, (v - u) / 1.03, 0])
        rod(q(u, h), q(v, h), 0.016, 0x585146)
      }
      const count = plants.shrubs.length
      for (let k = 0; k < 15; k++) {
        const [X, Z] = point(u + (v - u) * random(), (random() - 0.5) * 1.66)
        if (!roadLookup.blocked(X, Z, null, 0.35)) {
          plants.meadow.push(X, H(X, Z) - 0.025, Z, 0.148 + random() * 0.291)
          if (!gate && k % 9 === 0)
            plants.shrubs.push(
              X,
              H(X, Z) - 0.134,
              Z,
              0.47 + random() * 0.934,
              5 + (k % 3),
              0.56,
              random(),
              random(),
            )
        }
      }
      // Keep the passage clear without changing the planting seed farther down the lane.
      if (j === gatePanel) plants.shrubs.length = count
    }
  }
  const occupied = [...gardens, ...gardenEdges, ...pathBounds, ...novBuildings, ...runs, ...pondHuts, ...pondFences]
  // Short timber-edged rows. Omit any bed close to a roof or fence.
  for (const [x, z, a, count] of withPond([
    [803.2, -15.8, 0.342, 4],
    [813.1, -14.68, -0.953, 3],
    [836.7, -16.6, 0.673, 6],
    [792.23, 3.19, -0.631, 3],
    [773.02, 5.45, 0.43, 4],
    [784.01, -1.72, 0.303, 4],
    [764.4, -4.96, -1.083, 6],
    [750.56, -11.76, -1.079, 6],
    [736.12, -18.93, 0.476, 4],
    [716.74, -29.55, 0.367, 4],
    [704.54, -55.52, 0.55, 4],
    [697.12, -74.51, -0.947, 4],
    [716.24, -63.13, 0.64, 6],
    [731.82, -63.21, 1.59, 3],
    [690.11, -27.41, 0.721, 5],
    [811.4, 17.3, -0.699, 6],
    [824.79, -6.34, -0.849, 5],
    [826.44, 5.36, -0.974, 5],
    [809.06, 14.6, -0.67, 4],
    [818.15, 22.6, -0.62, 5],
    [822.31, 32.74, 0.891, 4],
    [833.74, 7.1, 0.779, 6],
    [838.4, 13.4, 0.785, 5],
    [848.63, 5.01, 0.775, 5],
    [800.1, 17.3, -0.64, 5],
    [795.53, 28.61, -0.676, 5],
    [787.5, 30.78, 0.834, 6],
    [739.15, -8.76, -1.092, 6],
    [747.91, 0.19, 0.406, 5],
    [746.2, 11.36, 1.41, 6],
    [728.47, -16.79, 0.454, 5],
    [727.52, -6.56, 0.244, 7],
    [725.77, 13.27, 1.12, 6],
    [709.02, 5.72, 1.441, 4],
    [715.62, -8.53, 1.454, 4],
    [700.31, -20.52, 0.61, 4],
    [691.8, -12.24, -0.89, 5],
    [683.21, -18.46, 0.65, 4],
    [679.72, -47.04, -0.941, 5],
    [669.93, -54.21, 0.664, 4],
    [677.61, -82.16, -1.046, 5],
    [699.96, -70.1, 0.64, 4],
    [717.04, -56.53, 0.146, 5],
    [730.4, -58.39, -0.272, 5],
    [744.5, -56.33, 1.443, 6],
    [719.35, -73.82, 0.24, 5],
    [706.44, -87.94, 0.821, 5],
    [790.7, -20.02, 0.323, 5],
    [806.8, -25.37, 0.333, 6],
    [829.16, -36.21, 0.615, 4],
    [1240, 333, 0.43, 6],
    [1236, 344, 0.36, 7],
    [1246, 342, 0.36, 9],
    [1256, 337, 0.36, 9],
    [1266, 349, 0.36, 8],
    [1245, 355, 0.26, 6],
    [1289, 300, -0.35, 5],
    [1294, 287, -0.35, 7],
    [1304, 307, -0.33, 7],
    [1280, 292, -0.31, 5],
    [1273, 228, -0.29, 5],
    [1260, 197, -0.27, 6],
    [1248, 280, -0.31, 6],
    [1284, 236, -0.29, 6],
    [1274, 201, -0.32, 6],
    [1308, 169, -0.13, 7],
    [1323, 174, -0.12, 6],
    [1406, 57, -1.07, 6],
  ], pondBeds)) {
    const { local: p } = frame(x, 0, z, a)
    const edge = (u, v, dy = 0) => {
      const t = p(u, 0, v)
      t.y = H(t.x, t.z) + dy
      return t
    }
    for (let j = 0; j < count; j++) {
      const v = (j - count / 2 + 0.5) * 1.64,
        l = 1.852 + random() * 1.34
      const points = [edge(-l, v - 0.54), edge(l, v - 0.54), edge(l, v + 0.54), edge(-l, v + 0.54)]
      const center = edge(0, v)
      const bed = site(center.x, center.z, l * 2, 1.08, a)
      if (
        byYard(center.x, center.z, 1.4) ||
        [center, ...points].some(q => onBackyard(q.x, q.z, .3)) ||
        (x > 1900 && [center, ...points].some(p => pondTrails.blocked(p.x, p.z, null, 0.48))) ||
        occupied.some((b) => b.overlaps(bed, 0.36)) ||
        [...points, center].some((q) => roadLookup.blocked(q.x, q.z, null, 0.72))
      )
        continue
      occupied.push(bed)
      patch(
        points.map((q) => [q.x, q.z]),
        0.051,
        0.5 > random() ? 0x63503f : 0x675949,
      )
      for (let k = 0; k < 4; k++) {
        const q = points[k],
          t = points[(k + 1) % 4]
        const top = (p) => p.clone().setY(p.y + 0.145)
        solid.face([q, t, top(t), top(q)], 0x877159)
        rod(top(q), top(t), 0.018, 0xaa9573)
      }
      // Leave some beds fallow and separate planted drills with soil.
      if (j % 4 === 3) continue
      for (let k = 0; k < 18; k++) {
        const t = edge(-l + 0.19 + ((k % 9) * (l - 0.19)) / 4, v + (k < 9 ? -0.259 : 0.257))
        plants.meadow.push(t.x, t.y, t.z, 0.174 + random() * 0.262)
        if (k % 3 === 0)
          plants.shrubs.push(
            t.x,
            t.y - 0.045,
            t.z,
            0.32 + random() * 0.36,
            4 + (j % 3),
            0.35,
            random(),
            random(),
          )
      }
    }
  }
  const trees = [
    [862, -55, 12.1, -3],
    [871, -57.56, 13.68, -1],
    [868.3, -40.6, 8.5, 1],
    [853.35, -43.65, 12.37, 2],
    [850.44, -33.44, 9.63, 0],
    [838.72, -36.73, 8.91, 3],
    [837.8, -33.93, 7.42, 1],
    [850.28, -10.21, 13.89, -1],
    [844.9, -4.15, 11.78, -2],
    [817.79, -26.46, 10.73, 2],
    [804.16, -29.93, 8.4, 2],
    [791.17, -14.6, 7.27, 3],
    [777.94, -22.1, 5.63, 1],
    [776.69, -31.37, 8.54, 3],
    [763.45, -48.31, 13.17, -3],
    [751.25, -43.51, 10.19, 0],
    [755.33, -14.44, 6.28, 2],
    [771.13, 9.77, 15.28, -3],
    [774.78, 10.626, 15.47, -2],
    [728.35, -26.52, 6.47, 2],
    [716.34, -9.03, 8.76, 3],
    [697.87, -39.73, 8.41, 1],
    [710.32, -86.2, 12.42, 2],
    [687.68, -27.45, 9.07, -2],
    [678.4, -71.23, 9.6, 1],
    [745.5, -44.34, 5.39, 2],
    [741.67, -49.13, 7.46, 3],
    [758.43, -42.33, 5.61, 3],
    [732.96, -77.1, 12.15, -2],
    [721.29, -100.5, 11.19, -3],
    [717, -98.5, 13.49, 0],
    [711.46, -94.84, 10.13, 1],
    [704.31, -99.17, 14.61, -1],
    [700.1, -104.84, 12.65, 2],
    [729.54, -26.84, 6.32, 2],
    [740.53, -18.6, 5.8, 3],
    [812.39, 20.32, 5.87, 1],
    [816.28, 12.5, 5.32, 2],
    [837.55, 19.4, 11.43, 2],
    [839.91, 21.16, 9.43, -1],
    [818.05, 31.19, 5.74, 1],
    [802.23, 34.83, 9.43, 2],
    [798.34, 12.88, 6.38, 3],
    [773.6, 13.29, 11.78, -3],
    [776.92, 12.48, 12.39, -2],
    [775.5, 9.31, 13.48, -1],
  ]
  for (const [x, z, h, k] of trees)
    if (
      !inGarden(x, z, 1.8) &&
      !pathBounds.some((f) => f.contains(x, z, 0.68)) &&
      !roadLookup.blocked(x, z, null, 1)
    ) {
      // The number that its trunk once took keeps the bushes around it in place.
      random()
      plants.trees.push([x, z, h, k])
      for (let j = 0; j < 17; j++) {
        const X = x + random() * 4.2 - 2.1,
          Z = z + random() * 4.2 - 2.1
        if (
          !roadLookup.blocked(X, Z, null, 0.72) &&
          !inGarden(X, Z, 0.45) &&
          !pathBounds.some((f) => f.contains(X, Z, 0.64))
        )
          plants.shrubs.push(
            X,
            H(X, Z) - 0.126,
            Z,
            0.729 + random() * 1.437,
            4 + (j % 4),
            0.53,
            random(),
            random(),
          )
      }
    }
  // Pockets of regenerating woodland between the three clusters. Keep
  // the clear pockets at doorways and leave the kitchen gardens open.
  for (const [X, Z, rx, rz, n] of [
    [1378, 59, 41, 29, 148],
    [1400, 102, 39, 34, 148],
    [1325, 158, 53, 37, 206],
    [1351, 112, 42, 41, 173],
    [1271, 193, 20, 26, 55],
    [1288, 262, 25, 45, 78],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = random() * 2 * PI,
        radius = Math.sqrt(random())
      const x = X + rx * radius * cos(a),
        z = Z + rz * radius * sin(a)
      const h = 5.1 + random() * 8.44
      if (byYard(x, z, h * 0.205) || roadLookup.blocked(x, z, null, h * 0.244)) continue
      if (occupied.some((b) => b.contains(x, z, 1.54))) continue
      if (i % 3 !== 0) plants.trees.push([x, z, h, (i % 4) - (random() < 0.36 ? 4 : 0)])
      for (let j = 0; j < 6; j++) {
        const u = x + random() * 6 - 3,
          v = z + random() * 6 - 3
        if (byYard(u, v, 0.51) || roadLookup.blocked(u, v, null, 0.38)) continue
        const t = H(u, v)
        plants.meadow.push(u, t - 0.036, v, 0.26 + random() * 0.37)
        if (j % 2 === 0)
          plants.shrubs.push(u, t - 0.093, v, 0.52 + random() * 1.39, 4 + (j % 4), 0.54, random(), random())
      }
    }
  }
  for (const spec of cornerHuts) hut(spec, { H, frame, rod, wood, solid, cover })
  pondGardens({ frame, H, rod, solid, tops, wood, glass, mesh, strip, turnoff, plants, cover })
  centreGardens({
    frame, H, rod, solid, tops, wood, glass, mesh, plants, cover, scene, Batch, surface, asphalt, roadLookup, season,
  })
  const chain = surface(256, 256, (c, w, h) => {
    c.strokeStyle = '#ddd8ca'
    c.lineWidth = 1.9
    for (let i = -7; i <= 13; i++) {
      c.beginPath()
      c.moveTo(i * 42, 0)
      c.lineTo(i * 42 + 256, 256)
      c.moveTo(i * 42, 0)
      c.lineTo(i * 42 - 256, 256)
      c.stroke()
    }
  })
  mesh.finish(scene, chain, { alphaTest: 0.24, userData: { net: true } })
  if (fences.some(f => f.gateFence)) drawYardGate(scene, H, chain)

  const film = glass.finish(scene, null, { transparent: true, opacity: 0.69, depthWrite: false })
  film.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader =
      'uniform vec3 season;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float cover=season.z*smoothstep(.12,.78,abs(inverseTransformDirection(normalize(vNormal),viewMatrix).y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.94,1.),cover);
      diffuseColor.a+=cover*.24;
    `,
      )
  }
  return boards(surface, random, assets.concrete_moss.image)
}

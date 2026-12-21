import { installMarket } from './marketInterior.js'
import * as T from 'three'
import { deliveryYard } from './deliveryYard.js'
import { market, shopFloor, marketApron, serviceApron, lobby } from './novostroyekPlan.js'
import { paving } from './paving.js'
import { shopBays } from './shopApproaches.js'

// A six metre bay has five insulated panels. The pressed folds are too
// fine for individual boxes at street distance. Bake them into a mipmapped
// surface so the flutes, fasteners and drip marks fade with distance.
function steelSheets(surface) {
  return surface(1024, 1040, (c, w, h) => {
    let state = 197684472
    const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
    for (let i = 0; i < 65; i++) {
      const y = i * 16
      const fold = c.createLinearGradient(0, y, 0, y + 16)
      fold.addColorStop(0, '#d4d3d1')
      fold.addColorStop(0.12, '#e1e2df')
      fold.addColorStop(0.25, '#f2f2f1')
      fold.addColorStop(0.72, '#f6f5f4')
      fold.addColorStop(0.9, '#ffffff')
      fold.addColorStop(1, '#ededec')
      c.fillStyle = fold
      c.fillRect(0, y, w, 16)
    }
    for (let i = 0; i < 5; i++) {
      const y = i * 208
      const seam = c.createLinearGradient(0, y, 0, y + 208)
      seam.addColorStop(0, '#2626298c')
      seam.addColorStop(0.018, '#52514e40')
      seam.addColorStop(0.17, '#55545407')
      seam.addColorStop(0.71, '#55545400')
      seam.addColorStop(1, i === 4 ? '#62493568' : '#4d47431a')
      c.fillStyle = seam
      c.fillRect(0, y, w, 208)
      for (const x of [19, 510, 1005])
        for (const v of [16, 192]) {
          c.fillStyle = '#514e47a8'
          c.fillRect(x - 2, y + v - 2, 4, 4)
          c.fillStyle = '#ffffffdb'
          c.fillRect(x - 1, y + v - 2, 2, 2)
        }
    }
    for (let i = 0; i < 480; i++) {
      const x = random() * w,
        y = Math.floor(random() * 5) * 208,
        bottom = y + 18 + random() * 316
      const drip = c.createLinearGradient(x, y, x, bottom)
      drip.addColorStop(0, '#4c433b0b')
      drip.addColorStop(1, '#645c5500')
      c.fillStyle = drip
      c.fillRect(x, y, 1 + 11 * random(), bottom - y)
    }
    c.fillStyle = '#5a453732'
    for (let i = 0; i < 3600; i++)
      c.fillRect(random() * w, h - 93 * random() ** 3, 0.7 + 4 * random(), 0.7 + 2 * random())
  })
}

// May 2019 frontage. The 2013 photo gives an unobstructed view of
// the parking cut-in and the drop from the entrance to the loading doors.
function graphics(surface) {
  return surface(2048, 1024, (c, w, h) => {
    const badge = (x, y, r) => {
      c.save()
      c.translate(x, y)
      c.scale(r / 100, r / 100)
      c.fillStyle = '#faf9f1'
      c.beginPath()
      c.arc(0, 0, 99, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#b21320'
      c.beginPath()
      c.arc(0, 0, 86, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = 'white'
      c.beginPath()
      c.moveTo(-50, -73)
      c.lineTo(57, -73)
      c.lineTo(42, -46)
      c.lineTo(-24, -46)
      c.lineTo(-30, -18)
      c.bezierCurveTo(42, -43, 89, 34, 3, 75)
      c.bezierCurveTo(-16, 84, -39, 86, -57, 81)
      c.lineTo(-48, 64)
      c.bezierCurveTo(43, 54, 21, -12, -36, 6)
      c.lineTo(-62, 16)
      c.closePath()
      c.fill()
      c.beginPath()
      c.moveTo(-43, -72)
      c.quadraticCurveTo(12, -116, 92, -79)
      c.quadraticCurveTo(21, -7, -43, -72)
      c.fill()
      c.fillStyle = '#479b31'
      c.beginPath()
      c.moveTo(-26, -73)
      c.quadraticCurveTo(22, -101, 79, -80)
      c.quadraticCurveTo(31, -24, -26, -73)
      c.fill()
      c.restore()
    }
    badge(251, 252, 238)
    c.fillStyle = '#fff8ef'
    c.font = 'italic 900 253px Arial'
    c.textAlign = 'left'
    c.fillText('Пятёрочка', 542, 344, 1468)
    c.font = 'bold 61px Arial'
    c.fillText('У Н И В Е Р С А М', 1439, 151, 571)
    c.fillStyle = '#bd1325'
    c.fillRect(16, 541, 332, 412)
    c.textAlign = 'center'
    c.fillStyle = 'white'
    c.font = 'bold 32px Arial'
    c.fillText('ЕЖЕДНЕВНО', 182, 625)
    c.font = 'bold 88px Arial'
    c.fillText('8 – 22', 182, 742)
    c.font = 'bold 24px Arial'
    c.fillText('ДОБРО ПОЖАЛОВАТЬ', 182, 841, 291)
    c.fillRect(63, 789, 238, 3)
    c.font = 'bold 41px Arial'
    c.fillText('ВХОД', 182, 919)
    // Reflections of the treeline across the road and the coloured
    // circular stickers on the high glazing.
    const blend = c.createLinearGradient(0, 520, 0, 1024)
    blend.addColorStop(0, '#758587')
    blend.addColorStop(0.6, '#45524e')
    blend.addColorStop(1, '#222c28')
    c.fillStyle = blend
    c.fillRect(512, 520, 1536, 504)
    for (let j = 0; j < 126; j++) {
      const a = 518 + 12 * j,
        t = 682 + sin(j * 1.38) * 45 + cos(j * 0.176) * 62
      c.fillStyle = j % 3 ? '#24352965' : '#22372781'
      c.beginPath()
      c.moveTo(a, t)
      c.lineTo(a + 61, 1024)
      c.lineTo(Math.max(512, a - 55), 1024)
      c.fill()
    }
    for (let j = 0; j < 4; j++) {
      c.fillStyle = '#f1edc253'
      c.fillRect(521 + j * 403, 579, 243, 9)
      c.fillStyle = '#e1e8ff12'
      c.fillRect(601 + j * 397, 521, 18, 500)
    }
    const ink = ['#ae3129', '#cf6033', '#70a141', '#d6c167', '#9c2536', '#4f8c49']
    for (let j = 0; j < 28; j++)
      for (let k = 0; k < 5; k++) {
        if (k > 2 && sin(3.62 * j + 2.39 * k) < 0.12) continue
        c.fillStyle = ink[(j * 5 + k * 7 + Math.floor(j / 4)) % ink.length]
        c.beginPath()
        c.arc(542 + j * 54, 985 - k * 56, 15 + 6 * cos(k + j), 0, PI * 2)
        c.fill()
      }
  })
}
const { sin, cos, PI } = Math

export function pyaterochka({
  scene,
  assets,
  Batch,
  surface,
  frame,
  rod,
  gravel,
  apron,
  H,
  asphalt,
  tops,
  strip,
  solid,
  cable,
  plants,
}) {
  const { local: p, box } = frame(market.x, shopFloor, market.z, market.a)
  const L = market.w,
    D = market.d
  const art = new Batch()
  const panels = new Batch()
  const face = (pt, x, y, w, h, l, t, r, b, colour = 0xffffff) => {
    const a = l / 2048,
      c = r / 2048,
      d = 1 - b / 1024,
      e = 1 - t / 1024
    art.face([pt(x, y), pt(x, y + h), pt(x + w, y + h), pt(x + w, y)], colour, [a, d, a, e, c, e, c, d])
  }
  const red = 0xbc172b,
    lime = 0x65af35,
    green = 0x378230,
    trim = 0xd8ddda,
    steel = 0x717773
  const front = (v) => (u, y) => p(u, y, v)
  const pave = (points, batch, dy, col, project = market.point) => {
    const path = points.map(([u, v]) => [...project(u, v), u / 6.72, v / 6.72])
    const idx = T.ShapeUtils.triangulateShape(
      points.map(([x, y]) => new T.Vector2(x, y)),
      [],
    )
    const colour = new T.Color(col)
    for (const tri of idx) paving(batch, tri.map((i) => path[i]), dy, colour, H)
  }
  // These pull-ins are already in world metres. Clip their edges to the
  // same height grid as the drives, including the steep return by No. 4.
  const world = (x, z) => [x, z]
  for (const bay of shopBays) pave(bay.ring, bay.asphalt ? asphalt : gravel, bay.lift, bay.tint, world)
  pave(marketApron, asphalt, 0.076, 0x887e77)
  pave(serviceApron, asphalt, 0.101, 0x736e6b)
  pave(
    [
      [-3.9, 6.14],
      [6.4, 6.39],
      [7.34, 11.44],
      [-3.94, 11.22],
    ],
    gravel,
    0.041,
    0x968576,
  )
  pave(
    [
      [-2.2, -17.84],
      [-2.2, 5.63],
      [0, 5.63],
      [0, -17.84],
    ],
    asphalt,
    0.092,
    0x787775,
  )
  pave(
    [
      [-7.54, -19.62],
      [-8.21, -0.74],
      [-6.37, -0.86],
      [-6.15, -13.61],
      [-4.91, -17.15],
      [-1.86, -17.21],
      [-1.86, -18.83],
    ],
    asphalt,
    0.068,
    0x8b8380,
  )
  pave(
    [
      [29.94, -17.8],
      [29.94, 7.76],
      [37.81, 6.62],
      [39.71, -4.2],
      [33.06, -6.7],
      [32.69, -8.16],
      [32.69, -17.8],
    ],
    asphalt,
    0.061,
    0x8a8281,
  )
  const kerb = (u, v, a, b) => {
    const A = market.point(u, v),
      B = market.point(a, b)
    const n = Math.ceil(Math.hypot(u - a, v - b) / 1.18)
    for (let j = 0; j < n; j++) {
      const pt = (t) => [A[0] + ((B[0] - A[0]) * t) / n, A[1] + ((B[1] - A[1]) * t) / n]
      strip(apron, [pt(j), pt(j + 0.991)], 0.134, 0.129, 0xbdb4a7, 1.24)
    }
  }
  // At the window end the path forks round a small grass island.
  const diagonal = [
    [-1.46, -12.99],
    [-2.94, -10.61],
    [-4.77, -5.41],
    [-6.9, -0.93],
  ]
  strip(
    asphalt,
    diagonal.map((q) => market.point(...q)),
    1.48,
    0.078,
    0x827c76,
  )
  for (const side of [-1, 1])
    strip(
      apron,
      diagonal.map((q) => market.point(...q)),
      0.123,
      0.137,
      0xbbb5a9,
      1.42,
      side * 0.73,
    )
  kerb(-2.18, -15.82, -2.18, -1.81)
  kerb(-6.15, -13.61, -6.37, -1.74)
  kerb(-6.15, -13.61, -4.91, -17.15)
  kerb(-4.91, -17.15, -2.18, -17.21)
  kerb(3.1, 5.967, 6.45, 6.07)
  kerb(6.45, 6.07, 7.13, 10.46)
  kerb(35.6, 7.27, 38.42, 6.91)
  kerb(32.69, -8.16, 32.69, -21.22)
  kerb(32.69, -21.22, 30.07, -21.22)
  kerb(30.07, -21.22, 30.07, -30.51)
  kerb(13.67, -27.38, 0.56, -26.76)
  for (let i = 0; i < 1150; i++) {
    const near = i < 760
    const u = near ? 33.19 + 8.38 * (0.5 + 0.5 * sin(i * 23.81)) : -5.98 + 3.37 * (0.5 + 0.5 * sin(i * 11.83))
    const v = near
      ? -26.6 + 17.44 * (0.5 + 0.5 * cos(i * 4.94))
      : -14.26 + 11.51 * (0.5 + 0.5 * cos(i * 6.17))
    if (
      (near && Math.abs(v + 11.13 - (u - 31.05) * 0.207) < 1.05) ||
      (!near && Math.abs(u + 1.56 + (v + 13) * 0.45) < 1.004)
    )
      continue
    const [x, z] = market.point(u, v)
    const h = H(x, z)
    plants.meadow.push(x, h - 0.034, z, 0.207 + 0.069 * sin(i * 1.73))
    if (near && i % 8 === 1) plants.flowers.push(x, h - 0.039, z, 0.201 + 0.051 * sin(i))
    if (near && i % 17 === 0 && u < 35.81 && v < -12.2)
      plants.shrubs.push(x, h - 0.06, z, 0.49 + 0.16 * cos(i), 6, 0.36, 0.62, 0.49)
  }
  deliveryYard({ frame, rod, H, panels, solid, tops, cable, scene, Batch, surface })
  // Continuous plinth, sheet joints, raised seams and a metal parapet.
  // Leave the sales floor hollow and keep the original roof and foundation.
  box(L / 2, -0.595, -D / 2, L - 0.09, 1.17, D - 0.08, 0x716965)
  box(L / 2, 5.36, -D / 2, L - 0.09, 0.66, D - 0.08, 0x716965)
  tops.face([p(0, 5.71, 0), p(L, 5.71, 0), p(L, 5.71, -D), p(0, 5.71, -D)], 0xadafaa)
  for (const [ox, oz, angle, width] of [
    [0, 0, 0, L],
    [0, -D, PI / 2, D],
    [L, 0, -PI / 2, D],
    [L, -D, PI, L],
  ]) {
    const base = p(ox, 0, oz)
    const { local: q, box: b } = frame(base.x, base.y, base.z, market.a + angle)
    const side = angle === PI / 2
    const count = width === L ? 5 : 3
    const bay = width / count
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < 5; j++) {
        const tint = [0xc9cdcd, 0xa5aaae, 0xd6d8d7, 0xa9aeb1, red][j]
        const cut = angle === 0 && i === 0 && j < 2 ? lobby[1] : 0
        // The panel face is at +44 mm. Recess its solid backing to the
        // wall line without changing the inner face at -72 mm.
        b((i + 0.5) * bay + cut / 2, 0.623 + j * 1.183, -0.036, bay - cut - 0.012, 1.179, 0.072, tint)
        const x = i * bay + cut + 0.007,
          r = (i + 1) * bay - 0.007,
          y = 0.034 + j * 1.183,
          v = j / 5,
          u = (i % 3) * 0.237
        const skin = (x, y) => q(x, y, 0.044)
        panels.face([skin(x, y), skin(x, y + 1.179), skin(r, y + 1.179), skin(r, y)], tint, [
          u,
          v,
          u,
          v + 0.2,
          u + 1,
          v + 0.2,
          u + 1,
          v,
        ])
      }
      b(i * bay, 2.44, 0.052, 0.139, 4.84, 0.097, 0xd8dada)
      b(i * bay, 5.343, 0.056, 0.041, 1.13, 0.048, 0x85222c)
      b((i + 0.5) * bay, -0.116, 0.03, bay, 0.271, 0.086, 0xb8bfc0)
      b((i + 0.5) * bay, -0.886, -0.061, bay, 1.323, 0.127, 0x856f65)
    }
    const start = angle === 0 ? lobby[1] : 0
    b((width + start) / 2, 0.043, 0.068, width - start, 0.037, 0.092, 0x969798)
    b(width / 2, 5.977, 0, width + 0.157, 0.081, 0.214, 0x797c7a)
    b(width / 2, 4.759, 0.057, width, 0.034, 0.071, 0x82232b)
    for (let k = 0; k < width - 0.61; k += 3.73) {
      rod(q(k + 0.47, 5.931, 0.037), q(k + 0.47, 6.025, 0.41), 0.024, 0x434549)
      b(k + 0.47, 5.989, 0.428, 0.221, 0.126, 0.155, 0x383e40)
      b(k + 0.47, 5.927, 0.429, 0.191, 0.018, 0.112, 0xcecbb6)
    }
    for (const m of [0.084, width - 0.084]) {
      b(m, 2.403, 0.059, 0.157, 4.81, 0.109, trim)
      rod(q(m, 0.136, 0.138), q(m, 4.768, 0.138), 0.072, 0xc9cfce)
      rod(q(m, 0.136, 0.138), q(m, 0.019, 0.271), 0.069, trim)
      for (let j = 0; j < 4; j++) b(m, 0.35 + j * 1.17, 0.135, 0.153, 0.046, 0.16, 0x939a98)
    }
    if (angle !== 0 && !side) continue
    const pane = (a, start, n, stickers) => {
      const w = 1.178
      b(a + (n * w) / 2, start + 0.59, 0.062, n * w + 0.099, 1.257, 0.09, trim)
      for (let j = 0; j < n; j++) {
        const u = a + w * j
        b(u + w * 0.5, start + 0.58, 0.116, 1.088, 1.104, 0.036, 0x353631)
        const v = 519 + j * 379
        face(
          (x, y) => q(x, y, 0.166),
          u + 0.066,
          start + 0.054,
          1.046,
          1.061,
          v,
          528,
          v + 369,
          stickers ? 1012 : 732,
          0xffffff,
        )
        b(u, start + 0.589, 0.148, 0.041, 1.131, 0.105, 0xbcbebd)
      }
      b(a + (n * w) / 2, start + 1.23, 0.153, n * w + 0.265, 0.049, 0.279, trim)
      b(a + (n * w) / 2, start - 0.043, 0.137, n * w + 0.093, 0.049, 0.229, 0xb6bab8)
    }
    for (let i = side ? 0 : 1; i < (side ? 3 : 4); i++) pane(i * bay + 0.694, 2.407, i === 3 ? 3 : 4, !side)
    pane(side ? 2 * bay + 0.694 + 2 * 1.178 : bay + 0.694, 1.193, 2, false)
    for (let k = 0; k < 2; k++) {
      const u = width - 1.214 - k * 2.26
      b(u, 4.064, 0.063, 0.232, 0.229, 0.118, 0xe1e0d9)
      for (let j = 0; j < 4; j++) b(u, 4.006 + j * 0.041, 0.127, 0.181, 0.022, 0.019, steel)
    }
  }
  for (let j = 0; j < 4; j++) {
    const u = [20.87, 24.57, 26.313, 28.441][j],
      start = j === 0 ? -0.159 : -0.394
    box(u, start + 1.053, 0.094, 1.081, 2.152, 0.148, 0x888887)
    box(u, start + 1.047, 0.166, 0.978, 2.087, 0.087, 0xcdceca)
    box(u, start + 2.138, 0.21, 1.16, 0.061, 0.32, 0xf1eeea)
    box(u + 0.371, start + 0.944, 0.245, 0.063, 0.252, 0.085, 0x4a4a47)
    box(u, start + 2.515, 0.157, 0.164, 0.098, 0.223, 0x8d8f89)
    box(u, start + 2.493, 0.263, 0.137, 0.071, 0.039, trim)
  }
  for (const [u, width, y] of [
    [20.86, 1.835, -0.187],
    [26.63, 6.384, -0.423],
  ]) {
    box(u, y - 0.233, 0.785, width, 0.458, 1.526, 0x877f76)
    for (let j = 0; j < 2; j++)
      box(u, y - 0.187 * j - 0.211, 1.719 + j * 0.299, width, 0.404, 0.316, 0x87827f)
    for (const x of [u - width / 2, u + width / 2]) {
      for (let k = 0; k < 2; k++)
        rod(p(x, y, 0.23 + k * 1.23), p(x, y + 0.906, 0.23 + k * 1.23), 0.024, steel)
      rod(p(x, y + 0.906, 0.23), p(x, y + 0.906, 1.46), 0.024, steel)
      rod(p(x, y + 0.906, 1.46), p(x, y + 0.586, 2.19), 0.024, steel)
    }
  }
  // Fan coils and top lights visible above the parapet.
  for (const u of [18.47, 23.37]) {
    box(u, 5.922, -9.051, 2.574, 0.462, 1.391, 0xc8c5ba)
    for (let i = 0; i < 12; i++) box(u - 0.946 + i * 0.171, 6.172, -9.05, 0.098, 0.044, 0.946, 0x777974)
  }
  const badge = (u, y, v, r) => {
    rod(p(u, y, v - 0.129), p(u, y, v), r * 0.96, 0xcfcdc6)
    face(front(v + 0.013), u - r, y - r, r * 2, r * 2, 0, 1, 502, 503)
  }
  badge(8.865, 5.292, 0.299, 0.722)
  badge(29.544, 5.317, 0.309, 0.644)
  face(front(0.186), 9.669, 4.778, 4.888, 1.202, 517, 38, 2038, 459)
  const mid = (lobby[0] + lobby[1]) / 2
  // Green glazed wind lobby. The two sliding leaves, mullions, rubber
  // seals and threshold sit in front of the reflected glass.
  box(2.292, -0.17, 2.018, 4.762, 0.34, 4.087, 0xada89d)
  box(2.292, 3.497, 1.995, 4.872, 1.044, 4.231, lime)
  box(2.292, 2.972, 1.995, 4.871, 0.065, 4.228, 0x40782d)
  box(2.292, 2.921, 3.362, 1.539, 0.064, 0.235, 0xe2e6d9)
  box(2.292, 4.059, 1.995, 4.842, 0.094, 4.208, 0x969e94)
  for (const u of [0.094, 4.493]) {
    box(u, 1.494, 3.736, 0.134, 2.989, 0.138, green)
    box(u, 0.063, 3.736, 0.21, 0.127, 0.224, steel)
    box(u, 2.901, 3.736, 0.198, 0.086, 0.191, 0x356927)
    for (let s of [-1, 1]) box(u + s * 0.079, 0.084, 3.825, 0.022, 0.104, 0.024, 0x535553)
  }
  for (let k = 1; k < 10; k++) {
    const along = 2.292 + (k - 5) * 0.4872
    box(along, 3.496, 4.111, 0.014, 1.034, 0.016, 0x538f32)
    for (const x of [-0.145, 4.729]) box(x, 3.496, 1.995 + (k - 5) * 0.4231, 0.014, 1.034, 0.014, 0x538f32)
  }
  box(mid, 0.012, 3.355, 2.068, 0.024, 1.018, 0x353536)
  for (let j = 0; j < 16; j++) box(mid, 0.025, 2.91 + j * 0.059, 1.978, 0.006, 0.017, 0x676360)
  badge(2.268, 3.501, 4.275, 0.545)
  // Nested trolleys, with two exposed casters and a red handle.
  for (let j = 0; j < 3; j++) {
    const v = 0.437 + j * 0.297,
      u = 4.031
    for (let s of [-1, 1]) {
      const x = u + s * 0.287
      rod(p(x, 0.19, v), p(x, 0.919, v + 0.88), 0.019, steel)
      rod(p(x, 0.19, v), p(x, 0.19, v + 0.804), 0.02, steel)
      for (let i = 0; i < 4; i++)
        rod(p(x, 0.448 + i * 0.101, v), p(x, 0.464 + i * 0.127, v + 0.767), 0.01, 0xa7b1b4)
      for (let i = 0; i < 9; i++)
        rod(p(x, 0.45, v + i * 0.09), p(x, 0.764 + i * 0.012, v + i * 0.09), 0.009, steel)
      for (let w of [v, v + 0.78]) rod(p(x - 0.036, 0.102, w), p(x + 0.036, 0.102, w), 0.072, 0x2d2d2c)
    }
    rod(p(u - 0.316, 0.923, v + 0.888), p(u + 0.316, 0.923, v + 0.888), 0.025, red)
  }
  // Avoid transparent fringes around lettering and badge edges.
  panels.finish(scene, steelSheets(surface))
  const signs = graphics(surface)
  art.finish(scene, signs, { alphaTest: 0.41 })
  return installMarket(scene, surface, signs, assets)
}

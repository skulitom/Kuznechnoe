import {
  wing,
  wingDeck,
  wingStairs,
  wingRails,
  wingPines,
  bankStairs,
  footStairs,
  landing,
} from './novostroyekPlan.js'

const { sin, cos, PI } = Math
const chalk = 0xe7e5de
const metal = 0x413936

// The 2013 panorama gives the clearest view of the low brick wing.
// Only fragments of the blue paint remain readable behind the trees.
function signs(surface) {
  return surface(1536, 512, (c) => {
    c.textAlign = 'center'
    c.font = 'bold 173px Arial'
    c.fillStyle = '#90b6c6'
    for (const [i, letter] of Array.from('НАДЕЖДА').entries()) c.fillText(letter, 102 + i * 204, 167)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 4800; i++) {
      const x = 760 * (1 + sin(1.4051 * i)),
        y = 100 + 100 * cos(3.218 * i)
      c.globalAlpha = 0.28 + (x < 410 || (x > 603 && x < 1020) ? 0.69 : 0.22)
      c.fillRect(x, y, 1 + (i % 13), 2 + (i % 11))
    }
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    c.font = 'italic bold 219px Georgia'
    c.lineJoin = 'round'
    c.strokeStyle = '#553036'
    c.lineWidth = 27
    c.strokeText('БАР', 768, 437)
    c.strokeStyle = '#f8ede2'
    c.lineWidth = 17
    c.strokeText('БАР', 768, 437)
    c.fillStyle = '#c1525b'
    c.fillText('БАР', 768, 437)
  })
}

export function brickWing({
  frame,
  rod,
  scene,
  Batch,
  surface,
  bricks,
  concrete,
  redWalls,
  tops,
  glazing,
  atlas,
  apron,
}) {
  const { local: p, box } = frame(wing.x, wingDeck, wing.z, wing.a)
  const tube = (a, b, r = 0.023, col = metal) => rod(p(...a), p(...b), r, col)
  const letters = new Batch()
  const span = wing.w,
    height = 4.96
  const front = (l, r, y, top, z) => [p(l, y, z), p(l, top, z), p(r, top, z), p(r, y, z)]
  const tile = (pt, l, r, y, h, z, red = false) => {
    const w = (r - l) / (red ? 4.08 : 5.08)
    const v = (h - y) / (red ? 3.04 : 1.19)
    const material = red ? redWalls : bricks
    material.face([pt(l, y, z), pt(l, h, z), pt(r, h, z), pt(r, y, z)], red ? 0xd9c9c3 : 0xfff1e2, [
      0,
      0,
      0,
      v,
      w,
      v,
      w,
      0,
    ])
  }
  const render = (pt, l, r, y, h, z) => {
    const w = (r - l) / 4,
      v = (h - y) / 3.96
    concrete.face([pt(l, y, z), pt(l, h, z), pt(r, h, z), pt(r, y, z)], 0x777977, [0, 0, 0, v, w, v, w, 0])
  }
  const badge = (pt, u) => {
    const sign = (x, y) => pt(u + x, y, 0.136)
    letters.face(
      [sign(-1.65, 5.036), sign(-1.65, 6.308), sign(1.65, 6.308), sign(1.65, 5.036)],
      0xfffafa,
      [0.326, 0.061, 0.326, 0.53, 0.674, 0.53, 0.674, 0.061],
    )
  }
  // L-shaped flat roof. The return follows the rear of the mapped wing.
  for (const [left, right, depth] of [
    [0, 28.34, 17.29],
    [28.34, span, 36.52],
  ]) {
    tops.face(
      [p(left, height, 0), p(right, height, 0), p(right, height, -depth), p(left, height, -depth)],
      0x686464,
    )
    box((left + right) / 2, -2.54, -depth / 2, right - left - 0.034, 5.31, depth - 0.09, 0x807466)
    box((left + right) / 2, height - 0.25, -depth / 2, right - left, 0.414, depth - 0.11, 0x574f49)
  }
  for (const [x, z, a, w] of [
    [0, -17.29, PI / 2, 17.29],
    [span, 0, -PI / 2, 36.52],
    [span, -36.52, PI, span - 28.34],
    [28.34, -36.52, PI / 2, 19.23],
  ]) {
    const start = p(x, 0, z)
    const { box: b, local: q } = frame(start.x, wingDeck, start.z, wing.a + a)
    tile(q, 0, w, -4.8, height, 0)
    tile(q, 0, w, 3.46, height, 0.018, true)
    b(w / 2, height, 0, w + 0.13, 0.146, 0.278, 0x625854)
    if (a === -PI / 2) laneFacade({ q, b, w, tile, render, glazing, atlas, rod, badge })
    else if (a === PI) rearFacade({ q, b, w, tile, rod })
    else for (let j = 0; j < w - 0.33; j += 3.16) b(j, 2.38, 0.025, 0.258, 5.118, 0.161, 0xbab19b)
  }
  tile(p, 0, span, -1.714, 3.477, 0)
  render(p, 35.8, span, -4.77, -0.129, 0.246)
  tile(p, 0, span, 3.43, height, 0.025, true)
  box(span / 2, height, 0, span + 0.33, 0.12, 0.39, 0x534945)
  box(span / 2, 3.44, 0.064, span, 0.108, 0.195, 0x968777)
  const bay = span / 14
  for (let i = 0; i <= 14; i++) {
    const u = bay * i
    box(u, 2.277, 0.031, 0.678, 5.37, 0.343, 0xb3a38e)
    tile(p, u - 0.339, u + 0.339, -0.86, height, 0.212)
    box(u, height + 0.061, 0.062, 0.844, 0.158, 0.482, 0x7e776e)
    if (i === 14 || i === 4 || i === 10 || i === 9) continue
    const mid = u + bay / 2
    const shutter = i === 8
    box(mid, 1.957, 0.059, bay - 0.695, 2.594, 0.109, 0x544d46)
    box(mid, 1.922, 0.133, bay - 0.765, 2.451, 0.051, shutter ? 0xc1bfb4 : 0x687779)
    if (!shutter) {
      for (let j = 0; j < 3; j++) {
        const x = mid + (j - 1) * 0.778
        const [a, b, c, d] = front(x - 0.369, x + 0.369, 0.78, 2.511, 0.173)
        glazing.face([a, d, c, b], 0xdedfdc, atlas.uv(3 + ((i + j) % 6)))
      }
      for (const y of [0.731, 2.55, 3.149]) box(mid, y, 0.209, 2.414, 0.073, 0.088, chalk)
      for (const x of [-1.167, -0.39, 0.39, 1.167]) box(mid + x, 1.93, 0.189, 0.074, 2.447, 0.09, chalk)
    } else {
      for (let j = 0; j < 23; j++) box(mid, 0.782 + j * 0.102, 0.172, 2.409, 0.016, 0.038, 0x989794)
    }
    box(mid, 0.661, 0.134, bay - 0.55, 0.086, 0.457, 0xe6e1dc)
  }
  for (let i = 0; i < 7; i++) {
    const mid = bay * (i + 1.5),
      u = (i * 204) / 1536,
      r = u + 204 / 1536
    letters.face(front(mid - 1.14, mid + 1.14, 3.53, 4.875, 0.064), 0xb0cbdb, [
      u,
      0.595,
      u,
      1,
      r,
      1,
      r,
      0.595,
    ])
  }
  for (const u of [4.5 * bay, 31.79, 28.84]) {
    const y = 0
    box(u, y + 1.262, 0.134, 1.79, 2.534, 0.22, 0x855c48)
    box(u, y + 1.221, 0.26, 1.446, 2.365, 0.099, 0x3c3026)
    for (const s of [-1, 1]) {
      box(u + 0.341 * s, y + 1.177, 0.32, 0.627, 2.264, 0.077, 0x704837)
      for (const level of [0.43, 1.51])
        box(
          u + s * 0.341,
          y + level,
          0.37,
          0.492,
          level < 1 ? 0.504 : 1.31,
          0.044,
          level < 1 ? 0x594639 : 0x373e3d,
        )
      box(u + 0.115 * s, y + 1.047, 0.423, 0.05, 0.257, 0.089, 0xc1a47e)
    }
    if (u < 30 && u > 25) continue
    // Curved steel hoods over the two entrances.
    const arch = (i, z) => [u + 1.254 * cos((i * PI) / 18), 2.485 + 0.732 * sin((i * PI) / 18), z]
    for (let i = 0; i < 18; i++) {
      for (const z of [0.23, 1.18]) tube(arch(i, z), arch(i + 1, z), 0.039)
      if (i % 3 === 0) tube(arch(i, 0.23), arch(i, 1.18), 0.023)
    }
    for (const s of [-1, 1]) {
      tube([u + s * 1.254, 1.739, 0.21], [u + s * 1.254, 2.485, 1.18])
      tube([u + s * 1.254, 2.485, 0.21], [u + s * 1.254, 2.485, 1.18])
    }
    box(u, 2.775, 0.247, 0.259, 0.114, 0.144, 0xeeddb4)
  }
  box(31.81, 4.024, 0.116, 2.215, 1.667, 0.122, 0xd4c6b1)
  badge(p, 38.635)
  for (const u of [37.55, 39.69]) tube([u, 5, -0.21], [u, 5.73, 0.08], 0.031)
  letters.finish(scene, signs(surface), { transparent: true, depthWrite: false, alphaTest: 0.04 })
  terrace(box, tube, p, apron, tile, frame)
}

// The back of the bar faces the lane between the two public stairs.
// Keep the vertical boarding behind the older split casement frames.
function boardedWindow(b, x, width, seed) {
  b(x, 2.032, 0.075, width, 2.593, 0.115, 0x292421)
  const count = Math.ceil(width / 0.148)
  const plank = width / count
  const colours = [0x514842, 0x493f38, 0x594f47, 0x423b35, 0x655749, 0x463f3b, 0x38332f]
  for (let j = 0; j < count; j++) {
    const u = x - width / 2 + (j + 0.5) * plank
    const k = seed * 83 + j
    const lift = 0.027 * sin(k * 37) + 0.021 * cos(k * 3.37)
    b(u, 2.055 + lift, 0.148, plank - 0.005, 2.495, 0.06, colours[k % colours.length])
    b(u + plank * 0.24, 1.8 + sin(k) * 0.25, 0.179, 0.008, 1.23 + 0.72 * sin(k * 1.36), 0.005, 0x736458)
  }
  for (const s of [-1, 1]) {
    b(x + s * (width / 2 - 0.04), 2.05, 0.203, 0.076, 2.578, 0.121, 0x44392e)
    b(x, 2.05 + s * 1.267, 0.2, width, 0.082, 0.123, 0x423a33)
  }
  b(x - width * 0.082, 2.038, 0.213, 0.075, 2.55, 0.12, 0x302a25)
  b(x + width * 0.21, 2.796, 0.213, width * 0.56, 0.084, 0.121, 0x342e28)
  b(x, 0.747, 0.196, width + 0.138, 0.076, 0.319, 0x77665a)
}

function rearFacade({ q, b, w, tile, rod }) {
  const bay = 3.295,
    end = 4 * bay
  tile(q, -0.044, w, -4.86, -0.108, 0.047, true)
  tile(q, end, w, -0.11, 4.96, 0.039, true)
  b(w / 2, -0.129, 0.104, w, 0.131, 0.256, 0x686662)
  for (let i = 0; i <= 4; i++) {
    const x = i * bay
    b(x, 2.406, 0.066, 0.689, 5.09, 0.359, 0xbaaa94)
    tile(q, x - 0.344, x + 0.344, -0.09, 4.98, 0.249)
    b(x, 5.032, 0.088, 0.804, 0.134, 0.477, 0x696860)
    if (i === 4) break
    const u = x + bay / 2
    b(u, 3.44, 0.099, bay - 0.66, 0.162, 0.296, 0x968777)
    boardedWindow(b, u, bay - 0.731, i)
    // Missing facing bricks leave irregular patches of red just under the sill.
    for (let j = 0; j < 10; j++) {
      const l = x + 0.364 + j * 0.253
      const rows = Math.floor(2.49 + 1.75 * sin(j * 0.81 + 2 * i) + 1.27 * cos(4 * j + i))
      for (let r = 0; r < rows; r++) {
        const a = l + 0.119 * (r % 2)
        if (a + 0.244 < x + bay - 0.339)
          b(a + 0.119, 0.653 - r * 0.086, 0.019, 0.241, 0.074, 0.027, (i + j + r) % 2 ? 0x925c46 : 0x99644f)
      }
    }
  }
  // Open iron railing above the last, solid section of the parapet.
  const start = end + 0.37
  for (let i = 0; i <= 13; i++) {
    const u = start + ((w - start) * i) / 13
    rod(q(u, 4.988, 0), q(u, 6.019, 0), i % 13 ? 0.017 : 0.035, metal)
  }
  for (const h of [5.17, 5.97]) rod(q(start, h, 0), q(w, h, 0), 0.031, metal)
  for (let i = 0; i <= 17; i++) {
    const x = (i * w) / 17
    b(x, -0.274 - 0.161 * sin(i * 1.3) ** 2, 0.057, 0.138, 0.224 + 0.228 * sin(i * 1.3) ** 2, 0.014, 0x885644)
  }
}

// The long elevation facing the lane runs back from the bar corner.
// Its first five bays are glazed above a rough basement. Blinds and
// boarded lights continue above the exposed brick at the far end.
function laneFacade({ q, b, w, tile, render, glazing, atlas, rod, badge }) {
  const post = (a, b, r = 0.026, color = metal) => rod(q(...a), q(...b), r, color)
  const bay = w / 11
  const shade = (x, y, width, h, z, colour) => {
    b(x, y, z, width, h, 0.062, colour)
    b(x, y + h / 2, z + 0.027, width + 0.061, 0.119, 0.123, 0xb3afa6)
    const n = Math.floor(h / 0.087)
    for (let j = 0; j < n; j++) b(x, y - h / 2 + 0.047 + 0.087 * j, z + 0.036, width, 0.012, 0.014, 0x999890)
  }
  const glass = (x, y, width, h, grille = false) => {
    b(x, y, 0.096, width, h, 0.109, 0x454948)
    for (let i = -1; i <= 1; i++) {
      const u = x + (i * width) / 3,
        l = u - width / 6 + 0.028,
        r = u + width / 6 - 0.028
      glazing.face(
        [
          q(l, y - h / 2 + 0.028, 0.162),
          q(r, y - h / 2 + 0.028, 0.162),
          q(r, y + h / 2 - 0.028, 0.162),
          q(l, y + h / 2 - 0.028, 0.162),
        ],
        grille ? 0xb9a489 : 0xededec,
        atlas.uv(3 + ((Math.floor(x) + i) % 6)),
      )
    }
    for (let i = 0; i <= 3; i++)
      b(x + (i / 3 - 0.5) * width, y, 0.178, 0.068, h, 0.083, grille ? 0xb7aa94 : chalk)
    for (const s of [-1, 1])
      b(x, y + (s * h) / 2, 0.171, width + 0.108, 0.082, 0.16, grille ? 0xb6a58e : chalk)
    if (grille) {
      for (let k = -7; k <= 7; k++)
        post([x + k * 0.135, y - h / 2, 0.245], [x + k * 0.135, y + h / 2, 0.245], 0.014, 0x776a55)
      for (const delta of [-0.54, 0.32]) b(x, y + delta, 0.253, width, 0.039, 0.032, 0x796d5c)
    }
  }
  render(q, 0, 15.47, -4.71, -0.12, 0.046)
  tile(q, 15.47, w + 0.047, -4.76, -0.12, 0.044, true)
  b(w / 2, -0.135, 0.099, w, 0.114, 0.196, 0x786f65)
  b(w / 2, 3.46, 0.084, w, 0.078, 0.147, 0x655952)
  for (let i = 0; i <= 11; i++) {
    const x = i * bay
    b(x, 2.389, 0.046, 0.66, 5.036, 0.343, 0xb3a38e)
    tile(q, x - 0.33, x + 0.33, -0.108, 4.96, 0.222)
    b(x, 5.006, 0.071, 0.795, 0.144, 0.46, 0x898078)
    if (i === 11) break
    const u = x + bay / 2
    b(u, 3.42, 0.169, bay - 0.65, 0.151, 0.27, 0xaca79f)
    b(u, 0.723, 0.143, bay - 0.71, 0.075, 0.286, 0xe4ded5)
    if (i < 6) glass(u, 2.05, bay - 0.86, 2.56)
    if (i >= 5 && i < 8) {
      const h = i === 5 ? 1.89 : 2.552
      if (i !== 5) b(u, 2.04, 0.076, bay - 0.82, 2.619, 0.118, 0x453b34)
      shade(u, 3.32 - h / 2, bay - 0.872, h, 0.237, 0xcac8c5)
    }
    if (i >= 8) boardedWindow(b, u, bay - 0.91, i)
  }
  for (const u of [2.24, 11.13]) glass(u, -2.099, 2.117, 1.927, true)
  b(6.29, -2.406, 0.121, 1.163, 2.678, 0.174, 0x473e35)
  b(6.29, -2.429, 0.228, 1.062, 2.529, 0.092, 0x807467)
  b(6.58, -2.581, 0.307, 0.048, 0.197, 0.076, 0x322e2a)
  b(6.89, -0.641, 0.764, 5.61, 0.167, 1.596, 0x4c4039)
  for (let i = 0; i < 10; i++) b(4.325 + i * 0.57, -0.756, 0.742, 0.057, 0.081, 1.545, metal)
  for (const u of [4.48, 9.25]) post([u, -1.705, 0.124], [u, -0.739, 1.265], 0.034)
  post([8.86, -2.11, 0.057], [8.86, -2.11, 0.491], 0.451, 0x184671)
  post([8.86, -2.11, 0.493], [8.86, -2.11, 0.562], 0.144, 0xbb462d)
  shade(14.05, -2.09, 2.535, 3.193, 0.13, 0xc7c8c7)
  shade(17.064, -1.747, 2.206, 1.945, 0.126, 0xcac8c0)
  b(14.05, -0.397, 0.402, 2.99, 0.157, 0.93, 0x847464)
  const flue = bay * 6
  post([flue, 3.15, 0.154], [flue, 3.452, 0.68], 0.166, 0x605c57)
  post([flue, 3.45, 0.68], [flue, 6.452, 0.68], 0.162, 0x94918a)
  post([flue, 6.46, 0.68], [flue, 6.533, 0.68], 0.299, metal)
  for (let i = 0; i < 6; i++)
    post([flue, 3.57 + i * 0.535, 0.68], [flue, 3.608 + i * 0.535, 0.68], 0.178, metal)
  for (const x of [0.429, bay * 3 + 0.15]) {
    post([x, 4.975, 0.29], [x, -3.39, 0.29], 0.079, 0x574f47)
    post([x, -3.39, 0.29], [x, -3.52, 0.487], 0.077, metal)
    for (let j = 0; j < 5; j++) b(x, 4.71 - j * 1.8, 0.3, 0.185, 0.055, 0.17, 0x77716b)
  }
  badge(q, 5.43)
  for (const u of [4.25, 6.61]) post([u, 4.95, -0.23], [u, 5.69, 0.077], 0.032)
  // TV aerial, small dishes, wall lights and their mounting brackets.
  post([9.99, 4.88, 0.153], [9.99, 7.286, 0.116], 0.033)
  for (let i = 0; i < 6; i++) post([9.99, 6.988, -0.6 + i * 0.24], [9.99, 7.32, -0.6 + i * 0.24], 0.012)
  post([9.99, 7.146, -0.74], [9.99, 7.146, 0.69], 0.024)
  for (const x of [1.49, 4.36, 7.07]) {
    post([x, 4.86, -0.28], [x, 5.479, -0.28], 0.041)
    post([x, 5.45, -0.32], [x + 0.051, 5.48, -0.25], 0.272, 0xb7b8b5)
    post([x, 5.3, -0.28], [x + 0.222, 5.41, 0.027], 0.021)
  }
  for (const u of [0, 3 * bay, 5 * bay]) {
    post([u, 4.91, 0.119], [u, 5.08, 0.515])
    b(u, 5.043, 0.523, 0.25, 0.167, 0.16, metal)
    b(u, 4.955, 0.554, 0.212, 0.023, 0.117, 0xefe5c9)
  }
}

function terrace(box, tube, p, apron, tile, frame) {
  const f = wingStairs
  box(30.425, -0.956, 1.981, 10.87, 1.841, 3.96, 0x90857d)
  box(30.425, -0.065, 1.98, 10.94, 0.13, 3.96, 0xb0a79d)
  const slab = (x, y, z, w, d, shade) =>
    apron.face([p(x, y, z), p(x, y, z + d), p(x + w, y, z + d), p(x + w, y, z)], shade, [
      x / 3,
      z / 3,
      x / 3,
      (z + d) / 3,
      (x + w) / 3,
      (z + d) / 3,
      (x + w) / 3,
      z / 3,
    ])
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 6; j++)
      slab(
        24.97 + i * 0.682,
        0.009,
        j * 0.66,
        0.674,
        0.65,
        [0xc3bbae, 0xbdb9b2, 0xb1a99b][(j * 7 + i * 5) % 3],
      )
  for (let i = 1; i <= f.count; i++) {
    const y = -i * f.rise,
      v = f.top + f.run * (i - 0.5)
    box(f.u, y - 0.476, v, f.w, 0.946, f.run + 0.015, 0x7e7470)
    box(f.u, y - 0.038, v + 0.012, f.w + 0.054, 0.076, f.run + 0.035, 0xc4bcb2)
    slab(f.u - f.w / 2, y + 0.008, v - f.run / 2, f.w, f.run - 0.01, 0xb5afa7)
  }
  for (const [u, v, w, d] of wingRails.slice(0, 4)) {
    const n = Math.ceil(Math.max(w, d) / 1.97)
    const at = (t, h) => [u + (w > d ? (t - 0.5) * w : 0), h, v + (w > d ? 0 : (t - 0.5) * d)]
    for (let i = 0; i <= n; i++) {
      const [x, , z] = at(i / n, 0)
      box(x, 0.555, z, 0.291, 1.113, 0.291, 0xb59e87)
      box(x, 1.149, z, 0.352, 0.083, 0.351, 0x69615a)
      for (let j = 1; j < 8; j++) box(x, 0.113 + j * 0.124, z, 0.296, 0.012, 0.296, 0x998873)
    }
    for (const h of [0.164, 0.936, 1.033]) tube(at(0, h), at(1, h))
    for (let i = 1; i < n * 15; i++) tube(at(i / (n * 15), 0.169), at(i / (n * 15), 1.027), 0.013)
  }
  for (const [x] of wingRails.slice(4)) {
    for (let i = 0; i < 3; i++)
      tube(
        [x, -f.rise * i * 3 - 0.03, f.top + i * 0.99],
        [x, 0.971 - f.rise * i * 3, f.top + i * 0.99],
        0.031,
      )
    tube([x, 0.971, f.top], [x, 0.971 - f.rise * f.count, f.top + f.run * f.count], 0.033)
  }
  const g = bankStairs,
    low = footStairs
  const left = f.u - f.w / 2
  const y = landing - wingDeck,
    bottom = y - g.count * g.rise
  const back = f.top + f.count * f.run
  const front = g.v + g.w / 2
  // The raised walkway bends into the short stair at the entrance.
  const bench = (l, r, start, end, h) => {
    box((l + r) / 2, h - 1.103, (start + end) / 2, r - l, 2.206, end - start, 0x766353)
    slab(l, h + 0.01, start, r - l, end - start, 0xbcb5ad)
  }
  bench(left, g.top, back, front, y)
  bench(f.u + f.w / 2, g.top, g.v - g.w / 2, back, y)
  const bottomStart = g.top + g.count * g.run
  bench(bottomStart, low.top, low.v - low.w / 2, low.v + low.w / 2, bottom)
  for (const flight of [g, low]) {
    const start = flight === g ? y : bottom
    const { run, w, v, count, rise } = flight
    for (let i = 1; i <= count; i++) {
      const u = flight.top + run * (i - 0.5),
        top = start - i * rise
      box(u, top - 0.819, v, run, 1.63, w, 0x867d74)
      box(u, top - 0.04, v, run - 0.011, 0.08, w + 0.046, 0xaca49b)
      box(u + run / 2 - 0.04, top - 0.026, v, 0.082, 0.055, w + 0.054, 0xc1b9a9)
      slab(u - run / 2 + 0.007, top + 0.009, v - w / 2, run - 0.086, w, 0xbfb4a8)
    }
  }
  const globe = (x, h, z) => {
    tube([x, h - 0.08, z], [x, h + 0.078, z], 0.078, metal)
    for (let i = -3; i <= 3; i++) {
      const base = h + 0.19 + i * 0.04
      tube([x, base - 0.02, z], [x, base + 0.02, z], Math.sqrt(0.021 - 0.0016 * i * i), 0xf5f1de)
    }
  }
  const endPier = (u, v, y, h, w) => {
    const origin = p(u, 0, v)
    const { local: face } = frame(origin.x, origin.y, origin.z, wing.a - PI / 2)
    tile(face, -w / 2, w / 2, y, y + h, w / 2 + 0.009)
  }
  for (const [u, v] of [
    [25.05, 3.91],
    [27.67, 3.91],
    [30.55, 3.91],
    [33.05, 3.91],
    [35.8, 3.91],
  ])
    globe(u, 1.188, v)
  // Brick retaining walls with a red lower course, low sloping copings
  // and iron balusters along the raised landing and the main flight.
  for (const side of [-1, 1]) {
    const z = g.v + side * 1.49,
      l = side < 0 ? 33.09 : left
    const edge = z + 0.136 * side
    tile(p, l, g.top, y - 2.21, y - 0.28, edge, true)
    tile(p, l, g.top, y - 0.28, y + 0.24, edge)
    box((l + g.top) / 2, y + 0.094, z, g.top - l, 0.291, 0.236, 0xb5a187)
    box((l + g.top) / 2, y + 0.258, z, g.top - l, 0.061, 0.282, 0x967e68)
    const n = Math.ceil((g.top - l) / 2.1)
    for (let i = 0; i <= n; i++) {
      const x = l + ((g.top - l) * i) / n
      box(x, y + 0.692, z, 0.366, 1.39, 0.359, 0xb9a387)
      tile(p, x - 0.183, x + 0.183, y, y + 1.38, z + side * 0.184)
      endPier(x, z, y, 1.38, 0.366)
      box(x, y + 1.39, z, 0.396, 0.066, 0.41, 0xd0baa0)
      globe(x, y + 1.426, z)
    }
    for (const h of [0.39, 1.027, 1.148]) tube([l, y + h, z], [g.top, y + h, z])
    for (let i = 0; i < n * 12; i++) {
      const x = l + ((g.top - l) * i) / (n * 12)
      tube([x, y + 0.34, z], [x, y + 1.16, z], 0.013)
    }
    for (let i = 0; i < g.count; i++) {
      const x = g.top + i * g.run,
        h = y - i * g.rise + 0.31
      box(x + g.run / 2, h - 0.96, z, g.run + 0.003, 1.92, 0.237, 0xa9957b)
      for (const s of [-1, 1]) tile(p, x, x + g.run, h - 1.89, h, z + s * 0.123)
      box(x + g.run / 2, h + 0.019, z, g.run, 0.052, 0.262, 0xd2c4bb)
    }
    box(bottomStart, bottom + 0.581, z, 0.414, 1.173, 0.417, 0xa69278)
    tile(p, bottomStart - 0.205, bottomStart + 0.205, bottom, bottom + 1.16, z + side * 0.213)
    endPier(bottomStart, z, bottom, 1.16, 0.417)
    box(bottomStart, bottom + 1.188, z, 0.437, 0.069, 0.447, 0xdcc9a9)
    globe(bottomStart, bottom + 1.22, z)
  }
  for (const z of [g.v - 1.287, g.v + 0.57, g.v + 1.287]) {
    for (const h of [0.837, 0.976]) tube([g.top, y + h, z], [bottomStart, bottom + h, z], 0.029)
    for (let i = 0; i <= g.count; i += 2) {
      const x = g.top + i * g.run,
        h = y - g.rise * i
      tube([x, h - 0.123, z], [x, h + 0.992, z], 0.027)
    }
  }
  const origin = p(35.86, 0, 0)
  const { local: side } = frame(origin.x, origin.y, origin.z, wing.a - PI / 2)
  tile(side, -3.96, 0, -2.84, -0.815, 0.013, true)
  tile(side, -3.96, 0, -0.815, -0.056, 0.013)
  tile(p, 25, 35.85, -1.89, -0.815, 3.973, true)
  tile(p, 25, 35.85, -0.815, -0.097, 3.973)
}

export function roadsidePine({ H, frame, rod, plants }, x, z, h, u) {
  const foot = H(x, z)
  const { local: p } = frame(x, foot, z, u)
  const lean = 0.024 * h
  const trunk = (t) => p(lean * t, h * t, 0.037 * t)
  rod(trunk(-0.02), trunk(0.45), 0.164, 0x694932)
  rod(trunk(0.44), trunk(0.67), 0.111, 0x6c5039)
  rod(trunk(0.66), trunk(0.86), 0.061, 0x765438)
  rod(p(0, -0.14, 0), p(lean * 0.29, h * 0.269, 0.009), 0.19, 0x4c4134)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.43 + u,
      y = h * (0.394 + 0.048 * i)
    const reach = 1.65 - 0.083 * i
    const end = p(lean + reach * cos(a), y + 0.63, reach * sin(a))
    rod(trunk(y / h), end, 0.053 - 0.003 * i, 0x634832)
    if (i >= 4) {
      const size = h * (0.22 - i * 0.012)
      plants.shrubs.push(end.x, end.y - size * 0.31, end.z, size, 8 + (i % 4), 0.31, 0.54, 0.42)
    }
  }
  plants.trees.push([x, z, h * 0.69, -3, h * 0.38])
  for (let k = 0; k < 6; k++) {
    const t = k * 2.4 + u
    const a = 1.6 * cos(t),
      b = 1.6 * sin(t)
    const y = h * (0.45 + 0.04 * k)
    rod(trunk(y / h), p(a, y + 0.83, b), 0.064, 0x68482f)
    // Centre needles on the end of the branch, without a second trunk.
    const end = p(a, y + 0.83, b)
    const size = h * (0.24 - 0.01 * k)
    plants.trees.push([end.x, end.z, size, 8 + (k % 4), end.y - H(end.x, end.z) - size * 0.42])
  }
}

export function wingGround({ H, strip, gravel, downhill, apron, plants, rod, frame, roadLookup, cable }) {
  const lane = (points, w, h, colour, batch = gravel) =>
    strip(
      batch,
      points.map(([u, v]) => wing.point(u, v)),
      w,
      h,
      colour,
      5.1,
    )
  lane(
    [
      [-4.5, 40.1],
      [-4.5, 27.7],
      [-1.4, 16.4],
      [-0.4, 10.4],
      [2.9, 5.4],
      [7, 3.9],
      [18.6, 3.73],
    ],
    7.7,
    0.09,
    0xac9080,
    downhill,
  )
  lane(
    [
      [-3, 31.4],
      [4.31, 33.51],
      [10.72, 35.12],
      [16.7, 37.6],
    ],
    9.51,
    0.059,
    0x9f8778,
    downhill,
  )
  lane(
    [
      [-3.1, 29.31],
      [-0.65, 37.49],
      [0.3, 42.1],
    ],
    13.41,
    0.081,
    0xb49686,
    downhill,
  )
  lane(
    [
      [0.61, 1.67],
      [13, 1.57],
      [22.38, 1.63],
      [24.9, 1.91],
    ],
    3.81,
    0.073,
    0xa59082,
  )
  lane(
    [
      [12.89, 1.32],
      [15.53, 1.36],
    ],
    2.82,
    0.094,
    0xbab3a6,
    apron,
  )
  // The loading lane passes below the bar basement. A timber pole
  // carries a single low span across the shuttered end of the building.
  lane(
    [
      [45.47, 6.7],
      [45.47, -1.2],
      [45.58, -21.47],
      [45.87, -36.52],
    ],
    2.65,
    0.086,
    0xa48e81,
  )
  lane(
    [
      [47.57, 0.41],
      [47.57, 9.19],
    ],
    2.419,
    0.097,
    0xc3bbb4,
    apron,
  )
  const { local: p } = frame(wing.x, 0, wing.z, wing.a)
  const pole = H(...wing.point(46.22, -21.46))
  rod(p(46.22, pole - 0.28, -21.46), p(46.22, pole + 7.44, -21.46), 0.115, 0x81654d)
  const tip = p(46.22, pole + 7.22, -21.46)
  const end = p(wing.w + 0.35, wingDeck + 4.705, -0.11)
  let prev = end
  for (let i = 1; i <= 18; i++) {
    const pt = end.clone().lerp(tip, i / 18)
    pt.y -= 0.51 * sin((i * PI) / 18)
    cable(prev, pt, 0x37302f)
    prev = pt
  }
  for (let i = 0; i < 810; i++) {
    const u = 53.78 + 13.2 * (0.5 + 0.5 * sin(i * 1.863)),
      v = -12.1 + 15.79 * cos(i * 1.471)
    const [x, z] = wing.point(u, v)
    if (roadLookup.blocked(x, z, null, 1.02)) continue
    plants.meadow.push(x, H(x, z) - 0.05, z, 0.357 + 0.186 * cos(i * 8.71))
    if (i % 4 === 1) plants.flowers.push(x, H(x, z) - 0.035, z, 0.46 + 0.15 * cos(i))
  }
  // Gravel on the verge and the short curved kerb at the shop.
  lane(
    [
      [-0.61, 16.4],
      [6.2, 19.12],
      [23.32, 29.12],
      [25.72, 31.91],
    ],
    3.1,
    0.078,
    0x898583,
    downhill,
  )
  const border = [
    [8.46, 41.92],
    [11.79, 40.57],
    [14.57, 40.71],
    [16.61, 41.37],
    [19.83, 43.77],
    [21.6, 45.94],
  ]
  lane(border, 2.36, 0.087, 0xa29d93)
  for (const s of [-1, 1])
    strip(
      apron,
      border.map(([u, v]) => wing.point(u, v)),
      0.177,
      0.146,
      0xc6bfb4,
      2,
      s * 1.209,
    )
  // Pines on the rise have bare lower trunks. Keep the entrance visible
  // underneath their crowns, and leave both paths clear.
  for (const [u, v, h] of wingPines) {
    const [x, z] = wing.point(u, v)
    roadsidePine({ H, frame, rod, plants }, x, z, h, u)
  }
  for (const [u, v, h] of [
    [26.2, 38.8, 7],
    [27.7, 37.74, 6.2],
    [-8.87, 6.8, 9.3],
    [-9.21, 4.6, 8.43],
    [46.7, 9.2, 8.4],
    [43.3, 10.5, 6.3],
  ]) {
    const [x, z] = wing.point(u, v)
    plants.trees.push([x, z, h, h > 8 ? 1 : -2])
  }
  for (let i = 0; i < 1370; i++) {
    const u = 17.1 + 29.3 * sin(i * 1.817),
      v = 21.4 + 16.2 * sin(i * 0.35)
    const [x, z] = wing.point(u, v)
    if (u > 33 && v > 24) continue
    if (roadLookup.blocked(x, z, null, 0.97) || v < 7 || (v > 32 && u < 27) || (u > 28 && v < 9.4)) continue
    plants.meadow.push(x, H(x, z) - 0.045, z, 0.278 + 0.137 * sin(i * 1.74))
    if (i % 3 === 0) plants.flowers.push(x, H(x, z) - 0.027, z, 0.289 + 0.117 * cos(i))
    if (i % 5 === 0 && (u < -2 || u > 36 || v < 13) && !(u > 26 && u < 48 && v < 9))
      plants.shrubs.push(x, H(x, z) - 0.11, z, 0.986 + 0.34 * sin(i), 6, 0.45, 0.72, 0.44)
  }
}

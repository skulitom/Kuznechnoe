import { club, clubPoint, hallBirches } from './plazas.js'

// Panel courses on the refurbished Gagarina flank. The brick entrance
// on the square retains the earlier photograph. Do not bake a panorama
// into the mesh. Use the existing concrete and hall glass for detail.
function cladding(surface, concrete) {
  return surface(960, 720, (c, w, h) => {
    c.fillStyle = '#524a42'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 6; i++) {
        const x = i * 160,
          y = j * 120
        const shade = 252 - ((i * 47 + j * 19 + i * j * 3) % 12)
        c.fillStyle = '#fff'
        c.fillRect(x + 1, y + 1, 158, 118)
        c.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')'
        c.fillRect(x + 3, y + 3, 156, 116)
        c.fillStyle = '#00000015'
        c.fillRect(x + 2, y + 116, 155, 3)
      }
    c.globalCompositeOperation = 'multiply'
    c.globalAlpha = 0.23
    c.drawImage(concrete, 0, 0, w, h)
  })
}

export function hallWing({ frame, scene, rod, H, assets, surface, Batch, plants }, wall, pave) {
  const { width, angle, floor } = club,
    [x, z] = clubPoint(width, 0)
  const { box, local } = frame(x, floor, z, angle - Math.PI / 2)
  const [rx, rz] = clubPoint(width, -39.3)
  const rear = frame(rx, floor, rz, angle - Math.PI)
  const tiles = new Batch()
  const sand = 0xf4dfba,
    brown = 0x784b40,
    stone = 0x79716b,
    trim = 0x4a3c37,
    iron = 0x4b4745,
    white = 0xe7dfce
  // Left to right in the May 2019 street view, in metres from
  // the front corner. The lower roof starts at 9.85.
  function skin(point, a, b, lo, hi, color, depth = 0.021) {
    tiles.face([point(a, lo, depth), point(b, lo, depth), point(b, hi, depth), point(a, hi, depth)], color, [
      a / 5.28,
      lo / 3.72,
      b / 5.28,
      lo / 3.72,
      b / 5.28,
      hi / 3.72,
      a / 5.28,
      hi / 3.72,
    ])
  }
  for (const [pt, a, b, h] of [
    [local, 0.012, 9.85, 10.71],
    [local, 9.85, 39.3, 6.84],
    [rear.local, 0, width - 16.06, 6.84],
    [rear.local, width - 16.06, width, 10.28],
  ]) {
    skin(pt, a, b, -1.65, 0.13, stone)
    skin(pt, a, b, 0.13, 0.91, brown)
    skin(pt, a, b, 0.91, h, sand)
  }
  skin(local, 9.85, 39.3, 3.39, 4.01, brown, 0.031)
  skin(local, 38.54, 39.3, 0.91, 6.84, brown, 0.034)
  skin(rear.local, 0, 0.74, 0.91, 6.84, brown, 0.034)
  tiles.finish(scene, cladding(surface, assets.concrete_wall_004.image))
  for (const u of [5.52, 20.7]) {
    rear.box(u, 0.11, 0.098, 1.12, 0.66, 0.19, 0x817b72)
    rear.box(u, 0.11, 0.207, 0.95, 0.51, 0.044, 0x484844)
    for (let k = 0; k < 6; k++) rear.box(u, -0.076 + 0.075 * k, 0.239, 0.89, 0.028, 0.034, 0x736e60)
  }
  const post = (a, b, r = 0.018, c = iron) => rod(local(...a), local(...b), r, c)
  function light(u, y, i, bars) {
    box(u, y, 0.067, 2.015, 2.16, 0.134, trim)
    box(u, y, 0.145, 1.82, 1.966, 0.06, white)
    // Separate panes recessed behind the white transoms. Alternate
    // samples from the reflected tree line and the hall curtains.
    const tx = [148, 217, 286, 356, 424, 491, 558, 627][i % 8]
    wall.add(
      (s, t) => local(u - 0.838 + 1.676 * s, y + 0.903 - 1.806 * t, 0.178),
      (s, t) => [tx + 54 * s, (i % 3 === 1 ? 133 : 255) + 48 * t],
    )
    for (const r of [-0.294, 0.294]) box(u + r, y, 0.193, 0.052, 1.84, 0.053, white)
    box(u, y + 0.429, 0.198, 1.742, 0.061, 0.054, white)
    box(u, y - 1.018, 0.197, 2.016, 0.075, 0.33, 0xc5bfb2)
    box(u, y - 1.09, 0.095, 2.04, 0.056, 0.14, 0x735e52)
    if (bars) {
      for (const sign of [-1, 1])
        for (let j = -5; j <= 5; j++) {
          const start = Math.max(-0.83, -0.905 - j * 0.311),
            end = Math.min(0.83, 0.905 - j * 0.311)
          post(
            [u + start, y + sign * (start + j * 0.311), 0.261],
            [u + end, y + sign * (end + j * 0.311), 0.261],
            0.011,
            0x595553,
          )
        }
    }
  }
  const bays = [11.42, 14.53, 17.43, 20.32, 23.23, 28.84, 31.7, 34.48]
  for (const [i, u] of bays.entries()) {
    light(u, 5.376, i, false)
    if (i !== 5) light(u, 2.115, i + 3, i > 5)
  }
  for (const u of [5.85, 7.45]) {
    box(u, 1.83, 0.061, 1.12, 1.17, 0.121, trim)
    box(u, 1.83, 0.136, 0.914, 0.964, 0.048, 0x363636)
    box(u, 1.273, 0.12, 1.147, 0.086, 0.291, white)
  }
  for (const [a, count, h] of [
    [1.32, 8, 8.01],
    [25.1, 7, 5.84],
  ]) {
    box(a + (count - 1) * 0.127, h / 2 + 0.91, 0.077, count * 0.254, h, 0.12, 0x3d3331)
    for (let j = 0; j < count; j++) box(a + j * 0.254, h / 2 + 0.91, 0.231, 0.093, h, 0.395, 0x835c49)
    box(a + (count - 1) * 0.127, 3.67, 0.24, count * 0.254, 0.137, 0.34, trim)
  }

  // Steel door under a shallow rain hood, downpipes and roof access.
  const door = 28.74
  box(door, 1.245, 0.074, 1.85, 2.53, 0.143, 0x231f1c)
  for (const d of [-0.38, 0.38]) {
    box(door + d, 1.189, 0.151, 0.744, 2.336, 0.068, 0x543d36)
    box(door + d, 1.241, 0.185, 0.66, 2.068, 0.018, 0x49322b)
  }
  post([door + 0.113, 0.944, 0.243], [door + 0.113, 1.294, 0.243], 0.023, 0xa59883)
  for (const y of [0.954, 1.279]) post([door + 0.113, y, 0.18], [door + 0.113, y, 0.246])
  box(door, 2.572, 0.621, 2.37, 0.092, 1.36, 0x413d3b)
  for (const side of [-1, 1]) {
    const u = door + side * 1.059
    post([u, 2.076, 0.058], [u, 2.54, 1.096], 0.032)
  }
  box(door, -0.101, 0.702, 2.44, 0.258, 1.422, 0xa9a196)
  for (const u of [12.49, 24.31, 36.29]) {
    post([u, 0.28, 0.193], [u, 6.57, 0.193], 0.076, 0x857e76)
    post([u, 0.28, 0.193], [u, 0.159, 0.432], 0.076, 0x786e66)
    post([u, 6.53, 0.193], [u, 6.89, 0.266], 0.099, iron)
    for (let k = 0; k < 4; k++) box(u, 0.624 + k * 1.887, 0.143, 0.176, 0.044, 0.25, iron)
  }
  box(24.56, 6.907, 0.156, 29.55, 0.145, 0.19, iron)
  for (const u of [37.27, 38.04]) {
    post([u, 3.44, 0.362], [u, 7.9, 0.362], 0.029)
    for (let k = 0; k < 4; k++) post([u, 3.61 + 0.997 * k, 0.03], [u, 3.61 + 0.997 * k, 0.38], 0.024)
    post([u, 7.9, 0.362], [u, 7.9, -0.451], 0.029)
    post([u, 7.9, -0.451], [u, 7.13, -0.451], 0.029)
  }
  for (let j = 0; j < 15; j++) post([37.26, 3.537 + j * 0.297, 0.36], [38.05, 3.537 + j * 0.297, 0.36], 0.019)
  for (const u of [14.1, 23.98, 33.43]) {
    box(u, 7.59, -2.441, 0.931, 0.991, 0.935, 0x655f54)
    box(u, 8.126, -2.441, 1.136, 0.12, 1.183, iron)
    for (let k = 0; k < 4; k++) box(u, 7.68 + k * 0.09, -1.947, 0.842, 0.044, 0.072, 0x393935)
    box(u, 10.94, -20.351, 1.04, 0.98, 0.84, 0x97928c)
  }
  pave(width - 0.14, -38.94, 29.55, -10.84, 0x8a8682, 0.064)
  pave(width - 0.14, -10.84, 25.73, -0.1, 0x888479, 0.064)
  const y = (d, w) => H(...clubPoint(width + w, -d)) - floor
  for (let i = 0; i < 10; i++) box(0.592 + i, y(0.592 + i, 1.18) + 0.108, 1.18, 0.985, 0.192, 0.138, 0xb5ad9d)
  for (let i = 0; i < 14; i++) box(door - 0.935 + 0.143 * i, 0.032, 0.978, 0.025, 0.012, 0.57, iron)
  growBirches({ scene, assets, plants, surface, Batch, frame, rod, H })
}

// Thin, horizontal lenticels and peeling bark over a darker fissured
// base. Sample a full circumference on each trunk to avoid aligned bands.
function birchBark(surface, texture, rand) {
  return surface(384, 1536, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, '#b9afa0')
    gradient.addColorStop(0.71, '#ede8d8')
    gradient.addColorStop(0.92, '#aaa48f')
    gradient.addColorStop(1, '#615a4d')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    c.globalAlpha = 0.32
    c.globalCompositeOperation = 'multiply'
    for (let i = 0; i < 4; i++) c.drawImage(texture, 0, i * 384, 384, 384)
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
    for (let j = 0; j < 2100; j++) {
      const x = w * rand(),
        y = h * rand(),
        l = 1 + rand() ** 3 * 41
      c.fillStyle = j % 2 ? '#4a453e70' : '#f8f5e686'
      c.fillRect(x, y, l, 1 + rand() * 2.3)
      if (j % 13 === 0) {
        c.strokeStyle = '#493f36bc'
        c.lineWidth = 1 + rand() * 5
        c.beginPath()
        c.moveTo(x - 7, y - 5)
        c.lineTo(x, y - 2)
        c.lineTo(x + l * 0.75, y)
        c.lineTo(x + l + 10, y - 3)
        c.stroke()
      }
    }
    for (let i = 0; i < 308; i++) {
      let x = w * rand(),
        y = h - 450 * rand() ** 3
      c.fillStyle = i % 3 ? '#372f2993' : '#8f847570'
      for (let k = 0; k < 21; k++) {
        c.fillRect(x, y, 2 + rand() * 6, 5 + rand() * 8)
        x += rand() * 7 - 3.5
        y += 4
      }
    }
  })
}

function growBirches({ scene, assets, plants, surface, Batch, frame, rod, H }) {
  let seed = 1837
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
  const bark = new Batch()
  for (const [i, [u, w, h]] of hallBirches.entries()) {
    const [x, z] = clubPoint(u, w)
    const { local: p } = frame(x, H(x, z), z, i * 2.399)
    const r = 0.096 + rand() * 0.093,
      lean = (rand() - 0.41) * 0.119
    const trunk = (y) => p(y * lean + Math.sin(y * 1.31) * 0.059, y, y * 0.018 + 0.098 * Math.sin(y * 0.79))
    const ring = (y, k) => {
      const a = k * 0.2 * Math.PI,
        t = r * (1.039 - (0.94 * y) / h + 0.84 * Math.exp(-3.14 * Math.max(y, 0)))
      const q = trunk(y)
      q.x += Math.cos(a) * t
      q.z += Math.sin(a) * t
      return q
    }
    const bands = [-0.18, 0.07, 0.44, 1.26, 2.3, 3.14, 4.36, 5.83, 7.04, h * 0.67, h * 0.85, h * 0.98]
    for (let j = 1; j < bands.length; j++) {
      const a = bands[j - 1],
        b = bands[j],
        y = Math.min(0.99, a / (0.7 * h)),
        t = Math.min(1, b / (0.7 * h))
      for (let k = 0; k < 10; k++) {
        const l = k / 10 + i * 0.377,
          d = l + 0.1
        bark.face([ring(a, k), ring(b, k), ring(b, k + 1), ring(a, k + 1)], 0xf4f0e9, [
          l,
          y,
          l,
          t,
          d,
          t,
          d,
          y,
        ])
      }
    }
    const crowns = []
    for (let j = 0; j < 13; j++) {
      const a = j * 2.399 + rand() * 0.65,
        y = 1.94 + (j + 0.63 * rand()) * 0.057 * h,
        b = trunk(y),
        span = 0.772 + rand() * 1.957
      const reach = (pt, a, d, dy) => {
        const q = pt.clone()
        q.x += Math.cos(a) * d
        q.y += dy
        q.z += Math.sin(a) * d
        return q
      }
      const elbow = reach(b, a, 0.35 * span, 0.29 + rand() * 0.96)
      const tip = reach(elbow, a + 0.74 * (rand() - 0.5), span * 0.63, 0.45 + rand() * 0.9)
      const size = r * (0.159 + rand() * 0.212)
      rod(b, elbow, size, 0x675f52)
      rod(elbow, tip, size * 0.64, 0x584b3e)
      for (const sign of [-1, 1]) {
        const branch = a + sign * (0.54 + 0.83 * rand())
        const knot = reach(tip, branch, 0.44 + rand() * 0.76, 0.065 + 0.73 * rand())
        rod(tip, knot, size * 0.394, 0x534b43)
        rod(knot, reach(knot, branch - 0.51, 0.55, 0.47 - rand()), 0.008, 0x5a5046)
        rod(knot, reach(knot, branch + 0.28, 0.62, -0.23 - rand() * 0.51), 0.007, 0x534939)
        rod(elbow, reach(elbow, branch, 0.52, 0.13 + rand() * 0.96), size * 0.36, 0x61564c)
      }
      if (j > 0) {
        const drop = 1.14 + rand() * 0.62, size = h * (0.17 + 0.13 * rand())
        crowns.push([tip.x, tip.y - drop, tip.z, size, drop / size])
      }
    }
    const top = trunk(0.61 * h)
    crowns.push([top.x, top.y, top.z, h * 0.407, 0])
    plants.trees.push([x, z, h, i % 2, 0, crowns])
    for (let j = 0; j < 130; j++) {
      const a = rand() * 6.283,
        t = 0.28 + rand() * 1.37
      const px = x + Math.cos(a) * t,
        pz = z + Math.sin(a) * t
      plants.meadow.push(px, H(px, pz) - 0.028, pz, 0.07 + rand() * 0.189)
    }
  }
  bark.finish(scene, birchBark(surface, assets.concrete_moss.image, rand), {}, true)
}

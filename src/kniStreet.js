import * as T from 'three'
import { cornerPoint } from './crossroads.js'
import { highwayTrees, kniTrees, kniStop, notice, seats, litterBins, gardenSpans, shelterPad } from './kniPlan.js'

// The stop's position, furniture and nearby fences are mapped. The steel
// frame, sheeting, colours and notices are an interpretation of a roadside
// shelter. The type on the signs is drawn locally.
function stopArtwork(surface) {
  const atlas = surface(1024, 1024, (c, w, h) => {
    let seed = 137
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const rect = (colour, x, y, a, b) => {
      c.fillStyle = colour
      c.fillRect(x, y, a, b)
    }
    const label = (label, x, y, size, colour = '#ebece4') => {
      c.font = 'bold ' + size + 'px Arial'
      c.textAlign = 'center'
      c.fillStyle = colour
      c.fillText(label, x, y)
    }
    rect('#1d547f', 0, 0, w, 164)
    c.strokeStyle = '#efeee3'
    c.lineWidth = 5
    c.strokeRect(10, 10, 1004, 143)
    label('КУЗНЕЧНОЕ   КНИ', 512, 116, 101)
    rect('#204c98', 0, 170, 300, 426)
    rect('#f6f5ec', 22, 192, 256, 253)
    rect('#21252a', 50, 260, 200, 92)
    rect('#21252a', 53, 253, 188, 81)
    for (let i = 0; i < 5; i++) rect('#f4f4ed', 57 + i * 38, 265, 33, 39)
    for (const x of [88, 211]) {
      c.fillStyle = '#21252a'
      c.beginPath()
      c.arc(x, 351, 17, 0, Math.PI * 2)
      c.fill()
    }
    // Painted sheet with rain streaks and a dirt line above the lower rail.
    const g = c.createLinearGradient(0, 178, 0, 591)
    g.addColorStop(0, '#738c95')
    g.addColorStop(0.22, '#a4babc')
    g.addColorStop(0.76, '#c7cfc8')
    g.addColorStop(1, '#797f77')
    rect(g, 310, 170, 714, 425)
    for (let j = 0; j < 1300; j++) {
      const x = 310 + rand() * 714
      rect('rgba(49,46,34,.056)', x, 170, rand() * 3, 58 + rand() * 342)
      rect('rgba(65,49,34,.071)', x, 590 - rand() ** 3 * 131, rand() * 4, 135)
    }
    for (let i = 0; i < 22; i++) {
      const x = 316 + 32 * i
      rect('rgba(49,57,61,.29)', x, 170, 4, 425)
      rect('rgba(250,253,250,.32)', x + 4, 170, 3, 425)
    }
    for (const y of [185, 381, 570])
      for (let j = 0; j < 11; j++) {
        rect('#47524e', 324 + j * 64, y, 4, 4)
        rect('#cee0d5', 324 + j * 64, y, 3, 2)
      }
    rect('#31594e', 0, 602, 740, 422)
    label('ОБЪЯВЛЕНИЯ', 370, 670, 52)
    function sheet(x, y, width, height, title) {
      rect('#353e3c', x + 2, y + 3, width, height)
      rect(['#e5e4db', '#dfd8b9', '#dadad9', '#dbd6cc'][Math.floor(rand() * 4)], x, y, width, height)
      if (title) label(title, x + width / 2, y + height * 0.14, width * 0.102, '#3d4145')
      for (let j = 0; j < 11; j++)
        rect(
          j === 0 ? '#434850' : '#777571',
          x + 0.09 * width,
          y + height * (0.18 + 0.068 * j),
          width * (0.48 + 0.36 * rand()),
          1.9,
        )
    }
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 6; i++) {
        c.save()
        c.translate(25 + i * 116 + rand() * 10, 693 + j * 162 + rand() * 9)
        c.rotate(0.11 * (rand() - 0.5))
        sheet(0, 0, 96 + rand() * 12, 122 + rand() * 27, '')
        c.restore()
      }
    rect('#475052', 748, 602, 276, 422)
    sheet(760, 618, 248, 382, 'АВТОБУС')
    // Weathering, including on the enamel signs.
    for (let j = 0; j < 94000; j++) {
      rect(
        rand() < 0.47 ? 'rgba(42,38,29,.088)' : 'rgba(245,237,208,.09)',
        w * rand(),
        h * rand(),
        1 + rand() * 3,
        rand() * 3,
      )
    }
  })
  atlas.wrapS = atlas.wrapT = T.ClampToEdgeWrapping
  return atlas
}

export function kniStreet({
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
}) {
  const art = new Batch()
  const teal = 0x315a61,
    steel = 0x6f7774,
    oxide = 0x70594a,
    trim = 0x384745
  function panel(local, u, v, w, width, height, [a, b, c, d], side = 1, tint = 0xffffff) {
    const pt = (x, y) => local(u + side * x * width * 0.5, v + height * 0.5 * y, w)
    art.face(
      [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)],
      tint,
      [a, 1024 - d, c, 1024 - d, c, 1024 - b, a, 1024 - b].map((n) => n / 1024),
    )
  }
  const [x, z, yaw] = kniStop
  const y = H(x, z) + shelterPad.rise
  const { local, box } = frame(x, y, z, yaw)
  const steelSheet = [314, 176, 1017, 587]
  // A continuous landing running out to the bus door, then the low kerb.
  const ground = (u, w) => {
    const p = local(u, 0, w)
    return [p.x, p.z]
  }
  pad(
    asphalt,
    [ground(-4.6, -1.34), ground(-5.85, 3.97), ground(6.3, 4.34), ground(4.1, -1.34)],
    0.071,
    0xa69f91,
  )
  for (let i = -5; i < 5; i++) {
    const [a, b] = ground(i + 0.5, 3.89)
    frame(a, H(a, b), b, yaw).box(0, 0.032, 0, 0.992, 0.162, 0.18, i % 3 ? 0xb9b4a9 : 0x97938b)
  }
  box(0, -0.194, 0, 5.26, 0.39, 2.229, 0x8c8d84)
  box(0, -0.035, 0, shelterPad.width, 0.07, shelterPad.depth, 0xb6b1a4)
  // Joints and rusty mounting plates on the raised concrete pad.
  for (const u of [-1.325, 0, 1.325]) box(u, 0.002, 0, 0.012, 0.005, 2.245, 0x79766c)
  for (const u of [-2.34, 2.34])
    for (const w of [-0.88, 0.72]) {
      box(u, 0.013, w, 0.225, 0.025, 0.202, oxide)
      for (const k of [-1, 1]) box(u + 0.078 * k, 0.032, w + 0.069, 0.031, 0.033, 0.029, steel)
    }
  for (const u of [-2.34, -1.17, 0, 1.17, 2.34]) {
    box(u, 1.21, -0.88, 0.085, 2.42, 0.087, teal)
    box(u, 0.114, -0.88, 0.154, 0.225, 0.148, trim)
  }
  for (const side of [-1, 1]) {
    const u = side * 2.34
    box(u, 1.24, 0.72, 0.095, 2.48, 0.095, teal)
    box(u, 0.114, 0.72, 0.167, 0.225, 0.154, trim)
    box(u, 2.33, -0.05, 0.08, 0.094, 1.87, teal)
    box(u, 1.12, -0.076, 0.032, 1.94, 1.52, 0x8a9d9b)
    const end = frame(x + Math.cos(yaw) * u, y, z + Math.sin(yaw) * u, yaw + Math.PI / 2)
    for (const k of [-1, 1]) panel(end.local, -0.076, 1.12, k * 0.018, 1.515, 1.94, steelSheet, k)
    for (const h of [0.155, 1.0, 2.106]) box(u, h, -0.076, 0.07, 0.058, 1.55, teal)
    rod(local(u, 2.33, -0.8), local(u, 2.49, 1.04), 0.049, teal)
  }
  for (const s of [-1, 1]) {
    for (const k of [-1, 1])
      panel(local, s * 1.17, 1.16, -0.886 + k * 0.022, 2.33, 2, steelSheet, k, k < 0 ? 0xc3c3c3 : 0xcccccc)
  }
  for (const h of [0.18, 1.04, 2.14]) box(0, h, -0.885, 4.75, 0.076, 0.079, teal)
  for (const u of [-2.18, 2.18])
    rod(local(u, 1.96, 0.73), local(u - 0.44 * Math.sign(u), 2.439, 0.73), 0.025, teal)
  const up = (w) => 2.403 + 0.076 * w
  const roof = (a, b, c, d, dy) => [
    local(a, up(c) + dy, c),
    local(a, up(d) + dy, d),
    local(b, up(d) + dy, d),
    local(b, up(c) + dy, c),
  ]
  tops.face(roof(-2.61, 2.61, -1.16, 1.18, 0.045), 0x768a8c)
  solid.face(roof(-2.61, 2.61, -1.16, 1.18, 0.031), 0x566865)
  for (let i = -16; i <= 16; i++) {
    const a = i * 0.159
    rod(local(a, up(-1.16) + 0.048, -1.16), local(a, up(1.18) + 0.048, 1.18), 0.019, 0x9aabab)
  }
  for (const end of [1.18, -1.16]) {
    box(0, up(end) - 0.019, end, 5.24, 0.155, 0.058, teal)
    box(0, up(end) + 0.056, end, 5.266, 0.028, 0.074, steel)
  }
  box(0, 2.449, 1.201, 3.13, 0.523, 0.061, trim)
  panel(local, 0, 2.449, 1.237, 3.08, 0.49, [3, 3, 1021, 160])
  box(1.66, 1.546, -0.799, 0.54, 0.756, 0.048, trim)
  panel(local, 1.66, 1.546, -0.77, 0.49, 0.713, [751, 604, 1020, 1020])
  // Stop sign stands clear of the passenger opening.
  rod(local(-3.67, -0.35, 0.81), local(-3.67, 2.275, 0.81), 0.048, steel)
  box(-3.67, 2.252, 0.81, 0.152, 0.063, 0.111, trim)
  box(-3.67, 2.73, 0.81, 0.64, 0.91, 0.062, 0x647078)
  for (const s of [-1, 1]) panel(local, -3.67, 2.73, 0.81 + s * 0.034, 0.631, 0.9, [2, 172, 297, 592], s)
  shade(x, z, 4.16, 0.52, 2.08, yaw)
  function seat([a, b, t], width = 2.02, dy = 0.081) {
    const f = frame(a, H(a, b) + dy, b, t)
    for (const s of [-1, 1]) {
      const u = s * width * 0.368
      for (const w of [-0.19, 0.18]) f.box(u, 0.087, w, 0.068, 0.693, 0.065, trim)
      f.box(u, 0.38, 0, 0.075, 0.063, 0.53, teal)
      rod(f.local(u, 0.357, -0.213), f.local(u, 0.909, -0.315), 0.029, trim)
    }
    for (let i = 0; i < 4; i++)
      f.box(0, 0.439, i * 0.122 - 0.18, width, 0.051, 0.107, i % 2 ? 0x907058 : 0xa47b54)
    for (let j = 0; j < 3; j++)
      f.box(0, 0.61 + j * 0.115, -0.288 - j * 0.022, width, 0.097, 0.045, j === 0 ? 0x856247 : 0x97704e)
    shade(a, b, width * 0.787, 0.54, 1.003, t)
  }
  seat([...ground(0, -0.45), yaw], 3.76, shelterPad.rise)
  for (const p of seats) seat(p)
  for (const [a, b, t] of litterBins) {
    const f = frame(a, H(a, b), b, t)
    for (const s of [-1, 1]) {
      f.box(s * 0.231, 0.318, 0, 0.045, 0.922, 0.045, teal)
      f.box(0, 0.445, s * 0.189, 0.395, 0.522, 0.029, 0x526c66)
      f.box(0, 0.712, s * 0.189, 0.428, 0.028, 0.052, steel)
      f.box(s * 0.189, 0.445, 0, 0.028, 0.522, 0.365, 0x50635f)
      f.box(s * 0.189, 0.712, 0, 0.054, 0.028, 0.385, steel)
    }
    f.box(0, 0.55, 0, 0.375, 0.045, 0.37, 0x272a27)
    shade(a, b, 0.743, 0.53)
  }
  const [nx, nz, na] = notice
  const board = frame(nx, H(nx, nz), nz, na)
  for (const u of [-1.13, 1.13]) {
    board.box(u, 0.947, 0, 0.078, 2.664, 0.082, trim)
    board.box(u, 0.138, 0, 0.17, 0.41, 0.17, 0x8a8476)
  }
  board.box(0, 1.44, 0, 2.504, 1.49, 0.115, teal)
  board.box(0, 2.23, 0, 2.69, 0.067, 0.465, 0x597378)
  panel(board.local, 0, 1.44, 0.061, 2.408, 1.372, [5, 606, 736, 1020])
  shade(nx, nz, 2.26, 0.26, 1.1, na)
  art.finish(scene, stopArtwork(surface), {}, true)
  // Beyond the verge a low wire fence runs along the two elevated plots.
  // Use continuous inclined rails and narrow vertical gate leaves.
  strip(gravel, [[-88.31, -163.12], [-85.85, -165.37]], 4.37, 0.037, 0xb6b0aa, 3)
  gardenSpans(([a, b, t], length, gate, frontage) => {
    const f = frame(a, 0, b, t),
      r = length * 0.5
    function pt(u, h, w = 0) {
      const p = f.local(u, 0, w)
      p.y = H(p.x, p.z) + h
      return p
    }
    if (frontage) {
      const drive = frontage === 'drive'
      const steel = 0x383c3b
      if (!drive) {
        // Short staggered courses follow the rise of the stone plinth.
        const granite = [0x7e7770, 0x948f80, 0x686358, 0x85817b, 0x78736c]
        const n = Math.ceil(length / 0.51)
        for (let j = 0; j < 3; j++) {
          const shift = (j % 2) * 0.5
          for (let i = 0; i < n + shift; i++) {
            const l = Math.max(0, i - shift), h = Math.min(n, i + 1 - shift)
            const u = -r + (l + h) / 2 * length / n
            const y = pt(u, j * 0.21 - 0.075).y
            f.box(u, y, 0, (h - l) * length / n - 0.006, 0.215, 0.39 + (i % 3) * 0.019,
              granite[(i + 2 * j) % granite.length])
          }
        }
        for (const u of [-r/2, r/2]) f.box(u, pt(u, 0.465).y, 0, r, 0.09, 0.495, 0xb5b1a8)
      }
      rod(pt(-r, -0.17), pt(-r, 1.59), 0.048, steel)
      for (const h of [drive ? 0.104 : 0.55, 1.296, 1.428])
        rod(pt(-r, h), pt(r, h), 0.023, steel)
      const n = Math.ceil(length / 0.18)
      for (let i = 1; i < n; i++) {
        const u = length * i / n - r
        rod(pt(u, drive ? 0.11 : 0.53), pt(u, 1.44), 0.014, steel)
      }
      if (drive) {
        f.box(0, pt(0, 1.357).y, 0, 0.16, 0.07, 0.036, 0x636565)
        for (const u of [-r + 0.062, r - 0.062])
          rod(pt(u, 0.11), pt(u, 1.45), 0.025, steel)
      }
      shade(a, b, length * 0.77, 0.29, 0.66, t)
      return
    }
    const paint = b < -191 ? 0x506858 : 0x405955
    rod(pt(-r, -0.21), pt(-r, 1.533), 0.038, paint)
    for (const h of [0.144, 1.302]) rod(pt(-r, h), pt(r, h), 0.022, paint)
    if (gate) {
      for (const s of [-1, 1]) rod(pt(s * (r - 0.06), 0.11), pt(s * (r - 0.06), 1.368), 0.023, trim)
      rod(pt(-r, 0.14, 0.026), pt(r, 1.3, 0.026), 0.018, steel)
      for (let i = 0; i < 14; i++) {
        const u = length * ((i + 0.5) / 14 - 0.5)
        rod(pt(u, 0.119), pt(u, 1.381), 0.016, paint)
      }
      for (const h of [0.32, 1.19]) rod(pt(-r + 0.06, h), pt(-r + 0.06, h + 0.088), 0.049, oxide)
    } else {
      for (let i = 0; i <= 16; i++) {
        const u = length * (i / 16 - 0.5)
        cable(pt(u, 0.15), pt(u, 1.302), 0x454d48)
      }
      for (let j = 1; j < 7; j++) cable(pt(-r, 0.145 + 0.166 * j), pt(r, 0.145 + 0.166 * j), 0x525853)
    }
    shade(a, b, length * 0.74, 0.19, 0.69, t)
  })
  // Gravel spreads outside the mapped lane opposite the gables. Keep the
  // tyre ruts and pale aggregate below the surface of the through road.
  pad(
    gravel,
    [
      [-154.9, -243.86],
      [-151.4, -251.44],
      [-135.4, -253.07],
      [-128.53, -240.26],
    ],
    0.058,
    0xb5a797,
  )
  pad(
    gravel,
    [
      [-128.53, -240.26],
      [-119.83, -238.99],
      [-111.45, -229.89],
      [-117.3, -224.87],
    ],
    0.061,
    0xb5a695,
  )
  pad(
    gravel,
    [
      [-102.6, -209.42],
      [-97.72, -208.61],
      [-90.03, -202.19],
      [-96.12, -189.73],
    ],
    0.058,
    0xb0a291,
  )
  pad(
    gravel,
    [
      [-111.64, -212.34],
      [-103.68, -213.31],
      [-95.12, -201.53],
      [-101.02, -192.55],
    ],
    0.059,
    0xb6a899,
  )
  pad(
    gravel,
    [
      [-263.68, -298.88],
      [-260.84, -308.42],
      [-253.6, -310.83],
      [-255.45, -298.16],
    ],
    0.051,
    0xb2a994,
  )
  for (const side of [-1, 1]) {
    strip(
      footway,
      [
        [-92.84, -190.94],
        [-88.94, -188.4],
        [-84.5, -188.6],
        [-80.9, -190.95],
      ],
      0.46,
      0.028,
      0x998676,
      1.37,
      side * 0.754,
    )
    strip(
      footway,
      [
        [-122.7, -238.4],
        [-117.2, -233.26],
        [-114.48, -229.11],
        [-111.2, -225.9],
      ],
      0.428,
      0.068,
      0x968678,
      1.37,
      side * 0.72,
    )
  }
  for (const [a, b, w, h] of [
    [-100.2, -175.1, 1.33, 1.65],
    [-110.66, -183.8, 1.4, 2.94],
    [-118.4, -193.2, 1.3, 1.64],
    [-78.8, -151.49, 1.9, 2.68],
    [-98.73, -171.84, 1.59, 2.28],
    [-65.31, -134.7, 1.92, 1.73],
    [-61.8, -121.8, 2.3, 2.8],
    [-52, -111.9, 1.7, 1.73],
    [-133, -251.4, 1.4, 1.53],
    [-153.51, -253.4, 2.1, 1.41],
    [-77.5, -193.54, 1.72, 2.16],
    [-77.28, -191.72, 1.4, 1.6],
    [-102.39, -224, 1.53, 2.46],
    [-99.97, -229.5, 2.3, 2.37],
    [-93.2, -233.81, 1.53, 1.66],
  ]) {
    clump(a, b, w, h)
  }
  // The limewashed feet are exposed below the bare boughs in winter.
  // Opposite sides of the lane have a tall pine and a pruned fork.
  for (const [j, [x, z, h, r, pine, pruned, leaders = 1]] of highwayTrees.entries()) {
    const { local } = frame(x, H(x, z), z, 2.39 * j)
    shade(x, z, r * 4.6, 0.59, r * 4.6)
    const foot = local(0, 1.07 + 0.16 * Math.cos(j * 4), 0)
    const fork = local(pruned ? 0.39 : 0.115, h * (pine ? 0.62 : pruned ? 0.19 : 0.29), -0.138)
    rod(local(0, -0.23, 0), foot, r, pine ? 0x56443c : 0xc9c6b5)
    rod(foot, fork, r * 0.95, pine ? 0x795444 : 0x493f36)
    for (let k = 0; k < 5; k++) {
      const a = k * 1.2566
      const toe = local(r * 1.81 * Math.cos(a), -0.07, r * 1.81 * Math.sin(a))
      rod(toe, local(0, 0.31, 0), r * 0.41, pine ? 0x504339 : 0x9e9884)
    }
    const bark = pine ? 0x875b42 : 0x493e38
    // Carry the limewash onto the low forks on both sides of the lane.
    for (let i = 1; i < leaders; i++) {
      const phi = i * 2.58 + 0.71
      const at = (radius, y) => local(radius * Math.cos(phi), y, radius * Math.sin(phi))
      const heel = at(0.29, 1.03), bend = at(0.83, 2.94), limb = at(1.6, h * 0.47)
      rod(at(0.055, 0.08), heel, r * 0.79, 0xbdbba9)
      rod(heel, bend, r * 0.77, bark)
      rod(bend, limb, r * 0.63, bark)
      for (let j = -2; j <= 2; j++) {
        const a = phi + j * 0.59
        const start = bend.clone().lerp(limb, (j + 2) * 0.25)
        const end = start.clone().add(new T.Vector3(2.1 * Math.cos(a), 1.9, 2.1 * Math.sin(a)))
        rod(start, end, r * 0.27, bark)
        for (let k = -2; k <= 2; k++) {
          const tip = end.clone().add(new T.Vector3(Math.cos(a + k), 0.6 + 0.3 * Math.cos(k), Math.sin(a + k)))
          rod(end, tip, 0.017, bark)
          cable(tip, tip.clone().add(new T.Vector3(0.42 * Math.cos(k), 0.43, 0.52 * Math.sin(a))), bark)
        }
      }
    }
    const crown = local(pruned ? 0.41 : 0.24, h * 0.85, -0.16)
    if (pruned) {
      for (const [y, dx, dz] of [[1.51, -0.33, 0.23], [2.9, 0.76, 0.28], [3.32, -0.53, -0.24]]) {
        const end = local(dx, y + 0.47, dz)
        const level = y + H(x, z)
        const [low, high] = level < fork.y ? [foot, fork] : [fork, crown]
        rod(low.clone().lerp(high, (level - low.y) / (high.y - low.y)), end, 0.152, bark)
        rod(end, end.clone().add(new T.Vector3(0, 0.031, 0)), 0.127, 0x866947)
      }
    }
    rod(fork, crown, r * (pruned ? 0.83 : 0.54), bark)
    for (let k = 0; k < 9; k++) {
      const a = k * 2.37
      const t = pruned ? 0.36 + k / 15 : k / 9
      const base = fork.clone().lerp(crown, t)
      const w = (pine ? 3.36 : pruned ? 1.22 : 2.54) * (1 - t * 0.55)
      const rise = pine ? 0.47 : 2.15
      const end = base.clone().add(new T.Vector3(w * Math.cos(a), rise, w * Math.sin(a)))
      const mid = base.clone().lerp(end, 0.59)
      mid.y -= 0.31
      rod(base, mid, r * 0.41 * (1 - t * 0.65), bark)
      rod(mid, end, r * 0.209, bark)
      if (!pine) {
        for (const side of [-1, 1]) {
          const twig = end.clone().add(new T.Vector3(side * Math.cos(a + 1), 1.05, side * Math.sin(a + 1)))
          rod(end, twig, 0.021, bark)
          rod(twig, twig.clone().add(new T.Vector3(side * 0.14, 0.64, 0.15)), 0.012, bark)
          for (let n = 0; n < 4; n++) {
            const start = n % 2 ? twig : mid
            const phi = a + 1.8 * n + side
            const tip = start.clone().add(new T.Vector3(Math.cos(phi), 0.79 + 0.46 * Math.sin(n + side), Math.sin(phi)))
            cable(start, tip, bark)
            cable(tip, tip.clone().add(new T.Vector3(side * 0.34, 0.39, 0.12 * Math.cos(phi))), bark)
          }
        }
      }
      if (pine) {
        plants.shrubs.push(end.x, end.y - 0.91, end.z, 3.86, 8 + k % 4, 0.42, 0.73, 0.51)
        plants.shrubs.push(mid.x, mid.y - 1.26, mid.z, 4.33, 8 + (k + 1) % 4, 0.32, 0.69, 0.58)
      } else if (k % 2 === 0) {
        // Use the crown atlas row. A complete tree here would leave a
        // second trunk suspended below every branch tip.
        plants.trees.push([end.x, end.z, h * 0.32, 4 + (j + k) % 4, end.y - H(end.x, end.z) - 0.65])
      }
    }
  }
  // Woody hedge stems stay visible under the leaves and above winter snow.
  // Keep the opening at the apartment entrance and the whole lane clear.
  for (const [across, start, end, radius] of [
    [-6.3, -40, -10, 0.89], [-6.45, -9.9, -3.38, 1.15], [-5.8, 9, 35, 1.07],
    [-7.47, -10.4, -2.61, 1.16], [-8.71, -9.9, -2.74, 1.12], [-10.07, -9.4, -2.86, 1.09],
    [-11.45, -10.25, -2.74, 1.07], [-12.74, -9, -2.53, 1.02],
    [-15.56, 7.8, 10.5, 0.74], [-23.6, 8.4, 10.32, 0.78],
    [-41, 5, 14, 1.73], [-45.3, 8.95, 15, 2.12], [-48.72, 3.78, 11.82, 1.94],
    [5.01, -46, -38, 0.52], [5.03, -32, -9.5, 0.79],
  ]) {
    for (let u = start; u < end; u += 0.43) {
      const [a, b] = cornerPoint(across + Math.sin(4.3 * u) * 0.33, u)
      if (roadLookup.blocked(a, b, null, 0.86)) continue
      const h = radius * (1.17 + 0.23 * Math.cos(u * 0.83) + 0.087 * Math.sin(11 * u))
      const ground = H(a, b)
      plants.shrubs.push(a, ground, b, h * 1.18, 5 + Math.abs(Math.trunc(u)) % 3, 0.5 + 0.46 * Math.sin(u), 0.55, 0.67)
      shade(a, b, 0.74, 0.33)
      const root = new T.Vector3(a, ground - 0.055, b)
      for (let m = 0; m < 6; m++) {
        const dir = u * 3.31 + m * 2.4
        const tip = root.clone().add(new T.Vector3(0.48 * Math.sin(dir), h * (0.77 + 0.25 * Math.sin(3 * dir)), 0.5 * Math.cos(dir)))
        const knot = root.clone().lerp(tip, 0.56)
        knot.z += 0.081
        rod(root, knot, 0.016, 0x544137)
        rod(knot, tip, 0.01, 0x523f33)
        if (across < -6 && u > -12) {
          const shoot = knot.clone().lerp(tip, 0.37)
          shoot.x += 0.23 * Math.sin(dir + 1)
          rod(root, shoot, 0.013, 0x514137)
          cable(shoot, tip.clone().add(new T.Vector3(-0.12, 0.16, 0.13)), 0x554533)
          cable(shoot, tip.clone().add(new T.Vector3(0.18, 0.09, -0.05)), 0x634437)
        }
        cable(knot, tip.clone().add(new T.Vector3(0.177, -0.09, -0.17)), 0x634d3a)
      }
    }
  }
  for (const [a, b, h, k] of kniTrees) plants.trees.push([a, b, h, k])
  for (const [a, b] of [
    [-61, -121],
    [-55, -112],
    [-77.78, -186.9],
    [-101.43, -221.24],
    [-92.2, -239.3],
    [-135.2, -256.26],
    [-112.52, -233.43],
    [-214, -265],
    [-171.11, -218.55],
  ]) {
    grass(a, b, 7, 5, 411)
  }
  // Aerial leads visible against the sky at Nos. 14 and 18.
  const leads = [
    [
      [-110.36, -239.7],
      [-94.03, -223.41],
    ],
    [
      [-72.1, -183.87],
      [-94.25, -170.8],
    ],
    [
      [-70.69, -181.84],
      [-94.25, -170.8],
    ],
  ]
  {
    const [a, b] = leads[1][1]
    const { box, local } = frame(a, H(a, b), b, -0.71)
    rod(local(0, -0.41, 0), local(0.084, 8, 0), 0.111, 0x817461)
    box(0, 7.55, 0, 1.49, 0.096, 0.1, trim)
    for (let i = -1; i <= 1; i++) rod(local(i * 0.47, 7.56, 0), local(i * 0.47, 7.77, 0), 0.054, 0x615950)
  }
  for (const [j, points] of leads.entries()) {
    const [[a, b], [c, d]] = points
    const count = j === 0 ? 4 : 1
    for (let k = 0; k < count; k++) {
      const from = H(a, b) + 6.72,
        to = H(c, d) + (j === 0 ? 6.84 : 7.72)
      const shift = j === 0 ? k - 1.5 : j - 1
      let prev
      for (let l = 0; l <= 10; l++) {
        const t = l / 10
        const p = new T.Vector3(
          a + (c - a) * t + shift * 0.29,
          from + (to - from) * t - 1.33 * t * (1 - t),
          b + (d - b) * t - shift * 0.28,
        )
        if (prev) cable(prev, p, 0x333638)
        prev = p
      }
    }
  }
  // Leads between the gable anchors and the courtyard.
  for (const [a, d, h, b, e, k, sag] of [
    [-16.3, -8.1, 6.61, -14, 11.45, 8.48, 0.91],
    [-17.2, -7.81, 6.53, -14.7, 11.43, 8.51, 1.23],
    [-30.6, -7.7, 6.1, -26.72, 12.44, 7.61, 0.89],
    [-26.72, 12.44, 7.61, -72, -6.05, 11.24, 2.13],
  ]) {
    const [x, z] = cornerPoint(a, d), [u, v] = cornerPoint(b, e)
    const from = new T.Vector3(x, H(x, z) + h, z)
    const to = new T.Vector3(u, H(u, v) + k, v)
    let prev = from
    for (let i = 1; i <= 14; i++) {
      const t = i / 14, p = from.clone().lerp(to, t)
      p.y -= sag * 4 * t * (1 - t)
      cable(prev, p, 0x333638)
      prev = p
    }
  }
  // Seeded ground contact along the façades. Slight irregularity keeps
  // the cabinets and garden edges from sitting on a clean strip of lawn.
  for (const [a, b, c, d] of [
    [-76.3, -186.8, -66.4, -177.9],
    [-99.6, -217.1, -89.5, -207.8],
    [-121.9, -245.4, -113, -236.9],
  ]) {
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      const nx = a + (c - a) * t - 0.533,
        nz = b + (d - b) * t + 0.56
      shade(nx, nz, 1.19 + random() * 0.57, 0.45, 1.14, 0.756)
      if (!roadLookup.blocked(nx - 0.8, nz + 0.8, null, 0.09)) grass(nx - 0.71, nz + 0.84, 1.56, 1.02, 37)
    }
  }
}

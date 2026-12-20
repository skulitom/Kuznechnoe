import { bearing, datum, railPoint, express, islandTrain } from './stationPlan.js'

// One printed sheet for the vehicle markings, destination blinds and windows.
// Draw the graphics locally. The panes on the cab follow its inclined shell.
function paint(c) {
  function rect(x, y, w, h, col, r = 0) {
    c.fillStyle = col
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  function text(msg, x, y, size, width, col = '#eee') {
    c.fillStyle = col
    c.textAlign = 'center'
    c.font = 'bold ' + size + 'px Arial'
    c.fillText(msg, x, y, width)
  }
  const glass = c.createLinearGradient(0, 0, 0, 510)
  for (const [v, color] of [
    [0, '#35434a'],
    [0.28, '#627277'],
    [0.4, '#586467'],
    [0.66, '#3b494c'],
    [0.98, '#243036'],
  ])
    glass.addColorStop(v, color)
  for (let i = 0; i < 2; i++) {
    c.save()
    c.translate(i * 512, 0)
    rect(0, 0, 512, 512, '#192124', 37)
    rect(9, 10, 494, 493, glass, 31)
    rect(20, 21, 473, 107, '#182325aa', 21)
    for (let j = 0; j < 5; j++) {
      c.strokeStyle = j === 0 ? '#ffffff44' : '#e1edf011'
      c.lineWidth = j === 0 ? 3 : 12 + j * 4
      c.beginPath()
      c.moveTo(12, 157 + j * 14)
      c.lineTo(500, 139 + j * 12)
      c.stroke()
    }
    rect(58, 368, 134, 124, '#1e282c88', 34)
    rect(285, 365, 139, 124, '#1e282c88', 34)
    text(i ? 'ПЕТЕРБУРГ' : 'САНКТ-', 256, 98, 61, 436, '#efe694')
    for (let j = 24; j < 121; j += 7) rect(21, j, 470, 2, '#0c1a1a80')
    c.restore()
  }
  // Stylised interlocking letters on the nose and the broad coach flanks.
  function logo(x, y, color) {
    c.save()
    c.translate(x, y)
    c.fillStyle = color
    c.fill(
      new Path2D(
        'M17 240L95 76H194Q233 76 215 111L169 177H103L149 113H120L61 240ZM150 205L248 76H309L236 168H288Q301 168 308 155L351 66Q355 53 340 53H267L287 15H398Q437 15 421 51L358 181Q346 205 316 205Z',
      ),
    )
    c.restore()
  }
  logo(0, 520, '#f7f6ee')
  logo(470, 520, '#c9272c')
  text('0384', 204, 937, 144, 378)
  text('ЭД4М', 664, 937, 135, 389)
  rect(1024, 0, 512, 512, '#202728', 24)
  let g = c.createLinearGradient(0, 4, 0, 503)
  g.addColorStop(0, '#60717a')
  g.addColorStop(0.4, '#28383d')
  g.addColorStop(1, '#152325')
  rect(1036, 12, 488, 488, g, 18)
  rect(1037, 108, 487, 13, '#121a1b')
  rect(1037, 122, 487, 6, '#777e7e')
  for (let i = 0; i < 3; i++) rect(1048 + i * 158, 340, 140, 158, '#13202888', 23)
  rect(1536, 0, 512, 512, '#191f22', 26)
  rect(1548, 14, 488, 482, g, 19)
  for (let i = 0; i < 2; i++) {
    c.save()
    c.translate(1549 + 477 * i, 4)
    c.scale(i ? -1 : 1, 1)
    c.fillStyle = '#73624c77'
    c.fill(new Path2D('M0 15H100Q77 256 31 309L82 490H0Z'))
    c.restore()
  }
  rect(1548, 102, 488, 11, '#a8adaa')
  rect(1024, 528, 420, 479, '#c2c6c4')
  logo(1024, 529, '#bc2b33')
  text('002', 1234, 862, 87, 381, '#24272c')
  rect(1067, 875, 340, 7, '#444')
  text('30649', 1234, 974, 93, 370, '#24272c')
}
export function passengerTrains({ frame, rod, scene, solid, surface, Batch }, truck) {
  const prints = new Batch(),
    sheet = surface(2048, 1024, paint)
  const red = 0xb7242a,
    skirt = 0x303438,
    charcoal = 0x25292b,
    grey = 0x999f9f,
    trim = 0xb7bbba
  const at = (u, w, rot = 0) => {
    const [x, z] = railPoint(u, w)
    return frame(x, datum, z, bearing + rot)
  }
  const mark = (corners, [x, y, w, h]) => {
    const l = (x + 1) / 2048,
      r = (x + w - 1) / 2048,
      t = 1 - (y + 1) / 1024,
      b = 1 - (y + h - 1) / 1024
    prints.face(corners, 0xffffff, [l, t, r, t, r, b, l, b])
  }
  function panel(p, side, x, y, z, w, h, key) {
    const pt = (i, j) => p(x + (i * side * w) / 2, y + (j * h) / 2, z * side)
    mark([pt(-1, 1), pt(1, 1), pt(1, -1), pt(-1, -1)], key)
  }
  const logo = [0, 520, 449, 244],
    stripe = [470, 520, 451, 244]
  // Cross sections taper inwards above the belt line and roll over at the roof.
  function cab(f) {
    const { box, local: p } = f
    const section = [
      [0.42, -0.22, 1.29, 0xbd221e],
      [0.59, -0.07, 1.45, 0xd53128],
      [1.17, 0.04, 1.56, charcoal],
      [1.62, 0.1, 1.63, 0xdc2e24],
      [1.99, 0.08, 1.63, red],
      [2.39, -0.04, 1.62, red],
      [3.79, -0.51, 1.605, 0x43484c],
      [4.03, -0.62, 1.56, 0x43484c],
      [4.27, -0.75, 1.36, 0x494e51],
      [4.44, -0.95, 0.88, 0x4b5053],
      [4.49, -1.1, 0.12, 0x52575a],
    ]
    function row([y, x, w]) {
      const r = Math.min(0.29, w * 0.5)
      return [
        [-3.7, -w],
        [x - 0.39, -w],
        [x - 0.16, -w + r * 0.22],
        [x - 0.044, -w + r * 0.59],
        [x, -w + r],
        [x, w - r],
        [x - 0.044, w - r * 0.59],
        [x - 0.16, w - r * 0.22],
        [x - 0.39, w],
        [-3.7, w],
      ].map(([u, z]) => p(u, y, z))
    }
    for (let i = 1; i < section.length; i++) {
      const a = row(section[i - 1]),
        b = row(section[i])
      for (let j = 1; j < a.length; j++) solid.face([a[j - 1], b[j - 1], b[j], a[j]], section[i - 1][3])
    }
    box(-1.84, 0.424, 0, 3.26, 0.08, 2.49, charcoal)
    box(-2.42, 4.45, 0, 2.66, 0.08, 0.24, 0x4b5053)
    // A central red mullion separates the two windscreens.
    const glass = (t, z) => p(-0.013 - 0.49 * t, 2.397 + 1.442 * t, z)
    for (const dir of [-1, 1]) {
      const outer = (t) => dir * (1.42 - 0.104 * t),
        inner = dir * 0.064
      const pane = [
        glass(1, dir > 0 ? outer(1) : inner),
        glass(1, dir > 0 ? inner : outer(1)),
        glass(0, dir > 0 ? inner : outer(0)),
        glass(0, dir > 0 ? outer(0) : inner),
      ]
      mark(pane, [dir === 1 ? 0 : 512, 0, 512, 512])
      for (let k = 0; k < 4; k++) rod(pane[k], pane[(k + 1) % 4], 0.024, 0x222122)
      rod(p(0.076, 2.238, dir * 0.92), p(-0.182, 3.01, dir * 0.43), 0.016, charcoal)
      rod(p(0.057, 2.367, dir * 0.79), p(-0.331, 3.39, dir * 0.23), 0.019, 0x15191a)
      // Marker lamps in protective grilles.
      box(0.08, 1.818, dir * 1.15, 0.073, 0.276, 0.41, 0xc02c29)
      for (let k of [-1, 1]) {
        const z = dir * (1.15 + k * 0.103)
        rod(p(0.114, 1.82, z), p(0.148, 1.82, z), 0.089, 0x3b2423)
        rod(p(0.15, 1.82, z), p(0.162, 1.82, z), 0.063, k < 0 ? 0xffefc8 : 0x631f1e)
      }
      for (let k = -2; k <= 2; k++)
        rod(p(0.164, 1.705, dir * 1.15 + k * 0.078), p(0.164, 1.935, dir * 1.15 + k * 0.078), 0.006, red)
      box(-0.05, 0.615, dir * 0.97, 0.16, 0.094, 0.232, 0x282327)
      const corners = (z1, z2) => [
        p(0.092, 1.568, z1),
        p(0.092, 1.568, z2),
        p(0.066, 1.269, z2),
        p(0.066, 1.269, z1),
      ]
      mark(
        corners(dir * 0.87 + 0.285, dir * 0.87 - 0.285),
        dir > 0 ? [460, 786, 410, 185] : [2, 788, 402, 184],
      )
      panel(p, dir, -1.94, 3.062, 1.647, 1.49, 1.038, [1024, 0, 512, 512])
      box(-1.935, 3.064, dir * 1.61, 1.54, 1.1, 0.061, 0x201f23)
      box(-2.95, 2.53, dir * 1.644, 0.625, 2.06, 0.047, 0x9b1c21)
      box(-2.95, 2.935, dir * 1.68, 0.321, 0.865, 0.033, 0x1a2429)
      box(-2.68, 2.417, dir * 1.686, 0.042, 0.333, 0.032, 0x5a504c)
      box(-2.45, 3.944, dir * 1.573, 2.46, 0.085, 0.08, skirt)
      for (let y of [1.72, 2.091, 3.67, 3.767])
        box(-2.49, y, dir * 1.634, 2.21, 0.028, 0.036, y < 1.8 ? skirt : red)
    }
    mark([p(0.005, 2.365, 0.46), p(0.005, 2.365, -0.46), p(0.091, 2.009, -0.46), p(0.091, 2.009, 0.46)], logo)
    box(0.144, 1.21, 0, 0.48, 0.34, 0.635, charcoal)
    box(0.424, 1.221, 0, 0.151, 0.205, 0.418, 0x302f30)
    box(0.021, 0.895, 0, 0.154, 0.367, 0.748, 0x1f1b1b)
    let last = p(0.165, 1.175, -0.453)
    for (let i = 1; i <= 11; i++) {
      const t = (i * Math.PI) / 11,
        v = p(0.165 + 0.26 * Math.sin(t), 1.17 - 0.542 * Math.sin(t), -0.16 - 0.293 * Math.cos(t))
      rod(last, v, 0.025, 0x171a1c)
      last = v
    }
    box(-2.94, 4.524, 0, 1.14, 0.176, 1.38, 0x3d4245)
  }
  function body(f, left, right, local) {
    const { box, local: p } = f,
      mid = (left + right) / 2,
      len = right - left,
      half = local ? 1.62 : 1.548
    box(mid, 2.692, 0, len, 2.65, half * 2, grey)
    box(mid, 1.39, 0, len + 0.016, 0.584, 2 * half + 0.013, skirt)
    box(mid, 0.977, 0, len * 0.43, 0.588, 2.33, charcoal)
    const roof = (u, t) => p(u, 4.491 - 0.481 * t * t, t * half)
    for (let i = -6; i < 6; i++) {
      const a = i / 6,
        b = (i + 1) / 6
      solid.face([roof(left, a), roof(left, b), roof(right, b), roof(right, a)], local ? 0x555b60 : 0x83878b)
      for (let u of [right, left])
        solid.face([roof(u, b), roof(u, a), p(u, 4, a * half), p(u, 4, b * half)], skirt)
    }
    for (let side of [-1, 1]) {
      const sign = local ? Math.sign(left + right) : 0
      const d = sign > 0 ? right - 2.34 : left + 2.34
      for (let y of [1.816, 1.99, 2.119, 2.245, 3.688, 3.786])
        box(mid, y, side * (half + 0.012), len, 0.033, 0.032, trim)
      box(mid, 1.674, side * (half + 0.018), len, 0.078, 0.035, red)
      if (!local) {
        for (const offset of [-1, 1])
          panel(p, side, mid + offset * 7.4, 2.83, half + 0.043, 6.9, 2.32, stripe)
        panel(p, side, mid, 3.02, half + 0.056, 0.51, 0.635, [1024, 528, 420, 479])
      } else {
        box(d, 2.74, side * (half + 0.029), 4.68, 2.549, 0.062, red)
        for (const y of [1.816, 1.99, 2.119, 2.245, 3.688, 3.786])
          box(d, y, side * (half + 0.069), 4.68, 0.029, 0.014, 0xc63132)
        panel(p, side, mid, 2.023, half + 0.054, 0.78, 0.407, stripe)
      }
      for (let j of [-1, 1]) {
        const door = j > 0 ? right - 1.046 : left + 1.046
        const width = local ? 1.57 : 0.883
        box(door, 2.62, side * (half + 0.053), width + 0.052, 2.448, 0.049, charcoal)
        for (const k of local ? [-1, 1] : [0]) {
          const x = door + k * 0.392
          box(x, 2.619, side * (half + 0.079), local ? 0.754 : 0.846, 2.394, 0.051, local ? red : 0x777d7c)
          box(x, 2.935, side * (half + 0.116), local ? 0.32 : 0.462, 0.86, 0.038, 0x172529)
        }
        box(door, 1.422, side * (half + 0.081), width + 0.02, 0.064, 0.183, trim)
        if (!local) {
          for (const y of [0.646, 0.891, 1.133]) box(door, y, side * 1.42, 0.81, 0.055, 0.271, 0x6c6c64)
          for (const k of [-1, 1])
            rod(p(door + k * 0.439, 0.603, side * 1.49), p(door + k * 0.439, 1.43, side * 1.49), 0.025, trim)
        }
      }
      const count = local ? 10 : 12
      for (let j = 0; j < count; j++) {
        const x = mid + (j + 0.5 - count / 2) * ((len - 4.39) / count)
        panel(
          p,
          side,
          x,
          2.99,
          half + 0.084,
          local ? 1.246 : 1.133,
          1.038,
          local ? [1024, 0, 512, 512] : [1536, 0, 512, 512],
        )
        box(x, 2.99, side * (half + 0.055), local ? 1.297 : 1.19, 1.092, 0.048, 0x222325)
      }
    }
  }
  function pantograph({ box, local: p }) {
    box(0, 4.586, 0, 2.18, 0.187, 1.47, skirt)
    for (const z of [-0.49, 0.49]) {
      for (const k of [-1, 1]) {
        rod(p(0.41 * k, 4.69, z), p(1.233 * k, 5.5, z), 0.036, charcoal)
        rod(p(1.233 * k, 5.5, z), p(0.185 * k, 6.696, z), 0.033, charcoal)
        rod(p(1.233 * k, 5.5, z), p(-0.31 * k, 6.469, z), 0.013, charcoal)
      }
    }
    box(0, 6.75, 0, 0.399, 0.1, 1.721, charcoal)
  }
  const span = (express.end - express.start) / 2
  for (const dir of [-1, 1]) {
    const u = dir === 1 ? express.end : express.start
    const f = at(u - (span * dir) / 2, express.w)
    cab(at(u, express.w, dir > 0 ? 0 : Math.PI))
    body(f, -span / 2 + (dir < 0 ? 3.6 : 0.2), span / 2 - (dir > 0 ? 3.6 : 0.2), true)
    for (const k of [-1, 1]) truck(f, k * 8.63)
    pantograph(at(u - 17.1 * dir, express.w))
    f.box(dir * 7.37, 4.581, 0, 2.217, 0.648, 2.32, skirt)
    for (const side of [-1, 1])
      for (let j = 0; j < 7; j++)
        f.box(dir * 7.37, 4.371 + j * 0.073, side * 1.177, 2.07, 0.039, 0.05, 0x141c22)
  }
  at((express.start + express.end) / 2, express.w).box(0, 2.68, 0, 0.45, 2.68, 2.625, charcoal)
  for (const { u, w, turn, length, loco } of islandTrain) {
    const f = at(u, w, turn),
      { box, local: p } = f
    for (const s of [-1, 1]) truck(f, s * (length / 2 - 3.45))
    if (!loco) {
      body(f, -length / 2, length / 2, false)
      box(-length / 2, 2.66, 0, 0.47, 2.88, 2.35, charcoal)
      for (let i = -8; i <= 8; i += 4) box(i, 4.482, 0, 1, 0.118, 0.76, 0x666b6f)
    } else {
      box(0, 1.215, 0, length, 0.638, 3.024, skirt)
      box(0, 2.679, 0, length - 0.24, 2.503, 3.087, 0x2e5748)
      box(0, 4.048, 0, length - 0.66, 0.34, 3.054, skirt)
      box(0, 4.346, 0, length - 1.08, 0.413, 2.52, 0x444647)
      for (const s of [-1, 1]) {
        box(0, 2.09, s * 1.556, length - 0.239, 0.149, 0.04, 0xc9a667)
        for (let j = -5; j <= 5; j++) {
          box(j, 3.31, s * 1.564, 0.69, 0.835, 0.068, 0x18332e)
          for (let i = -2; i <= 2; i++) box(j, 3.31 + i * 0.146, s * 1.599, 0.71, 0.022, 0.026, 0x446457)
        }
        for (const end of [-1, 1]) {
          box(end * 7.59, 3.28, s * 1.571, 1.286, 1.01, 0.064, 0x132828)
          box(end * 8.688, 3.23, s * 0.708, 0.069, 0.924, 1.243, 0x16292a)
          rod(p(end * 8.68, 1.809, s * 1.205), p(end * 8.8, 1.809, s * 1.205), 0.112, 0xe96244)
        }
      }
    }
  }
  prints.finish(scene, sheet, { alphaTest: 0.45 })
}

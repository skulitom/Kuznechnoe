import { commuterInterior } from './commuterInterior.js'
import { bearing, datum, railPoint, express, coaches, deck, doorway, islandTrain } from './stationPlan.js'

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
  function roof(f, left, right, half, colour) {
    const p = f.local
    const top = (u, t) => p(u, 4.491 - 0.481 * t * t, t * half)
    for (let i = -6; i < 6; i++) {
      const a = i / 6, b = (i + 1) / 6
      solid.face([top(left, a), top(left, b), top(right, b), top(right, a)], colour)
      for (const u of [right, left])
        solid.face([top(u, b), top(u, a), p(u, 4, a * half), p(u, 4, b * half)], skirt)
    }
  }
  function islandBody(f, len) {
    const { box, local: p } = f, half = 1.548
    box(0, 2.692, 0, len, 2.65, half * 2, grey)
    box(0, 1.39, 0, len + 0.016, 0.584, 2 * half + 0.013, skirt)
    box(0, 0.977, 0, len * 0.43, 0.588, 2.33, charcoal)
    roof(f, -len / 2, len / 2, half, 0x83878b)
    for (const side of [-1, 1]) {
      for (const y of [1.816, 1.99, 2.119, 2.245, 3.688, 3.786])
        box(0, y, side * (half + 0.012), len, 0.033, 0.032, trim)
      box(0, 1.674, side * (half + 0.018), len, 0.078, 0.035, red)
      panel(p, side, 0, 3.02, half + 0.056, 0.51, 0.635, [1024, 528, 420, 479])
      for (const offset of [-1, 1]) {
        panel(p, side, offset * 7.4, 2.83, half + 0.043, 6.9, 2.32, stripe)
        const door = offset * (len / 2 - 1.046)
        box(door, 2.62, side * (half + 0.053), 0.935, 2.448, 0.049, charcoal)
        box(door, 2.619, side * (half + 0.079), 0.846, 2.394, 0.051, 0x777d7c)
        box(door, 2.935, side * (half + 0.116), 0.462, 0.86, 0.038, 0x172529)
        box(door, 1.422, side * (half + 0.081), 0.903, 0.064, 0.183, trim)
        for (const y of [0.646, 0.891, 1.133]) box(door, y, side * 1.42, 0.81, 0.055, 0.271, 0x6c6c64)
        for (const k of [-1, 1])
          rod(p(door + k * 0.439, 0.603, side * 1.49), p(door + k * 0.439, 1.43, side * 1.49), 0.025, trim)
      }
      for (let j = 0; j < 12; j++) {
        const x = (j - 5.5) * ((len - 4.39) / 12)
        panel(p, side, x, 2.99, half + 0.084, 1.133, 1.038, [1536, 0, 512, 512])
        box(x, 2.99, side * (half + 0.055), 1.19, 1.092, 0.048, 0x222325)
      }
    }
  }
  // Leave real openings in the outer skin. The lining, window seals,
  // vestibule steps and saloon fittings share these coordinates.
  function commuter(car) {
    const { start, end, first, last, lo, hi, a, b, doors, bays } = car
    const mid = (start + end) / 2, f = at(mid, express.w)
    const { box, local: p } = at(0, express.w)
    if (first) cab(at(start, express.w, Math.PI))
    if (last) cab(at(end, express.w))
    for (const k of [-1, 1]) truck(f, k * 8.63)
    f.box(0, 0.977, 0, 10.5, 0.588, 2.33, charcoal)
    roof(f, lo - mid, hi - mid, 1.62, 0x555b60)
    const span = (x, y, z, l, h, d, color) => box(x, y + deck, z, l, h, d, color)
    for (const side of [-1, 1]) {
      const z = side * 1.585, m = (a + b) / 2
      span(m, 0.4, z, b - a, 0.8, 0.07, grey)
      span(m, 2.35, z, b - a, 0.48, 0.07, grey)
      span(m, -0.17, z, b - a, 0.34, 0.093, skirt)
      const bay = (b - a) / bays
      for (let j = 0; j <= bays; j++) {
        const edge = j === 0 || j === bays
        span(a + j * bay + (edge ? (j ? -1 : 1) * (bay - 1.51) / 4 : 0),
          1.455, z, (bay - 1.51) * (edge ? 0.5 : 1), 1.31, 0.07, grey)
      }
      for (const y of [0.36, 0.48, 0.59, 0.7, 2.22, 2.34])
        span(m, y, side * 1.632, b - a, 0.033, 0.032, trim)
      span(m, 0.244, side * 1.637, b - a, 0.078, 0.035, red)
      panel(p, side, m, 1.97, 1.661, 0.75, 0.32, stripe)
      for (const door of doors) {
        const { u } = door, open = side < 0 && door.open
        span(u, 2.405, z, 2.32, 0.37, 0.074, red)
        for (const k of [-1, 1]) {
          span(u + k * 0.985, 1.11, z, 0.35, 2.22, 0.075, red)
          span(u + k * 0.796, 1.103, side * 1.603, 0.048, 2.214, 0.138, charcoal)
          // At the car end only the leading part of the leaf shows outside its pocket.
          const pocket = open && (k < 0 ? u - lo : hi - u) < 1.2
          const leaf = u + k * (pocket ? 0.981 : open ? 1.197 : 0.408)
          span(leaf, 1.096, side * 1.697, pocket ? 0.354 : 0.798, 2.188, 0.074, red)
          span(leaf, 1.374, side * 1.739, pocket ? 0.208 : 0.455, 0.988, 0.024, 0x212832)
          span(leaf, 1.374, side * 1.757, pocket ? 0.151 : 0.391, 0.918, 0.016, 0x34414a)
          if (open) span(u + k * 0.777, 1.118, side * 1.7, 0.045, 2.21, 0.084, charcoal)
        }
        if (!open) span(u, 1.1, side * 1.566, doorway, 2.21, 0.052, charcoal)
        if (!open || !door.low) span(u, -0.17, z, 2.32, 0.34, 0.093, skirt)
      }
    }
    if (!last) {
      // The rubber bellows surround a clear gangway, including below the sill.
      for (let i = -3; i <= 3; i++) {
        const r = i % 2 ? 1.25 : 1.185
        for (const side of [-1, 1]) span(end + i * 0.06, 1.18, r * side, 0.061, 2.5, 0.073, charcoal)
        span(end + i * 0.06, 2.522, 0, 0.061, 0.214, r * 2, charcoal)
      }
    }
    if (first || last || car.number === 3) pantograph(at(first ? start + 17.1 : end - 17.1, express.w))
    const dir = first ? -1 : 1
    f.box(dir * 7.37, 4.581, 0, 2.217, 0.648, 2.32, skirt)
    for (const side of [-1, 1])
      for (let j = 0; j < 7; j++)
        f.box(dir * 7.37, 4.371 + j * 0.073, side * 1.177, 2.07, 0.039, 0.05, 0x141c22)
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
  for (const car of coaches) commuter(car)
  for (const { u, w, turn, length, loco } of islandTrain) {
    const f = at(u, w, turn),
      { box, local: p } = f
    for (const s of [-1, 1]) truck(f, s * (length / 2 - 3.45))
    if (!loco) {
      islandBody(f, length)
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
  return commuterInterior(scene, surface, Batch)
}

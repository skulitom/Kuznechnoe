import * as T from 'three'
import { away } from './sheet.js'
import { mail } from './plazas.js'
import { avenueTree } from './avenue.js'
import { paving } from './paving.js'

// Street-facing bays in the 2025 view. The last column on the ground
// floor gives the fraction covered by each roller shutter.
const upstairs = [[-9.69, 1.96], [-7.11, 1.96], [-4.03, 1.12], [-2.24, 1.08],
  [-0.2, 2.18], [2.69, 1.91], [5.34, 1.96], [7.85, 1.87], [9.86, 1.04]]
const downstairs = [[-9.69, 1.96, 0.84], [-7.11, 1.96, 1], [-4.03, 1.12, 1],
  [-2.24, 1.08, 1], [4.56, 1.62, 0.23], [6.98, 2.06, 0.24], [9.47, 1.87, 0]]
const width = 1536, height = 768
// The front print starts two pixels in, at the surveyed left corner.
// Use the same conversion for the drawn shutters and their metalwork.
const left = -11.588, length = Math.hypot(21.3, 8.3)
const pixels = (width - 4) / length
const across = u => 2 + (u - left) * pixels
const above = row => 7.3 - (row - 2) * (7.3 - .58) / 508
const bayHeight = 156
const divisions = span => span > 1.5 ? 3 : 2
const fascia = [4, 517, 878, 645], lettering = [4, 655, 878, 764]
const plaque = [896, 518, 1196, 730], hours = [1210, 518, 1374, 735], number = [1390, 518, 1530, 613]

// Paint the brick bond, window reveals and roller shutters together. The
// small signs below the facade in the atlas are mounted on separate planes.
export function postFront(surface) {
  return away(surface, 'postFront')(width, height, (c) => {
    let seed = 705
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const rect = (x, y, w, h, col) => {
      c.fillStyle = col
      c.fillRect(x, y, w, h)
    }
    rect(0, 0, width, 512, '#aaa799')
    for (let j = 0; j < 82; j++) {
      for (let i = -1; i < 90; i++) {
        const b = 196 + Math.floor(28 * rand())
        rect(i * 17.25 + (j % 2) * 8.625, j * 6.25, 16.45, 5.45, 'rgb(' + b + ',' + (b - 3) + ',' + (b - 15) + ')')
      }
    }
    const shade = (x, y, w, h) => {
      const g = c.createLinearGradient(0, y, 0, y + h)
      g.addColorStop(0, '#29242194')
      g.addColorStop(1, '#29242100')
      rect(x, y, w, h, g)
    }
    shade(0, 0, width, 37)
    shade(0, 245, width, 14)
    function bay(u, span, y, shutter = 0) {
      const w = span * pixels, x = across(u) - w / 2, h = bayHeight
      const frame = u === -4.03 || y > 245 ? '#eeeae0' : '#b4afa2'
      rect(x - 4, y - 5, w + 8, h + 9, '#615c55')
      rect(x, y, w, h, frame)
      const n = divisions(span)
      for (let i = 0; i < n; i++) {
        const a = x + 4 + (w - 4) * i / n, b = (w - 4) / n - 4
        const g = c.createLinearGradient(a, y, a + b, y + h)
        g.addColorStop(0, '#283339')
        g.addColorStop(0.55, '#566562')
        g.addColorStop(1, u < -6 ? '#8a7260' : '#424c48')
        rect(a, y + 4, b, h - 8, g)
        for (let k = 0; k < b; k += 3) rect(a + k, y + 48, 2, h - 52, 'rgba(234,221,196,' + rand() * 0.18 + ')')
        rect(a, y + 40, b, 5, frame)
      }
      if (u === -0.2 || u === 5.34)
        for (let k = 0; k < h; k += 7) rect(x, y + k, w, 2, '#aea99b')
      if (shutter) {
        rect(x, y, w, h * shutter, '#dddeda')
        for (let k = 4; k < h * shutter; k += 4) {
          rect(x, y + k, w, 1, '#aaa9a4')
          rect(x, y + k + 1, w, 1, '#efefea')
        }
        for (const left of [x, x + w - 6]) rect(left, y, 6, h * shutter, '#3d3e3536')
        rect(x, y + h * shutter - 4, w, 4, '#898b86')
      }
      shade(x, y, w, 20)
      shade(x - 6, y + h + 3, w + 12, 17)
    }
    for (const [u, w] of upstairs) bay(u, w, 35)
    for (const [u, w, shutter] of downstairs) bay(u, w, 295, shutter)
    shade(across(-1.83), 268, 3.66 * pixels, 151)
    for (let i = 0; i < 35000; i++) rect(rand() * width, rand() * 510, 1 + rand() * 3, 1.5, '#2e2b2214')

    function sign([x, y, r, b], bg, ink, text, size) {
      rect(x - 2, y - 2, r - x + 4, b - y + 4, bg)
      c.fillStyle = ink
      c.textAlign = 'center'
      c.font = 'bold ' + size + 'px Arial'
      c.fillText(text, (x + r) / 2, (y + b) / 2 + size * 0.35, r - x - 14)
    }
    sign(fascia, '#194794', '#fffdfa', 'ПОЧТА РОССИИ', 92)
    sign(lettering, '#e9e5d8', '#8c5327', 'П Р О М Т О В А Р Ы', 85)
    sign(plaque, '#244790', '#f7f8f3', 'ПОЧТА РОССИИ', 32)
    sign(number, '#21498a', '#ffffff', '8А', 81)
    sign(hours, '#e2ce8a', '#484134', 'РЕЖИМ РАБОТЫ', 17)
    for (let j = 0; j < 6; j++) {
      rect(1231, 646 + 11 * j, 54, 3, '#695839')
      rect(1301, 646 + 11 * j, 47, 3, '#695839')
    }
  })
}

const uv = ([l, t, r, b]) => [l, b, r, b, r, t, l, t].map((p, i) => i % 2 ? 1 - p / height : p / width)

// Keep the original brick and glazing print continuous across cuts. The
// mapped frontage is 8 mm out from the entrance frame. Roller shutters
// run on the outside of the reveals, independently of the recessed glass.
export function postBays({ local, box }, art, solid) {
  const wall = .008, glass = -.139
  const part = (a, b, top, bottom, d = wall) => {
    const at = (u, y) => local(u, above(y), d)
    art.face([at(a, bottom), at(b, bottom), at(b, top), at(a, top)], 0xffffff, uv([across(a), top, across(b), bottom]))
  }
  let start = 2
  for (const [bays, row] of [[upstairs, 35], [downstairs, 295]]) {
    let from = left
    part(left, left + length, start, row)
    start = row + bayHeight
    const low = above(start), high = above(row)
    for (const [u, span, shutter = 0] of bays) {
      const l = u - span / 2, r = u + span / 2, edge = row + shutter * bayHeight
      part(from, l, row, start)
      from = r
      if (shutter) part(l, r, row, edge, .019)
      if (shutter < 1) {
        part(l, r, edge, start, glass)
        const head = above(edge), out = shutter ? .019 : wall
        for (const x of [l, r]) solid.face([
          local(x, low, wall), local(x, low, glass), local(x, head, glass), local(x, head, wall),
        ], 0xa09a8d)
        solid.face([local(l, head, glass), local(r, head, glass), local(r, head, out), local(l, head, out)], 0x807970)
        // The four-pixel stiles and the fanlight follow the painted panes.
        const frame = bays === downstairs || u === -4.03 ? 0xeeeae0 : 0xb4afa2
        const n = divisions(span), step = (span - 4 / pixels) / n
        for (let i = 1; i < n; i++)
          box(l + 2 / pixels + i * step, (low + head) / 2, glass + .019, 4 / pixels, head - low, .053, frame)
        if (edge < row + 40) box(u, above(row + 42.5), glass + .023, span, .066, .055, frame)
      }
      box(u, low - .034, .012, span + .21, .077, .319, 0xbcb9ac)
      box(u, low - .075, .154, span + .21, .027, .032, 0x878578)
      if (bays !== downstairs) continue
      box(u, high + .072, .072, span + .13, .15, .18, 0xd1cfc8)
      for (const s of [-1, 1]) {
        const jamb = u + s * (span / 2 - .015)
        box(jamb, (high + low) / 2, .046, .055, high - low, .084, 0xb9b9b3)
        box(jamb, high + .072, .165, .041, .152, .018, 0x93948c)
      }
      if (shutter) {
        const bar = above(row + shutter * bayHeight) + .026
        box(u, bar, .043, span - .064, .052, .067, 0x868982)
        box(u, bar + .014, .077, span - .076, .014, .012, 0xcacac2)
      }
    }
    part(from, left + length, row, start)
  }
  part(left, left + length, start, 510)
}

export function postOffice({ data, frame, H, scene, rod, solid, tops, walls, plants, asphalt, surface, Batch }) {
  const entry = data.buildings.find(([id]) => id === mail.id)
  if (!entry) return
  const ring = entry[1]
  const [x, z, a] = mail.front, y = H(x, z)
  const { local, box } = frame(x, y, z, a)
  const art = new Batch()
  const steel = 0x565956, stone = 0xb1aa98
  const sign = (u, h, d, w, size, tile) => {
    const p = (i, j) => local(u + i * w / 2, h + j * size / 2, d)
    art.face([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], 0xffffff, uv(tile))
  }
  // The first survey vertex splits the front wall slightly right of the door.
  // Span both edges and carry the coping around the original rear wings.
  const outline = ring.slice(1)
  for (let i = 0; i < outline.length; i++) {
    const p = outline[i], q = outline[(i + 1) % outline.length]
    const pt = ([x, z], h) => [x, y + h, z]
    const side = (lo, hi) => [pt(p, lo), pt(q, lo), pt(q, hi), pt(p, hi)]
    solid.face(side(-1.83, 0.58), 0x968e7e)
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    const face = side(0.58, 7.3)
    if (i === outline.length - 1) postBays({ local, box }, art, solid)
    else {
      const wing = frame(p[0], y, p[1], Math.atan2(q[1] - p[1], q[0] - p[0]))
      wing.box(len / 2, 7.43, .061, len + .15, .19, .264, 0x777770)
      wing.box(len / 2, 4.11, .027, len + .05, .07, .093, stone)
      if (len > 3.1) {
        const u = Math.round(len / 3.3) / 6
        walls.face(face, 0xedece4, [0, 0, u, 0, u, 1 / 3, 0, 1 / 3])
      } else solid.face(face, 0xc9c4b4)
    }
    solid.face(side(7.3, 7.54), steel)
  }
  tops.face(outline.map(([x, z]) => [x, y + 7.54, z]), 0x706d65, null,
    T.ShapeUtils.triangulateShape(outline.map(p => new T.Vector2(...p)), []).flat())
  box(-0.13, 7.43, 0.09, 23.07, 0.19, 0.33, 0x777770)
  box(-0.13, 4.11, 0.027, 22.87, 0.07, 0.093, stone)
  // Recessed entrance, canopy, mail box and shopfront.
  box(0, 0.12, 0.77, 3.54, 0.28, 1.56, 0xaaa598)
  box(0, 1.41, 0.07, 1.68, 2.38, 0.17, 0x332921)
  box(-0.12, 1.4, 0.17, 1.29, 2.27, 0.056, 0x241e1c)
  for (const x of [-0.41, 0.17]) {
    box(x, 1.62, 0.214, 0.54, 1.57, 0.058, 0x425253)
    box(x, 2.13, 0.25, 0.54, 0.045, 0.034, steel)
    box(x, 0.58, 0.215, 0.54, 0.39, 0.057, 0x5a4037)
  }
  // The outer leaf stands open. Mount the pull and the folded edges in
  // its own frame so the grip follows the angle of the door.
  const swing = 1.14
  const leaf = (u, d) => [.78 + u * Math.cos(swing) - d * Math.sin(swing), .63 + u * Math.sin(swing) + d * Math.cos(swing)]
  box(.78, 1.4, .63, 1.03, 2.27, .08, 0x95483a, swing)
  for (const u of [-.486, .486]) {
    const [x, w] = leaf(u, .039)
    box(x, 1.4, w, .055, 2.27, .024, 0x783b31, swing)
  }
  const pull = (y, d) => {
    const [x, w] = leaf(.391, d)
    return local(x, y, w)
  }
  for (const h of [1.19, 1.53]) rod(pull(h, .04), pull(h, .113), .023, steel)
  rod(pull(1.19, .113), pull(1.53, .113), .026, stone)
  for (const u of [-1.61, 1.55]) box(u, 1.58, 0.53, 0.24, 2.82, 1.09, stone)
  box(0, 2.93, 0.91, 3.73, 0.25, 1.88, 0xb9b496)
  box(0, 3.27, 1.77, 3.73, 0.49, 0.17, steel)
  sign(0, 3.27, 1.866, 3.69, 0.45, fascia)
  box(0, 3.78, 1.72, 4.04, 0.49, 0.28, 0xdbd5be)
  sign(0, 3.78, 1.88, 4, 0.47, lettering)
  sign(-1.14, 1.88, 0.058, 0.43, 0.59, hours)
  sign(-2.87, 3.79, 0.08, 0.48, 0.326, number)
  // Blue letter box on the left pier. The folded hood sheds water
  // over the slot, with a separate locked collection panel underneath.
  box(-1.61, 1.31, 1.17, .45, .56, .23, 0x1d4083)
  box(-1.61, 1.49, 1.288, .36, .039, .01, 0x151f2b)
  const lip = (s, y, w) => local(-1.61 + s * .202, y, w)
  solid.face([lip(-1, 1.526, 1.33), lip(1, 1.526, 1.33), lip(1, 1.556, 1.284), lip(-1, 1.556, 1.284)], 0x3760a6)
  box(-1.61, 1.523, 1.327, .404, .013, .01, 0x152e66)
  box(-1.61, 1.248, 1.29, .398, .364, .014, 0x102d56)
  box(-1.61, 1.248, 1.299, .38, .346, .012, 0x214b91)
  rod(local(-1.61, 1.367, 1.303), local(-1.61, 1.367, 1.321), .017, stone)
  box(-1.61, 1.367, 1.322, .004, .019, .004, 0x322d28)
  sign(-1.61, 2.42, 1.1, 0.53, 0.38, plaque)
  box(2.69, 1.6, 0.087, 1.56, 2.47, 0.18, 0x186943)
  for (let j = 0; j < 15; j++) box(2.69, 0.49 + 0.147 * j, 0.19, 1.48, 0.13, 0.047, 0x26945e)
  for (const u of [2.01, 3.37]) rod(local(u, 2.66, 0.18), local(u, 2.66, 0.92), 0.044, steel)
  box(2.69, 2.73, 0.52, 1.81, 0.105, 1.08, 0x316e48)
  for (const u of [4.83, 6.07]) {
    box(u, 3.95, 0.28, 0.95, 0.63, 0.5, 0xceccc1)
    rod(local(u - 0.09, 3.95, 0.52), local(u - 0.09, 3.95, 0.55), 0.244, steel)
    for (let k = -3; k <= 3; k++) box(u - 0.09, 3.95 + k * 0.06, 0.56, 0.46, 0.014, 0.014, stone)
  }
  art.finish(scene, postFront(surface), {}, true)

  // A covered stairwell on the right of the drive, clear of the transverse
  // footway. The cellar is a dark recess and the landing stays outside.
  const [u, d, span, run] = mail.stairs
  const hw = span / 2, front = d + run / 2, back = d - run / 2
  for (const side of [-1, 1]) {
    box(u + side * (hw - 0.11), 0.07, d, 0.22, 0.99, run, 0x92867b)
    box(u + side * (hw - 0.11), 0.59, d, 0.28, 0.091, run, 0xbfb9ad)
    for (const w of [back, d, front]) {
      const x = u + side * (hw - 0.11)
      rod(local(x, 0.59, w), local(x, 2.41, w), 0.043, steel)
    }
  }
  box(u, 0.065, front - 0.12, span - 0.44, 0.99, 0.24, 0x92867b)
  box(u, 0.59, front - 0.12, span - 0.443, 0.091, 0.28, 0xbfb9ad)
  box(u, 0.18, d, span - 0.44, 0.03, run - 0.46, 0x33312c)
  const arch = (i, w) => local(u + (i - 5) * 0.32, 2.84 - 0.023 * (i - 5) ** 2, w)
  for (let i = 0; i < 10; i++) {
    solid.face([arch(i, back), arch(i, front), arch(i + 1, front), arch(i + 1, back)], 0x827565)
    for (const w of [back, d, front]) rod(arch(i, w), arch(i + 1, w), 0.037, steel)
  }

  // Keep the two existing paths through the lawn and the spur to the car park.
  const ground = (u, w) => {
    const p = local(u, 0, w)
    return [p.x, p.z]
  }
  const pads = [
    [[1.82, 2.23], [1.82, 7.82], [7.38, 7.82], [7.38, 2.23]],
    [[4.3, 11.4], [4.95, 14.87], [11.78, 14.87], [12.57, 11.4]],
  ]
  for (const pad of pads)
    paving(asphalt, pad.map(([u, w]) => [...ground(u, w), u / 4, w / 4]), 0.087, new T.Color(0x979492), H)
  for (const [u, from, to] of [[-2.14, 2.42, 6.1], [-2.14, 8, 21.78], [1.96, 2.42, 7.47], [1.96, 11.77, 22.46]]) {
    const n = Math.ceil(to - from), length = (to - from) / n
    for (let i = 0; i < n; i++) {
      const w = from + (i + 0.5) * length
      const [x, z] = ground(u, w)
      frame(x, H(x, z), z, a).box(0, 0.046, 0, 0.116, 0.199, length - 0.009, stone)
    }
  }
  let seed = 3529
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [u, w] of [[-6, 18], [-8.4, 13], [-5.8, 11], [5, 18], [9.7, 17.5]]) {
    for (let i = 0; i < 78; i++) {
      const [x, z] = ground(u + 5 * (random() - 0.5), w + 3.7 * (random() - 0.5))
      const h = H(x, z) - 0.035
      plants.grass.push(x, h, z, 0.19 + 0.13 * random())
      if (i % 2) plants.flowers.push(x, h, z, 0.2 + 0.14 * random())
    }
  }
  for (const [u, w] of mail.trees) {
    const [x, z] = ground(u, w)
    const at = frame(x, H(x, z), z, a).local
    avenueTree((x, h, z) => at(x, h * 1.27, z), random, rod, plants)
  }
}

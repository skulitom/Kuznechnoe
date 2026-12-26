import * as T from 'three'
import { away } from './sheet.js'
import { painter } from './hospital.js'
import { paving } from './paving.js'
import { dandelion } from './treePlacement.js'
import {
  backWindows, bench, birches, door, eaves, endWindows, front, frontWindows, groundLevel, lawn, levels, onTurning,
  pavingLift, pitch, plinth, porch, porchLevel, restHouseId, restPoint, ridge, roofAt, saplings, sideDoor, stairWindows, storey, tower,
  towerRoof, turning,
} from './restHousePlan.js'

const { PI, sin, cos, hypot, min, max, ceil, round } = Math
const { length: L, depth: D } = front
const recess = 0.11
const red = 0x7c2a30, white = 0xe9eae4

const size = 1024
const tiles = {
  paint: [0, 0, 512, 512], base: [0, 520, 1024, 84], door: [520, 0, 240, 360], service: [770, 0, 164, 360],
  stair: [520, 368, 176, 146], stairLit: [704, 368, 176, 146],
}
const glazing = i => [i % 4 * 256 + 4, 612 + (i >> 2 & 1) * 206, 200, 200]
const corners = ([l, r, lo, hi]) => [l, lo, r, lo, r, hi, l, hi]
const part = ([x, y, w, h], a = 0, b = 1, top = 0, low = 1) => corners([
  (x + 1 + a * (w - 2)) / size, (x + 1 + b * (w - 2)) / size,
  1 - (y + 1 + low * (h - 2)) / size, 1 - (y + 1 + top * (h - 2)) / size,
])

// Three metres of pale silicate brick, twelve stretchers by forty courses.
export const silicateTile = 3
let pale
// Shared by every wall of this brick, so the town keeps a single texture.
export const silicate = surface => pale ??= silicateBricks(surface)
export function silicateBricks(surface) {
  return away(surface, 'silicateBricks')(1024, 1024, (c, w, h) => {
    const { random, rect, blot } = painter(c, 1974)
    rect(0, 0, w, h, '#9c9078')
    const rows = 40, columns = 12, bw = w / columns, bh = h / rows
    for (let j = 0; j < rows; j++)
      for (let i = -1; i < columns; i++) {
        const kiln = random(), tone = random() * 14
        const [r, g, b] = kiln < 0.06 ? [212, 191, 160] : kiln < 0.2 ? [227, 212, 182] : [233, 221, 194]
        // The half brick cut by the edge continues on the opposite side.
        for (const x of i < 0 && j % 2 ? [-bw / 2, w - bw / 2] : i === columns - 1 && j % 2 ? [] : i < 0 ? [] : [(i + (j % 2) / 2) * bw]) {
          rect(x + 1.2, j * bh + 1.4, bw - 2.4, bh - 3.2, `rgb(${r - tone | 0},${g - tone | 0},${b - tone | 0})`)
          rect(x + 1.2, (j + 1) * bh - 3.4, bw - 2.4, 1.6, '#6b5f4a58')
        }
      }
    for (let i = 0; i < 40; i++) blot(random() * w, random() * h, 20 + random() * 90, 8 + random() * 24, '#5c50380b')
    for (let i = 0; i < 12000; i++) rect(random() * w, random() * h, 1 + random() * 2, 1, random() < 0.5 ? '#3f34281e' : '#fffbe820')
  })
}

// Pressed steel tiles: twelve waves across 2.2 m, stepped every 35 cm.
const sheet = [2.2, 1.4]
export function restHouseRoof(surface) {
  return away(surface, 'restHouseRoof')(768, 512, (c, w, h) => {
    const { random, rect, blot } = painter(c, 3005)
    rect(0, 0, w, h, '#8d3a42')
    for (let i = 0; i < 40; i++) blot(random() * w, random() * h, 20 + random() * 70, 8 + random() * 30, random() < 0.5 ? '#b0626718' : '#4b141a16')
    const wave = w / 12, step = h / 4
    for (let i = 0; i < 12; i++) {
      const g = c.createLinearGradient(i * wave, 0, (i + 1) * wave, 0)
      for (const [t, colour] of [[0, '#33090eb0'], [0.18, '#33090e40'], [0.45, '#ffc9c850'], [0.62, '#ffc9c838'], [0.85, '#33090e30'], [1, '#33090eb0']])
        g.addColorStop(t, colour)
      rect(i * wave, 0, wave + 1, h, g)
    }
    for (let j = 0; j < 4; j++) {
      const g = c.createLinearGradient(0, j * step, 0, (j + 1) * step)
      for (const [t, colour] of [[0, '#ffd8d640'], [0.1, '#ffd8d600'], [0.82, '#2a060a00'], [0.96, '#2a060a90'], [1, '#2a060ac0']]) g.addColorStop(t, colour)
      rect(0, j * step, w, step + 1, g)
    }
  })
}

export function restHouseArt(surface) {
  return away(surface, 'restHouseArt')(size, size, c => {
    const { random, rect, blot } = painter(c, 3)
    const frame = '#eceee9', shadow = '#a9aeab'
    function pane(x, y, w, h, high, curtain) {
      const g = c.createLinearGradient(0, y, 0, y + h)
      for (const [t, colour] of high ? [[0, '#5c7488'], [0.5, '#48584f'], [1, '#2c3930']] : [[0, '#3f4f45'], [0.5, '#2b382d'], [1, '#252b27']]) g.addColorStop(t, colour)
      rect(x, y, w, h, g)
      c.save()
      c.beginPath()
      c.rect(x, y, w, h)
      c.clip()
      // The windows mostly reflect the birches around the house.
      for (let i = 0; i < 46; i++)
        blot(x + random() * w, y + h * (0.25 + 0.75 * random()), 4 + random() * 9, 5 + random() * 13, ['#54683a70', '#6d7d4660', '#1c281d80', '#3b4e2f80'][i % 4])
      if (curtain) {
        const reach = w * curtain
        for (let u = 0; u < reach; u += 4 + random() * 6) rect(x + u, y, 3 + random() * 3, h, '#d9d5c65c')
      }
      c.restore()
      rect(x, y, w, 4, '#13191a80')
      rect(x, y, 3, h, '#13191a60')
    }
    const bar = (x, y, w, h) => {
      rect(x, y, w, h, frame)
      if (w < h) rect(x + w - 2, y, 2, h, shadow)
      else rect(x, y + h - 2, w, 2, shadow)
    }
    // Plastic windows with a narrow opening leaf beside a fixed pane.
    for (let i = 0; i < 8; i++) {
      const [x, y, w, h] = glazing(i), high = i > 3, split = x + w * (i % 2 ? 0.6 : 0.38)
      rect(x - 4, y - 3, w + 8, h + 6, frame)
      pane(x + 13, y + 13, split - x - 19, h - 26, high, [0.8, 0, 0.35, 0.6][i % 4])
      pane(split + 9, y + 13, x + w - split - 22, h - 26, high, [0, 0.4, 0, 0.7][i % 4])
      bar(split - 6, y, 15, h)
      for (const [a, b, m, n] of [[0, 0, w, 11], [0, h - 11, w, 11], [0, 0, 11, h], [w - 11, 0, 11, h]]) bar(x + a, y + b, m, n)
    }
    for (const [x, y, w, h] of [tiles.stair, tiles.stairLit]) {
      rect(x - 2, y - 2, w + 4, h + 4, frame)
      pane(x + 13, y + 11, w / 2 - 24, h - 22, x > 600, 0)
      pane(x + w / 2 + 11, y + 11, w / 2 - 24, h - 22, x > 600, 0)
      bar(x + w / 2 - 11, y, 22, h)
      for (const [a, b, m, n] of [[0, 0, w, 11], [0, h - 11, w, 11], [0, 0, 13, h], [w - 13, 0, 13, h]]) bar(x + a, y + b, m, n)
    }
    {
      // Whitewash over brick. The courses still show through in places.
      const [x, y, w, h] = tiles.paint
      rect(x, y, w, h, '#e7e7e0')
      for (let j = 0; j < 47; j++) {
        rect(x, y + j * h / 46.67, w, 1, '#8e908a38')
        for (let i = 0; i < 14; i++) rect(x + (i + j % 2 / 2) * w / 14, y + j * h / 46.67, 1, h / 46.67, '#8e908a26')
      }
      for (let i = 0; i < 60; i++) blot(x + random() * w, y + random() * h, 8 + random() * 46, 5 + random() * 24, i % 3 ? '#9b9c930f' : '#fffff424')
      for (let i = 0; i < 26; i++) rect(x + random() * w, y + h * random(), 2 + random() * 3, h * 0.2 * random(), '#7f7f7416')
    }
    {
      const [x, y, w, h] = tiles.base
      rect(x, y, w, h, '#a3a49e')
      for (let i = 0; i < 70; i++) blot(x + random() * w, y + random() * h, 10 + random() * 50, 5 + random() * 16, ['#6f716a30', '#c2c3bb30', '#5d624f2c'][i % 3])
      for (let i = 0; i < 40; i++) rect(x + random() * w, y + h * (0.55 + random() * 0.4), 8 + random() * 40, 8, '#4f553f26')
      for (let i = 0; i < 3500; i++) rect(x + random() * w, y + random() * h, 2, 1, random() < 0.5 ? '#3d3e3a30' : '#e6e6de30')
      rect(x, y, w, 4, '#d5d6cf70')
    }
    {
      // Double steel door in the same grey-white paint as the canopy.
      const [x, y, w, h] = tiles.door
      rect(x, y, w, h, '#8f9496')
      rect(x + 7, y + 7, w - 14, h - 7, '#c8cccd')
      for (let i = 0; i < 26; i++) blot(x + 20 + random() * (w - 40), y + 20 + random() * (h - 40), 10 + random() * 36, 6 + random() * 40, '#8b939720')
      rect(x + 151, y + 7, 4, h - 7, '#5f6567')
      rect(x + 155, y + 7, 2, h - 7, '#e5e8e8')
      // The lock and lever stand proud of the leaf. Rub through the paint
      // around them and where boots scuff the lower edge.
      for (let i = 0; i < 46; i++) {
        const u = x + 14 + random() * 210
        rect(u, y + h - 6 - 28 * random() ** 3, 2 + 9 * random(), 1, '#78787770')
      }
      blot(x + 138, y + 190, 13, 20, '#767c7d45')
      rect(x + 62, y + 116, 42, 56, '#eceee9')
      for (let i = 0; i < 6; i++) rect(x + 68, y + 124 + i * 7, 29, 2, '#6b6f70')
    }
    {
      const [x, y, w, h] = tiles.service
      rect(x, y, w, h, '#565d61')
      rect(x + 7, y + 7, w - 14, h - 7, '#828a8e')
      rect(x + 18, y + 22, w - 36, 140, '#7a8286')
      rect(x + 18, y + 186, w - 36, 150, '#7a8286')
      rect(x + w - 30, y + 176, 10, 30, '#363b3d')
    }
  })
}

const canopy = [tower.right, 16.75], shelter = 3.16, landing = porch.top - groundLevel

// Sheet-metal canopy and double steel door beside the stair tower. The slope
// and the split of the door follow the drive view. Fold spacing, hinges and
// the wear on the leading edges of the concrete are estimated.
export function restPorch({ local, box }, solid, tops, rod) {
  const reach = 1.62, [near, far] = canopy, peak = 4.06, foot = 3.27
  const slope = u => peak - (peak - foot) * (u - near) / (far + .06 - near)
  tops.face([local(near, peak, reach), local(far + .06, foot, reach), local(far + .06, foot, 0), local(near, peak, 0)], 0x9aa0a1)
  solid.face([local(near, shelter, reach), local(far, shelter, reach), local(far, shelter, 0), local(near, shelter, 0)], 0xaeb2b0)
  solid.face([local(far, shelter, reach), local(far, shelter, 0), local(far, slope(far), 0), local(far, slope(far), reach)], 0xb4b9b9)
  // The sheet returns over its neighbour at each joint.
  const sheets = 11, run = (far - near) / sheets
  for (let i = 0; i < sheets; i++) {
    const l = near + run * i, r = l + run
    const face = (x, d) => [local(x, shelter, d), local(x, slope(x), d)]
    const [a, b] = face(l, reach), [c, d] = face(r - .018, reach), [e, f] = face(r, reach + .018)
    solid.face([a, c, d, b], i % 3 ? 0xc3c8c8 : 0xbec4c5)
    solid.face([c, e, f, d], 0xd2d7d8)
    const [g, h] = face(r, reach)
    solid.face([e, g, h, f], 0x777d7d)
  }
  box((near + far) / 2, shelter, reach, far - near, .05, .063, 0x92999a)
  rod(local(near, peak, reach), local(far + .06, foot, reach), .028, 0x6a6f70)
  for (const w of [.4, .8, 1.2]) rod(local(near, peak, w), local(far + .06, foot, w), .014, 0x7e8383)

  const centre = (door[0] + door[1]) / 2, width = door[1] - door[0]
  // Use the seam and latch positions on tiles.door.
  const fromSheet = x => door[0] + width * (x - 1) / (tiles.door[2] - 2)
  for (const k of [-1, 1]) {
    const edge = centre + k * (width / 2 - .021)
    box(edge, landing + 1.05, -.065, .042, 2.1, .1, 0x8f9496)
    for (const y of [.34, 1.78]) rod(local(edge - k * .024, landing + y - .06, -.063), local(edge - k * .024, landing + y + .06, -.063), .016, 0x6f7778)
  }
  box(centre, landing + 2.08, -.065, width - .084, .04, .1, 0x8f9496)
  box(centre, landing + .015, -.047, width - .084, .03, .156, 0x797973)
  box(fromSheet(153), landing + 1.045, -.101, .024, 2.03, .03, 0x959c9c)
  const x = fromSheet(138), y = landing + 1
  box(x, y - .018, -.1, .055, .2, .027, 0x4d5254)
  rod(local(x, y, -.1), local(x, y, -.022), .018, 0x33383a)
  rod(local(x + .01, y, -.022), local(x - .128, y, -.022), .014, 0x44494a)

  // Keep the walking surface at porchLevel, including the landing.
  const stairs = porch.right - porch.left, midway = (porch.left + porch.right) / 2
  for (let k = 0; k <= porch.treads; k++) {
    const depth = k ? porch.run : porch.landing
    const w = k ? porch.landing + (k - .5) * depth : depth / 2
    const top = porchLevel(w) - groundLevel
    box(midway, top - .545, w, stairs, 1, depth, 0x928f84)
    box(midway, top - .024, w + .007, stairs + .016, .048, depth + .014, k % 2 ? 0xaaa798 : 0xb0ada0)
  }
}

export function restHouse({
  data, frame, H, scene, rod, solid, tops, plants, petals, asphalt, surface, season, Batch,
}) {
  if (!data.buildings.some(([id]) => id === restHouseId)) return
  const main = frame(front.x, groundLevel, front.z, front.a)
  const { local, box } = main
  const art = new Batch(), brick = new Batch(), panes = new Batch(), sheets = new Batch(), rooms = []
  let seed = 137
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  // Every wall runs left to right when seen from outside.
  const wallFrame = (u, w, turn) => {
    const p = local(u, 0, w)
    return frame(p.x, groundLevel, p.z, front.a + turn)
  }
  const back = wallFrame(L, -D, PI)
  const ends = [wallFrame(0, -D, PI / 2), wallFrame(L, 0, -PI / 2)]
  const quad = ({ local }, l, r, lo, hi, w = 0) => [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)]
  const masonry = (side, l, r, lo, hi) => brick.face(quad(side, l, r, lo, hi), 0xffffff, corners([l, r, lo, hi].map(v => v / silicateTile)))
  const paint = (side, l, r, lo, hi) => {
    const from = side === main ? tower.right : 0
    art.face(quad(side, l, r, lo, hi), 0xffffff, part(tiles.paint, (l - from) / 4.4, (r - from) / 4.4, 1 - hi / 3.5, 1 - lo / 3.5))
  }

  // Cut a strip of wall around its openings and return it to the frames.
  function wall(side, l, r, lo, hi, holes = [], skin = masonry) {
    const face = (a, b, c, d) => b - a > 1e-3 && d - c > 1e-3 && skin(side, a, b, c, d)
    let from = l
    for (const [left, right, sill, head] of holes) {
      face(from, left, lo, hi)
      face(left, right, lo, sill)
      face(left, right, head, hi)
      for (const [u, v, U, V] of [[left, sill, left, head], [right, sill, right, head], [left, sill, right, sill], [left, head, right, head]])
        solid.face([side.local(u, v, 0), side.local(U, V, 0), side.local(U, V, -recess), side.local(u, v, -recess)], 0xc9c6b8)
      from = right
    }
    face(from, r, lo, hi)
  }
  function glass(side, [l, r, lo, hi], tile) {
    panes.face(quad(side, l, r, lo, hi, -recess), 0xffffff, part(tile))
    const lit = random(), glow = lit > 0.62 ? lit : lit * 0.6
    rooms.push(-0.5, -0.5, glow, 0.5, -0.5, glow, 0.5, 0.5, glow, -0.5, 0.5, glow)
  }
  // White lintel bands run past the opening on both sides.
  function trim(side, [l, r, lo, hi], reach = 0.17) {
    side.box((l + r) / 2, hi + 0.075, 0.006, r - l + 2 * reach, 0.15, 0.03, white)
    side.box((l + r) / 2, lo - 0.03, 0.05, r - l + 0.16, 0.06, 0.17, white)
  }
  const opening = (centre, floor) => [centre - 0.65, centre + 0.65, ...levels[floor]]
  let count = 0
  function windows(side, centres, floor) {
    return centres.map(centre => {
      const hole = opening(centre, floor)
      glass(side, hole, glazing(floor * 4 + (count++ * 3 + floor) % 4))
      trim(side, hole)
      return hole
    })
  }
  function base(side, l, r, w = 0.045) {
    const n = max(1, round((r - l) / 7.5))
    for (let i = 0; i < n; i++) {
      const a = l + i * (r - l) / n, b = l + (i + 1) * (r - l) / n
      art.face(quad(side, a, b, -0.95, plinth, w), 0xffffff, part(tiles.base, 0, min(1, (b - a) / 7.5)))
      solid.face([side.local(a, plinth, 0), side.local(b, plinth, 0), side.local(b, plinth, w), side.local(a, plinth, w)], 0xb9bab3)
    }
  }

  // Entrance front. Whitewash covers the wall beneath the canopy.
  const { left, right, out, brick: brickTop } = tower
  const [low, high] = frontWindows.map((centres, floor) => windows(main, centres, floor))
  const beside = (holes, l, r) => holes.filter(([a, b]) => a > l && b < r)
  wall(main, 0, left, plinth, storey, beside(low, 0, left))
  wall(main, 0, left, storey, eaves, beside(high, 0, left))
  wall(main, right, L, storey, eaves, beside(high, right, L))
  wall(main, canopy[1], L, plinth, storey, beside(low, canopy[1], L))
  wall(main, ...canopy, shelter, storey)
  const doorway = [...door, landing, landing + 2.1]
  wall(main, ...canopy, plinth, shelter, [doorway], paint)
  art.face(quad(main, ...doorway, -recess), 0xffffff, part(tiles.door))
  base(main, 0, left)
  base(main, right, L)

  // Stair tower with four windows at the half landings.
  const nose = wallFrame(left, out, 0), width = right - left, middle = width / 2
  const lights = stairWindows.map(([sill, head], i) => {
    const hole = [middle - 0.55, middle + 0.55, sill, head]
    glass(nose, hole, i > 1 ? tiles.stairLit : tiles.stair)
    trim(nose, hole, i === 1 || i === 2 ? 0.3 : 0.12)
    return hole
  })
  const cheeks = [wallFrame(left, 0, PI / 2), wallFrame(right, out, -PI / 2)]
  for (const [l, r, line] of [[0, middle - 0.55, 2.95], [middle + 0.55, width, 3.43]]) {
    wall(nose, l, r, plinth, line, [], paint)
    wall(nose, l, r, line, brickTop)
  }
  lights.forEach((hole, i) => wall(nose, hole[0], hole[1], i ? (lights[i - 1][3] + hole[2]) / 2 : plinth,
    i < 3 ? (hole[3] + lights[i + 1][2]) / 2 : brickTop, [hole], i ? masonry : paint))
  // Both sides carry on beneath the main roof.
  for (const [k, side] of cheeks.entries()) {
    const [l, r] = k ? [0, out + 2.1] : [-2.1, out]
    if (k) {
      paint(side, 0, out, plinth, 3.43)
      masonry(side, 0, out, 3.43, eaves)
    } else masonry(side, 0, out, plinth, eaves)
    masonry(side, l, r, eaves, brickTop)
    base(side, 0, out)
  }
  base(nose, 0, width)
  // Slack cable beside the third window.
  const slack = [0, 0.3, 0.62, 1].map(t => nose.local(middle + 0.62 + t * (middle - 0.62), 3.06 + 0.1 * t - 0.75 * t * (1 - t) * 0.6, 0.03))
  for (let i = 1; i < slack.length; i++) rod(slack[i - 1], slack[i], 0.012, 0x6e6d66)

  // Back wall and the two ends.
  const [rearLow, rearHigh] = backWindows.map((centres, floor) => windows(back, centres.map(t => L - t).reverse(), floor))
  const service = [L - sideDoor[1], L - sideDoor[0], plinth, plinth + 2.05]
  wall(back, 0, L, plinth, storey, [...rearLow, service])
  wall(back, 0, L, storey, eaves, rearHigh)
  art.face(quad(back, ...service, -recess), 0xffffff, part(tiles.service))
  base(back, 0, L)
  const siding = (side, l, r, lo, hi, colour, top) => {
    // Lapped boards. Each one leans out over the board below.
    const n = ceil((hi - lo) / 0.19), h = (hi - lo) / n
    for (let j = 0; j < n; j++) {
      const y = lo + j * h, [a, b] = top(y, l, r), [A, B] = top(y + h, l, r)
      const tint = new T.Color(colour).multiplyScalar(0.9 + 0.16 * random())
      solid.face([side.local(a, y, 0.045), side.local(b, y, 0.045), side.local(B, y + h, 0.02), side.local(A, y + h, 0.02)], tint)
      solid.face([side.local(a, y, 0.045), side.local(b, y, 0.045), side.local(b, y, 0.015), side.local(a, y, 0.015)], 0x33393b)
    }
  }
  const underMain = (y, l, r) => {
    const reach = max(0, min(D / 2, (ridge - 0.07 - y) / pitch))
    return [max(l, D / 2 - reach), min(r, D / 2 + reach)]
  }
  for (const side of ends) {
    endWindows.forEach((centres, floor) =>
      wall(side, 0, D, floor ? storey : plinth, floor ? eaves : storey, windows(side, centres, floor)))
    base(side, 0, D)
    siding(side, 0, D, eaves - 0.02, ridge - 0.08, 0x3f7396, underMain)
    side.box(D / 2, eaves - 0.06, 0.03, D + 0.06, 0.09, 0.05, 0x3a5a70)
    for (const u of [1.7, 3.1, 6.4, 9.7, 11.1]) side.box(u, 6.95, 0.004, 0.14, 0.2, 0.02, 0x23221f)
  }

  // Main roof over boxed eaves, then the tower roof running into it.
  const lap = 0.5, gable = 0.45, edge = roofAt(lap)
  function cover(a, b, c, d, run, rise) {
    sheets.face([a, b, c, d], 0xffffff, [0, 0, run[0], 0, run[1], rise, run[2], rise].map((v, i) => i % 2 ? v / sheet[1] : v / sheet[0]))
    tops.roof.face([a, b, c, d])
  }
  const span = L + 2 * gable, slope = hypot(D / 2 + lap, ridge - edge)
  for (const side of [1, -1]) {
    const w = side > 0 ? lap : -D - lap, inner = side > 0 ? 0 : -D
    cover(local(-gable, edge, w), local(L + gable, edge, w), local(L + gable, ridge, -D / 2), local(-gable, ridge, -D / 2), [span, span, 0], slope)
    solid.face([local(-gable, edge - 0.17, w), local(L + gable, edge - 0.17, w), local(L + gable, edge + 0.01, w), local(-gable, edge + 0.01, w)], red)
    solid.face([local(-gable, edge - 0.16, w), local(L + gable, edge - 0.16, w), local(L + gable, eaves - 0.02, inner), local(-gable, eaves - 0.02, inner)], 0x77756d)
    for (const u of [-gable, L + gable]) {
      solid.face([local(u, edge - 0.17, w), local(u, edge + 0.02, w), local(u, ridge + 0.02, -D / 2), local(u, ridge - 0.17, -D / 2)], red)
      const v = u < 0 ? 0 : L
      solid.face([local(u, edge - 0.16, w), local(v, edge - 0.16, w), local(v, ridge - 0.16, -D / 2), local(u, ridge - 0.16, -D / 2)], 0x8b8a82)
    }
  }
  for (let u = -gable; u < L; u += span / 3) rod(local(u, ridge + 0.02, -D / 2), local(u + span / 3, ridge + 0.02, -D / 2), 0.085, red)

  const centre = (left + right) / 2, wing = width / 2 + tower.lap, tip = out + tower.lap
  const eave = towerRoof(centre + wing), joins = y => -D / 2 + (ridge - y) / pitch
  for (const k of [-1, 1]) {
    const u = centre + k * wing, end = joins(eave), crest = joins(tower.ridge), rise = hypot(wing, tower.ridge - eave)
    cover(local(u, eave, tip), local(u, eave, end), local(centre, tower.ridge, crest), local(centre, tower.ridge, tip), [tip - end, tip - crest, 0], rise)
    solid.face([local(u, eave - 0.16, tip), local(u, eave + 0.02, tip), local(centre, tower.ridge + 0.02, tip), local(centre, tower.ridge - 0.16, tip)], red)
    solid.face([local(u, eave - 0.15, tip), local(u, eave + 0.01, tip), local(u, eave + 0.01, end), local(u, eave - 0.15, end)], red)
    const v = centre + k * width / 2
    solid.face([local(u, eave - 0.14, tip), local(u, eave - 0.14, end), local(centre, tower.ridge - 0.14, crest), local(centre, tower.ridge - 0.14, tip)], 0x6f6e67)
    // Grey boards close the short wall between the brick and the eaves.
    solid.face([local(v, brickTop, out), local(v, brickTop, -2.3), local(v, towerRoof(v) - 0.12, -3.4), local(v, towerRoof(v) - 0.12, out)], 0x9a9c99)
  }
  rod(local(centre, tower.ridge + 0.02, tip), local(centre, tower.ridge + 0.02, joins(tower.ridge)), 0.075, red)
  siding(nose, 0, width, brickTop + 0.16, tower.ridge - 0.14, 0xa6a8a6, (y, l, r) => {
    const reach = max(0, (tower.ridge - 0.14 - y) / tower.pitch)
    return [max(l, middle - reach), min(r, middle + reach)]
  })
  const skirt = [nose.local(-0.12, brickTop - 0.02, 0.36), nose.local(width + 0.12, brickTop - 0.02, 0.36), nose.local(width + 0.12, brickTop + 0.2, 0), nose.local(-0.12, brickTop + 0.2, 0)]
  tops.face(skirt, red)
  nose.box(middle, brickTop - 0.06, 0.18, width + 0.24, 0.09, 0.36, 0x6b2329)

  restPorch(main, solid, tops, rod)

  // Small gabled canopy at the grey side door on the back wall.
  {
    const u = L - (sideDoor[0] + sideDoor[1]) / 2 - 0.05, half = 1.5, y = 3.02, top = 3.6, w = 1.25
    for (const k of [-1, 1]) {
      const rim = [back.local(u + k * half, y, 0), back.local(u + k * half, y, w), back.local(u, top, w), back.local(u, top, 0)]
      tops.face(rim, 0x86303a)
      solid.face(rim.map(p => p.clone().setY(p.y - 0.05)), 0x5c5148)
      rod(back.local(u + k * (half - 0.25), 2.35, 0.03), back.local(u + k * (half - 0.25), y - 0.02, w - 0.15), 0.03, 0x4d4a44)
      rod(back.local(u + k * half, y, w), back.local(u, top, w), 0.035, red)
    }
    solid.face([back.local(u - half + 0.1, y, w - 0.06), back.local(u + half - 0.1, y, w - 0.06), back.local(u, top - 0.05, w - 0.06)], 0x55656f, null, [0, 1, 2])
    back.box(u, plinth - 0.34, 0.6, 1.5, 0.64, 1.2, 0x8f8d84)
  }

  // Rainwater pipes at the corners, beside the tower and beside the door.
  const pipe = (side, u, w, high, low = -0.1, colour = 0x3f3a35) => {
    rod(side.local(u, high, w + 0.3), side.local(u, high - 0.45, w), 0.05, colour)
    rod(side.local(u, high - 0.45, w), side.local(u, low + 0.32, w), 0.05, colour)
    rod(side.local(u, low + 0.32, w), side.local(u, low + 0.18, w + 0.2), 0.05, colour)
  }
  pipe(nose, 0.17, 0.09, 8.55, 0)
  pipe(main, 16.8, 0.09, edge - 0.05, 0)
  pipe(main, 0.16, 0.09, edge - 0.05, 0.4)
  pipe(main, L - 0.16, 0.09, edge - 0.05)
  pipe(back, 0.16, 0.09, edge - 0.05)
  pipe(back, L - 0.16, 0.09, edge - 0.05, 0.4)

  // Sunburst grille on the ground window beside the entrance.
  {
    const [l, r, lo, hi] = opening(frontWindows[0][3], 0), w = 0.03
    const origin = [l + 0.04, lo + 0.04]
    const tip = a => {
      const t = min((r - 0.02 - origin[0]) / max(1e-6, cos(a)), (hi - 0.02 - origin[1]) / max(1e-6, sin(a)))
      return [origin[0] + t * cos(a), origin[1] + t * sin(a)]
    }
    // Weld the fan to its perimeter, with the ends of each rail in the brick.
    for (const y of [origin[1], hi - .02]) {
      rod(local(l - .024, y, w), local(r + .024, y, w), .014, white)
      for (const x of [l - .024, r + .024]) box(x, y, .017, .046, .066, .046, white)
    }
    for (const x of [origin[0], r - .02])
      rod(local(x, origin[1], w), local(x, hi - .02, w), .014, white)
    for (let k = 1; k < 9; k++) {
      const [u, y] = tip(k * PI / 18)
      rod(local(...origin, w), local(u, y, w), 0.009, 0xe4e6e0)
    }
    for (const q of [0.32, 0.62])
      for (let k = 0; k < 6; k++) {
        const at = a => local(origin[0] + q * cos(a), origin[1] + q * sin(a), w)
        rod(at(k * PI / 12), at((k + 1) * PI / 12), 0.008, 0xe4e6e0)
      }
  }

  // The drive widens into broken asphalt between the bench and the steps.
  for (const ring of turning)
    paving(asphalt, ring.map(([u, w]) => [...restPoint(u, w), u / 4, w / 4]), pavingLift, new T.Color(0x8b8782), H)
  {
    const [x, z, a] = bench
    const { local: q, box } = frame(x, H(x, z), z, a)
    for (const u of [-0.68, 0.68]) {
      box(u, 0.16, 0, 0.2, 0.52, 0.46, 0xdedfd9)
      rod(q(u, 0.4, 0.2), q(u, 0.93, 0.3), 0.024, 0x7d8082)
    }
    for (const w of [-0.16, 0, 0.16]) box(0, 0.45, w, 1.7, 0.045, 0.13, 0xb9bdbb)
    for (const y of [0.66, 0.83]) box(0, y, 0.255 + (y - 0.66) * 0.2, 1.7, 0.11, 0.03, 0xb9bdbb)
  }

  // Short grass with dandelions, thinning out over the crumbled edge.
  const [u0, u1, w0, w1] = lawn
  for (let u = u0, i = 0; u < u1; u += 0.38)
    for (let w = w0; w < w1; w += 0.38, i++) {
      const U = u + random() * 0.38, W = w + random() * 0.38, scatter = random()
      if (onTurning(U, W, 0.02 + 0.16 * scatter) || (U > left - 0.2 && W < out + 0.2)) continue
      const [x, z] = restPoint(U, W), y = H(x, z)
      plants.meadow.push(x, y - 0.02, z, 0.15 + 0.22 * scatter)
      if (scatter > 0.955) dandelion(petals, x, y, z, i)
    }
  // Taller tufts follow the side where nobody drives.
  const verge = [[12.1, 4.4], [10.2, 6.9], [10.2, 9.7], [13.4, 12.7]]
  for (let i = 1; i < verge.length; i++) {
    const [u, w] = verge[i - 1], [U, W] = verge[i], n = ceil(hypot(U - u, W - w) / 0.3)
    for (let j = 0; j < n; j++) {
      const t = (j + random()) / n, [x, z] = restPoint(u + t * (U - u) - 0.25 * random(), w + t * (W - w) + 0.1 * random())
      if (random() < 0.7) plants.grass.push(x, H(x, z) - 0.04, z, 0.16 + 0.24 * random())
    }
  }

  // Lilac at the corner of the tower, and birches beside the drive.
  for (const [u, w, h] of [[9.5, 2.9, 2.7], [10.3, 2.6, 2.9], [11.1, 2.35, 2.3], [8.7, 2.1, 2.2]]) {
    const [x, z] = restPoint(u, w)
    plants.shrubs.push(x, H(x, z) - 0.06, z, h, 5, 0.5, 0.62, 0.55)
  }
  for (const [i, [u, w, h]] of [...birches, ...saplings].entries()) {
    const [x, z] = restPoint(u, w)
    plants.trees.push([x, z, h, i % 3 === 2 ? 3 : 1])
  }

  brick.finish(scene, silicate(surface), {}, true).name = 'rest house brick'
  const atlas = restHouseArt(surface)
  art.finish(scene, atlas).name = 'rest house details'
  const roof = sheets.finish(scene, restHouseRoof(surface), {}, true)
  roof.name = 'rest house roof'
  // Glossy paint picks up the sky at a low angle. Snow covers it in winter.
  roof.material.onBeforeCompile = shader => {
    shader.uniforms.season = season
    shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      float glance = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.4);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.57,.66), .62 * glance);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.73,.77,.79), season.z * .93);`)
  }
  const glassware = panes.finish(scene, atlas)
  glassware.name = 'rest house windows'
  glassware.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
  glassware.material.userData.homeWindows = 'photo'
}

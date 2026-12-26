import * as T from 'three'
import { away } from './sheet.js'
import { paving } from './paving.js'
import { roofSnow } from './roofSnow.js'
import {
  hospitalId, hospitalYardId, front, bays, bay, storey, groundFloor, hospitalPoint, hospitalCoords,
  retaining, forecourt, serviceCourt, rearApron, throat, pavingLift, forecourtLevel, porches,
  lampPole, birches, hedges, yardHut,
} from './hospitalPlan.js'
import { onTrim } from './spatialBatches.js'

const { PI, sin, cos, hypot, atan2, min, max, ceil, floor } = Math
const { length: L, depth: D } = front
const recess = 0.13
// Metres above the ground floor. The south slope is cut by two stair towers.
const plinth = -0.12, base = -3.4, eaves = 6.7, pitch = 0.29
const roofAt = w => eaves + 0.15 - pitch * w
const ridgeW = -D / 2, ridge = eaves + 0.15 + pitch * D / 2
const notches = [[12.9, 18.4], [66.4, 71.6]]

// Glazing from east to west in the panoramas. A has one fanlight beside a
// full pane, B has two fanlights and a wide central post.
const lower = '-AAABBAAABB-AAAAAAAAAAA-'
const upper = 'ABBAABAAABBAAAAAAAAAAAAA'
const postAt = type => type === 'B' ? .5 : .47
const postWidth = type => type === 'B' ? 62 : 25

const size = 2048
const tiles = {
  rubble: [0, 1000, 2048, 260], concrete: [0, 1270, 2048, 380],
  narrow: [4, 1664, 150, 380], door: [164, 1664, 210, 380], cellar: [384, 1664, 400, 254],
  stair: [794, 1664, 420, 380], service: [1224, 1664, 190, 380],
  plaque: [1424, 1664, 300, 214], number: [1734, 1664, 110, 110], maroon: [1734, 1784, 240, 120],
}
const glazing = (type, high, k) => {
  const i = (high ? 4 : 0) + (type === 'B' ? 2 : 0) + k % 2
  return [(i % 4) * 512 + 4, floor(i / 4) * 496 + 4, 504, 480]
}
const part = ([x, y, w, h], a = 0, b = 1, top = 0, low = 1) => [
  (x + 1.5 + a * (w - 3)) / size, (x + 1.5 + b * (w - 3)) / size,
  1 - (y + 1.5 + low * (h - 3)) / size, 1 - (y + 1.5 + top * (h - 3)) / size,
]
const corners = ([l, r, lo, hi]) => [l, lo, r, lo, r, hi, l, hi]

export function painter(c, seed) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const rect = (x, y, w, h, colour) => {
    c.fillStyle = colour
    c.fillRect(x, y, w, h)
  }
  const blot = (x, y, rx, ry, colour) => {
    c.fillStyle = colour
    c.beginPath()
    c.ellipse(x, y, rx, ry, random() * PI, 0, 2 * PI)
    c.fill()
  }
  return { random, rect, blot }
}

// Two bays by one storey, so the 75 mm courses meet across every joint.
export function hospitalBricks(surface) {
  return away(surface, 'hospitalBricks')(2048, 1024, (c, w, h) => {
    const { random, rect, blot } = painter(c, 2019)
    rect(0, 0, w, h, '#85796c')
    const rows = 44, columns = 26, bw = w / columns, bh = h / rows
    for (let j = 0; j < rows; j++)
      for (let i = -1; i < columns; i++) {
        const patch = max(0, sin(2 * PI * (i / columns + 0.13 * sin(j / 6))) * sin(2 * PI * (j / rows + 0.2)))
        const kiln = random() - 0.13 * patch, tone = random() * 23
        const [r, g, b] = kiln < 0 ? [205, 160, 139] : kiln < 0.18 ? [224, 197, 177] : [230, 212, 188]
        const x = (i + (j % 2) / 2) * bw
        rect(x + 1.4, j * bh + 1.3, bw - 2.8, bh - 3.1,
          `rgb(${r - tone + 6 | 0},${g - tone + 5 | 0},${b - tone + 4 | 0})`)
        rect(x + 1.4, (j + 1) * bh - 3.3, bw - 2.8, 1.5, '#6c5d4c42')
        // Keep the half bricks at the two edges identical when repeated.
        if (i === -1 && j % 2) rect(w - bw / 2 + 1.4, j * bh + 1.3, bw / 2, bh - 3.1,
          `rgb(${r - tone + 6 | 0},${g - tone + 5 | 0},${b - tone + 4 | 0})`)
      }
    for (let i = 0; i < 60; i++) blot(random() * w, random() * h, 30 + random() * 130, 14 + random() * 40, '#5c4b3a0a')
    for (let i = 0; i < 30000; i++) rect(random() * w, random() * h, 1 + random() * 2, 1, random() < 0.5 ? '#3f34281c' : '#fff6e31c')
  })
}

// Painted profiled steel, 2.2 m of eave by 4 m of slope. The paint has faded
// between the ribs and rust runs from a few of the fixings.
const sheetWidth = 2.2, sheetRun = 4
export function hospitalRoof(surface) {
  return away(surface, 'hospitalRoof')(1024, 1024, (c, w, h) => {
    const { random, rect, blot } = painter(c, 88)
    rect(0, 0, w, h, '#b5483f')
    for (let i = 0; i < 2; i++) rect(i * w / 2, 0, w / 2, h, i ? '#d8685a24' : '#7a241f20')
    for (let i = 0; i < 70; i++) blot(random() * w, random() * h, 20 + random() * 90, 12 + random() * 60, random() < 0.5 ? '#dd8d7d14' : '#64201c14')
    for (let i = 0; i < 90; i++) rect(random() * w, random() * h, 2 + random() * 5, 60 + random() * 260, '#64362e18')
    const rib = w / 11
    for (let i = 0; i < 11; i++) {
      const g = c.createLinearGradient(i * rib, 0, (i + 1) * rib, 0)
      for (const [t, colour] of [[0, '#4a1210a0'], [0.12, '#4a121030'], [0.3, '#ffb7a53c'], [0.5, '#ffb7a530'], [0.62, '#4a121018'], [1, '#4a1210a0']])
        g.addColorStop(t, colour)
      rect(i * rib, 0, rib + 1, h, g)
      for (const y of [0.1, 0.43, 0.76]) rect((i + 0.4) * rib, y * h, 5, 5, '#59403acc')
    }
    for (let i = 0; i < 2; i++) rect(i * w / 2, 0, 3, h, '#3d1210b0')
    rect(0, h * 0.5, w, 4, '#3d121090')
  })
}

export function hospitalArt(surface) {
  return away(surface, 'hospitalArt')(size, size, c => {
    const { random, rect, blot } = painter(c, 1251)
    // Birches and hedge opposite below, open sky above.
    function pane(x, y, w, h, high, cloth) {
      const g = c.createLinearGradient(0, y, 0, y + h)
      for (const [t, colour] of high ? [[0, '#355a80'], [0.6, '#6a879d'], [1, '#3b4b4a']]
        : [[0, '#3d4e50'], [0.3, '#2b3a2c'], [1, '#30352f']]) g.addColorStop(t, colour)
      rect(x, y, w, h, g)
      c.save()
      c.beginPath()
      c.rect(x, y, w, h)
      c.clip()
      const skyline = y + h * (high ? 0.7 : 0.16)
      for (let i = 0; i < 90; i++) {
        const u = x + random() * w, v = skyline + (0.15 + random()) * h * 0.5
        blot(u, v, 7 + random() * 17, 9 + random() * 25, ['#2b3e24a0', '#3e542c90', '#56683580', '#1f2d2090'][i % 4])
      }
      if (!high) {
        for (let i = 0; i < 40; i++)
          blot(x + random() * w, y + h * (0.6 + 0.13 * random()), 12, 9, i % 3 ? '#5e7434a0' : '#7b8440a0')
        rect(x, y + h * 0.75, w, h * 0.25, '#4c504ca8')
      }
      // Curtains are drawn back to one side, with folds of uneven width.
      if (cloth === 'blind' || cloth === 'net') {
        const net = cloth === 'net', reach = w * (net ? 0.45 : 0.24)
        for (let u = 0; u < reach; u += 5 + random() * 11)
          rect(net ? x + w - u - 9 : x + u, y, 4 + random() * 6, h, net ? '#dfded338' : '#cbc5b248')
      }
      if (cloth === 'sill') {
        rect(x, y + h - 13, w, 13, '#b8b3a3')
        for (let i = 0; i < 3; i++) {
          const u = x + w * (0.2 + 0.3 * i)
          rect(u - 11, y + h - 34, 22, 22, '#94604a')
          for (let k = 0; k < 9; k++) blot(u + random() * 40 - 20, y + h - 44 - random() * 36, 5, 14, '#3e5a34')
        }
      }
      c.restore()
      rect(x, y, w, 7, '#171d1f70')
      rect(x, y, 5, h, '#171d1f50')
    }
    const white = '#e9ebe6'
    const bar = (x, y, w, h) => {
      rect(x, y, w, h, white)
      if (w < h) rect(x + w - 3, y, 3, h, '#aeb3b0')
      else rect(x, y + h - 3, w, 3, '#a7aca9')
    }
    for (const high of [0, 1])
      for (const type of 'AB')
        for (const k of [0, 1]) {
          const [x, y, w, h] = glazing(type, high, k)
          rect(x - 4, y - 4, w + 8, h + 8, white)
          const cloth = [['blind', 'net'], ['net', 'sill']][high][k]
          pane(x + 18, y + 18, w - 36, h - 36, high, type === 'B' && k ? 'sill' : cloth)
          const post = postWidth(type), middle = x + w * postAt(type)
          bar(middle - post / 2, y, post, h)
          bar(x, y + h * 0.28, middle - x, 23)
          if (type === 'B') bar(middle, y + h * 0.28, x + w - middle, 23)
          for (const [a, b, m, n] of [[0, 0, w, 18], [0, h - 18, w, 18], [0, 0, 18, h], [w - 18, 0, 18, h]])
            bar(x + a, y + b, m, n)
        }
    // Granite rubble bedded in mortar, damp and mossy near the asphalt.
    {
      const [x, y, w, h] = tiles.rubble
      rect(x, y, w, h, '#5d5a52')
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 34; i++) {
          const u = x + (i + 0.5 * (j % 2) + random() * 0.5) * w / 34, v = y + (j + 0.5 + 0.2 * random()) * h / 6
          const shade = 108 + random() * 42 | 0
          for (const d of [0, w, -w]) {
            blot(u + d, v + 3, 32, 22, '#4a4841')
            blot(u + d, v, 29 + random() * 5, 19 + random() * 4, `rgb(${shade},${shade - 2},${shade - 10})`)
          }
        }
      // Old render still covers most of the stone.
      for (let i = 0; i < 210; i++)
        blot(x + random() * w, y + h * random(), 24 + random() * 72, 12 + random() * 34, ['#8b887e70', '#77746b80', '#98948970'][i % 3])
      for (let i = 0; i < 150; i++) blot(x + random() * w, y + h * (0.1 + 0.6 * random()), 6 + random() * 21, 4 + random() * 10, '#4d58306b')
      for (let i = 0; i < 6000; i++) rect(x + random() * w, y + random() * h, 2 + random() * 3, 2, i % 2 ? '#2f2d2838' : '#d3cfc22e')
    }
    {
      const [x, y, w, h] = tiles.concrete
      rect(x, y, w, h, '#a09c92')
      for (let i = 0; i < 9000; i++) rect(x + random() * w, y + random() * h, 2 + random() * 4, 2, random() < 0.5 ? '#46433b2e' : '#ece7da30')
      for (let i = 0; i < 90; i++) rect(x + random() * w, y, 3 + random() * 9, h * random() * 0.8, '#58544a1c')
      for (let i = 0; i < 80; i++) blot(x + random() * w, y + random() * h, 16 + random() * 70, 8 + random() * 26, '#6f695c26')
      for (let i = 1; i < 6; i++) rect(x + i * w / 6 - 2, y, 4, h, '#605c5380')
    }
    {
      const [x, y, w, h] = tiles.narrow
      rect(x, y, w, h, white)
      pane(x + 13, y + 13, w - 26, h - 26, false, 'net')
    }
    {
      // A fanlight over a pressed steel door with six fields and notices.
      const [x, y, w, h] = tiles.door
      rect(x, y, w, h, '#ddddd4')
      pane(x + 14, y + 11, w - 28, 72, false)
      rect(x, y + 92, w, h - 92, '#241b19')
      rect(x + 9, y + 99, w - 18, h - 99, '#4a302a')
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 2; i++) {
          const u = x + 27 + i * 85, v = y + [112, 206, 292][j], k = [82, 72, 72][j]
          rect(u, v, 72, k, '#2c1c19')
          rect(u + 4, v + 4, 66, k - 6, '#54372f')
          rect(u + 11, v + 11, 52, k - 20, '#46302a')
        }
      rect(x + 88, y + 140, 42, 57, '#e4e2d8')
      rect(x + 105, y + 210, 48, 34, '#e9e7dd')
      for (let i = 0; i < 6; i++) rect(x + 94, y + 148 + i * 7, 29, 2, '#5c5c5c')
      for (let i = 0; i < 4; i++) rect(x + 110, y + 216 + 6 * i, i === 3 ? 21 : 36, 2, '#7e7470')
      for (const u of [91, 119]) rect(x + u, y + 138, 8, 6, '#d9c494a0')
      rect(x + w - 27, y + 233, 13, 41, '#b9b4a8')
    }
    {
      const [x, y, w, h] = tiles.cellar
      rect(x, y, w, h, '#c6c4b8')
      pane(x + 12, y + 12, w - 24, h - 24, false, 'blind')
      for (const t of [0.33, 0.67]) bar(x + w * t - 7, y, 14, h)
    }
    {
      const [x, y, w, h] = tiles.stair
      rect(x, y, w, h, '#cfccbf')
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 3; i++)
          pane(x + 12 + i * (w - 12) / 3, y + 12 + j * (h - 12) / 3, (w - 12) / 3 - 12, (h - 12) / 3 - 12, j < 2)
    }
    {
      const [x, y, w, h] = tiles.service
      rect(x, y, w, h, '#4d5a55')
      rect(x + 9, y + 9, w - 18, h - 9, '#71807a')
      for (const v of [40, 205]) {
        rect(x + 26, y + v, w - 52, 140, '#596661')
        rect(x + 30, y + v + 4, w - 60, 132, '#7a8983')
      }
      rect(x + w - 34, y + 190, 12, 38, '#343b38')
    }
    function sign([x, y, w, h], back, lines, ink = '#f7f8f4') {
      rect(x, y, w, h, back)
      c.strokeStyle = ink
      c.lineWidth = 4
      c.strokeRect(x + 7, y + 7, w - 14, h - 14)
      c.fillStyle = ink
      c.textAlign = 'center'
      for (const [text, v, px] of lines) {
        c.font = 'bold ' + px + 'px Arial'
        c.fillText(text, x + w / 2, y + v * h, w - 30)
      }
    }
    sign(tiles.plaque, '#23509a', [['КУЗНЕЧНЕНСКАЯ', 0.36, 34], ['ПОСЕЛКОВАЯ', 0.56, 34], ['БОЛЬНИЦА', 0.78, 42]])
    sign(tiles.number, '#234c8c', [['2А', 0.68, 62]])
    sign(tiles.maroon, '#74263c', [['СЛУЖЕБНЫЙ', 0.45, 32], ['ВХОД', 0.78, 32]])
  })
}

// Two green doors open on the lower courts. Pick up the pressed fields
// and pull in the painted service tile. Only the rear one has a hood.
function hospitalService({ box, local }, rod, [l, r, lo, hi], hood) {
  const x = (l + r) / 2, w = r - l, h = hi - lo
  const [, , width, height] = tiles.service, dx = w / (width - 3), dy = h / (height - 3)
  const steel = 0x4d5a55
  for (const u of [l + .021, r - .021]) box(u, lo + h / 2, -.073, .048, h, .124, steel)
  box(x, hi - .022, -.073, w - .086, .049, .124, steel)
  box(x, lo + .019, -.022, w + .08, .057, .254, 0x89897f)
  for (const v of [40, 205]) {
    const y = hi - (v + 70 - 1.5) * dy
    box(x, y, -.117, (width - 52) * dx, 140 * dy, .037, 0x596661)
    box(x, y, -.1, (width - 60) * dx, 132 * dy, .026, 0x7a8983)
  }
  const u = r - 26.5 * dx, y = hi - 207.5 * dy
  box(u, y, -.084, 12 * dx, 38 * dy, .094, 0x343b38)
  for (const v of [y - .065, y + .065]) rod(local(u, v, -.055), local(u, v, .045), .013, steel)
  rod(local(u, y - .08, .045), local(u, y + .08, .045), .015, 0xb2ada0)
  if (!hood) return
  box(x, -.02, .6, 1.7, .1, 1.2, 0x89897f)
  box(x, .046, .603, 1.74, .039, 1.238, 0x63635d)
  box(x, -.009, 1.212, 1.74, .105, .029, 0x6a6d64)
  for (const a of [x - .725, x + .725]) {
    box(a, -.326, .031, .083, .56, .074, steel)
    box(a, -.097, .551, .083, .068, 1.083, steel)
    rod(local(a, -.556, .042), local(a, -.1, .964), .032, steel)
  }
}

export function hospital({
  data, frame, H, scene, rod, cable, solid, tops, plants, asphalt, surface, season, Batch,
}) {
  if (!data.buildings.some(([id]) => id === hospitalId)) return
  const { x, z, a } = front
  const main = frame(x, groundFloor, z, a)
  const { local, box } = main
  const art = new Batch(), brick = new Batch(), panes = new Batch(), sheets = new Batch(), rooms = []
  let seed = 2217
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  // Every wall runs left to right when seen from outside.
  const wallFrame = (u, w, turn) => {
    const p = local(u, 0, w)
    return frame(p.x, groundFloor, p.z, a + turn)
  }
  const north = main, south = wallFrame(L, -D, PI)
  const ends = [wallFrame(0, -D, PI / 2), wallFrame(L, 0, -PI / 2)]
  const quad = ({ local }, l, r, lo, hi, w = 0) => [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)]
  const bond = (l, r, lo, hi) => corners([l / (2 * bay), r / (2 * bay), lo / storey, hi / storey])
  // Three bays share one length of concrete or rubble.
  const strip = (tile, height) => (l, r, lo, hi) => {
    const from = floor((l + 1e-6) / bay), at = u => (from % 3 + u / bay - from) / 3
    return corners(part(tile, at(l), min(1, at(r)), (plinth - hi) / height, (plinth - lo) / height))
  }
  const rubble = strip(tiles.rubble, 1.32), concrete = strip(tiles.concrete, base * -1 + plinth)

  // Cut the wall around each opening and return the masonry to its frame.
  function wall(side, l, r, lo, hi, holes, batch, uv, tint = 0xffffff) {
    const face = (a, b, c, d) => {
      if (b - a > 1e-3 && d - c > 1e-3) batch.face(quad(side, a, b, c, d), tint, uv(a, b, c, d))
    }
    let from = l
    for (const [left, right, sill, head] of holes) {
      face(from, left, lo, hi)
      face(left, right, lo, sill)
      face(left, right, head, hi)
      for (const [u, v, U, V] of [[left, sill, left, head], [right, sill, right, head], [left, sill, right, sill], [left, head, right, head]])
        solid.face([side.local(u, v, 0), side.local(U, V, 0), side.local(U, V, -recess), side.local(u, v, -recess)], 0xa39380)
      from = right
    }
    face(from, r, lo, hi)
  }
  function pane(side, [l, r, lo, hi], tile, lit = random()) {
    panes.face(quad(side, l, r, lo, hi, -recess), 0xffffff, corners(part(tile)))
    if (tile === tiles.cellar || tile === tiles.stair) {
      // The stairs have nine small panes. The cellar lights below have
      // just the two uprights, set into a continuous folded sill.
      const stair = tile === tiles.stair
      for (const t of [.33, .67]) {
        side.box(l + (r - l) * t, (lo + hi) / 2, -.112, .048, hi - lo, .049, 0xc6c4b8)
        if (stair) side.box((l + r) / 2, lo + (hi - lo) * t, -.107, r - l, .046, .056, 0xcfccbf)
      }
      if (!stair) side.box((l + r) / 2, lo - .022, .009, r - l + .12, .05, .296, 0xb9b8ae)
    }
    // A ward or a stairwell stays lit here and there at night.
    const glow = lit > 0.66 ? lit : lit * 0.6
    rooms.push(-0.5, -0.5, glow, 0.5, -0.5, glow, 0.5, 0.5, glow, -0.5, 0.5, glow)
  }
  function trim(side, [l, r, lo, hi]) {
    side.box((l + r) / 2, hi + 0.085, 0.004, r - l + 0.44, 0.17, 0.056, 0x8d9189)
    side.box((l + r) / 2, lo - 0.022, 0.045, r - l + 0.13, 0.046, 0.21, 0xdcdfda)
  }
  const wide = (centre, y, width = 2) => [centre - width / 2, centre + width / 2, y + 0.82, y + 2.72]
  // The raised parts of the white frames follow the same two patterns as
  // the glass print. A single fanlight stops at the left of the post.
  function ward(side, hole, type, high, variant) {
    const tile = glazing(type, high, variant)
    pane(side, hole, tile)
    trim(side, hole)
    const [l, r, lo, hi] = hole, [, , width, height] = tile
    const dx = (r - l) / (width - 3), dy = (hi - lo) / (height - 3)
    const mid = l + dx * (width * postAt(type) - 1.5)
    const end = type === 'B' ? r : mid
    side.box(mid, (lo + hi) / 2, .012 - recess, dx * (postWidth(type) - 5), hi - lo - .05, .038, 0xe6e7df)
    side.box((l + end) / 2, hi - dy * (height * .28 + 10), .017 - recess, end - l - .025, 18 * dy, .041, 0xe9eae3)
  }

  // Street front.
  for (let i = 0; i < bays; i++) {
    const l = i * bay, r = l + bay, centre = l + bay / 2
    const low = [], entrance = lower[i] === '-'
    if (entrance) {
      const west = i === bays - 1
      const door = i ? west ? [L - 1.5, L - 0.55] : [38.55, 39.5] : [0.55, 1.5]
      const slot = i ? west ? [L - 2.75, L - 2.1] : [37, 37.66] : [2.1, 2.75]
      const openings = [[...door, 0, 2.6], [...slot, 0.82, 2.72]].sort((a, b) => a[0] - b[0])
      low.push(...openings)
      for (const hole of openings) {
        if (hole[2]) {
          pane(north, hole, tiles.narrow)
          trim(north, hole)
        } else {
          art.face(quad(north, ...hole, -recess), 0xffffff, corners(part(tiles.door)))
          box((hole[0] + hole[1]) / 2, 2.685, 0.004, 1.35, 0.17, 0.056, 0x8d9189)
          rod(local(hole[1] - 0.13, 0.92, -recess), local(hole[1] - 0.13, 0.92, -recess + 0.07), 0.017, 0xb5b1a5)
          rod(local(hole[1] - 0.13, 0.92, -recess + 0.07), local(hole[1] - 0.24, 0.92, -recess + 0.07), 0.014, 0xb5b1a5)
          // Bulkhead lamp beside the fanlight.
          const lamp = west ? hole[0] - .21 : hole[1] + .21
          rod(local(lamp, 2.38, 0), local(lamp, 2.38, .052), .112, 0x585955)
          rod(local(lamp, 2.38, .052), local(lamp, 2.38, .113), .085, 0xd6c99f)
          for (const h of [2.35, 2.41]) rod(local(lamp - .092, h, .113), local(lamp + .092, h, .113), .006, 0x666760)
        }
      }
    } else {
      low.push(wide(centre, 0))
      ward(north, low[0], lower[i], false, i)
    }
    wall(north, l, r, plinth, storey, low, brick, bond)
    const high = wide(i ? centre : 1.75, storey, i && i < bays - 1 ? 2 : 1.45)
    ward(north, high, upper[i], true, i * 3 + 1)
    wall(north, l, r, storey, eaves, [high], brick, bond)

    // The rubble plinth ends at the retaining wall. A lower storey opens
    // onto the service court, then disappears into the birch bank.
    const split = retaining[0][0]
    if (l < split) wall(north, l, min(r, split), -1.4, plinth, [], art, rubble)
    if (r <= split) continue
    const holes = []
    if (i === 12) holes.push([41.9, 42.85, -2.36, -0.42])
    else if (i < 18) holes.push([centre - 0.75, centre + 0.75, -1.62, -0.62])
    wall(north, max(l, split), r, base, plinth, holes, art, concrete)
    if (i === 12) {
      art.face(quad(north, ...holes[0], -recess), 0xffffff, corners(part(tiles.service)))
      hospitalService(north, rod, holes[0], false)
    } else for (const hole of holes) pane(north, hole, tiles.cellar)
    if (i < 18) box(r, -1.5, 0.11, 0.38, 2, 0.25, 0xa3a196)
  }
  box((40.6 + 18 * bay + 0.19) / 2, -0.33, 0.055, 18 * bay + 0.19 - 40.6, 0.36, 0.15, 0x9a988e)

  // Rear elevation. Its window spacing continues the street front. The two
  // stair towers have offset landings and break through the red roof.
  for (let i = 0; i < bays; i++) {
    const l = i * bay, r = l + bay, centre = l + bay / 2, u = L - centre
    const tower = notches.some(([a, b]) => u > a - 0.4 && u < b + 0.4)
    const door = u > 13 && u < 16.6
    const cellar = door ? [centre - 0.55, centre + 0.55, -2.2, -0.2] : [centre - 0.75, centre + 0.75, -1.3, -0.5]
    const blank = tower && !door
    wall(south, l, r, base, plinth, blank ? [] : [cellar], art, concrete)
    if (door) {
      art.face(quad(south, ...cellar, -recess), 0xffffff, corners(part(tiles.service)))
      hospitalService(south, rod, cellar, true)
    } else if (!blank) pane(south, cellar, tiles.cellar)
    const holes = tower ? [[centre - 0.85, centre + 0.85, 1.7, 3.2], [centre - 0.85, centre + 0.85, 4.75, 6.25]]
      : [wide(centre, 0), wide(centre, storey)]
    holes.forEach((hole, k) => {
      if (tower) {
        pane(south, hole, tiles.stair)
        trim(south, hole)
      } else ward(south, hole, (i * 5 + k) % 4 ? 'A' : 'B', k, i + k)
      wall(south, l, r, k ? storey : plinth, k ? eaves : storey, [hole], brick, bond)
    })
  }
  // One corridor window at each end of both floors, below brick gables.
  for (const side of ends) {
    for (let k = 0; k < 2; k++) {
      const hole = wide(D / 2, k * storey, 1.45)
      ward(side, hole, 'A', k, k)
      wall(side, 0, D, k ? storey : plinth, k ? eaves : storey, [hole], brick, bond)
    }
    for (let l = 0; l < D; l += bay) wall(side, l, min(D, l + bay), base, plinth, [], art, concrete)
    brick.face([side.local(0, eaves, 0), side.local(D, eaves, 0), side.local(D / 2, ridge - 0.05, 0)], 0xffffff,
      [0, eaves / storey, D / 2 / bay, eaves / storey, D / 4 / bay, ridge / storey], [0, 1, 2])
  }

  // Profiled red sheets on projecting rafter ends. The shared roof field
  // makes both slopes walkable.
  const edge = 0x74332e, timber = 0x5b4d42, slope = hypot(D / 2 + 0.75, ridge - roofAt(0.75)) / sheetRun
  const runs = [[-0.5, L + 0.5, 1]]
  let from = -0.5
  for (const [l, r] of [...notches, [L + 0.5]]) {
    runs.push([from, l, -1])
    from = r
  }
  for (const [l, r, side] of runs) {
    const w = side > 0 ? 0.75 : -D - 0.75, y = roofAt(0.75)
    sheets.face([local(l, y, w), local(r, y, w), local(r, ridge, ridgeW), local(l, ridge, ridgeW)], 0xffffff,
      [l / sheetWidth, 0, r / sheetWidth, 0, r / sheetWidth, slope, l / sheetWidth, slope])
    tops.roof.sheet(local(l, y, w), local(r, y, w), local(l, ridge, ridgeW))
    // Rib ends show as a scalloped line against the sky.
    for (let u = ceil(l / 0.2) * 0.2; u < r - 0.1; u += 0.2)
      solid.face([local(u + 0.025, y + 0.015, w), local(u + 0.145, y + 0.015, w), local(u + 0.12, y + 0.05, w), local(u + 0.05, y + 0.05, w)], 0x9c3b34)
    const inner = side > 0 ? -0.02 : -D + 0.02
    solid.face([local(l, y - 0.05, w), local(r, y - 0.05, w), local(r, roofAt(0) - 0.05, inner), local(l, roofAt(0) - 0.05, inner)], 0x73665a)
    solid.face([local(l, y - 0.09, w), local(r, y - 0.09, w), local(r, y + 0.015, w), local(l, y + 0.015, w)], edge)
    // A timber plate closes the gap between the masonry and the soffit.
    const face = side > 0 ? 0.004 : -D - 0.004, left = max(0, l), right = min(L, r)
    solid.face([local(left, eaves - 0.03, face), local(right, eaves - 0.03, face), local(right, roofAt(0) - 0.03, face), local(left, roofAt(0) - 0.03, face)], 0x6a5d50)
    for (let u = max(0.2, l + 0.2); u < min(L, r); u += bay / 2)
      rod(local(u, roofAt(0) - 0.15, inner), local(u, y - 0.12, w - side * 0.05), 0.068, timber)
  }
  for (let u = -0.5; u < L; u += 10.09)
    rod(local(u, ridge + 0.02, ridgeW), local(min(L + 0.5, u + 10.09), ridge + 0.02, ridgeW), 0.09, edge)
  for (const [l, r] of notches) {
    const flat = 6.99, end = -D - 0.12, meet = -D + (flat - roofAt(0)) / pitch
    tops.face([local(l, flat, ridgeW), local(r, flat, ridgeW), local(r, flat, end), local(l, flat, end)], 0x85847d)
    solid.face([local(l, flat, ridgeW), local(r, flat, ridgeW), local(r, ridge, ridgeW), local(l, ridge, ridgeW)], 0x74695d)
    for (const u of [l, r]) {
      solid.face([local(u, flat, ridgeW), local(u, ridge, ridgeW), local(u, flat, meet)], 0x74695d, null, [0, 1, 2])
      solid.face([local(u, eaves - 0.02, -D), local(u, flat, -D), local(u, flat, meet + 0.6), local(u, eaves - 0.02, meet + 0.6)], 0x9b8d7c)
    }
    brick.face(quad(south, L - r, L - l, eaves, flat), 0xffffff, bond(L - r, L - l, eaves, flat))
    box((l + r) / 2, flat + 0.01, end + 0.04, r - l + 0.1, 0.1, 0.14, 0x5d5f5b)
  }
  for (const [u, w] of [[74.1, -4.4], [66.7, -5.6], [46.4, -5.5], [31.6, -4.9], [16.5, -4.8]]) {
    const y = roofAt(w)
    box(u, y + 0.28, w, 0.44, 0.86, 0.44, 0x64605a)
    box(u, y + 0.75, w, 0.62, 0.06, 0.62, 0x3f3f3d)
  }

  // Full-height brick fins shelter the two end doors. Thin concrete canopies
  // collect moss above all three entrances.
  for (const [l, r] of [[0, 0.38], [L - 0.38, L]]) {
    const out = 1.04, low = -1.4, top = roofAt(1.04) - 0.09
    for (const u of [l, r])
      brick.face([local(u, low, 0), local(u, low, out), local(u, top, out), local(u, top, 0)], 0xffffff,
        bond(0, out, low, top))
    brick.face(quad(north, l, r, low, top, out), 0xffffff, bond(0, r - l, low, top))
    box((l + r) / 2, top, out / 2, 0.44, 0.06, out + 0.06, 0x6a6660)
  }
  porches.forEach((p, i) => {
    const [l, r] = [[-0.45, 3.02], [37.85, 40.95], [L - 3.02, L + 0.45]][i]
    const u = (l + r) / 2, width = r - l
    box(u, 2.99, 0.78, width, 0.13, 1.62, 0x85867e)
    box(u, 2.915, 1.55, width - 0.08, 0.05, 0.06, 0x6e6f68)
    box(u, 3.17, 0.03, width - 0.3, 0.25, 0.09, 0x77786c)
    tops.roof.awning(local, u, 3.06, 0.78, width, 1.62)
    art.face(quad(north, l, r, 2.925, 3.055, 1.593), 0xd4d3c5, corners(part(tiles.concrete, 0, .32, 0, .065)))
    // Low hummocks taper into the slab. At the wet lip some of the
    // growth spills down its vertical face in uneven tongues.
    for (let k = 0; k < 46; k++) {
      const s = .22 + random() * .36, lip = k % 2
      const x = l + s / 2 + (k + random()) / 47 * (width - s)
      const peak = 3.078 + random() * .026, w = lip ? 1.47 : .2 + random() * 1.1
      const reach = lip ? .27 + .01 * (k % 8) : .2 + random() * .3, turn = lip ? 0 : random() - .5
      const tint = [0x667034, 0x7b7a3c, 0x525e31, 0x6d6540][k % 4]
      const patch = [local(x, peak, w)], frontEdge = 1.602 + .005 * sin(x * 28)
      for (let j = 0; j < 8; j++) {
        const a = PI * j / 4 + turn, scale = .45 + .05 * sin(7 * x + j * 2)
        const spill = lip && j >= 1 && j <= 3
        patch.push(local(x + s * scale * cos(a), spill ? 3.064 : 3.052, spill ? frontEdge : w + reach * scale * sin(a)))
      }
      solid.face(patch, tint, null, [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 6, 5, 0, 7, 6, 0, 8, 7, 0, 1, 8])
      if (lip) solid.face([local(x - s * .22, 3.035, frontEdge), local(x + s * .15, 3.036 - .045 * cos(x * 28) ** 2, frontEdge),
        patch[2], patch[4]], tint)
    }
    for (let k = 0; k < 14; k++) {
      const q = local(l + 0.2 + random() * (width - 0.4), 3.05, 0.2 + random() * 1.2)
      plants.grass.push(q.x, q.y, q.z, 0.05 + 0.07 * random())
    }
    const centre = (p.left + p.right) / 2, across = p.right - p.left
    const y = p.top - groundFloor
    box(centre, y - 0.6, p.landing / 2, across, 1.2, p.landing, 0x929188)
    for (let k = 1; k <= p.treads; k++)
      box(centre, y - k * p.rise - 0.4, p.landing + (k - 0.5) * p.run, across, 0.8, p.run - 0.004, k % 2 ? 0x9a988e : 0x8c8b82)
  })
  box(39.05, -.03, .75, .72, .018, .46, 0x392c29)
  for (let k = 0; k < 12; k++) box(39.05, -.02, .562 + k * .034, .664, .009, .023, k % 3 ? 0x59423a : 0x513d34)
  const sign = (tile, u, y, width, height) => {
    box(u, y, .023, width + .012, height + .012, .049, 0x555654)
    art.face(quad(north, u - width / 2, u + width / 2, y - height / 2, y + height / 2, .052), 0xffffff, corners(part(tile)))
  }
  sign(tiles.plaque, 40.15, 2.05, 0.62, 0.44)
  sign(tiles.number, 5.02, 2.95, 0.3, 0.3)
  sign(tiles.maroon, 43.05 + 0.24, -0.72, 0.46, 0.23)
  // Slack service cables on the east half.
  for (const [u, sway] of [[4.98, 0.04], [5.09, -0.03]]) {
    const line = [eaves, 5.1, 3.6, 2.2, 0.9].map((y, i) => local(u + sway * i, y, 0.025))
    for (let i = 1; i < line.length; i++) rod(line[i - 1], line[i], 0.012, 0x2d2b29)
  }
  rod(local(5.09, 2.3, 0.025), local(2.92, 2.96, 0.025), 0.011, 0x2d2b29)

  // Forecourt slab, lower yard and the rear apron.
  const pave = (ring, colour, height, lift = pavingLift) => paving(asphalt, ring.map(([u, w]) => {
    const [X, Z] = hospitalPoint(u, w)
    return [X, Z, u / 4, w / 4]
  }), lift, new T.Color(colour), height)
  const plane = (X, Z) => forecourtLevel(hospitalCoords(X, Z)[0])
  for (const ring of forecourt) pave(ring, 0x908b86, plane)
  pave(throat, 0x908b86, H)
  for (const ring of serviceCourt) pave(ring, 0x86837f, H)
  pave(rearApron, 0x9a948a, H)
  const [[u0, w0], [u1, w1]] = retaining
  const ground = u => forecourtLevel(u) - groundFloor
  for (const [l, r] of [[28, 35], [35, u1]])
    solid.face([local(l, ground(l) - 2.3, 9), local(r, ground(r) - 2.3, 9), local(r, ground(r) + pavingLift, 9), local(l, ground(l) + pavingLift, 9)], 0x7e7c74)

  // Weathered parapet, half rubble and half concrete, with turquoise rails.
  const along = hypot(u1 - u0, w1 + 0.2 - w0), turn = atan2(w1 + 0.2 - w0, u1 - u0)
  const start = local(u0 + 0.21, 0, w0)
  const parapet = frame(start.x, groundFloor, start.z, a + turn)
  const crest = 0.2
  for (const w of [-0.21, 0.21])
    for (let i = 0; i < 3; i++)
      for (const [lo, hi, k] of [[-2.6, -1.3, 1], [-1.3, 0, 0]])
        art.face(quad(parapet, i * along / 3, (i + 1) * along / 3, lo + crest, hi + crest, w), 0xf4f1e8,
          corners(part(tiles.rubble, ((i + k) % 3) / 3, ((i + k) % 3 + 1) / 3)))
  parapet.box(along / 2, crest - 1.25, 0, along - 0.02, 2.5, 0.4, 0x7f7d74)
  for (let i = 0; i < 9; i++)
    parapet.box((i + 0.5) * along / 9, crest + 0.02 - 0.03 * random(), 0.02 * random(), along / 9 + 0.01, 0.09, 0.43 + 0.03 * random(),
      [0x9c988c, 0x928f84, 0x89867b][i % 3], 0.02 * (random() - 0.5))
  const teal = 0x3d8e93
  const posts = Array.from({ length: 6 }, (_, i) => parapet.local(0.15 + i * (along - 0.3) / 5, crest, 0))
  // Beyond the parapet the rail follows the bank down to the lower yard.
  for (const [u, w] of [[u1 + 1.3, 12], [u1 + 2, 14.6]]) {
    const [X, Z] = hospitalPoint(u, w)
    posts.push(new T.Vector3(X, H(X, Z), Z))
  }
  posts.forEach((p, i) => {
    const raise = h => new T.Vector3(p.x, p.y + h, p.z)
    rod(raise(-0.1), raise(0.98), 0.026, teal)
    if (i < 6) {
      rod(raise(.029), raise(.076), .065, 0x575b52)
      rod(raise(.076), raise(.134), .041, 0x367176)
    }
    rod(raise(.942), raise(.992), .032, 0x38787b)
    if (!i) return
    const q = posts[i - 1]
    for (const h of [0.52, 0.97]) rod(new T.Vector3(q.x, q.y + h, q.z), raise(h), 0.021, teal)
  })

  // Broken kerbs, fallen slabs, brick rubble and a few weathered planks.
  function kerb(u, w, U, W, height) {
    const n = max(1, Math.round(hypot(U - u, W - w)))
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, m = u + t * (U - u), k = w + t * (W - w)
      const [X, Z] = hospitalPoint(m, k)
      if (random() < 0.06) continue
      frame(X, height(X, Z) + 0.09, Z, a + atan2(W - w, U - u))
        .box(0, 0.03 - random() * 0.03, 0, hypot(U - u, W - w) / n - 0.015, 0.26, 0.15, random() < 0.3 ? 0xb3b0a5 : 0xc9c7bc)
    }
  }
  for (const [u, w, U, W] of [
    [u1, 9.08, 25.3, 9.08], [25, 9.1, 20.5, 15.1], [20.5, 15.1, 18.6, 17.1],
    [5.1, 17, 3.1, 14], [3.1, 14, -0.1, 9.08], [-0.1, 9.08, -1.58, 9.08], [-1.58, 9, -1.58, 0.2],
  ]) kerb(u, w, U, W, plane)
  for (const [u, w, U, W] of [[18.6, 17.1, 13.5, 22.1], [8.8, 22.1, 5.1, 17]]) kerb(u, w, U, W, H)
  for (const [u, w, U, W] of [[60.7, 0.3, 61.55, 14], [61.55, 14, 61.83, 19.1]]) kerb(u, w, U, W, H)
  for (const [u, w, width, depth, turn] of [[40.35, 4.3, 0.92, 0.4, 1.4], [40.45, 5.1, 0.5, 0.36, 1.62], [2.35, 1.75, 0.8, 0.36, 0.3], [2.5, 2.15, 0.7, 0.34, 0.5]])
    box(u, ground(u) + 0.11, w, width, 0.12, depth, 0x99978d, turn)
  for (let i = 0; i < 34; i++) {
    const u = 14.6 + (random() + random() - 1) * 1.7, w = 0.32 + random() * 0.95
    box(u, ground(u) + 0.08 + 0.22 * random() * (1 - Math.abs(u - 14.6) / 2), w, 0.25, 0.08, 0.12,
      [0x91553f, 0xa06b51, 0x7a4a3b, 0x8f8672][i % 4], random() * 3)
  }
  for (let i = 0; i < 5; i++) box(35.3 + i * 0.16, ground(35) + 0.11 + 0.03 * (i % 2), 0.75, 0.11, 0.035, 1.25, i % 2 ? 0x8a8372 : 0x766f61, 0.24 - i * 0.05)
  for (let i = 0; i < 70; i++) {
    const u = 3.6 + random() * 33.5, q = local(u, ground(u) + pavingLift - 0.03, 0.05 + random() ** 2 * 0.55)
    plants.grass.push(q.x, q.y, q.z, 0.12 + random() * 0.24)
    if (random() < 0.2) plants.flowers.push(q.x, q.y, q.z, 0.17 + random() * 0.12)
  }

  // Street light beside the hedge, turned back towards the entrance.
  {
    const [X, Z] = hospitalPoint(...lampPole), y = H(X, Z)
    const pole = frame(X, y, Z, a)
    pole.box(0, 4.3, 0, 0.21, 8.9, 0.21, 0x9d978a)
    pole.lamp([0, 8.15, 0], [0.5, 8.55, -2.6], 1)
    pole.box(0, 7.75, 0, 1.15, 0.08, 0.09, 0x625b50)
    const eave = local(36.4, eaves - 0.35, 0.05)
    for (const u of [-0.5, 0.5]) {
      rod(pole.local(u, 7.79, 0), pole.local(u, 7.93, 0), 0.035, 0xd8d7cd)
      cable(pole.local(u, 7.93, 0), eave.clone().add(new T.Vector3(0, u * 0.2, 0)), 0x3b3a37)
    }
  }
  const stem = 0x59483a
  for (const line of hedges)
    for (let j = 1; j < line.length; j++) {
      const [u, w] = line[j - 1], [U, W] = line[j], run = hypot(U - u, W - w)
      for (let d = 0; d < run; d += 0.4)
        for (const row of [0, 0.62]) {
          const t = d / run, across = row + (random() - 0.5) * 0.3
          const [X, Z] = hospitalPoint(u + t * (U - u) - (W - w) / run * -across, w + t * (W - w) + (U - u) / run * -across)
          const h = 0.94 + 0.19 * sin(d * 0.9) + 0.2 * random(), y = H(X, Z)
          plants.shrubs.push(X, y, Z, h * 1.18, 5 + ceil(d * 3) % 3, 0.55 + 0.4 * sin(d), 0.62, 0.67)
          const root = new T.Vector3(X, y - 0.04, Z)
          for (let m = 0; m < 3; m++) {
            const q = d * 3.1 + m * 2.1
            rod(root, root.clone().add(new T.Vector3(0.33 * sin(q), h * 0.78, 0.33 * cos(q))), 0.011, stem)
          }
        }
    }
  for (const [u, w, h] of birches) {
    const [X, Z] = hospitalPoint(u, w)
    plants.trees.push([X, Z, h, ceil(u) % 2])
  }

  fencedHut({ data, frame, H, rod, solid, brick, bond, sheets })
  brick.finish(scene, hospitalBricks(surface), {}, true).name = 'hospital brick'
  const atlas = hospitalArt(surface)
  art.finish(scene, atlas, onTrim, true).name = 'hospital details'
  const cover = sheets.finish(scene, hospitalRoof(surface), {}, true)
  cover.name = 'hospital roof'
  roofSnow(cover.material, season)
  const glass = panes.finish(scene, atlas)
  glass.name = 'hospital windows'
  glass.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
  glass.material.userData.homeWindows = 'photo'
}

// The aerial view shows an open enclosure where the footprint suggested a
// single large building. The hut keeps its position and red roof.
function fencedHut({ data, frame, H, rod, solid, brick, bond, sheets }) {
  const plot = data.buildings.find(([id]) => id === hospitalYardId)?.[1]
  if (!plot) return
  const steel = 0xaeb1ac
  plot.forEach(([x, z], i) => {
    const [X, Z] = plot[(i + 1) % plot.length], run = hypot(X - x, Z - z), n = Math.round(run / 2.5)
    const at = (t, h) => {
      const u = x + t * (X - x), v = z + t * (Z - z)
      return new T.Vector3(u, H(u, v) + h, v)
    }
    for (let j = 0; j < n; j++) {
      const l = j / n, r = (j + 1) / n
      rod(at(l, -0.15), at(l, 1.96), 0.042, 0x8b8f8b)
      for (const h of [0.24, 1.8]) rod(at(l, h), at(r, h), 0.02, steel)
      for (let k = 1; k < 13; k++) rod(at(l + (r - l) * k / 13, 0.14), at(l + (r - l) * k / 13, 1.88), 0.009, steel)
    }
  })
  const { x, z, w, d, a } = yardHut
  const low = min(...[-1, 1].flatMap(i => [-1, 1].map(j =>
    H(x + cos(a) * i * w / 2 - sin(a) * j * d / 2, z + sin(a) * i * w / 2 + cos(a) * j * d / 2))))
  const y = H(x, z) + 0.1, { local, box } = frame(x, y, z, a)
  for (const s of [-1, 1]) {
    brick.face([local(-w / 2, low - y - 0.2, s * d / 2), local(w / 2, low - y - 0.2, s * d / 2), local(w / 2, 2.6, s * d / 2), local(-w / 2, 2.6, s * d / 2)],
      0xe9e2d6, bond(0, w, 0, 2.6))
    const u = s * w / 2
    brick.face([local(u, low - y - 0.2, -d / 2), local(u, low - y - 0.2, d / 2), local(u, 2.6, d / 2), local(u, 3.75, 0), local(u, 2.6, -d / 2)],
      0xe9e2d6, [0, 0, d / 2 / bay, 0, d / 2 / bay, 0.79, d / 4 / bay, 1.14, 0, 0.79], [0, 1, 2, 0, 2, 4, 2, 3, 4])
    const eave = s * (d / 2 + 0.35), run = (w + 0.7) / sheetWidth, up = hypot(d / 2 + 0.35, 1.38) / sheetRun
    sheets.face([local(-u - s * 0.35, 2.42, eave), local(u + s * 0.35, 2.42, eave), local(u + s * 0.35, 3.8, 0), local(-u - s * 0.35, 3.8, 0)],
      0xffffff, [0, 0, run, 0, run, up, 0, up])
  }
  box(-1.6, 1.02, d / 2 + 0.03, 1, 2.05, 0.08, 0x5e6a66)
  box(1.5, 1.45, d / 2 + 0.02, 1.2, 1, 0.07, 0xd9d8cf)
  box(1.5, 1.45, d / 2 + 0.05, 1.04, 0.84, 0.05, 0x39464a)
}

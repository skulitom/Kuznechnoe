import * as T from 'three'
import { crossSection, roadSections } from './paving.js'
import { painter } from './hospital.js'
import { away } from './sheet.js'
import { silicate, silicateTile } from './restHouse.js'
import { slate, slateRun, slateWidth } from './fireStation.js'
import { dandelion } from './treePlacement.js'
import { roofSnow } from './roofSnow.js'
import {
  beside, empty, emptyOpenings, gabions, growth, hall, hallBack, hallDoor, hallDrains, hallId, hallPorch, hallWindows, onPineRoad, parking, parkingAngle, parkingRadius, pineRoad, railPosts, wings,
} from './pineRoadPlan.js'

const { PI, hypot, min, max, ceil, round } = Math
const recess = 0.12
const wide = 1024, high = 512
const tiles = {
  gym: [0, 0, 260, 270], room: [268, 0, 230, 190], slim: [506, 0, 130, 160], door: [644, 0, 120, 240], dark: [772, 0, 130, 190],
  vent: [910, 0, 60, 60], parking: [910, 70, 80, 80], rocks: [0, 280, 504, 224], scree: [512, 280, 504, 224],
}
const part = ([x, y, w, h], a = 0, b = 1, top = 0, low = 1) => {
  const l = (x + 1 + a * (w - 2)) / wide, r = (x + 1 + b * (w - 2)) / wide
  const hi = 1 - (y + 1 + top * (h - 2)) / high, lo = 1 - (y + 1 + low * (h - 2)) / high
  return [l, lo, r, lo, r, hi, l, hi]
}

export function pineRoadPaint(surface) {
  return away(surface, 'pineRoadPaint')(wide, high, c => {
    const { random, rect, blot } = painter(c, 613)
    const pane = (x, y, w, h, blind = 0) => {
      const g = c.createLinearGradient(0, y, 0, y + h)
      for (const [t, colour] of [[0, '#8397a0'], [0.45, '#4a5854'], [1, '#2b3431']]) g.addColorStop(t, colour)
      rect(x, y, w, h, g)
      if (blind) rect(x, y, w, h * blind, '#e3ddd2b0')
      rect(x, y, w, 4, '#10161880')
      rect(x, y, 3, h, '#10161860')
    }
    const frame = '#eceeea', bar = 11
    {
      const [x, y, w, h] = tiles.gym
      rect(x, y, w, h, frame)
      for (const [l, r] of [[0, 0.5], [0.5, 1]]) pane(x + bar + l * (w - bar), y + bar, (r - l) * (w - bar) - bar, h * 0.2)
      for (const [l, r, blind] of [[0, 0.31, 0], [0.31, 0.69, 0.95], [0.69, 1, 0]])
        pane(x + bar + l * (w - bar), y + h * 0.2 + 2 * bar, (r - l) * (w - bar) - bar, h * 0.8 - 3 * bar, blind)
    }
    {
      const [x, y, w, h] = tiles.room
      rect(x, y, w, h, frame)
      for (const [l, r, blind] of [[0, 0.26, 0.4], [0.26, 0.74, 0.2], [0.74, 1, 0.4]])
        pane(x + bar + l * (w - bar), y + bar, (r - l) * (w - bar) - bar, h - 2 * bar, blind)
    }
    {
      const [x, y, w, h] = tiles.slim
      rect(x, y, w, h, frame)
      for (const l of [0, 0.5]) pane(x + bar + l * (w - bar), y + bar, 0.5 * (w - bar) - bar, h - 2 * bar, l ? 0.35 : 0)
    }
    {
      const [x, y, w, h] = tiles.door
      rect(x, y, w, h, '#3c2620')
      rect(x + 7, y + 7, w - 14, h - 7, '#553329')
      for (const v of [0.1, 0.54]) rect(x + 20, y + h * v, w - 40, h * 0.36, '#482b22')
      rect(x + w - 24, y + h * 0.5, 7, 24, '#b3aa92')
    }
    {
      // An empty opening. The old frame still hangs in it.
      const [x, y, w, h] = tiles.dark
      rect(x, y, w, h, '#1b1d1a')
      for (let i = 0; i < 9; i++) blot(x + random() * w, y + random() * h, 14 + random() * 24, 10 + random() * 26, '#2d312a60')
      for (const [a, b, m, n] of [[0, 0, w, 7], [0, 0, 7, h], [w - 7, 0, 7, h], [w / 2 - 3, 0, 6, h * 0.8], [0, h * 0.3, w, 6]]) rect(x + a, y + b, m, n, '#7f7a6c')
    }
    {
      const [x, y, w, h] = tiles.vent
      rect(x, y, w, h, '#cfc8b4')
      for (let k = 0; k < 6; k++) rect(x + 6, y + 7 + k * 8, w - 12, 5, '#5f5a4d')
    }
    {
      const [x, y, w, h] = tiles.parking
      rect(x, y, w, h, '#f1f3f2')
      rect(x + 5, y + 5, w - 10, h - 10, '#2563ac')
      c.fillStyle = '#f7f9f8'
      c.font = 'bold 58px Arial'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('P', x + w / 2, y + h / 2 + 3)
    }
    {
      // Two crates of crushed granite, each a metre and a half long, behind wire.
      for (const [name, base, light, size] of [['scree', '#6e675f', 104, 3], ['rocks', '#2c2b29', 92, 5]]) {
        const [x, y, w, h] = tiles[name]
        rect(x, y, w, h, base)
        c.save()
        c.beginPath()
        c.rect(x, y, w, h)
        c.clip()
        for (let i = 0; i < 1500; i++) {
          const tone = light + random() * 74 | 0, px = x + random() * w, py = y + random() * h, r = size + random() * 9
          blot(px + 1, py + 2, r, r * 0.72, '#1d1c1b80')
          blot(px, py, r, r * 0.7, `rgb(${tone + 4},${tone},${tone - 5 + random() * 8 | 0})`)
        }
        c.restore()
      }
      const [x, y, w, h] = tiles.rocks
      for (let u = 0; u < w; u += 13) rect(x + u, y, 1, h, '#c3c7c670')
      for (let v = 0; v < h; v += 13) rect(x, y + v, w, 1, '#c3c7c670')
      for (const u of [0, w / 2 - 2, w - 3]) rect(x + u, y, 4, h, '#a5aaa9b0')
      for (const v of [0, h - 3]) rect(x, y + v, w, 3, '#a5aaa9b0')
    }
  })
}

// The granite baskets step with the grade of the lay-by. Share the
// mitres at the two returns and close only the exposed part of each step.
export function highwayMetalwork(road, { H, rod, solid, art }, random) {
  const depth = .48, corners = roadSections(gabions, depth)
  let last
  for (let i = 1; i < corners.length; i++) {
    const a = corners[i - 1], b = corners[i], count = round(hypot(b.x - a.x, b.z - a.z) / 1.5)
    const rim = (k, side, y) => {
      const [x, z] = crossSection(a, side * depth), [u, v] = crossSection(b, side * depth)
      return new T.Vector3(x + (u - x) * k / count, y, z + (v - z) * k / count)
    }
    for (let k = 0; k < count; k++) {
      const t = i === 2 ? (k + .5) / count : i > 2 ? 1 : 0
      const y = H(...beside(5 + 41 * t, -6)) + .02 * random(), low = y - .7, top = y + 1.3
      const shade = .86 + .2 * random(), tint = new T.Color(shade, shade, shade), from = k % 2 / 2
      const grain = part(tiles.rocks, from, from + .5, 0, 1)
      for (const side of [-1, 1]) {
        const l = side > 0 ? k : k + 1, r = side > 0 ? k + 1 : k
        art.face([rim(l, side, low), rim(r, side, low), rim(r, side, top), rim(l, side, top)], tint, grain)
      }
      art.face([rim(k, 1, top), rim(k + 1, 1, top), rim(k + 1, -1, top), rim(k, -1, top)], tint,
        part(tiles.rocks, from, from + .5, 0, .6))
      const close = (end, floor, cap) => {
        if (cap - floor > .0001) art.face([rim(end, 1, floor), rim(end, -1, floor), rim(end, -1, cap), rim(end, 1, cap)],
          tint, part(tiles.rocks, 0, .34, 0, (cap - floor) / 2))
        rod(rim(end, 1, cap), rim(end, -1, cap), .013, 0x858581)
      }
      close(k, last === undefined ? low : min(last, top), last === undefined ? top : max(last, top))
      if (i === corners.length - 1 && k === count - 1) close(k + 1, low, top)
      last = top
    }
  }

  // Fold the zinc strip over the posts above the dip. The projecting
  // ribs face traffic and the central valley is bolted to every post.
  const fold = [[.42, .039], [.435, .074], [.48, .095], [.515, .095],
    [.56, .044], [.58, .044], [.625, .095], [.66, .095], [.705, .074], [.72, .039]]
  const steel = [0x858a8b, 0x989f9f, 0xb4b9b8, 0xc1c6c6, 0x878d8c, 0x909896, 0xb4b9b8, 0xc2c9c9, 0x969d9d]
  let previous
  for (const post of roadSections(railPosts(road), .1)) {
    const y = H(post.x, post.z)
    const point = (h, offset) => {
      const [x, z] = crossSection(post, -offset)
      return new T.Vector3(x, y + h, z)
    }
    rod(point(-.4, 0), point(.74, 0), .05, 0x8f9594)
    rod(point(.57, .037), point(.57, .065), .019, 0x636a68)
    const edge = fold.map(([h, offset]) => point(h, offset))
    if (previous) for (let j = 1; j < edge.length; j++)
      solid.face([previous[j - 1], edge[j - 1], edge[j], previous[j]], steel[j - 1])
    previous = edge
  }
}

export function pineRoadside({ data, frame, H, scene, rod, solid, tops, plants, petals, surface, season, Batch }) {
  const road = pineRoad(data.roads)
  if (!road || !data.buildings.some(([id]) => id === hallId)) return
  const brick = new Batch(), sheets = new Batch(), art = new Batch(), panes = new Batch(), rooms = []
  let seed = 88
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const quad = ({ local }, l, r, lo, hi, w = 0) => [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)]
  const bond = pts => pts.map(n => n / silicateTile)
  const face = (place, u, w, turn) => {
    const [x, z] = place.at(u, w)
    return frame(x, place.base, z, place.a + turn)
  }
  // Front, right end, back and left end, each from left to right.
  const sides = place => [
    face(place, 0, 0, 0), face(place, place.length, 0, -PI / 2), face(place, place.length, -place.depth, PI), face(place, 0, -place.depth, PI / 2),
  ]
  // Columns of openings, one above another, with their reveals.
  function wall(f, reach, lo, hi, holes, tint, reveal) {
    const put = (l, r, a, b) => r - l > 1e-3 && b - a > 1e-3 && brick.face(quad(f, l, r, a, b), tint, bond([l, a, r, a, r, b, l, b]))
    const columns = new Map()
    for (const hole of holes) columns.set(hole[0], [...columns.get(hole[0]) ?? [], hole])
    let from = 0
    for (const column of [...columns.values()].sort((a, b) => a[0][0] - b[0][0])) {
      const [l, r] = column[0]
      put(from, l, lo, hi)
      let y = lo
      for (const [, , sill, head] of column.sort((a, b) => a[2] - b[2])) {
        put(l, r, y, sill)
        for (const [u, v, U, V] of [[l, sill, l, head], [r, sill, r, head], [l, sill, r, sill], [l, head, r, head]])
          solid.face([f.local(u, v, 0), f.local(U, V, 0), f.local(U, V, -recess), f.local(u, v, -recess)], reveal)
        y = head
      }
      put(l, r, y, hi)
      from = r
    }
    put(from, reach, lo, hi)
  }
  const sign = (f, [l, r, lo, hi], tile, w = -recess, tint = 0xffffff) => art.face(quad(f, l, r, lo, hi, w), tint, part(tile))
  function glass(f, [l, r, lo, hi, tile]) {
    if (tile === 'vent') return sign(f, [l, r, lo, hi], tiles.vent)
    panes.face(quad(f, l, r, lo, hi, -recess), 0xffffff, part(tiles[tile]))
    const lit = random(), glow = lit > 0.7 ? lit : lit * 0.5
    rooms.push(-0.5, -0.5, glow, 0.5, -0.5, glow, 0.5, 0.5, glow, -0.5, 0.5, glow)
    f.box((l + r) / 2, lo - 0.03, 0.05, r - l + 0.16, 0.05, 0.18, 0xd7d6cf)
    f.box((l + r) / 2, hi + 0.06, 0.02, r - l + 0.3, 0.1, 0.07, 0xcac5b8)
  }
  // Low gable of wavy sheets. The ridge runs along the front.
  function roof(place, stain) {
    const { length, depth, eaves, ridge, lap } = place, f = face(place, 0, 0, 0), half = depth / 2
    const edge = eaves - (ridge - eaves) / half * lap, run = hypot(half + lap, ridge - edge), rows = ceil(run / slateRun)
    const l = -0.35, r = length + 0.35, columns = round((r - l) / 3.4), span = (r - l) / columns
    for (const k of [-1, 1]) {
      const on = (s, u, drop = 0) => f.local(u, edge + (ridge - edge) * s / run - drop, -half + k * (half + lap) * (1 - s / run))
      for (let i = 0; i < columns; i++)
        for (let j = 0; j < rows; j++) {
          const u = l + i * span, U = u + span, s = j * slateRun, S = min(run, s + slateRun)
          sheets.face([on(s, u), on(s, U), on(S, U), on(S, u)], stain(random()),
            [u / slateWidth, 0, U / slateWidth, 0, U / slateWidth, (S - s) / slateRun, u / slateWidth, (S - s) / slateRun])
        }
      tops.roof.sheet(on(0, l), on(0, r), on(run, l))
      solid.face([on(0, l, 0.06), on(0, r, 0.06), on(run, r, 0.06), on(run, l, 0.06)], 0x5b4f45)
      solid.face([on(0, l, 0.2), on(0, r, 0.2), on(0, r), on(0, l)], 0x66503f)
      solid.face([on(0, l, 0.2), on(0, r, 0.2), f.local(r, eaves - 0.12, k > 0 ? 0 : -depth), f.local(l, eaves - 0.12, k > 0 ? 0 : -depth)], 0x86776a)
      for (const u of [l, r]) solid.face([on(0, u, 0.2), on(run, u, 0.2), on(run, u, -0.02), on(0, u, -0.02)], 0x66503f)
    }
  }

  // ----- No. 10: white brick, three floors and a gym under one roof -----
  {
    const white = new T.Color(1.06, 1.22, 1.66), foot = new T.Color(0.3, 0.3, 0.36), reveal = 0xd6d3c8
    const [front, right, back, left] = sides(hall), { length: L, depth: D, eaves, ridge } = hall
    for (const [f, reach, holes] of [[front, L, [...hallWindows, hallDoor]], [right, D, []], [back, L, hallBack], [left, D, []]]) {
      wall(f, reach, -0.9, eaves, holes, white, reveal)
      for (const hole of holes) if (hole !== hallDoor) glass(f, hole)
      // The dark footing stops at the door.
      for (const [l, r] of f === front ? [[-0.05, hallDoor[0]], [hallDoor[1], reach + 0.05]] : [[-0.05, reach + 0.05]]) {
        brick.face(quad(f, l, r, -0.9, 0.5, 0.05), foot, bond([l, -0.9, r, -0.9, r, 0.5, l, 0.5]))
        solid.face([f.local(l, 0.5, 0), f.local(r, 0.5, 0), f.local(r, 0.5, 0.05), f.local(l, 0.5, 0.05)], 0x7c766c)
      }
      // Two corbelled courses under the eaves.
      if (f === front || f === back)
        for (const [lo, hi, w] of [[eaves - 0.55, eaves - 0.3, 0.07], [eaves - 0.3, eaves, 0.15]]) {
          brick.face(quad(f, -0.02, reach + 0.02, lo, hi, w), white, bond([0, lo, reach, lo, reach, hi, 0, hi]))
          solid.face([f.local(0, lo, 0), f.local(reach, lo, 0), f.local(reach, lo, w), f.local(0, lo, w)], 0x8f897d)
        }
      else brick.face([f.local(0, eaves, 0), f.local(D, eaves, 0), f.local(D / 2, ridge - 0.04, 0)], white, bond([0, eaves, D, eaves, D / 2, ridge]), [0, 1, 2])
    }
    roof(hall, n => new T.Color(1.2 + 0.14 * n, 1.22 + 0.14 * n, 1.26 + 0.14 * n))
    sign(front, hallDoor, tiles.door)
    // A dark red canopy on boards, a step and the drainpipe beside it.
    const p = front.local, { l, r, depth, top, posts, offset, radius, eave, peak, beam } = hallPorch
    solid.face([p(l, eave, depth), p(r, eave, depth), p(r, peak, 0.02), p(l, peak, 0.02)], 0x7b4640)
    solid.face([p(l, beam, depth), p(r, beam, depth), p(r, eave + .01, depth), p(l, eave + .01, depth)], 0x5a322d)
    for (const u of posts) {
      solid.face([p(u, beam, depth), p(u, eave, depth), p(u, peak, 0), p(u, 2.5, 0)], 0x6b3b35)
      rod(p(u, -0.2, offset), p(u, beam + .01, offset), radius, 0x5d4334)
    }
    front.box((l + r) / 2, top - .15, depth / 2, r - l, .3, depth, 0x9b968c)
    for (const u of hallDrains) {
      rod(p(u, 0.2, 0.12), p(u, eaves - 0.7, 0.12), 0.055, 0x9aa09f)
      rod(p(u, eaves - 0.7, 0.12), p(u, eaves - 0.25, hall.lap - 0.05), 0.055, 0x9aa09f)
    }
    rod(p(0, eaves - 0.2, hall.lap), p(L, eaves - 0.24, hall.lap), 0.07, 0x8d9392)
  }

  // ----- The empty house: whitewash, black windows, rust on the roof -----
  {
    const lime = new T.Color(0.93, 1.02, 1.28), aged = new T.Color(0.85, 0.92, 1.12), damp = new T.Color(0.6, 0.62, 0.7)
    for (const place of wings) {
      const { length: L, depth: D, eaves, ridge } = place, [front, right, back, left] = sides(place)
      for (const [f, reach] of [[front, L], [right, D], [back, L], [left, D]]) {
        const gable = f === right || f === left, holes = gable ? [] : emptyOpenings(L)
        wall(f, reach, -1.3, eaves, holes, lime, 0x8c887c)
        for (const hole of holes) sign(f, hole, tiles.dark)
        brick.face(quad(f, 0, reach, -1.3, 0.3, 0.03), damp, bond([0, -1.3, reach, -1.3, reach, 0.3, 0, 0.3]))
        if (gable) brick.face([f.local(0, eaves, 0), f.local(D, eaves, 0), f.local(D / 2, ridge - 0.04, 0)], aged, bond([0, eaves, D, eaves, D / 2, ridge]), [0, 1, 2])
      }
      roof(place, n => new T.Color(0.84 + 0.3 * n, 0.4 + 0.18 * n, 0.3 + 0.17 * n))
    }
    face(wings[0], 0, 0, 0).box(8, 5.5, -3.4, 0.7, 1.5, 0.7, 0x94604c)
    const [x, z] = parking, post = frame(x, H(x, z), z, parkingAngle)
    rod(post.local(0, -0.2, 0), post.local(0, 2.8, 0), parkingRadius, 0xa9afae)
    sign(post, [-0.32, 0.32, 2.1, 2.74], tiles.parking, 0.05)
    solid.face(quad(post, -0.32, 0.32, 2.1, 2.74, 0.04), 0x9aa09f)
  }

  highwayMetalwork(road, { H, rod, solid, art }, random)

  // ----- Woods, thickets and grass on the verges -----
  const { trees, bushes } = growth(data)
  plants.trees.push(...trees)
  for (const [x, z, h, kind] of bushes) plants.shrubs.push(x, H(x, z) - 0.06, z, h, kind, 0.35 + 0.4 * random(), 0.45 + 0.35 * random(), 0.3 + 0.5 * random())
  let gold = 0
  const tufts = (from, to, near, far, count, flowers, side) => {
    for (let i = 0; i < count; i++) {
      const [x, z] = road.at(from + random() * (to - from), side * (near + random() * (far - near))), size = random()
      if (onPineRoad(x, z, 0.1)) continue
      if (i % 3) plants.grass.push(x, H(x, z) - 0.04, z, 0.16 + 0.24 * size)
      else plants.meadow.push(x, H(x, z) - 0.03, z, 0.12 + 0.2 * size)
      if (size < flowers) dandelion(petals, x, H(x, z), z, gold++)
    }
  }
  for (let i = 0; i < 620; i++) {
    const [x, z] = empty.at(-6 + 36 * random(), 8 - 38 * random()), size = random()
    if (onPineRoad(x, z, -0.35)) continue
    plants.grass.push(x, H(x, z) - 0.04, z, 0.25 + 0.4 * size)
    if (size < 0.08) dandelion(petals, x, H(x, z), z, gold++)
  }
  tufts(1062, 1106, 4.9, 11.6, 620, 0.16, 1)
  tufts(1106, 1180, 4.9, 10, 460, 0.1, 1)
  tufts(985, 1062, 4.9, 8.4, 420, 0.08, 1)
  tufts(985, 1082, 4.9, 6.6, 300, 0.05, -1)
  tufts(872, 985, 4.9, 10, 620, 0.1, -1)
  tufts(872, 985, 4.9, 9, 420, 0.1, 1)
  // A ridge of crushed stone left along the foot of the crates.
  {
    const steps = 30, across = [-12.05, -11.3, -10.5, -9.5], pile = []
    for (let i = 0; i <= steps; i++) {
      const s = 5.6 + 39.8 * i / steps, swell = 0.3 + 0.13 * Math.sin(i * 1.1) + 0.11 * Math.sin(i * 2.7 + 1)
      pile.push(across.map((o, j) => {
        const [x, z] = beside(s, o + (j === 3 ? 0.5 * Math.sin(i * 1.7) : 0))
        return new T.Vector3(x, H(x, z) + [swell + 0.12, swell + 0.16 * random(), swell * 0.45, -0.06][j], z)
      }))
    }
    for (let i = 0; i < steps; i++)
      for (let j = 0; j < 3; j++) {
        const shade = 0.88 + 0.16 * random(), from = i % 2 / 2
        art.face([pile[i][j + 1], pile[i + 1][j + 1], pile[i + 1][j], pile[i][j]], new T.Color(shade, shade * 0.98, shade * 0.95),
          part(tiles.scree, from, from + 0.5, j / 3, (j + 1) / 3))
      }
  }
  for (let i = 0; i < 60; i++) {
    const s = 7 + random() * 37, [x, z] = beside(s, -11.4 + 2.4 * random()), size = 0.08 + 0.16 * random()
    frame(x, H(x, z), z, random() * PI).box(0, size * 0.25, 0, size * 1.4, size, size, [0x8c857b, 0x77716a, 0x9d968c, 0x857468][i % 4], random())
  }

  const atlas = pineRoadPaint(surface)
  for (const [batch, map, name] of [[brick, silicate(surface), 'brick'], [art, atlas, 'details']]) {
    const mesh = batch.finish(scene, map, {}, true)
    mesh.name = 'pine road ' + name
    mesh.material.userData.streetObjects = true
    // Coats of paint even out the bricks and fill the joints.
    if (batch === brick) mesh.material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.7,.52),.58);')
    }
    // Snow settles on the stones and the tops of the crates, not on their sides.
    else mesh.material.onBeforeCompile = shader => {
      shader.uniforms.season = season
      shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 flank=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        float level=abs(dot(flank,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.77,.79),season.z*.92*smoothstep(.5,.8,level));`)
    }
  }
  const covering = sheets.finish(scene, slate(surface), {}, true)
  covering.name = 'pine road roofs'
  roofSnow(covering.material, season)
  const glazing = panes.finish(scene, atlas)
  glazing.name = 'pine road windows'
  glazing.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
  glazing.material.userData.homeWindows = 'photo'
}

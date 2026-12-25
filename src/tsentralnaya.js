import * as T from 'three'
import { painter } from './hospital.js'
import { paving } from './paving.js'
import { away } from './sheet.js'
import { dandelion } from './treePlacement.js'
import { silicate, silicateTile } from './restHouse.js'
import { slate, slateRun, slateWidth } from './fireStation.js'
import { windowPanes } from './windowPanes.js'
import { entry as groceryEntry } from './gastronomPlan.js'
import { roofSnow } from './roofSnow.js'
import {
  hotel, hotelPath, hotelStep, hotelTrees, serviceHouse, serviceTrees, vergePost,
  annex, attic, beds, cornerShops, cornerTrees, crates, drive, everest, everestDoor, everestRoof, everestWindows, fieldWall, fruitTrees,
  greenhouses, grocery, groceryDoor, groceryWindows, kerbBlocks, manholes, onCorner, outside, pavingLift, poles,
  porches, slabs, veranda, woodpile, workshop, workshopCanopy, workshopDoor, workshopRoof, workshopWindows, yard,
} from './tsentralnayaPlan.js'

const { PI, abs, sin, cos, hypot, min, max, ceil, round, floor } = Math
const recess = 0.11

const size = 1024
const tiles = {
  aqua: [0, 726, 402, 298],
  plaster: [0, 0, 512, 384], concrete: [520, 0, 504, 80], blocked: [520, 88, 160, 130], steel: [690, 88, 104, 220], leaf: [802, 88, 104, 220],
  stained: [914, 88, 110, 220], siding: [520, 226, 160, 158], boards: [690, 316, 216, 68], mosaic: [0, 392, 1024, 56],
  wide: [0, 456, 250, 262], old: [258, 456, 250, 262], narrow: [516, 456, 140, 262], shop: [664, 456, 250, 190], attic: [922, 456, 100, 132],
  food: [410, 726, 420, 90], everest: [410, 824, 420, 100],
  fan: [840, 844, 150, 110], film: [410, 932, 200, 88], notice: [620, 932, 80, 88], ply: [708, 932, 120, 88],
}
const posters = [[20, 96, 46, 62, '#c8433a'], [72, 108, 38, 50, '#e0c14a'], [140, 92, 60, 40, '#4d8a56'], [150, 138, 70, 30, '#d9dad4']]
const part = ([x, y, w, h], a = 0, b = 1, top = 0, low = 1) => {
  const l = (x + 1 + a * (w - 2)) / size, r = (x + 1 + b * (w - 2)) / size
  const hi = 1 - (y + 1 + top * (h - 2)) / size, lo = 1 - (y + 1 + low * (h - 2)) / size
  return [l, lo, r, lo, r, hi, l, hi]
}

export function tsentralnayaPaint(surface) {
  return away(surface, 'tsentralnayaPaint')(size, size, c => {
    const { random, rect, blot } = painter(c, 171)
    const words = (text, x, y, px, colour, width, weight = 'bold') => {
      c.font = `${weight} ${px}px Arial`
      c.textAlign = 'center'
      c.fillStyle = colour
      c.fillText(text, x, y, width)
    }
    const wear = ([x, y, w, h], n, tints, width, height) => {
      c.save()
      c.beginPath()
      c.rect(x, y, w, h)
      c.clip()
      for (let i = 0; i < n; i++) blot(x + random() * w, y + random() * h, width * (0.2 + random()), height * (0.2 + random()), tints[i % tints.length])
      c.restore()
    }
    const fill = (tile, colour) => rect(...tile, colour)
    const inside = ([x, y, w, h]) => () => [x + random() * w, y + random() * h]
    {
      // Old lime plaster, grey with damp at the foot.
      const tile = tiles.plaster, [x, y, w, h] = tile, spot = inside(tile)
      fill(tile, '#d5cfc1')
      wear(tile, 150, ['#b7ae9b30', '#e9e4d72e', '#8f877624'], 60, 30)
      for (let i = 0; i < 90; i++) rect(...spot(), 1 + random() * 3, 20 + random() * 120, '#7b73621a')
      const g = c.createLinearGradient(0, y + h * 0.7, 0, y + h)
      g.addColorStop(0, '#6f675600')
      g.addColorStop(1, '#6f675668')
      rect(x, y + h * 0.7, w, h * 0.3, g)
      for (let i = 0; i < 5000; i++) rect(...spot(), 1 + random(), 1, random() < 0.5 ? '#5e574824' : '#fbf8ee28')
      for (let i = 0; i < 9; i++) blot(...spot(), 6 + random() * 16, 4 + random() * 9, '#a4927a80')
    }
    {
      const tile = tiles.concrete, [x, y, w, h] = tile, spot = inside(tile)
      fill(tile, '#b5ab99')
      wear(tile, 60, ['#8f86742e', '#cfc7b630', '#7d746238'], 50, 16)
      for (let i = 0; i < 60; i++) rect(x + random() * w, y, 1 + random() * 3, h * (0.3 + 0.7 * random()), '#5f574624')
      for (let i = 0; i < 2200; i++) rect(...spot(), 1 + random() * 2, 1, random() < 0.5 ? '#4b443630' : '#eee7d830')
      rect(x, y + h - 22, w, 2, '#6d655470')
    }
    {
      // White lime brick fills the old shop windows.
      const [x, y, w, h] = tiles.blocked, rows = 17, bh = h / rows
      fill(tiles.blocked, '#8f897b')
      for (let j = 0; j < rows; j++)
        for (let i = -1; i < 7; i++) {
          const l = max(0, (i + j % 2 / 2) * w / 7), r = min(w, (i + 1 + j % 2 / 2) * w / 7), tone = 214 + random() * 22 | 0
          if (r > l) rect(x + l + 0.8, y + j * bh + 0.8, r - l - 1.6, bh - 1.7, `rgb(${tone},${tone - 3},${tone - 13})`)
        }
      wear(tiles.blocked, 14, ['#a08a5528', '#6f685a20'], 24, 9)
    }
    const door = (tile, colour, edge, seams) => {
      const [x, y, w, h] = tile
      fill(tile, edge)
      rect(x + 4, y + 4, w - 8, h - 4, colour)
      for (const s of seams) rect(x + w * s, y + 4, 2, h - 4, edge)
      wear(tile, 26, ['#5d636320', '#eef1f01e', '#7d5b4318'], 22, 30)
      rect(x + w - 17, y + h * 0.42, 8, 22, '#3d4244')
      for (const v of [0.16, 0.8]) rect(x + 3, y + h * v, 5, 17, '#4a5052')
    }
    door(tiles.steel, '#9ba1a2', '#747b7c', [])
    door(tiles.leaf, '#b2bcc4', '#7d868d', [0.5])
    for (const [tile, tone, dark] of [[tiles.stained, [176, 98, 45], '#5c2d1280'], [tiles.siding, [176, 98, 45], '#5c2d1280'], [tiles.boards, [84, 58, 42], '#1d130dc0']]) {
      const [x, y, w, h] = tile, n = tile === tiles.boards ? 18 : 12
      for (let i = 0; i < n; i++) {
        const k = 0.86 + random() * 0.26
        rect(x + i * w / n, y, w / n + 1, h, `rgb(${tone.map(v => v * k | 0).join()})`)
        rect(x + i * w / n, y, 1.6, h, dark)
        for (let j = 0; j < 5; j++) rect(x + i * w / n + random() * w / n, y + random() * h, 1, 20 + random() * h * 0.5, '#3d1d0c30')
      }
      if (tile === tiles.stained) {
        // The little window at the end of the porch.
        rect(x + 24, y + 62, 46, 92, '#e4e2d8')
        rect(x + 30, y + 68, 34, 80, '#3a4544')
        rect(x + 45, y + 68, 4, 80, '#e4e2d8')
      }
    }
    {
      // Broken pink and grey stone set in panels along the foot of 3А.
      const [x, y, w, h] = tiles.mosaic
      for (let i = 0; i < 20; i++) {
        const l = x + i * w / 20, pink = i % 2
        rect(l, y, w / 20 + 1, h, pink ? '#a28078' : '#8f908d')
        for (let j = 0; j < 95; j++) blot(l + 2 + random() * (w / 20 - 4), y + random() * h, 1.5 + random() * 3.4, 1 + random() * 2.4,
          (pink ? ['#bda097', '#87625c', '#c9b2a8', '#74534f'] : ['#b3b4b0', '#6f716f', '#a3a39c', '#c6c5bf'])[j % 4])
        rect(l, y, 1.5, h, '#54504a90')
      }
    }
    const white = '#e9ebe8', wood = '#7c5b43'
    function pane(x, y, w, h, curtain = 0) {
      const g = c.createLinearGradient(0, y, 0, y + h)
      for (const [t, colour] of [[0, '#71858f'], [0.4, '#3d4a46'], [1, '#262e2b']]) g.addColorStop(t, colour)
      rect(x, y, w, h, g)
      wear([x, y, w, h], 20, ['#4f654060', '#2a372a70', '#7f927050'], 14, 18)
      if (curtain) for (let u = 0; u < w; u += 5 + random() * 6) rect(x + u, y, 3, h * curtain, '#dcd9cd50')
      rect(x, y, w, 4, '#0f151680')
      rect(x, y, 3, h, '#0f151660')
    }
    const lattice = ([x, y, w, h], colour, uprights, transom, curtain, bar = 12) => {
      rect(x, y, w, h, colour)
      const xs = [0, ...uprights, 1], split = transom ? y + h * transom : y
      if (transom) pane(x + bar, y + bar, w - 2 * bar, split - y - bar * 1.5)
      for (let i = 1; i < xs.length; i++) {
        const l = x + w * xs[i - 1] + (i > 1 ? bar / 2 : bar), r = x + w * xs[i] - (i < xs.length - 1 ? bar / 2 : bar)
        pane(l, split + (transom ? bar / 2 : bar), r - l, y + h - split - bar * (transom ? 1.5 : 2), curtain)
        rect(l, y + h - bar, r - l, 2, '#00000040')
      }
    }
    lattice(tiles.wide, white, [0.36, 0.68], 0.29, 0.8)
    lattice(tiles.old, wood, [0.5], 0.3, 0.45, 11)
    lattice(tiles.narrow, white, [], 0.29, 0.7)
    lattice(tiles.shop, white, [0.5], 0, 0)
    // Posters in the shop windows. The lettering is invented and unreadable.
    for (const [u, v, w, h, colour] of posters) {
      const [x, y] = tiles.shop
      rect(x + u, y + v, w, h, colour)
      for (let k = 0; k < 4; k++) rect(x + u + 5, y + v + 6 + k * h / 5, w - 10 - random() * 12, 3, '#ffffffa0')
    }
    {
      const [x, y, w, h] = tiles.attic
      fill(tiles.attic, '#7b3f2a')
      rect(x + 9, y + 8, w - 18, h - 10, '#a7a49b')
      for (let k = 0; k < 13; k++) {
        rect(x + 9, y + 9 + k * 9, w * 0.46, 6, '#8d8878')
        rect(x + 9, y + 15 + k * 9, w * 0.46, 3, '#1f1c18')
      }
      rect(x + 53, y + 8, 4, h - 10, '#7b3f2a')
    }
    fill(tiles.food, '#e8e6da')
    rect(tiles.food[0] + 4, tiles.food[1] + 4, 412, 82, '#2f7a48')
    words('ПРОДУКТЫ', tiles.food[0] + 210, tiles.food[1] + 66, 60, '#f3f1e4', 380)
    fill(tiles.everest, '#dfe3e6')
    rect(tiles.everest[0] + 4, tiles.everest[1] + 4, 412, 92, '#2c5a92')
    words('ЭВЕРЕСТ', tiles.everest[0] + 240, tiles.everest[1] + 72, 62, '#f2f4f5', 320)
    {
      const [x, y] = tiles.everest
      c.fillStyle = '#e9eef2'
      c.beginPath()
      c.moveTo(x + 18, y + 80)
      c.lineTo(x + 50, y + 20)
      c.lineTo(x + 84, y + 80)
      c.fill()
    }
    {
      const [x, y, w, h] = tiles.fan
      rect(x, y, w, h, '#d9d8cf')
      blot(x + 58, y + 56, 46, 46, '#8d8f8a', 0)
      blot(x + 58, y + 56, 40, 40, '#3c4040', 0)
      c.strokeStyle = '#b9bab4'
      c.lineWidth = 2
      for (const r of [10, 18, 26, 34, 42]) {
        c.beginPath()
        c.arc(x + 58, y + 56, r, 0, 2 * PI)
        c.stroke()
      }
      for (let k = 0; k < 8; k++) rect(x + 114, y + 16 + k * 10, 28, 3, '#9d9e97')
      wear(tiles.fan, 10, ['#8c6b4826'], 20, 14)
    }
    {
      // Cellular polycarbonate with the frame and some leaves showing through.
      const [x, y, w, h] = tiles.film, g = c.createLinearGradient(0, y, 0, y + h)
      for (const [t, colour] of [[0, '#e3e9ea'], [0.55, '#c4cfcc'], [1, '#93a48c']]) g.addColorStop(t, colour)
      rect(x, y, w, h, g)
      wear(tiles.film, 26, ['#6f8a5a2c', '#f3f7f73a'], 26, 14)
      for (let u = 0; u < w; u += 4) rect(x + u, y, 1, h, '#ffffff36')
      for (let k = 0; k <= 4; k++) rect(x + k * (w - 5) / 4, y, 5, h, '#7f8a8878')
    }
    {
      const [x, y, w, h] = tiles.notice
      rect(x, y, w, h, '#e7d64c')
      for (let k = 0; k < 9; k++) rect(x + 8, y + 10 + k * 8, w - 16 - random() * 18, 3, '#4e4a35b0')
    }
    {
      const [x, y, w, h] = tiles.ply
      rect(x, y, w, h, '#d2a660')
      wear(tiles.ply, 30, ['#a97a3c30', '#f0cd8c30'], 34, 6)
      for (const [a, b, m, n] of [[0, 0, w, 9], [0, h - 9, w, 9], [0, 0, 9, h], [w - 9, 0, 9, h], [w / 2 - 4, 0, 9, h]]) {
        rect(x + a, y + b, m, n, '#dcb573')
        rect(x + a, y + b + n - 1, m, 1, '#7d582a80')
      }
    }
    {
      // Peeling aqua limewash over the ochre render. This space in the
      // existing atlas sits below the window frames.
      const tile = tiles.aqua, [x, y, w, h] = tile
      fill(tile, '#a7d1cf')
      wear(tile, 130, ['#5178771e', '#e4e6cc39', '#6081871e'], 37, 25)
      wear(tile, 180, ['#61665425', '#5178772a'], 3, 29)
      c.save()
      c.beginPath()
      c.rect(...tile)
      c.clip()
      for (let i = 0; i < 90; i++) {
        const a = x + random() * w, b = y + random() * h
        const scale = i < 16 ? 14 : 4
        for (let j = 0; j < 19; j++) {
          const X = a + scale * (random() - 0.5) * 2.2, Y = b + scale * (random() - 0.5) * 1.8
          const r = (0.06 + random() ** 2 * 0.62) * scale
          blot(X, Y - 1, r, r * 1.35, '#62695a75', 0)
          blot(X, Y, r, r * 1.35, j % 3 ? '#c1a581de' : '#d4ba92db', 0)
        }
      }
      const wash = c.createLinearGradient(0, y, 0, y + h)
      for (const [u, col] of [[0, '#30474468'], [0.14, '#51706a00'], [0.77, '#45382f00'], [1, '#473a3194']]) wash.addColorStop(u, col)
      rect(...tile, wash)
      c.restore()
    }
  })
}

export function tsentralnaya({
  data, frame, H, roadLookup, scene, rod, cable, solid, tops, plants, petals, asphalt, surface, season, Batch,
}) {
  if (!data.buildings.some(([id]) => cornerShops.has(id))) return
  const brick = new Batch(), sheets = new Batch(), art = new Batch(), panes = new Batch(), rooms = []
  let seed = 1713
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = list => list[floor(random() * list.length)]

  // Walls run left to right when seen from outside.
  const face = (place, u, w, turn) => {
    const [x, z] = place.at(u, w)
    return frame(x, place.base, z, place.a + turn)
  }
  const sides = place => [
    face(place, 0, 0, 0), face(place, place.length, 0, -PI / 2), face(place, place.length, -place.depth, PI), face(place, 0, -place.depth, PI / 2),
  ]
  const quad = ({ local }, l, r, lo, hi, w = 0) => [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)]
  const bond = pts => pts.map(n => n / silicateTile)
  const bricks = tint => (f, l, r, lo, hi, w = 0) => brick.face(quad(f, l, r, lo, hi, w), tint, bond([l, lo, r, lo, r, hi, l, hi]))
  const plaster = (f, l, r, lo, hi, w = 0) => {
    // The tile covers four and a half metres and the full height of the wall.
    for (let a = l; a < r - 1e-3;) {
      const b = min(r, (floor(a / 4.5 + 1e-6) + 1) * 4.5), from = a / 4.5 % 1
      art.face(quad(f, a, b, lo, hi, w), 0xffffff, part(tiles.plaster, from, from + (b - a) / 4.5, 1 - (hi + 0.4) / 5.9, 1 - (lo + 0.4) / 5.9))
      a = b
    }
  }
  // Cut a wall around its openings and line them.
  function wall(f, l, r, lo, hi, holes, skin, reveal = 0xc6c2b5, deep = recess) {
    const put = (a, b, c, d) => b - a > 1e-3 && d - c > 1e-3 && skin(f, a, b, c, d)
    let from = l
    for (const [left, right, sill, head] of holes) {
      put(from, left, lo, hi)
      put(left, right, lo, sill)
      put(left, right, head, hi)
      for (const [u, v, U, V] of [[left, sill, left, head], [right, sill, right, head], [left, sill, right, sill], [left, head, right, head]])
        solid.face([f.local(u, v, 0), f.local(U, V, 0), f.local(U, V, -deep), f.local(u, v, -deep)], reveal)
      from = right
    }
    put(from, r, lo, hi)
  }
  function glass(f, [l, r, lo, hi], tile) {
    panes.face(quad(f, l, r, lo, hi, -recess), 0xffffff, part(tile))
    const lit = random(), glow = lit > 0.6 ? lit : lit * 0.55
    rooms.push(-0.5, -0.5, glow, 0.5, -0.5, glow, 0.5, 0.5, glow, -0.5, 0.5, glow)
    f.box((l + r) / 2, lo - 0.025, 0.04, r - l + 0.12, 0.05, 0.15, 0xdfe1dd)
  }
  const sign = (f, l, r, lo, hi, tile, w = 0.03, tint = 0xffffff) => art.face(quad(f, l, r, lo, hi, w), tint, part(tile))
  function crate(f, u, w, width, height, depth, y, tile, tint = 0xffffff) {
    const [l, r, b, t] = [u - width / 2, u + width / 2, w - depth / 2, w + depth / 2], uv = part(tile), p = f.local
    for (const ring of [
      [p(l, y, t), p(r, y, t), p(r, y + height, t), p(l, y + height, t)], [p(r, y, b), p(l, y, b), p(l, y + height, b), p(r, y + height, b)],
      [p(l, y, b), p(l, y, t), p(l, y + height, t), p(l, y + height, b)], [p(r, y, t), p(r, y, b), p(r, y + height, b), p(r, y + height, t)],
      [p(l, y + height, t), p(r, y + height, t), p(r, y + height, b), p(l, y + height, b)],
    ]) art.face(ring, tint, uv)
  }

  // A gable roof of wavy asbestos sheets. The ridge runs along -w from the
  // front of `f`. Rows of sheets differ a little in age and lichen.
  function gabled(f, { width, length, eaves, ridge, lap, gable }, stain) {
    const middle = width / 2, pitch = (ridge - eaves) / middle, edge = eaves - pitch * lap, run = hypot(middle + lap, ridge - edge)
    const rows = ceil(run / slateRun), columns = round((length + 2 * gable) / 3.4), span = (length + 2 * gable) / columns
    for (const k of [-1, 1]) {
      const on = (s, w) => f.local(middle + k * (middle + lap) * (1 - s / run), edge + (ridge - edge) * s / run, w)
      for (let i = 0; i < columns; i++)
        for (let j = 0; j < rows; j++) {
          const w = gable - i * span, W = w - span, s = j * slateRun, S = min(run, s + slateRun)
          sheets.face([on(s, w), on(s, W), on(S, W), on(S, w)], stain(k, i / columns, s / run, random()),
            [w / slateWidth, 0, W / slateWidth, 0, W / slateWidth, (S - s) / slateRun, w / slateWidth, (S - s) / slateRun])
        }
      const back = -length - gable, foot = (y, w) => f.local(middle + k * (middle + lap), edge + y, w)
      tops.roof.sheet(on(0, gable), on(0, back), on(run, gable))
      solid.face([on(0, gable), on(0, back), on(run, back), on(run, gable)].map(p => p.setY(p.y - 0.05)), 0x6f675a)
      const wave = slateWidth / 7
      for (let w = back; w < gable - wave * 0.6; w += wave)
        solid.face([foot(-0.03, w), foot(-0.03, w + wave * 0.9), foot(0.035, w + wave * 0.65), foot(0.035, w + wave * 0.25)], 0x66625e)
      for (const w of [gable, back]) {
        const rake = (s, y) => on(s, w).add(new T.Vector3(0, y, 0))
        solid.face([rake(0, -0.13), rake(run, -0.13), rake(run, 0.03), rake(0, 0.03)], 0x5d5852)
      }
      const crest = [f.local(middle, ridge + 0.05, gable), f.local(middle, ridge + 0.05, back), f.local(middle + k * 0.2, ridge + 0.05 - 0.2 * pitch, back), f.local(middle + k * 0.2, ridge + 0.05 - 0.2 * pitch, gable)]
      solid.face(crest, 0x8d8f8d)
    }
  }
  const shingle = (tone, warm = 0) => new T.Color(tone * (1 + warm), tone, tone * (1 - warm))

  // ----- Tsentralnaya 1: pale brick under a grey slate roof -----
  {
    const { length: L, depth: D, eaves, ridge } = workshop
    const [southwest, southeast, northeast, northwest] = sides(workshop)
    const pale = new T.Color(0.93, 0.945, 1.02), masonry = bricks(pale), foot = -0.75, band = 3.2
    const low = new T.Color(0.86, 0.85, 0.89)
    const list = [
      [southwest, L, workshopWindows.southwest, workshopDoor], [southeast, D, workshopWindows.southeast],
      [northeast, L, workshopWindows.northeast], [northwest, D, workshopWindows.northwest],
    ]
    for (const [f, reach, windows, door] of list) {
      const holes = [...windows, ...door ? [door] : []].sort((a, b) => a[0] - b[0])
      wall(f, 0, reach, foot, eaves, holes, masonry)
      for (const hole of windows) glass(f, hole, tiles[hole[4]])
      // Corbelled courses over a row of brick teeth.
      const course = (lo, hi, w, tint) => {
        brick.face(quad(f, -w, reach + w, lo, hi, w), tint, bond([-w, lo, reach + w, lo, reach + w, hi, -w, hi]))
        brick.face([f.local(-w, lo, 0), f.local(reach + w, lo, 0), f.local(reach + w, lo, w), f.local(-w, lo, w)], low, bond([0, 0, reach, 0, reach, w, 0, w]))
      }
      course(band, eaves - (f === southeast || f === northwest ? 0 : 0.02), 0.1, pale)
      course(band - 0.07, band, 0.06, low)
      for (let u = 0.02; u < reach - 0.1; u += 0.26) {
        masonry(f, u, u + 0.13, band - 0.21, band - 0.07, 0.055)
        solid.face(quad(f, u + 0.13, u + 0.26, band - 0.21, band - 0.07, 0.008), 0x77726c)
        solid.face([f.local(u, band - 0.21, 0), f.local(u + 0.13, band - 0.21, 0), f.local(u + 0.13, band - 0.21, 0.055), f.local(u, band - 0.21, 0.055)], 0x5f5a54)
      }
      masonry(f, 0, reach, foot, 0.06, 0.05)
    }
    for (const f of [southeast, northwest]) {
      const top = ridge - 0.05, rise = (ridge - eaves) / (D / 2)
      brick.face([f.local(0, eaves, 0), f.local(D, eaves, 0), f.local(D / 2, top, 0)], pale, bond([0, eaves, D, eaves, D / 2, top]), [0, 1, 2])
      // The same courses climb both slopes of the gable.
      for (const [from, to, w, tint] of [[-0.05, -0.33, 0.1, pale], [-0.33, -0.41, 0.06, low]])
        for (const k of [-1, 1]) {
          const at = (t, y) => [D / 2 + k * t * D / 2, eaves + (1 - t) * (D / 2) * rise + y]
          const ring = [at(1, to), at(0, to), at(0, from), at(1, from)]
          brick.face(ring.map(([u, y]) => f.local(u, y, w)), tint, bond(ring.flat()))
          solid.face([ring[0], ring[1]].flatMap(([u, y], i) => i ? [f.local(u, y, w), f.local(u, y, 0)] : [f.local(u, y, 0), f.local(u, y, w)]), 0x6d6861)
        }
    }
    // Some of the older sheets near the west corner are browner.
    gabled(southeast, { ...workshop, width: D }, (k, along, up, n) => shingle(1.17 + 0.14 * n - (n > 0.86 ? 0.14 : 0), k < 0 && along > 0.62 && up < 0.5 ? 0.05 + 0.05 * n : 0.012))
    southwest.box(1.6, (workshopRoof(-2) + 6.5) / 2, -2, 0.62, 6.5 - workshopRoof(-2) + 0.7, 0.62, 0xa8745c)
    southwest.box(1.6, 6.54, -2, 0.76, 0.12, 0.76, 0x9aa3a7)
    rod(southwest.local(12.4, workshopRoof(-7.4) - 0.1, -7.4), southwest.local(12.4, 9.1, -7.4), 0.085, 0xa5a9ab)
    southwest.box(12.4, workshopRoof(-7.1) + 0.06, -7.1, 0.6, 0.03, 0.7, 0x8fa3ae)

    // The back door, its little canopy and a dish between the windows.
    sign(southwest, ...workshopDoor, tiles.leaf, -recess)
    {
      const [l, r] = workshopCanopy, y = 3.16, Y = 2.68, w = 1.15, p = southwest.local
      tops.face([p(l, Y, w), p(r, Y, w), p(r, y, 0.02), p(l, y, 0.02)], 0x87968c)
      solid.face([p(l, Y - 0.06, w), p(r, Y - 0.06, w), p(r, Y, w), p(l, Y, w)], 0x5f6d65)
      for (const u of [l + 0.25, (l + r) / 2, r - 0.25]) {
        rod(p(u, 2.05, 0.03), p(u, Y, w - 0.08), 0.035, 0x5a4a3c)
        rod(p(u, y - 0.05, 0.03), p(u, Y - 0.03, w), 0.03, 0x5a4a3c)
      }
      southwest.box((workshopDoor[0] + workshopDoor[1]) / 2, 0.02, 0.5, 1.5, 0.16, 0.95, 0x99958a)
    }
    dish(southwest, 13.45, 2.72, 0.36)
    // White bars over the third window, old sunbursts on the street side.
    {
      const [l, r, lo, hi] = workshopWindows.southwest[2]
      for (let k = 0; k <= 8; k++) rod(southwest.local(l + (r - l) * k / 8, lo, 0.02), southwest.local(l + (r - l) * k / 8, hi, 0.02), 0.009, 0xd9dcd9)
      for (const y of [lo + 0.3, (lo + hi) / 2, hi - 0.3]) rod(southwest.local(l, y, 0.02), southwest.local(r, y, 0.02), 0.009, 0xd9dcd9)
    }
    for (const [l, r, lo, hi] of [workshopWindows.northeast[2]])
      for (let k = 0; k <= 10; k++) {
        const t = k * PI / 20, reach = min((r - l - 0.06) / max(1e-6, cos(t)), (hi - lo - 0.06) / max(1e-6, sin(t)))
        rod(northeast.local(r - 0.03, lo + 0.03, 0.03), northeast.local(r - 0.03 - reach * cos(t), lo + 0.03 + reach * sin(t), 0.03), 0.009, 0xaeb3b1)
      }
    for (const [u, r] of [[9.32, 0.05], [9.46, 0.035], [9.24, 0.02]]) rod(northeast.local(u, 0.75, 0.07), northeast.local(u, 3.95, 0.07), r, 0x24272a)
    rod(northeast.local(9.32, 3.95, 0.07), northeast.local(9.32, 4.5, 0.5), 0.03, 0x24272a)

    sign(southeast, ...attic, tiles.attic, 0.025)
    southeast.box(9.95, 5.06, 0.1, 0.44, 0.44, 0.2, 0xcfd3d0)
    rod(southeast.local(8.6, 4.32, 0.03), southeast.local(15.6, 4.1, 0.03), 0.012, 0x37393a)
    rod(southeast.local(9.95, 4.84, 0.05), southeast.local(8.7, 3.6, 0.05), 0.012, 0x37393a)
    porch(southeast)
  }

  function dish({ local }, u, y, r) {
    const rim = Array.from({ length: 12 }, (_, i) => local(u + r * cos(i * PI / 6), y + r * sin(i * PI / 6), 0.34 - 0.1 * sin(i * PI / 6)))
    const hub = local(u, y, 0.2)
    rim.forEach((p, i) => solid.face([hub, p, rim[(i + 1) % 12]], i % 2 ? 0xb9b4a8 : 0xaaa59a, null, [0, 1, 2]))
    rod(local(u, y - 0.1, 0), hub, 0.025, 0x54575a)
    rod(rim[9], local(u, y - 0.12, 0.66), 0.012, 0x54575a)
  }

  // Stained timber lean-to and an open veranda with turned balusters.
  function porch(f) {
    const { local, box } = f, { left, right, out, high, low } = annex, v = veranda, orange = 0xc4772f
    const side = face(workshop, workshop.length, -left, 0), other = face(workshop, workshop.length + out, -right, PI)
    const board = (g, a, b, lo, A, B, tile, w = 0) => art.face([g.local(a, lo, w), g.local(b, lo, w), g.local(b, B, w), g.local(a, A, w)], 0xffffff, part(tile))
    board(side, 0, out, -0.5, high, low, tiles.stained)
    board(other, 0, out, -0.5, low, high, tiles.siding)
    for (let i = 0; i < 4; i++) {
      const l = left + i * (right - left) / 4, r = left + (i + 1) * (right - left) / 4
      art.face(quad(f, l, r, -0.5, low, out), 0xffffff, part(tiles.boards))
    }
    sign(f, 9.9, 10.9, v.deck, 2.36, tiles.leaf, out + 0.02, 0xc9b096)
    sign(f, 12.2, 13.7, 1.15, 2.2, tiles.shop, out + 0.02)
    const cover = (l, r, near, far, y, Y, tint, pitch) => {
      const n = 3
      for (let i = 0; i < n; i++) {
        const a = l + i * (r - l) / n, b = l + (i + 1) * (r - l) / n
        sheets.face([local(a, Y, far), local(b, Y, far), local(b, y, near), local(a, y, near)], tint(random()),
          [a, 0, b, 0, b, pitch, a, pitch].map((n, i) => i % 2 ? n : n / slateWidth))
      }
      tops.roof.sheet(local(l, y, near), local(r, y, near), local(l, Y, far))
      solid.face([local(l, y - 0.05, near), local(r, y - 0.05, near), local(r, Y - 0.05, far), local(l, Y - 0.05, far)], 0x5c4a3a)
      solid.face([local(l, Y - 0.12, far), local(r, Y - 0.12, far), local(r, Y + 0.01, far), local(l, Y + 0.01, far)], 0x6e5139)
    }
    cover(left - 0.15, right + 0.15, 0, out + 0.12, high + 0.06, low, n => shingle(1.2 + 0.1 * n), 1.7)
    cover(v.left - 0.2, v.right + 0.2, out + 0.02, v.out + 0.3, low - 0.05, v.eave, n => new T.Color(1.12 + 0.1 * n, 0.33, 0.53), 1.8)
    solid.face([local(left, low, out + 0.12), local(left, high, 0.02), local(left - 0.15, high, 0.02), local(left - 0.15, low, out + 0.12)], 0x5c4a3a)

    // Deck, posts and railings. The left end is open towards the lane.
    box((v.left + v.right) / 2, v.deck / 2 - 0.27, (out + v.out) / 2, v.right - v.left, v.deck + 0.5, v.out - out, 0x8a7a64)
    box((v.left + v.right) / 2, v.deck - 0.02, (out + v.out) / 2, v.right - v.left + 0.08, 0.05, v.out - out + 0.08, 0xb9a183)
    const bays = 5, posts = Array.from({ length: bays + 1 }, (_, i) => v.left + 0.1 + i * (v.right - v.left - 0.2) / bays)
    for (const u of posts) {
      box(u, (v.deck + v.eave) / 2, v.out - 0.08, 0.11, v.eave - v.deck, 0.11, orange)
      for (const k of [-1, 1]) rod(local(u, v.eave - 0.42, v.out - 0.08), local(u + k * 0.36, v.eave - 0.06, v.out - 0.08), 0.028, orange)
    }
    box((v.left + v.right) / 2, v.eave - 0.05, v.out - 0.08, v.right - v.left, 0.12, 0.09, orange)
    const rail = (a, b, n) => {
      for (const [y, r] of [[v.rail, 0.045], [v.deck + 0.14, 0.032]]) rod(local(a[0], y, a[1]), local(b[0], y, b[1]), r, orange)
      for (let i = 1; i < n; i++) {
        const u = a[0] + (b[0] - a[0]) * i / n, w = a[1] + (b[1] - a[1]) * i / n
        rod(local(u, v.deck + 0.14, w), local(u, v.rail, w), 0.026, i % 2 ? 0xb96e2b : 0xcc8138)
      }
    }
    rail([posts[1], v.out - 0.08], [posts[bays], v.out - 0.08], 30)
    rail([posts[bays], v.out - 0.08], [posts[bays], out], 12)
    rail([posts[0], out + 0.9], [posts[0], out], 4)
    for (const [k, y] of [[0, 0.2], [1, 0.08]]) box(v.left - 0.18 - k * 0.32, y / 2 - 0.14, v.out - 1.05, 0.34, y + 0.32, 1.7, k ? 0xa9682f : 0xb87434)
    // Fairy lights under the eave, a table, a white panel and a ladder.
    for (let i = 0; i < 44; i++) {
      const u = v.left + 0.3 + i * (v.right - v.left - 0.6) / 44, y = v.eave - 0.12
      solid.face([local(u, y, v.out + 0.02), local(u + 0.02, y, v.out + 0.02), local(u + 0.02, y - 0.1 - 0.24 * random(), v.out + 0.02), local(u, y - 0.1 - 0.2 * random(), v.out + 0.02)], 0xe6e8ea)
    }
    box(12.4, v.deck + 0.74, 4.7, 2.2, 0.05, 0.85, 0x9a6b3e)
    for (const u of [11.5, 13.3]) box(u, v.deck + 0.36, 4.7, 0.09, 0.72, 0.7, 0x85582f)
    solid.face([f.on(5.5, -0.02, 6.3), f.on(7.2, -0.02, 6.4), local(7.2, 0.95, 6.1), local(5.5, 0.95, 6)], 0xe2e4e5)
    for (const k of [0, 1]) rod(side.local(0.45 + k * 0.42, -0.1, 0.62), side.local(0.55 + k * 0.42, 2.85, 0.05), 0.03, 0x8e8a80)
    for (let i = 1; i < 9; i++) {
      const t = i / 9, y = -0.1 + 2.95 * t, w = 0.62 - 0.57 * t
      rod(side.local(0.42 + 0.1 * t, y, w), side.local(0.9 + 0.1 * t, y, w), 0.02, 0x9a968c)
    }
  }

  // ----- Shop 3А: cream brick, concrete parapet, a stone foot -----
  {
    const { length: L, depth: D, brick: top, parapet } = grocery
    const [front, southeast, northeast, northwest] = sides(grocery)
    const cream = new T.Color(1.03, 1.005, 0.93), masonry = bricks(cream), foot = 0.44
    const plinth = (f, l, r) => {
      art.face(quad(f, l, r, -0.6, 0, 0.03), 0xb9b4ac, part(tiles.mosaic, l / 13, r / 13))
      art.face(quad(f, l, r, 0, foot, 0.03), 0xffffff, part(tiles.mosaic, l / 13, r / 13))
      solid.face([f.local(l, foot, 0), f.local(r, foot, 0), f.local(r, foot, 0.03), f.local(l, foot, 0.03)], 0x8f8a80)
    }
    const steel = [7.28, 8.26, 0.02, 2.18]
    // The door and both windows open on the room inside.
    wall(front, 0, L, foot, top, [groceryWindows[0], groceryDoor, groceryWindows[1]], masonry, 0xc6c2b5, 0.27)
    plinth(front, 0, groceryDoor[0])
    plinth(front, groceryDoor[1], L)
    wall(southeast, 0, D, foot, top, [steel], masonry)
    plinth(southeast, 0, steel[0])
    plinth(southeast, steel[1], D)
    masonry(northeast, 0, L, foot, 3.5)
    plinth(northeast, 0, L)
    masonry(northwest, 0, D, foot, top)
    plinth(northwest, 0, D)
    // Parapet slabs with a rounded metal coping on three sides.
    for (const [f, reach] of [[front, L], [southeast, D], [northwest, D]]) {
      const n = round(reach / 6)
      for (let i = 0; i < n; i++) art.face(quad(f, i * reach / n - (i ? 0 : 0.04), (i + 1) * reach / n + (i < n - 1 ? 0 : 0.04), top, parapet, 0.04), 0xffffff, part(tiles.concrete))
      solid.face([f.local(0, top, 0), f.local(reach, top, 0), f.local(reach, top, 0.04), f.local(0, top, 0.04)], 0x6f675a)
      solid.face(quad(f, 0, reach, top, parapet, -0.3), 0x9d9484)
      f.box(reach / 2, parapet + 0.03, -0.13, reach + 0.16, 0.08, 0.42, 0xb3bdc4)
    }
    for (const [f, u] of [[southeast, D + 0.04], [northwest, -0.04]]) solid.face([f.local(u, top, 0.04), f.local(u, top, -0.3), f.local(u, parapet, -0.3), f.local(u, parapet, 0.04)], 0x958b7a)
    // The felt roof drains over the street side, with a thin dark eave.
    const p = front.local, eave = 3.52
    tops.face([p(0.25, 3.86, -0.25), p(L - 0.25, 3.86, -0.25), p(L - 0.25, eave, -D - 0.24), p(0.25, eave, -D - 0.24)], 0x8b9196)
    solid.face([p(0.1, eave - 0.09, -D - 0.24), p(L - 0.1, eave - 0.09, -D - 0.24), p(L - 0.1, eave, -D - 0.24), p(0.1, eave, -D - 0.24)], 0x2f3030)
    solid.face([p(0.1, eave - 0.06, -D - 0.24), p(L - 0.1, eave - 0.06, -D - 0.24), p(L - 0.1, eave - 0.03, -D), p(0.1, eave - 0.03, -D)], 0x5b5247)

    // Southeast wall: steel door, bricked window, caged air conditioner.
    sign(southeast, ...steel, tiles.steel, -recess)
    solid.face(quad(southeast, 6.95, 8.6, 2.2, 2.44, 0.008), 0xb9b09a)
    const block = (f, l, r, lo, hi) => sign(f, l, r, lo, hi, tiles.blocked, 0.006)
    const lintel = (f, l, r, y) => solid.face(quad(f, l, r, y, y + 0.27, 0.014), 0xc3baa6)
    block(southeast, 1.9, 3.72, 0.86, 2.34)
    lintel(southeast, 1.62, 3.98, 2.34)
    crate(southeast, 4.05, 0.42, 0.86, 0.62, 0.32, 2.62, tiles.fan)
    for (const u of [3.5, 4.62]) for (const w of [0.03, 0.66]) rod(southeast.local(u, 2.52, w), southeast.local(u, 3.4, w), 0.014, 0x8b4d32)
    for (const y of [2.52, 2.96, 3.4]) {
      rod(southeast.local(3.5, y, 0.66), southeast.local(4.62, y, 0.66), 0.012, 0x8b4d32)
      for (const u of [3.5, 4.62]) rod(southeast.local(u, y, 0.03), southeast.local(u, y, 0.66), 0.012, 0x8b4d32)
    }
    rod(southeast.local(6.6, 2.62, 0.02), southeast.local(6.75, 2.66, 0.42), 0.014, 0x2b2d2e)
    southeast.box(6.78, 2.62, 0.46, 0.2, 0.12, 0.14, 0x303334)
    southeast.box(7.72, 2.66, 0.08, 0.26, 0.18, 0.14, 0xd4551f)
    // Street side: three bricked shop windows under long lintels, a stovepipe.
    for (const [l, r] of [[1.08, 2.16], [2.18, 3.32], [4.14, 6.26], [7.8, 10.1]]) block(northeast, l, r, 0.98, 2.4)
    lintel(northeast, 0.9, 6.5, 2.4)
    lintel(northeast, 7.6, 10.4, 2.4)
    solid.face(quad(northeast, 3.34, 4.12, 0.98, 2.4, 0.004), 0xc9b98e)
    rod(northeast.local(5.1, 2.32, 0), northeast.local(5.72, 2.32, 0.24), 0.085, 0x2c2a28)
    rod(northeast.local(5.72, 2.26, 0.24), northeast.local(5.72, 5.5, 0.24), 0.085, 0x2c2a28)
    northeast.box(5.72, 5.56, 0.24, 0.26, 0.05, 0.26, 0x4c3a30)
    for (let i = 0; i < 9; i++) {
      // A faded ochre tag nobody painted over.
      const u = 1.4 + i * 0.36, y = 1.26 + 0.1 * random()
      rod(northeast.local(u, y, 0.012), northeast.local(u + 0.12 * (random() - 0.3), y + 0.22, 0.012), 0.012, 0xb79c56)
    }
    // Yard front, estimated: a glazed door between two barred windows.
    {
      // The pane over the leaves is fixed in a white frame.
      const [l, r, lo, hi] = groceryDoor, rail = lo + groceryEntry.height + 0.045
      for (const y of [rail, hi - 0.03]) front.box((l + r) / 2, y, -0.12, r - l, 0.06, 0.08, 0xe9ebe8)
      for (const u of [l + 0.03, (l + r) / 2, r - 0.03]) front.box(u, (rail + hi) / 2, -0.12, 0.06, hi - rail, 0.08, 0xe9ebe8)
    }
    for (const hole of groceryWindows) shopWindow(front, hole, 9, 0xdadcd8)
    sign(front, 4.3, 7.9, 2.56, 3.2, tiles.food, 0.05)
    front.box(6.1, 2.88, 0.01, 3.64, 0.7, 0.03, 0xd2d3cc)
    front.lamp([6.1, 3.5, 0], [6.1, 3.66, 0.62], 0.55)
    step(front, porches[0])
    front.box(7.95, 0.36, 0.5, 0.36, 0.62, 0.36, 0x5f6b63)
  }

  // ----- Shop 3: plastered, long slate roof with lichen -----
  {
    const { length: L, depth: D, eaves, ridge } = everest
    const [front, northeast, back, southwest] = sides(everest)
    const foot = 0.5
    const base = (f, l, r) => {
      const n = round((r - l) / 4.5) || 1
      for (let i = 0; i < n; i++) art.face(quad(f, l + i * (r - l) / n, l + (i + 1) * (r - l) / n, -1, foot, 0.07), 0x8f8778, part(tiles.concrete, 0, 0.9))
      solid.face([f.local(l, foot, 0), f.local(r, foot, 0), f.local(r, foot, 0.07), f.local(l, foot, 0.07)], 0x827a6c)
    }
    // The door and both windows open on the room inside.
    wall(front, 0, L, foot, eaves, [everestWindows[0], everestDoor, everestWindows[1]], plaster, 0xbdb6a7, 0.21)
    base(front, 0, everestDoor[0])
    base(front, everestDoor[1], L)
    // The lane side has a few small windows between the trees.
    const small = [[3.2, 4.3, 1.1, 2.3], [8.3, 9.4, 1.1, 2.3], [13.4, 14.5, 1.1, 2.3]]
    for (const f of [northeast, southwest]) {
      wall(f, 0, D, foot, eaves, small, plaster, 0xbdb6a7)
      for (const hole of small) glass(f, hole, tiles.old)
      base(f, 0, D)
    }
    plaster(back, 0, L, foot, eaves)
    base(back, 0, L)
    for (const f of [front, back]) {
      const n = 14, h = (ridge - 0.08 - eaves) / n, reach = y => (ridge - 0.04 - y) / (ridge - eaves) * L / 2
      for (let k = 0; k < n; k++) {
        const y = eaves + k * h, a = min(L / 2, reach(y)), b = max(0, reach(y + h)), tint = new T.Color(0x8c7a63).multiplyScalar(0.86 + 0.24 * random())
        solid.face([f.local(L / 2 - a, y, 0.03), f.local(L / 2 + a, y, 0.03), f.local(L / 2 + b, y + h, 0.01), f.local(L / 2 - b, y + h, 0.01)], tint)
        solid.face([f.local(L / 2 - a, y - 0.012, 0.032), f.local(L / 2 + a, y - 0.012, 0.032), f.local(L / 2 + a, y + 0.006, 0.032), f.local(L / 2 - a, y + 0.006, 0.032)], 0x4a3e31)
      }
    }
    gabled(front, { ...everest, width: L, length: D }, (k, along, up, n) => k > 0
      ? new T.Color(1.12 + 0.2 * n, 0.86 + 0.13 * n, 0.55 + 0.25 * n * (1 - up)) : shingle(0.9 + 0.18 * n, 0.03 + 0.05 * n))
    southwest.box(12.2, everestRoof(3.4) - 0.1 + 0.75, -3.4, 0.55, 1.7, 0.55, 0x9d6a53)
    for (const hole of everestWindows) shopWindow(front, hole, 8, 0x4a4e50)
    sign(front, 4.1, 7.6, 2.62, 3.4, tiles.everest, 0.09)
    front.box(5.85, 3.01, 0.04, 3.54, 0.82, 0.05, 0xb9c0c6)
    front.lamp([8.05, 3.02, 0], [8.05, 3.22, 0.62], 0.55)
    step(front, porches[1])
    for (const [u, w] of [[4.36, 1.45], [7.34, 1.45], [4.36, 0.1], [7.34, 0.1]]) rod(front.local(u, 0, w), front.local(u, 1.2, w), 0.022, 0x54595b)
    for (const u of [4.36, 7.34]) for (const y of [1.2, 0.76]) rod(front.local(u, y, 0.1), front.local(u, y, 1.45), 0.02, 0x54595b)
  }
  // A barred window that shows the shop behind it. Posters stand inside the
  // glass, with their pale backs to the room.
  function shopWindow(f, hole, bars, iron) {
    const [left, right, sill, head] = hole, k = (right - left) / tiles.shop[2], drop = (head - sill) / tiles.shop[3]
    windowPanes(f, hole)
    for (const [u, v, w, h] of posters) {
      const l = left + u * k, r = l + w * k, hi = head - v * drop, lo = hi - h * drop
      f.box((l + r) / 2, (lo + hi) / 2, -0.148, r - l, hi - lo, 0.004, 0xdad5c8)
      art.face(quad(f, l, r, lo, hi, -0.13), 0xffffff, part([tiles.shop[0] + u, tiles.shop[1] + v, w, h]))
    }
    for (let i = 1; i < bars; i++) rod(f.local(left + (right - left) * i / bars, sill, 0.01), f.local(left + (right - left) * i / bars, head, 0.01), 0.008, iron)
  }
  function step(f, { left, right, out, top, tread }) {
    f.box((left + right) / 2, top - 0.4, out / 2, right - left, 0.8, out, 0x9e9a90)
    if (tread) f.box((left + right) / 2, top / 2 - 0.4, out + tread / 2, right - left, 0.8, tread, 0x928e84)
  }

  grounds({ frame, H, rod, cable, solid, plants, petals, asphalt, art, random, pick, crate, sign })

  // Clumps along the edge of the wood give way to short grass nearest
  // the road. Keep the access strip and both streets free of saplings.
  function verge(place, trees, patches) {
    plants.trees.push(...trees)
    for (const [X, Z, rx, rz, size] of patches) {
      const n = Math.ceil(5 * rx * rz)
      for (let i = 0; i < n; i++) {
        const a = random() * 2 * PI, r = Math.sqrt(random())
        const px = X + rx * cos(a) * r, pz = Z + rz * sin(a) * r
        const [u, w] = place.from(px, pz)
        const h = size * (1.15 - 0.6 * r) * (0.65 + 0.6 * random())
        if (u > -0.6 && u < place.length + 0.6 && w > -place.depth - 0.6 && w < 0.65) continue
        if (place === hotel && outside(hotelPath, px, pz) < 0.38) continue
        if (place === hotel && u > 16 && u < 20 && w > 0 && w < 1.6) continue
        if (roadLookup.blocked(px, pz, null, 0.18)) continue
        const y = H(px, pz)
        plants.meadow.push(px, y - 0.025, pz, 0.13 + random() * 0.24)
        if (i % 4 === 0 && !roadLookup.blocked(px, pz, null, h * 0.44))
          plants.shrubs.push(px, y - 0.07, pz, h, 5 + i % 3, 0.61, 0.72, 0.54)
      }
    }
  }

  // Priozerskoye 12. The overhead view shows a long roof and
  // light porch facing the highway. Window spacing behind the trees and
  // the two rear elevations are estimates. Use the street's existing
  // batches so the new buildings share its glass lighting and roof snow.
  function lodging(masonry, colour, windows) {
    const [front, end, back, far] = sides(hotel)
    const { depth: d, eaves, ridge, length, lap } = hotel
    for (const f of [end, far]) {
      brick.face([f.local(0, eaves, 0), f.local(d, eaves, 0), f.local(d / 2, ridge - 0.05, 0)],
        masonry, bond([0, eaves, d, eaves, d / 2, ridge - 0.05]), [0, 1, 2])
      const vent = eaves + (ridge - eaves) * 0.34
      sign(f, d / 2 - 0.36, d / 2 + 0.36, vent - 0.28, vent + 0.28, tiles.fan)
    }
    for (const [f, span, openings] of [[front, length, windows[0]], [end, d, windows[1]], [back, length, windows[2]], [far, d, windows[3]]]) {
      bricks(0x8a837e)(f, 0, span, -2.48, 0.22)
      wall(f, 0, span, 0.22, eaves, openings, bricks(masonry))
      for (const hole of openings) {
        if (hole[2] < 0.5) sign(f, ...hole, tiles.leaf, -recess, 0x866653)
        else glass(f, hole, tiles.old)
      }
      f.box(span / 2, eaves - 0.16, 0.045, span + 0.13, 0.22, 0.13, colour)
      if (f === front || f === back) {
        for (const x of [0.43, span - 0.43]) {
          const point = f.local(x, 0, 0.127), y = H(point.x, point.z) - point.y + 0.24
          rod(f.local(x, eaves - 0.15, lap), f.local(x, eaves - 0.48, 0.127), 0.052, colour)
          rod(f.local(x, eaves - 0.48, 0.127), f.local(x, y, 0.127), 0.054, colour)
          rod(f.local(x, y, 0.127), f.local(x, y - 0.12, 0.29), 0.054, colour)
        }
      }
    }
    gabled(end, { ...hotel, width: d }, (_, u, v, t) => shingle(1.15 + 0.13 * t + 0.12 * v, 0.03))
    return front
  }
  if (data.buildings.some(([id]) => id === hotel.id)) {
    const row = list => list.map(x => [x - 0.77, x + 0.77, 1.06, 2.82])
    const wing = [2.32, 5.28, 8.24, 11.2, 14.16]
    const door = [17.19, 18.92, hotelStep.top, 2.67]
    const front = lodging(new T.Color(1.27, 0.77, 0.55), 0xe8d5b9, [
      [...row(wing), door, ...row(wing.map(x => x + 19.31))],
      row([3.35, 10.72]), row([...wing, 17.12, 20.08, 23.04, 26, 28.96, 31.92, 34.88]), row([3.35, 10.72]),
    ])
    step(front, hotelStep)
    paving(asphalt, hotelPath.map(([x, z]) => [x, z, x / 4, z / 4]), pavingLift, new T.Color(0xa69e91), H)
    verge(hotel, hotelTrees, [
      [-35, -132, 7, 6, 1.3], [-28.2, -127.1, 6.8, 4.2, 1.24], [-25, -121.7, 4.5, 4.9, 1.53],
      [-15.5, -106.4, 5.6, 4.4, 2.18], [-18.2, -108, 5.3, 3.5, 1.64], [-7.5, -111.2, 7.8, 5, 1.75], [4.3, -116.1, 8.5, 5, 1.88],
      [11, -118.5, 5, 3.4, 1.45], [16.9, -133.2, 6, 4.6, 1.6], [-21, -114.3, 4, 3, 1.97], [-10.4, -121.5, 2.8, 3, 2.06],
      [-19, -119.1, 5.8, 4.2, 1.68], [-12.5, -122.8, 6.9, 4.7, 1.17], [-32.8, -143.2, 8.1, 8, 1.11],
      [-22.3, -138.3, 6.1, 4, 0.74], [-23.5, -152.8, 5.7, 5.2, 1.2],
    ])
    const { box, local } = front
    for (const u of [16.62, 19.49]) {
      rod(local(u, 2.22, 0.03), local(u, 2.95, 1.48), 0.042, 0x563d34)
      box(u, 1.11, 0.93, 0.054, 0.055, 1.48, 0x66463c)
      for (const w of [0.26, 1.6]) rod(local(u, 0.29, w), local(u, 1.11, w), 0.031, 0x66463c)
    }
    box(18.055, 2.92, 0.98, 3.66, 0.13, 2.03, 0x66584b)
    box(18.055, 2.82, 0.48, 0.43, 0.086, 0.17, 0xffebcc)
    tops.roof.awning(local, 18.055, 2.985, 0.98, 3.66, 2.03)
    for (const k of [-1, 1]) {
      const cap = (side, w) => local(18.055 + side * 1.87, side ? 2.99 : 3.55, w)
      tops.face([cap(0, 0), cap(k, 0), cap(k, 2.05), cap(0, 2.05)], 0xc1c3bd)
      solid.face([cap(0, 2.05), cap(k, 2.05), local(18.055, 2.99, 2.05)], 0xe6d8c8, null, [0, 1, 2])
    }
    const [x, z] = vergePost, pole = frame(x, H(x, z), z, hotel.a)
    pole.box(0, 4.06, 0, 0.24, 8.46, 0.23, 0xa69b85)
    pole.box(0, 3.32, 0, 0.266, 0.042, 0.266, 0x8a4932)
    sign(pole, -0.092, 0.076, 2.66, 2.91, tiles.notice, 0.121)
    for (const k of [-1, 1]) rod(pole.local(k * 0.1, 3.3, 0.1), pole.local(k * 0.19, 3.44, 0.14), 0.018, 0x873829)
    cable(pole.local(0, 8.17, 0), local(1.02, 3.62, 0.36))
  }
  if (data.buildings.some(([id]) => id === serviceHouse.id)) {
    verge(serviceHouse, serviceTrees, [
      [15.8, -200.1, 5.2, 7, 2.2], [21.4, -192.6, 7.7, 5.4, 2.47], [16.2, -185.7, 5.4, 6.9, 1.83],
      [11.3, -204.4, 2.8, 4.6, 1.4], [27.4, -200.6, 2.9, 3.4, 0.56],
      [23, -217, 4.8, 4.6, 1.21], [26.3, -212.8, 5, 5.1, 1.93], [30.1, -209.3, 4, 5, 1.56],
      [34.4, -211, 5.1, 4.2, 0.94], [31.8, -202.7, 1.7, 2, 1.2],
    ])
    const { length: L, depth: D, eaves, ridge } = serviceHouse
    const [street, south, back, north] = sides(serviceHouse)
    // The pale gable faces the main street. The short lane runs alongside
    // the unbroken southeast wall. The service door at the back is inferred.
    const grille = [3.11, 5.29, 1.17, 2.59]
    const vent = [3.57, 4.73, 0.16, 0.59]
    const door = [2.38, 3.97, 0.16, 2.34]
    const skin = (f, l, r, low, high) => {
      const width = f === street || f === back ? L : D
      art.face(quad(f, l, r, low, high), 0xffffff, part(tiles.aqua, l / width, r / width,
        (eaves - high) / (eaves + 0.32), (eaves - low) / (eaves + 0.32)))
    }
    // Split the front vertically to recess both openings in the same bay.
    wall(street, 0, L, -0.32, 0.8, [vent], skin, 0x6b6755)
    wall(street, 0, L, 0.8, eaves, [grille], skin, 0x817661)
    wall(back, 0, L, -0.32, eaves, [door], skin)
    sign(back, ...door, tiles.steel, -recess, 0x58746f)
    skin(south, 0, D, -0.32, eaves)
    const light = [2.23, 3.55, 1.4, 2.49]
    wall(north, 0, D, -0.32, eaves, [light], skin)
    sign(north, ...light, tiles.old, -recess, 0x7d827b)
    for (const [l, r, lo, hi] of [grille, vent]) {
      const dark = 0x6c5845
      street.box((l + r) / 2, (lo + hi) / 2, -0.134, r - l, hi - lo, 0.05, 0x403f3a)
      for (const y of [lo + 0.07, hi - 0.07, lo + (hi - lo) * 0.65])
        street.box((l + r) / 2, y, -0.073, r - l, 0.051, 0.044, 0x6c5439)
      for (const u of [l + 0.14, (l + r) / 2, r - 0.14])
        street.box(u, (lo + hi) / 2, -0.082, 0.057, hi - lo, 0.045, 0x76583d)
      const n = round((r - l) / 0.145)
      for (let i = 1; i < n; i++) street.box(l + i * (r - l) / n, (lo + hi) / 2, -0.017, 0.019, hi - lo, 0.026, dark)
    }
    for (const f of [street, back]) {
      const half = L / 2, rise = ridge - eaves
      for (let i = 0; i < 38; i++) {
        const u = i * L / 38, v = (i + 1) * L / 38
        const at = x => f.local(x, eaves + (rise - 0.04) * (1 - abs(x / half - 1)), 0.015)
        solid.face([f.local(u, eaves, 0), f.local(v, eaves, 0), at(v), at(u)],
          pick([0x72aea9, 0x89bab0, 0x83aea7, 0x9bbeb0]))
        if (i > 0) rod(f.local(u, eaves, 0.012), at(u), 0.008, 0x537573)
      }
      f.box(half, eaves - 0.02, 0.056, L, 0.068, 0.11, 0x4f6762)
    }
    gabled(street, { ...serviceHouse, width: L, length: D }, (_, u, v, t) => shingle(1.13 + 0.19 * t))
    // Old flecks of blue paint at the lane end, just visible in 2019.
    for (let i = 0; i < 45; i++) {
      const x = 0.46 + i * 0.056, y = 0.92 + 0.23 * sin(i * 0.65) + 0.2 * random()
      const w = 0.04 + random() * 0.06
      solid.face(quad(south, x, x + w, y - random() * 0.15, y + 0.09, 0.008 + i % 2 * 0.001),
        pick([0x567d82, 0x69878a, 0x669396, 0x448185, 0x78a7af]))
    }
    const p = (u, y) => street.local(u, y, 0.092)
    for (const y of [2.92, 3, 3.12]) {
      cable(p(-0.04, y - 0.07), p(3, y - 0.12))
      cable(p(3, y - 0.12), p(6.32, y + 0.01))
    }
    rod(p(5.87, 0.6), p(5.87, 3.03), 0.022, 0x545047)
    rod(p(4.62, 0.6), p(5.87, 0.6), 0.022, 0x545047)
    for (const u of [0.58, 5.7]) {
      street.box(u, 3.19, 0.081, 0.22, 0.17, 0.13, 0x454642)
      cable(p(u, 3.19), p(u - 0.22, 2.9))
    }
  }

  const atlas = tsentralnayaPaint(surface)
  for (const [batch, map, name] of [[brick, silicate(surface), 'brick'], [art, atlas, 'details']]) {
    const mesh = batch.finish(scene, map, {}, true)
    mesh.name = 'Tsentralnaya ' + name
    mesh.material.userData.streetObjects = true
  }
  const roof = sheets.finish(scene, slate(surface), {}, true)
  roof.name = 'Tsentralnaya roofs'
  roofSnow(roof.material, season)
  const glazing = panes.finish(scene, atlas)
  glazing.name = 'Tsentralnaya windows'
  glazing.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
  glazing.material.userData.homeWindows = 'photo'
}

function grounds({ frame, H, rod, cable, solid, plants, petals, asphalt, art, random, pick, crate, sign }) {
  const pave = (ring, colour, lift = pavingLift) => paving(asphalt, ring.map(([x, z]) => [x, z, x / 4, z / 4]), lift, new T.Color(colour), H)
  for (const ring of yard) pave(ring, 0xaaa49d)
  for (const ring of drive) pave(ring, 0xa79f97)
  const spot = (x, z, a = 0) => frame(x, H(x, z), z, a)

  // Greenhouses of cellular polycarbonate on arched frames.
  for (const [x, z, length, width, height, a] of greenhouses) {
    const { local, on } = spot(x, z, a), n = 8, bays = round(length / 1), edge = 0.35
    const section = (i, u) => {
      const t = PI * i / n
      return local(u, edge + (height - edge) * sin(t), width / 2 * cos(t))
    }
    for (let i = 0; i < n; i++) {
      const v = i / n
      art.face([section(i, -length / 2), section(i, length / 2), section(i + 1, length / 2), section(i + 1, -length / 2)], 0xffffff,
        part(tiles.film, 0, 1, 1 - sin(PI * (v + 1 / n)) * 0.99, 1 - sin(PI * v) * 0.99))
    }
    for (let k = 0; k <= bays; k++) for (let i = 0; i < n; i++) rod(section(i, -length / 2 + k * length / bays), section(i + 1, -length / 2 + k * length / bays), 0.018, 0x8d9693)
    for (const k of [-1, 1]) {
      const u = k * length / 2
      const top = t => edge + (height - edge) * Math.sqrt(max(0, 1 - 4 * t * t))
      for (const [l, r] of [[-0.5, -0.18], [-0.18, 0.18], [0.18, 0.5]]) {
        art.face([on(u, -0.1, l * width), on(u, -0.1, r * width), local(u, top(r), r * width), local(u, top(l), l * width)], abs(l + r) < 0.01 ? 0xeef2f0 : 0xd2dbd6, part(tiles.film, 0.05, 0.2))
      }
      // The film above the straight tops of the panes, up to the arch.
      for (const side of [-1, 1]) art.face([0, 1, 2, 3, 4].map(i => section(side > 0 ? i : n - i, u)).concat([0.18, 0].map(t => local(u, top(0.18), side * t * width))), 0xd2dbd6,
        Array(7).fill(part(tiles.film, 0.05, 0.2).slice(4, 6)).flat(), [0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 6, 5])
      for (const w of [-0.18, 0.18]) rod(on(u, 0, w * width), local(u, height * 0.93, w * width), 0.02, 0x7e8785)
      solid.face([on(-length / 2, -0.3, k * width / 2), on(length / 2, -0.3, k * width / 2), local(length / 2, edge, k * width / 2), local(-length / 2, edge, k * width / 2)], 0x6d5b46)
    }
  }
  // Dug beds with boards along the sides and rows of green.
  for (const [i, [x, z, length, width, a]] of beds.entries()) {
    const f = spot(x, z, a), n = ceil(length / 1.2)
    for (let k = 0; k < n; k++) {
      const l = -length / 2 + k * length / n, r = l + length / n
      const at = (u, w, y) => {
        const p = f.local(u, 0, w)
        return p.setY(H(p.x, p.z) + y)
      }
      solid.face([at(l, -width / 2, 0.13), at(r, -width / 2, 0.13), at(r, width / 2, 0.13), at(l, width / 2, 0.13)], i === 1 && k % 3 === 1 ? 0xd9dcd8 : pick([0x4b3a2a, 0x524130, 0x453526]))
      for (const w of [-width / 2, width / 2]) solid.face([at(l, w, -0.1), at(r, w, -0.1), at(r, w, 0.19), at(l, w, 0.19)], 0x7b6a55)
    }
    for (let k = 0; k < length * width * 5; k++) {
      const p = f.local((random() - 0.5) * length * 0.94, 0, (round((random() - 0.5) * 4) / 4.6) * width * 0.86)
      plants.grass.push(p.x, H(p.x, p.z) + 0.1, p.z, 0.1 + random() * 0.17)
    }
  }
  for (const [x, z, h] of fruitTrees) plants.trees.push([x, z, h, 3])
  for (const [x, z, h, k] of cornerTrees) plants.trees.push([x, z, h, k])
  // Bushes along the fence, under the thicket and behind the shops.
  for (const [x, z, h] of [
    [-5.6, -209.6, 1.4], [-13.2, -206, 1.2], [2.9, -213.8, 1.1], [-16.8, -236.2, 1.6], [-19.6, -245.4, 1.7], [-24.6, -244.4, 1.5], [-30.4, -242.2, 1.8],
    [-34.8, -234.6, 1.6], [-29.4, -235.6, 1.4], [-51.2, -270.4, 1.5], [-57.4, -271.8, 1.8], [-60.6, -273.8, 1.6], [-53.8, -276, 1.4], [-36.8, -186.2, 1.7], [-39.6, -186.8, 1.9],
    [-66.8, -232.8, 1.3], [-69.2, -234.6, 1.2], [-27, -194.8, 0.9], [-31.2, -206.2, 1],
  ]) plants.shrubs.push(x, H(x, z) - 0.06, z, h, 5 + round(random() * 2), 0.55, 0.62, 0.55)

  // Logs under a blue tarpaulin, beside a leaning picket fence.
  {
    const [x, z, length, width, a] = woodpile, { on } = spot(x, z, a)
    for (let i = 0; i < 64; i++) {
      const row = floor(i / 16), u = -length / 2 + 0.2 + (i % 16 + row % 2 / 2) * (length - 0.4) / 16
      rod(on(u, 0.13 + row * 0.24, width * (0.42 + 0.08 * random())), on(u, 0.13 + row * 0.24, -width * 0.45), 0.12, pick([0x8a6b47, 0xa07c50, 0x6d563e, 0xb08e60]))
    }
    const fold = [0, 0.3, 0.62, 0.85, 1].map((t, i) => [(t - 0.5) * (length + 0.5), [0.75, 1.24, 1.36, 1.2, 0.7][i]])
    for (let i = 1; i < fold.length; i++) {
      const [[u, y], [U, Y]] = [fold[i - 1], fold[i]], blue = [0x44587a, 0x3a4d6e, 0x506488, 0x3f5274][i - 1]
      for (const k of [-1, 1]) {
        const drop = k > 0 ? 0.42 : 0.85
        solid.face([on(u, y, 0), on(U, Y, 0), on(U, Y - drop * 0.35, k * width * 0.42), on(u, y - drop * 0.3, k * width * 0.42)], blue)
        solid.face([on(u, y - drop * 0.3, k * width * 0.42), on(U, Y - drop * 0.35, k * width * 0.42), on(U, Y - drop, k * width * 0.56), on(u, y - drop * 0.92, k * width * 0.55)], new T.Color(blue).multiplyScalar(0.8))
      }
    }
    for (let i = 0; i < 17; i++) {
      const [X, Z] = [-32.6 + i * 0.2, -196.9 + i * 0.085], g = spot(X, Z, 0.4)
      g.box(0, 0.42, 0, 0.09, 1.02 + 0.1 * random(), 0.025, pick([0xa5a297, 0x959287, 0xb3b0a5]), 0.1 * random())
    }
    rod(spot(-32.8, -197, 0).local(0, 0.7, 0), spot(-29.2, -195.5, 0).local(0, 0.72, 0), 0.03, 0x8d8a80)
  }
  for (const [x, z, w, d, h, a] of crates) crate(spot(x, z, a), 0, 0, w, h, d, 0, tiles.ply)
  for (const [x, z, w, d, h, a] of kerbBlocks) spot(x, z, a).box(0, h / 2 - 0.1, 0, w, h + 0.2, d, 0xa9a398)
  for (const [x, z, w, d, a] of slabs) spot(x, z, a).box(0, 0.06, 0, w, 0.28, d, 0xa6a094)
  {
    const [p, q] = [[-28.9, -184.8], [-25.4, -187.9]].map(([x, z]) => new T.Vector3(x, H(x, z) + 0.1, z))
    rod(p, q, 0.13, 0x6f4836)
  }
  for (const [x, z] of manholes) {
    const f = spot(x, z)
    for (const [y, r, c] of [[0.09, 0.56, 0xa29c90], [0.2, 0.36, 0x6f5a4c]])
      rod(f.local(0, -0.2, 0), f.local(0, y, 0), r, c)
  }
  // The dry stone edge of the terrace and four worn steps up to No. 14.
  for (let i = 1; i < fieldWall.length; i++) {
    const [x, z] = fieldWall[i - 1], [X, Z] = fieldWall[i], n = round(hypot(X - x, Z - z) / 0.42)
    for (let k = 0; k < n; k++)
      for (let j = 0; j < 3; j++) {
        const t = (k + random()) / n, f = spot(x + (X - x) * t + 0.3 * (random() - 0.5), z + (Z - z) * t + 0.3 * (random() - 0.5), random() * PI)
        const s = 0.24 + 0.24 * random()
        f.box(0, 0.05 + j * 0.2, 0, s * 1.35, s * 0.8, s, pick([0x8b8378, 0x7a746a, 0x99918a, 0x6c665d, 0x8a7469]), 0.5 * random())
      }
  }
  for (let k = 0; k < 4; k++) {
    const t = k / 4, x = -37.7 - 1.5 * t, z = -185.9 - 1.1 * t
    spot(x, z, 0.72).box(0, 0.02 + 0.03 * k, 0, 1.25, 0.24, 0.4, pick([0x9b958a, 0x8b857a, 0xa59f93]))
  }
  // Garden clutter seen over the fence: chair, table, barrow, barrel, tyres.
  {
    const chair = spot(-3.4, -209.9, 0.7), white = 0xe8eaea
    chair.box(0, 0.42, 0, 0.44, 0.04, 0.44, white)
    chair.box(0, 0.68, -0.2, 0.44, 0.5, 0.04, white)
    for (const u of [-0.19, 0.19]) for (const w of [-0.19, 0.19]) rod(chair.local(u, 0, w), chair.local(u, 0.42, w), 0.02, white)
    const table = spot(-2.4, -211.2, 0.6)
    table.box(0, 0.66, 0, 1, 0.05, 0.7, 0xe3e6e8)
    table.box(0, 0.5, 0.35, 1, 0.3, 0.02, 0xd8dcdf)
    table.box(0, 0.33, 0, 0.7, 0.62, 0.4, 0x6f6a62)
    const barrow = spot(0.4, -210.4, 1.1)
    barrow.box(0, 0.44, 0, 0.72, 0.26, 0.55, 0x7c4b35)
    for (const w of [-0.24, 0.24]) rod(barrow.local(-0.2, 0.32, w), barrow.local(1, 0.62, w), 0.02, 0x54595b)
    for (const w of [-0.2, 0.2]) rod(barrow.on(0.25, -0.02, w), barrow.local(0.25, 0.32, w), 0.018, 0x54595b)
    rod(barrow.on(-0.42, 0.17, -0.04), barrow.on(-0.42, 0.17, 0.04), 0.18, 0x2a2b2c)
    const barrel = spot(0.3, -207.6, 0.5)
    rod(barrel.on(-0.5, 0.26, 0), barrel.on(0.5, 0.26, 0), 0.29, 0x7d4630)
    for (const [x, z] of [[-6.2, -205.6], [-5.5, -205.1], [-8.9, -207.1]]) {
      const f = spot(x, z)
      for (let i = 0; i < 10; i++) rod(f.local(0.28 * cos(i * PI / 5), 0.09, 0.28 * sin(i * PI / 5)), f.local(0.28 * cos((i + 1) * PI / 5), 0.09, 0.28 * sin((i + 1) * PI / 5)), 0.09, 0x2a2b2c)
    }
  }
  // Utility poles. One by 3А carries yellow notices.
  for (const [i, [x, z, h]] of poles.entries()) {
    const f = spot(x, z, workshop.a), top = f.local(0.05, h, 0)
    // The one by 3А carries the line along the street and stands in `powerPoles`.
    if (!i) {
      rod(f.local(0, -0.3, 0), top, 0.115, 0x6c5b49)
      rod(f.local(0.05, h - 0.25, -0.55), f.local(0.05, h - 0.25, 0.55), 0.045, 0x5f574c)
      for (const w of [-0.48, 0, 0.48]) rod(f.local(0.05, h - 0.25, w), f.local(0.05, h - 0.02, w), 0.032, 0xcfd2cd)
    }
    if (i) {
      const g = spot(x, z, grocery.a - PI / 2)
      sign(g, -0.11, 0.11, 1.35, 1.66, tiles.notice, 0.13)
      sign(g, -0.1, 0.12, 1.72, 1.98, tiles.notice, 0.13, 0xf2efe4)
    } else {
      const g = frame(...[workshop.at(20, -8.4)].map(([X, Z]) => [X, workshop.base, Z])[0], workshop.a - PI / 2)
      for (const w of [-0.48, 0.48]) cable(f.local(0.05, h - 0.02, w), g.local(1.5 + w, 5.2, 0.1), 0x33322f)
      rod(f.local(0.05, h - 0.4, 0), f.local(1.5, h + 0.25, 0.2), 0.03, 0x6f7374)
    }
  }

  // Lawns. Dandelions cover the bank between 3А and Tsentralnaya in May.
  const lawns = [
    [[[-33.4, -258.4], [-24.4, -258.2], [-21.4, -262.2], [-36.6, -283.4], [-41.6, -270.4]], 900, 0.5],
    [[[-20.5, -247.2], [-34.6, -245.2], [-36.4, -235.4], [-24, -233.2], [-12.4, -243.6]], 620, 0.12],
    [[[-9.4, -201.2], [6.4, -212.8], [-9, -232.4], [-20.6, -231.6], [-9.6, -213.6], [-12.6, -208]], 1000, 0.18],
    [[[-39.2, -217.8], [-26.4, -202.2], [-21.8, -196.8], [-30.6, -191.6], [-41.8, -207.6]], 560, 0.16],
    [[[-49.6, -264.2], [-56.8, -264.4], [-66.8, -277.8], [-56.4, -281.4], [-44.8, -278.4]], 520, 0.2],
  ]
  let n = 0
  for (const [ring, count, gold] of lawns) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), [l, r, t, b] = [min(...xs), max(...xs), min(...zs), max(...zs)]
    for (let i = 0; i < count; i++) {
      const x = l + random() * (r - l), z = t + random() * (b - t), scatter = random()
      if (outside(ring, x, z) > 0 || onCorner(x, z, 0.12)) continue
      plants.meadow.push(x, H(x, z) - 0.03, z, 0.13 + 0.24 * scatter)
      if (scatter < gold) dandelion(petals, x, H(x, z), z, n++)
    }
  }
  // Grass creeps over the edge of the asphalt.
  const rim = [[[-65.2, -239.2], [-58.5, -231.1], [-45.2, -225.2]], [[-41.6, -224.6], [-41.2, -236.2], [-36.6, -242.2], [-34.6, -246], [-28, -249.5], [-21.5, -252.2], [-15.8, -255.6]], [[-41.4, -252.1], [-36.5, -252], [-30, -254.6], [-24.5, -257], [-20.6, -260.8]], [[-57.4, -263.2], [-49.2, -262.4]]]
  for (const line of rim)
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [X, Z] = line[i], run = hypot(X - x, Z - z), n = ceil(run / 0.24)
      for (let k = 0; k < n; k++) {
        const t = (k + random()) / n, o = (random() - 0.5) * 0.7
        const [px, pz] = [x + (X - x) * t - (Z - z) / run * o, z + (Z - z) * t + (X - x) / run * o]
        plants.grass.push(px, H(px, pz) - 0.02, pz, 0.1 + 0.2 * random())
      }
    }
}

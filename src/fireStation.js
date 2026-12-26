import * as T from 'three'
import { away } from './sheet.js'
import { paving } from './paving.js'
import { dandelion } from './treePlacement.js'
import { roofSnow } from './roofSnow.js'
import {
  fireStationId, front, base, main, annex, stationPoint, ridge, mainRoof, annexRoof, doors, entrance, pavingLift,
  forecourt, oldAsphalt, yard, yardLevel, garden, gardenLevel, stair, treadLevel, landing, westWall, southWall,
  lowCourse, parapet, wallTop, gate, openGate, fencePosts, railing, trees, gardenTrees, flagpoles, streetPole,
  streetLamps, table, chest, cabinet, planters, arbour, onFireStation,
} from './fireStationPlan.js'

const { PI, sin, cos, hypot, atan2, min, max, ceil, floor, round } = Math
const { length: L, depth: D } = main
const { right: R, depth: A } = annex
// The roof planes run a little past the walls.
const eastEave = -0.35, westEave = 13.55, annexEave = 20.95, meet = 12.26
const frontEdge = 0.32, backEdge = -D - 0.32, annexBack = -A - 0.35
const cornice = 4.14, sill = 4.5

const size = 2048
const tiles = {
  mural: [0, 0, 1400, 648], plaque: [1410, 0, 420, 208],
  first: [1410, 220, 96, 96], second: [1516, 220, 96, 96], tower: [1410, 330, 400, 282], red: [1830, 410, 200, 130],
  bay: [0, 660, 150, 480], tall: [160, 660, 150, 520], staff: [320, 660, 380, 560], transom: [710, 660, 420, 250],
  leaf: [710, 920, 420, 660], wicket: [1140, 660, 260, 600],
}
const part = ([x, y, w, h]) => {
  const l = (x + 1.5) / size, r = (x + w - 1.5) / size, lo = 1 - (y + h - 1.5) / size, hi = 1 - (y + 1.5) / size
  return [l, lo, r, lo, r, hi, l, hi]
}

function painter(c, seed) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const rect = (x, y, w, h, colour) => {
    c.fillStyle = colour
    c.fillRect(x, y, w, h)
  }
  const blot = (x, y, rx, ry, colour, turn = random() * PI) => {
    c.fillStyle = colour
    c.beginPath()
    c.ellipse(x, y, rx, ry, turn, 0, 2 * PI)
    c.fill()
  }
  return { random, rect, blot }
}

// Eight stretchers by 26 courses, about two metres square. Many coats of
// white paint fill the joints. Dark gaps remain where the mortar fell out.
const brickTile = 2.08
export function stationBricks(surface) {
  return away(surface, 'stationBricks')(1024, 1024, (c, w, h) => {
    const { random, rect, blot } = painter(c, 144)
    rect(0, 0, w, h, '#d8d6d9')
    const rows = 26, columns = 8, bw = w / columns, bh = h / rows
    for (let j = 0; j < rows; j++) {
      let edge
      for (let i = 0; i <= columns; i++) {
        const tone = random() * 13, x = (i - (j % 2) / 2) * bw
        const colour = i === columns ? edge : `rgb(${237 - tone | 0},${234 - tone | 0},${238 - tone | 0})`
        edge ||= colour
        rect(x + 1, j * bh + 1.5, bw - 2, bh - 3, colour)
        rect(x + 1, (j + 1) * bh - 3.5, bw - 2, 2, '#8f8a9440')
        rect(x, j * bh, 1.6, bh, '#8f8a9448')
      }
    }
    for (let i = 0; i < 74; i++) {
      const j = floor(random() * rows), across = random() < 0.66
      const x = random() * w
      if (across) rect(x, j * bh - 2, 18 + random() * 90, 3 + random() * 2, '#4b444a' + (random() < 0.4 ? 'd0' : '74'))
      else rect(floor(x / bw) * bw + (j % 2) * bw / 2 - 2, j * bh, 3 + random() * 3, bh, '#4b444ab0')
    }
    for (let i = 0; i < 13; i++) blot(random() * w, random() * h, 5 + random() * 17, 3 + random() * 8, '#c4a18e70')
    for (let i = 0; i < 60; i++) rect(random() * w, random() * h, 3 + random() * 8, 40 + random() * 190, '#7d778610')
    for (let i = 0; i < 9000; i++) rect(random() * w, random() * h, 1 + random() * 2, 1, random() < 0.5 ? '#67606a1c' : '#ffffff30')
  })
}

// Wavy asbestos cement sheets, seven waves by one sheet up the slope.
export const slateWidth = 1.13, slateRun = 1.75
let wavy
// Shared by every slate roof of this kind.
export const slate = surface => wavy ??= slateTile(surface)
export function slateTile(surface) {
  return away(surface, 'slateTile')(512, 512, (c, w, h) => {
    const { random, rect, blot } = painter(c, 77)
    rect(0, 0, w, h, '#92908f')
    for (let i = 0; i < 90; i++) blot(random() * w, random() * h, 9 + random() * 50, 9 + random() * 60, random() < 0.5 ? '#93908c1c' : '#4d4a4820')
    for (let i = 0; i < 70; i++) rect(random() * w, random() * h, 1 + random() * 4, 30 + random() * 200, '#46434122')
    const wave = w / 7
    for (let i = 0; i < 7; i++) {
      const g = c.createLinearGradient(i * wave, 0, (i + 1) * wave, 0)
      for (const [t, colour] of [[0, '#1d1b1bb0'], [0.22, '#1d1b1b48'], [0.5, '#d9d5d052'], [0.72, '#1d1b1b28'], [1, '#1d1b1bb0']]) g.addColorStop(t, colour)
      rect(i * wave, 0, wave + 1, h, g)
      for (const y of [0.24, 0.8]) if (i % 3 === 1) blot((i + 0.5) * wave, y * h, 4, 4, '#37322fcc')
    }
    rect(0, h - 7, w, 7, '#26242480')
    rect(0, 0, w, 3, '#b5b1ab60')
    for (let i = 0; i < 5000; i++) rect(random() * w, random() * h, 1, 1 + random() * 3, random() < 0.5 ? '#2724232c' : '#c9c5bf2c')
  })
}

// Painted profiled steel, eight ribs across 1.2 m.
const steelWidth = 1.2
function profiled(surface) {
  return surface(256, 256, (c, w, h) => {
    const { random, rect } = painter(c, 31)
    rect(0, 0, w, h, '#e4e6e6')
    const rib = w / 8
    for (let i = 0; i < 8; i++) {
      rect(i * rib, 0, 3, h, '#6c747680')
      rect(i * rib + 3, 0, 4, h, '#ffffff70')
      rect(i * rib + rib * 0.52, 0, 3, h, '#6c747658')
    }
    for (let i = 0; i < 40; i++) rect(random() * w, random() * h, 2 + random() * 6, 20 + random() * 90, '#59605f12')
  })
}

export function stationConcrete(surface) {
  return away(surface, 'stationConcrete')(512, 512, (c, w, h) => {
    const { random, rect, blot } = painter(c, 602)
    rect(0, 0, w, h, '#d2cec6')
    for (let i = 0; i < 130; i++) blot(random() * w, random() * h, 8 + random() * 60, 5 + random() * 30, ['#837e7426', '#c8c4ba30', '#7c725f22'][i % 3])
    for (let i = 0; i < 80; i++) rect(random() * w, random() * h, 2 + random() * 7, 30 + random() * 190, '#4d48401a')
    for (let i = 0; i < 9000; i++) rect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 2, random() < 0.55 ? '#3f3b3436' : '#ece8de3a')
  })
}

export function turfTile(surface) {
  return away(surface, 'turfTile')(512, 512, (c, w, h) => {
    const { random, rect, blot } = painter(c, 9)
    rect(0, 0, w, h, '#4c5a2f')
    for (let i = 0; i < 260; i++) blot(random() * w, random() * h, 6 + random() * 34, 5 + random() * 22, ['#5f722f58', '#6b5e4348', '#3a472550'][i % 3])
    for (let i = 0; i < 15000; i++) {
      const g = 78 + random() * 74 | 0
      rect(random() * w, random() * h, 1, 2 + random() * 6, `rgba(${g * 0.82 | 0},${g},${g * 0.42 | 0},.5)`)
    }
  })
}

export function stationArt(surface) {
  return away(surface, 'stationArt')(size, size, c => {
    const { random, rect, blot } = painter(c, 1441)
    const words = (text, x, y, px, colour, width, font = 'Arial', align = 'center') => {
      c.font = `bold ${px}px ${font}`
      c.textAlign = align
      c.fillStyle = colour
      c.fillText(text, x, y, width)
    }
    const path = (points, colour) => {
      c.fillStyle = colour
      c.beginPath()
      points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
      c.fill()
    }
    // The fire safety mural, faded to turquoise. The top lines can be read in
    // the panoramas. Young spruces hide most of the bottom line.
    {
      const [x, y, w, h] = tiles.mural
      c.save()
      c.beginPath()
      c.rect(x, y, w, h)
      c.clip()
      const g = c.createLinearGradient(0, y, 0, y + h)
      for (const [t, colour] of [[0, '#a9c8cc'], [0.55, '#8fbccb'], [0.68, '#5ea2c4'], [0.75, '#2f83b6'], [1, '#2b7fb4']]) g.addColorStop(t, colour)
      rect(x, y, w, h, g)
      const yellow = '#cfc890'
      words('ПОЖАРНАЯ ОХРАНА НАПОМИНАЕТ', x + w * 0.47, y + 84, 44, yellow, w * 0.86)
      words('СОБЛЮДАЙТЕ ОСТОРОЖНОСТЬ ПРИ ОБРАЩЕНИИ С ОГНЁМ', x + w * 0.47, y + 148, 44, yellow, w * 0.86)
      // Northern lights, a burnt house behind a bare tree, and a dark animal.
      const [ax, ay, aw, ah] = [x + 24, y + 196, 432, 268]
      const sky = c.createLinearGradient(0, ay, 0, ay + ah)
      for (const [t, colour] of [[0, '#1c5b57'], [0.5, '#4f9b8b'], [0.78, '#b9d8c6'], [0.86, '#3e7974'], [1, '#6ba4a0']]) sky.addColorStop(t, colour)
      rect(ax, ay, aw, ah, sky)
      path([[ax + 126, ay + ah * 0.8], [ax + 206, ay + 38], [ax + 292, ay + ah * 0.8]], '#d5e8d6b0')
      path([[ax + 40, ay + ah * 0.8], [ax + 90, ay + 128], [ax + 158, ay + ah * 0.8]], '#d5e8d670')
      const [bx, by, bw, bh] = [x + 452, y + 168, 484, 322]
      const haze = c.createLinearGradient(0, by, 0, by + bh)
      for (const [t, colour] of [[0, '#a4cacb'], [0.52, '#88b3b0'], [1, '#3b6f78']]) haze.addColorStop(t, colour)
      rect(bx, by, bw, bh, haze)
      path([[bx + 116, by + 268], [bx + 116, by + 132], [bx + 190, by + 88], [bx + 290, by + 122], [bx + 384, by + 112], [bx + 392, by + 268]], '#5b7c78')
      for (const [u, v] of [[142, 160], [214, 154], [296, 168]]) rect(bx + u, by + v, 40, 54, '#1f3d42')
      c.strokeStyle = '#23464a'
      for (let i = 0; i < 46; i++) {
        c.lineWidth = i < 3 ? 7 : 1 + random() * 3
        c.beginPath()
        c.moveTo(bx + 286 + 7 * sin(i), by + 206 - (i % 9) * 9)
        c.quadraticCurveTo(bx + 260 + random() * 90, by + 110, bx + 110 + random() * 340, by + 4 + random() * 96)
        c.stroke()
      }
      for (let i = 0; i < 60; i++) blot(bx + random() * bw, by + bh - random() * 66, 10 + random() * 30, 5 + random() * 14, i % 2 ? '#264f5890' : '#7fa79c70', 0)
      const [dx, dy, dw, dh] = [x + 936, y + 186, 372, 270]
      const pale = c.createLinearGradient(0, dy, 0, dy + dh)
      for (const [t, colour] of [[0, '#a7cdcf'], [0.6, '#bcd3cd'], [0.9, '#7fb0ba'], [1, '#467f97']]) pale.addColorStop(t, colour)
      rect(dx, dy, dw, dh, pale)
      path([[dx + 52, dy + 228], [dx + 112, dy + 152], [dx + 176, dy + 196], [dx + 196, dy + 232]], '#3e8aa6')
      const dark = '#1b2f3a'
      blot(dx + 274, dy + 120, 50, 27, dark, 0.1)
      blot(dx + 235, dy + 84, 19, 24, dark, -0.5)
      path([[dx + 222, dy + 74], [dx + 206, dy + 44], [dx + 236, dy + 62]], dark)
      path([[dx + 240, dy + 64], [dx + 258, dy + 38], [dx + 256, dy + 72]], dark)
      for (const u of [240, 256, 296, 314]) path([[dx + u - 7, dy + 128], [dx + u + 10, dy + 128], [dx + u + 6, dy + 224], [dx + u - 5, dy + 224]], dark)
      words('ПОЖАРНАЯ ОХРАНА', x + w * 0.31, y + h - 58, 72, '#e2ecef', w * 0.5)
      words('112 и 01', x + w * 0.79, y + h - 52, 92, '#e2ecef', w * 0.32)
      for (let i = 0; i < 2600; i++) rect(x + random() * w, y + random() * h, 2 + random() * 5, 1 + random() * 3, random() < 0.5 ? '#e7eef01e' : '#2a4b561c')
      for (let i = 0; i < 24; i++) blot(x + random() * w, y + random() * h, 3 + random() * 9, 2 + random() * 6, '#d5cdd460')
      c.restore()
    }
    {
      const [x, y, w, h] = tiles.plaque
      rect(x, y, w, h, '#e6e3e8')
      c.fillStyle = '#23262b'
      c.beginPath()
      c.roundRect(x + 2, y + 2, w - 4, h - 4, 16)
      c.fill()
      const grey = '#5d6670'
      blot(x + 76, y + 82, 42, 46, grey, 0)
      rect(x + 22, y + 84, 110, 52, '#23262b')
      path([[x + 20, y + 100], [x + 34, y + 80], [x + 118, y + 80], [x + 134, y + 106], [x + 90, y + 98]], grey)
      rect(x + 71, y + 32, 10, 48, '#444c55')
      words('П.Ч. 144', x + 270, y + 104, 66, '#e2e4e6', 252, 'Georgia')
      words('п.Кузнечное', x + 220, y + 176, 34, '#c8ccd0', 260, 'Georgia')
    }
    for (const [tile, digit] of [[tiles.first, '1'], [tiles.second, '2']]) {
      const [x, y, w] = tile, m = w / 2
      rect(x, y, w, w, '#9da7ad')
      blot(x + m, y + m, 47, 47, '#54322c', 0)
      blot(x + m, y + m, 40, 40, '#a63d24', 0)
      words(digit, x + m, y + 72, 66, '#f0e3cd', 60)
    }
    {
      const [x, y, w, h] = tiles.tower
      const g = c.createLinearGradient(0, y, 0, y + h)
      g.addColorStop(0, '#2f63a4')
      g.addColorStop(1, '#6d9fcb')
      rect(x, y, w, h, '#b8bec2')
      rect(x + 7, y + 7, w - 14, h - 14, g)
      // A plain flame stands in for the ministry's star.
      path([[x + 200, y + 18], [x + 222, y + 56], [x + 236, y + 48], [x + 244, y + 96], [x + 224, y + 132], [x + 176, y + 132], [x + 156, y + 96], [x + 168, y + 66], [x + 182, y + 74]], '#c85e38')
      path([[x + 202, y + 62], [x + 222, y + 100], [x + 212, y + 130], [x + 188, y + 130], [x + 178, y + 102]], '#e8c069')
      words('ПОЖАРНАЯ ЧАСТЬ', x + 200, y + 188, 36, '#dfe8f0', 320)
      words('№ 144', x + 200, y + 242, 46, '#dfe8f0', 200)
    }
    {
      const [x, y, w, h] = tiles.red
      rect(x, y, w, h, '#7b2c33')
      rect(x + 5, y + 5, w - 10, h - 10, '#8f343b')
      for (const [v, k] of [[34, 0.68], [56, 0.8], [78, 0.74], [99, 0.5]]) rect(x + w * (1 - k) / 2, y + v, w * k, 6, '#b9807a70')
    }

    const white = '#e9ebea'
    // Dark halls behind the bay doors, trees and pale sky in the glass.
    function pane(x, y, w, h, dim = 0) {
      const g = c.createLinearGradient(0, y, 0, y + h)
      for (const [t, colour] of dim ? [[0, '#1f2725'], [0.5, '#141a18'], [1, '#202622']] : [[0, '#64757c'], [0.35, '#39453f'], [1, '#262c2a']]) g.addColorStop(t, colour)
      rect(x, y, w, h, g)
      c.save()
      c.beginPath()
      c.rect(x, y, w, h)
      c.clip()
      for (let i = 0; i < 46; i++) blot(x + random() * w, y + h * (0.12 + random() * 0.62), 5 + random() * 17, 7 + random() * 25, ['#2c3d2650', '#3f523040', '#1c262370'][i % 3])
      rect(x, y, w, 6, '#0d121370')
      rect(x, y, 5, h, '#0d121350')
      c.restore()
    }
    const bar = (x, y, w, h) => {
      rect(x, y, w, h, white)
      if (w < h) rect(x + w - 3, y, 3, h, '#aab0ae')
      else rect(x, y + h - 3, w, 3, '#a5aba8')
    }
    const rim = (x, y, w, h, t) => {
      for (const [a, b, m, n] of [[0, 0, w, t], [0, h - t, w, t], [0, 0, t, h], [w - t, 0, t, h]]) bar(x + a, y + b, m, n)
    }
    for (const [x, y, w, h] of [tiles.bay, tiles.tall]) {
      pane(x, y, w, h, 1)
      rim(x, y, w, h, 14)
    }
    {
      const [x, y, w, h] = tiles.staff, v = y + h * 0.31
      pane(x, y, w, h)
      // Grey blind behind the upper light, a plant on the sill.
      rect(x + 20, y + 20, w - 40, h * 0.27, '#8a9290b0')
      for (let i = 0; i < 26; i++) blot(x + w * 0.66 + random() * 90, y + h - 40 - random() * 110, 6, 16, '#3c553650')
      bar(x, v, w, 26)
      bar(x + w * 0.46, v, 30, h - (v - y))
      rim(x, y, w, h, 22)
    }
    {
      const [x, y, w, h] = tiles.transom
      pane(x, y, w, h, 1)
      rect(x + 26, y + 96, w - 52, 9, '#aab0ae')
      rim(x, y, w, h, 20)
      bar(x + w * 0.52, y, 22, h)
    }
    {
      const [x, y, w, h] = tiles.leaf
      rect(x, y, w, h, '#2a2e31')
      rect(x + 7, y + 8, w * 0.6 - 9, h - 8, '#45494d')
      rect(x + w * 0.6 + 3, y + 8, w * 0.4 - 10, h - 8, '#3f4347')
      for (let i = 0; i < 300; i++) rect(x + random() * w, y + random() * h, 2 + random() * 8, 1, '#70757924')
      rect(x + 28, y + h * 0.43, 12, 14, '#a9a493')
      rect(x + 28, y + h * 0.52, 12, 34, '#a9a493')
      rect(x + 40, y + h * 0.54, 30, 7, '#8c887a')
    }
    {
      const [x, y, w, h] = tiles.wicket
      rect(x, y, w, h, '#5e7071')
      rect(x + 8, y + 8, w - 16, h - 16, '#a3b6bb')
      for (let i = 1; i < 6; i++) rect(x + i * w / 6, y + 8, 4, h - 16, '#7f929480')
      rect(x + 16, y + h * 0.5, 12, 30, '#56615f')
      for (const v of [0.13, 0.52, 0.86]) rect(x + w - 14, y + h * v, 9, 42, '#53605f')
      for (let i = 0; i < 160; i++) rect(x + random() * w, y + random() * h, 2, 8 + random() * 40, '#5a696a22')
    }
  })
}

export function fireStation({
  data, frame, H, scene, rod, cable, solid, tops, plants, petals, asphalt, paint, surface, season, Batch,
}) {
  if (!data.buildings.some(([id]) => id === fireStationId)) return
  const { x: ox, z: oz, a } = front
  const north = frame(ox, base, oz, a), { local, box } = north
  const brick = new Batch(), steel = new Batch(), art = new Batch(), panes = new Batch(), sheets = new Batch(), rooms = []
  let seed = 1440
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const at = (u, w) => stationPoint(u, w)

  // Every wall runs left to right when seen from outside.
  const wallFrame = (u, w, turn) => {
    const [x, z] = at(u, w)
    return frame(x, base, z, a + turn)
  }
  const south = wallFrame(L, -D, PI), east = wallFrame(0, -D, PI / 2), west = wallFrame(L, 0, -PI / 2)
  const mural = wallFrame(R, 0, -PI / 2), side = wallFrame(R, -A, PI)
  const quad = ({ local }, l, r, lo, hi, w = 0) => [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)]
  const bond = (l, r, lo, hi) => [l, lo, r, lo, r, hi, l, hi].map(n => n / brickTile)
  const paintwork = 0xf3f0f2, orange = 0xcf9b75, slab = 0xc99e78
  const bricks = (f, l, r, lo, hi, w = 0, tint = paintwork) =>
    r - l > 1e-3 && hi - lo > 1e-3 && brick.face(quad(f, l, r, lo, hi, w), tint, bond(l, r, lo, hi))
  // A projecting ledge or course: front, top and underside.
  function course(f, l, r, lo, hi, w, tint = paintwork, heads = 1) {
    brick.face(quad(f, l, r, lo, hi, w), tint, bond(l * heads, r * heads, lo, hi))
    for (const y of [lo, hi])
      brick.face([f.local(l, y, -0.02), f.local(r, y, -0.02), f.local(r, y, w), f.local(l, y, w)], tint, bond(l, r, 0, w + 0.02))
    for (const u of [l, r])
      brick.face([f.local(u, lo, -0.02), f.local(u, lo, w), f.local(u, hi, w), f.local(u, hi, -0.02)], tint, bond(0, w, lo, hi))
  }
  function plinth(f, l, r, ledge = 0.33) {
    course(f, l, r, -1.1, ledge, 0.035, orange)
    course(f, l, r, ledge, ledge + 0.11, 0.075)
  }
  function crown(f, l, r) {
    for (let k = 0; k < 4; k++) course(f, l - 0.03 * k, r + 0.03 * k, cornice + k * 0.075, cornice + (k + 1) * 0.075, 0.035 + 0.035 * k, k % 2 ? paintwork : 0xe2dfe4, 2)
    // Every other header is set back, which leaves two rows of dark gaps.
    for (const k of [0, 2]) {
      const y = cornice + k * 0.075, w = 0.038 + 0.035 * k
      for (let u = l + 0.09 + 0.07 * (k / 2); u < r - 0.1; u += 0.19)
        solid.face([f.local(u, y + 0.006, w), f.local(u + 0.075, y + 0.006, w), f.local(u + 0.075, y + 0.064, w), f.local(u, y + 0.064, w)], 0x5b545c)
    }
  }
  function glazed(f, [l, r, lo, hi], tile, glow, w = 0.02) {
    panes.face(quad(f, l, r, lo, hi, w), 0xffffff, part(tile))
    rooms.push(-0.5, -0.5, glow, 0.5, -0.5, glow, 0.5, 0.5, glow, -0.5, 0.5, glow)
  }
  const sign = (f, u, y, width, height, tile, w = 0.05) =>
    art.face(quad(f, u - width / 2, u + width / 2, y - height / 2, y + height / 2, w), 0xffffff, part(tile))

  // Street front. The old gate is boarded with profiled sheets on the face of
  // the wall. Both working bays sit in shallow steel frames.
  const [old, first, second] = [doors.old, doors.first, doors.second]
  bricks(north, 0, first[0], -0.3, cornice)
  bricks(north, first[0], first[1], first[3], cornice)
  bricks(north, first[1], L, -0.3, cornice)
  plinth(north, -0.03, old[0])
  plinth(north, old[1], first[0])
  plinth(north, first[1], L)
  crown(north, 0, L)
  const metal = 0xa7b0b8, deep = 0x7c8a96, edge = 0x59676e
  // Fold the steel at the dark seams in profiled(). Cut the last rib at
  // each jamb so a narrow leaf still has the same pitch as the wide one.
  function ribbed(l, r, lo, hi, w, tint) {
    const pitch = steelWidth / 8
    const depth = u => w + .012 * min(1, Math.abs(u - pitch * round(u / pitch)) / .019)
    let left = l
    for (let j = floor(l / pitch); j <= ceil(r / pitch); j++) {
      for (const edge of [-.019, 0, .019]) {
        const right = min(r, j * pitch + edge)
        if (right - left < .0001) continue
        const p = u => local(u, lo, depth(u)), q = u => local(u, hi, depth(u))
        const a = left / steelWidth, b = right / steelWidth
        steel.face([p(left), p(right), q(right), q(left)], tint, [a, lo, b, lo, b, hi, a, hi])
        left = right
      }
    }
  }
  const seam = 3.47
  ribbed(old[0], seam, 0.02, old[3], 0.075, 0xa1aeb3)
  ribbed(seam, old[1], 0.02, old[3] - 0.02, 0.09, 0xafbcc0)
  box(seam, old[3] / 2, .09, .029, old[3] - .04, .033, deep)
  for (const [u, k] of [[old[0], 0.075], [old[1], 0.09]]) box(u, old[3] / 2, k / 2, 0.05, old[3], k + 0.03, edge)
  box((old[0] + old[1]) / 2, old[3], 0.045, old[1] - old[0] + 0.04, 0.03, 0.1, edge)
  box(old[0] - 0.12, old[3] - 0.03, 0.03, 0.5, 0.05, 0.08, 0xd4d0d2)

  function bay([l, r, , hi], recess, split, tint) {
    for (const u of [l, r])
      solid.face([local(u, 0, 0), local(u, hi, 0), local(u, hi, -recess), local(u, 0, -recess)], 0x55636b)
    solid.face([local(l, hi, 0), local(r, hi, 0), local(r, hi, -recess), local(l, hi, -recess)], 0x4b575d)
    ribbed(l, r, 0.03, hi, -recess, tint)
    const w = -recess + 0.02
    for (const u of [l + 0.05, r - 0.05]) box(u, hi / 2, w, 0.1, hi, 0.05, deep)
    box((l + r) / 2, hi - 0.03, w, r - l, 0.07, 0.05, deep)
    box(split, hi / 2, w, .057, hi - .05, .032, 0x3c484d)
    box(split + .012, hi / 2, w + .017, .04, hi - .05, .024, 0x7d9194)
    box((l + r) / 2, .087, w, r - l, .076, .04, edge)
    for (const u of [l + .09, r - .09]) for (const y of [.55, hi * .57, hi - .42]) {
      const hand = u < split ? 1 : -1
      box(u + hand * .047, y, w + .024, .135, .13, .019, 0x55636b)
      rod(local(u, y - .114, w + .042), local(u, y + .114, w + .042), .029, 0x46525a)
      rod(local(u, y - .012, w + .042), local(u, y + .012, w + .042), .034, 0x859192)
    }
  }
  function bayGlass(l, r, lo, hi, tile, glow, w) {
    glazed(north, [l, r, lo, hi], tile, glow, w)
    for (const u of [l, r]) box(u, (hi + lo) / 2, w - .008, .033, hi - lo, .059, 0x596164)
    for (const y of [lo, hi]) box((l + r) / 2, y, w - .006, r - l + .034, .032, .067, 0x717d82)
  }
  bay(first, 0.09, 9.81, metal)
  bayGlass(8.66, 9.23, 1.05, 2.54, tiles.bay, 0.52, -0.055)
  sign(north, 10.605, 1.14, 0.89, 2.06, tiles.wicket, -0.045)
  // A smaller pedestrian door is set into the right leaf of bay one.
  // Its hinge barrels follow the three dark plates on the door print.
  for (const t of [.13, .52, .86]) {
    const y = 2.17 - t * 2.06
    rod(local(11.02, y, -.027), local(11.02, y - .145, -.027), .022, edge)
  }
  box(10.237, 1.09, -.038, .047, .126, .027, edge)
  rod(local(10.237, 1.124, -.031), local(10.237, 1.124, .022), .015, edge)
  rod(local(10.237, 1.124, .022), local(10.363, 1.124, .022), .017, 0x414b50)
  sign(north, 9.62, 2.63, 0.2, 0.2, tiles.first, -0.06)
  bay(second, 0.05, 15.76, 0xb0bac0)
  bayGlass(14.17, 14.77, 0.96, 3.01, tiles.tall, 0.82, -0.015)
  bayGlass(16.61, 17.2, 0.96, 3.01, tiles.tall, 0.78, -0.015)
  sign(north, 15.31, 2.65, 0.2, 0.2, tiles.second, -0.02)
  // Plain sheets continue above the doors to the slope of the lean-to.
  const under = u => annexRoof(u) - 0.1
  steel.face([local(second[0], second[3], -0.02), local(second[1], second[3], -0.02), local(second[1], under(second[1]), -0.02), local(second[0], under(second[0]), -0.02)],
    0xb0bac0, [0, 0, 4.1, 0, 4.1, 0.6, 0, 1.4])
  box((second[0] + second[1]) / 2, second[3] + 0.02, 0, second[1] - second[0], 0.05, 0.05, edge)

  // Rendered wall around the lean-to corner, tinted pink where it is damp.
  const render = 0xe4dbe2
  solid.face([local(second[1], -0.4, 0), local(R, -0.4, 0), local(R, under(R), 0), local(second[1], under(second[1]), 0)], render)
  solid.face(quad(mural, 0, A, -0.9, under(R)), render)
  course(north, second[1], R + 0.06, -0.6, 0.27, 0.06, slab)
  course(mural, -0.06, A, -0.9, 0.27, 0.06, slab)
  sign(mural, (1.35 + 8.05) / 2, 1.95, 6.7, 3.1, tiles.mural, 0.012)
  for (let i = 0; i < 46; i++) {
    // Patches of the ochre coat below, thickest beside the mural.
    const l = i < 35 ? 8.3 + random() * 1.65 : 0.1 + random() * 1.1, y = 0.42 + random() ** 1.5 * (i < 35 ? 0.85 : 1.4), r = 0.02 + random() ** 2 * 0.09
    const tint = [0xc4a06c, 0xceb084, 0xb59570][i % 3]
    const chip = Array.from({ length: 11 }, (_, k) => {
      const reach = r * (0.55 + 0.75 * random()), t = k * PI / 5.5
      return mural.local(l + 1.25 * reach * cos(t), y + 0.8 * reach * sin(t), 0.008)
    })
    solid.face(chip, tint, null, chip.slice(2).flatMap((_, k) => [0, k + 1, k + 2]))
  }
  for (const [l, r, y] of [[0, 1.3, 1.95], [8.1, A, 2.02]]) rod(mural.local(l, y, 0.004), mural.local(r, y + 0.02, 0.004), 0.006, 0x9b929c)
  // The south wall of the lean-to is brick again, whitewashed in the sun.
  const deepness = R - L
  brick.face([side.local(0, -0.9, 0), side.local(deepness, -0.9, 0), side.local(deepness, under(L), 0), side.local(0, under(R), 0)], 0xf6f4f2,
    [0, -0.9, deepness, -0.9, deepness, under(L), 0, under(R)].map(n => n / brickTile))
  course(side, -0.06, deepness, -0.9, 0.27, 0.05, slab)

  // Yard side of the main block with the staff door and the sunny window.
  bricks(west, A, D, -0.9, cornice)
  crown(west, A, D)
  plinth(west, 13.3, D)
  plinth(west, A, 11.7)
  const window = [15.3, 16.35, 1.15, 2.7]
  glazed(west, window, tiles.staff, 0.94)
  west.box(15.825, 1.1, 0.07, 1.4, 0.09, 0.2, 0xe5e2e2)
  west.box(15.825, 2.75, 0.02, 1.2, 0.06, 0.06, 0xb9ad7c)
  const [near, far] = [-entrance.near, -entrance.far], mid = (near + far) / 2
  sign(west, mid, entrance.step + 1.06, far - near, 2.1, tiles.leaf, 0.03)
  glazed(west, [near + 0.05, far - 0.05, 2.36, 3.02], tiles.transom, 0.9, 0.03)
  west.box(mid, entrance.step - 0.35, entrance.reach / 2, far - near + 0.24, 0.7, entrance.reach, 0x9b978d)
  for (const u of [near - 0.07, far + 0.07]) west.box(u, 1.65, 0.03, 0.12, 2.8, 0.07, 0xc9b596)
  // Curved timber canopy on two brackets.
  const arch = t => [mid + 1.02 * t, 3.5 - 0.62 * t * t]
  for (let k = 0; k < 8; k++) {
    const [p, y] = arch(k / 4 - 1), [q, Y] = arch((k + 1) / 4 - 1)
    solid.face([west.local(p, y, 0), west.local(q, Y, 0), west.local(q, Y, 0.95), west.local(p, y, 0.95)], 0x8c8f8c)
    solid.face([west.local(p, y - 0.13, 0.95), west.local(q, Y - 0.13, 0.95), west.local(q, Y, 0.95), west.local(p, y, 0.95)], 0xd6c190)
    solid.face([west.local(p, y - 0.02, 0), west.local(q, Y - 0.02, 0), west.local(q, Y - 0.02, 0.95), west.local(p, y - 0.02, 0.95)], 0xb59b70)
  }
  for (const u of [mid - 0.94, mid + 0.94]) rod(west.local(u, 2.35, 0.02), west.local(u, 2.96, 0.88), 0.03, 0xb79c6c)
  sign(west, 13.86, 2.8, 0.6, 0.39, tiles.red, 0.03)
  // A timber chest with a dark lid stands beside the door.
  {
    const [u, w, width, length, top] = chest
    box(u, top / 2, w, width, top, length, 0xb97f49)
    for (let k = 0; k < 6; k++) box(u + width / 2 + 0.005, 0.55, w - 0.44 + k * 0.176, 0.012, 0.9, 0.012, 0x7b532f)
    box(u + 0.02, top - 0.04, w, width + 0.12, 0.09, length + 0.1, 0x3c3d3c)
  }

  // East and rear walls are hidden by spruces in every panorama. They keep
  // the brick, cornice and gable boards that show between the branches.
  bricks(east, 0, D, -1.9, cornice)
  crown(east, 0, D)
  plinth(east, 0, D)
  bricks(south, 0, L, -1.2, cornice)
  crown(south, 0, L)
  plinth(south, 0, L)

  // Lapped boards on both gables, a hatch and the settlement's shield.
  const slope = y => (ridge.y - 0.06 - y) / 0.56
  function gable(f, flip) {
    const rows = 27, from = sill + 0.02, height = (ridge.y - 0.08 - from) / rows
    for (let k = 0; k < rows; k++) {
      const lo = from + k * height, hi = lo + height
      const edges = [ridge.u - slope(lo), ridge.u + slope(lo), ridge.u + slope(hi), ridge.u - slope(hi)]
        .map(u => max(0.02, min(L - 0.02, u))).map(u => flip ? L - u : u)
      const shade = 0.9 + 0.14 * random(), tint = new T.Color(0xdea071).multiplyScalar(shade)
      solid.face([f.local(edges[0], lo, 0.03), f.local(edges[1], lo, 0.03), f.local(edges[2], hi, 0.004), f.local(edges[3], hi, 0.004)], tint)
      solid.face([f.local(edges[0], lo - 0.016, 0.034), f.local(edges[1], lo - 0.016, 0.034), f.local(edges[1], lo + 0.004, 0.034), f.local(edges[0], lo + 0.004, 0.034)], 0x8a5f3b)
    }
    // Zinc flashing sheds water from the foot of the boards over the cornice.
    solid.face([f.local(-0.12, cornice + 0.3, 0.2), f.local(L + 0.12, cornice + 0.3, 0.2), f.local(L, sill + 0.05, 0.03), f.local(0, sill + 0.05, 0.03)], 0x8b949b)
    solid.face([f.local(-0.12, cornice + 0.26, 0.2), f.local(L + 0.12, cornice + 0.26, 0.2), f.local(L + 0.12, cornice + 0.305, 0.2), f.local(-0.12, cornice + 0.305, 0.2)], 0x6f777e)
  }
  gable(north, false)
  gable(south, true)
  // Vertical hatch boards stand proud of the horizontal weatherboarding.
  box(6.895, 5.24, .039, .79, 1.17, .033, 0x785238)
  const boards = [6.52, 6.71, 6.9, 7.08, 7.27]
  for (let j = 1; j < boards.length; j++) {
    const left = boards[j - 1], right = boards[j]
    box((left + right) / 2, 5.24, .064, right - left - .012, 1.14, .033, j % 2 ? 0xe4af7a : 0xdba776)
  }
  box(6.895, 5.84, .07, .835, .035, .112, 0x928271)
  box(6.4, 7.9, 0.16, 0.16, 0.18, 0.24, 0xcfae86)
  sign(north, 6.375, 3.145, 1.03, 0.51, tiles.plaque, 0.03)
  rod(local(6.47, 4.02, 0), local(6.47, 4.02, 0.16), 0.02, 0x2a2c2f)
  rod(local(6.47, 3.8, 0.17), local(6.47, 4.04, 0.13), 0.085, 0x24262a)
  north.lamp([6.47, 3.98, 0.04], [6.47, 3.83, 0.42], 0.55)
  rod(local(9.88, 3.69, 0), local(9.88, 3.69, 0.08), 0.05, 0xa99f9c)
  // An old street lamp and an empty bracket on the boards.
  north.lamp([8.62, 6.36, 0], [8.3, 6.62, 0.75], 0.72)
  rod(local(9.98, 5.2, 0.02), local(9.78, 5.75, 0.36), 0.022, 0x4f5458)
  rod(local(9.78, 5.75, 0.36), local(9.75, 5.5, 0.4), 0.03, 0x4f5458)

  // Wavy slate. The shared roof field makes every plane walkable.
  function cover(l, r, y, Y, back, forward, down) {
    const uv = (s, w) => [w / slateWidth, s / slateRun], run = hypot(r - l, Y - y)
    const pts = [local(l, y, forward), local(l, y, back), local(r, Y, back), local(r, Y, forward)]
    sheets.face(pts, 0xffffff, [...uv(0, forward), ...uv(0, back), ...uv(run, back), ...uv(run, forward)])
    solid.face(pts.map(p => p.clone().setY(p.y - 0.05)), 0x7d7466)
    tops.roof.sheet(pts[0], pts[1], pts[3])
    if (!down) return
    // The waves end in a scalloped line above the gutterless eave.
    const wave = slateWidth / 7
    for (let w = back; w < forward - wave * 0.6; w += wave)
      solid.face([local(l, y - 0.02, w + wave * 0.04), local(l, y - 0.02, w + wave * 0.86), local(l, y + 0.035, w + wave * 0.65), local(l, y + 0.035, w + wave * 0.25)], 0x6b6866)
  }
  cover(eastEave, ridge.u, mainRoof(eastEave), ridge.y, backEdge, frontEdge, true)
  cover(westEave, ridge.u, mainRoof(westEave), ridge.y, backEdge, annexBack, true)
  cover(meet - 0.1, ridge.u, mainRoof(meet - 0.1), ridge.y, annexBack, frontEdge, false)
  cover(annexEave, meet, annexRoof(annexEave), annexRoof(meet), annexBack, frontEdge, true)
  const zinc = 0xb7bfc4
  for (const s of [-1, 1])
    solid.face([local(ridge.u, ridge.y + 0.035, frontEdge), local(ridge.u, ridge.y + 0.035, backEdge),
      local(ridge.u + s * 0.17, mainRoof(ridge.u + 0.17) + 0.03, backEdge), local(ridge.u + s * 0.17, mainRoof(ridge.u + 0.17) + 0.03, frontEdge)], zinc)
  // Barge boards at both gables. The lean-to hides the foot of one of them.
  for (const w of [frontEdge, backEdge])
    for (const u of [eastEave, w > 0 ? meet + 0.7 : westEave]) {
      const y = mainRoof(u)
      solid.face([local(u, y - 0.21, w), local(ridge.u, ridge.y - 0.21, w), local(ridge.u, ridge.y - 0.05, w), local(u, y - 0.05, w)], 0xa89c92)
      solid.face([local(u, y - 0.05, w), local(ridge.u, ridge.y - 0.05, w), local(ridge.u, ridge.y + 0.03, w), local(u, y + 0.03, w)], 0x5d5a59)
    }
  // Eave boards, soffits and the boxed end of the main roof beside the bay.
  const grey = 0x6f8085
  for (const [u, inner, back, forward] of [[eastEave, 0, backEdge, frontEdge], [westEave, L, backEdge, annexBack]]) {
    const y = mainRoof(u)
    solid.face([local(u, y - 0.24, back), local(u, y - 0.24, forward), local(u, y - 0.02, forward), local(u, y - 0.02, back)], grey)
    solid.face([local(u, y - 0.24, back), local(u, y - 0.24, forward), local(inner, cornice + 0.28, forward), local(inner, cornice + 0.28, back)], 0x8c8172)
  }
  // Tapered metal fascia across the front of the lean-to.
  const start = 12.9, drop = u => 0.79 - 0.5 * (u - start) / (annexEave - start)
  const w0 = frontEdge + 0.02
  const steps = 7
  for (let i = 0; i < steps; i++) {
    const l = start + (annexEave - start) * i / steps, r = start + (annexEave - start) * (i + 1) / steps
    solid.face([local(l, annexRoof(l) - drop(l), w0), local(r, annexRoof(r) - drop(r), w0), local(r, annexRoof(r) + 0.02, w0), local(l, annexRoof(l) + 0.02, w0)],
      [0x72838a, 0x6b7c82, 0x768890][i % 3])
    solid.face([local(l, annexRoof(l) - drop(l), w0), local(r, annexRoof(r) - drop(r), w0), local(r, annexRoof(r) - drop(r), -0.02), local(l, annexRoof(l) - drop(l), -0.02)], 0x4f5a5e)
  }
  solid.face([local(start, annexRoof(start) - drop(start), w0), local(start, annexRoof(start) + 0.02, w0), local(start, annexRoof(start) + 0.02, 0), local(start, annexRoof(start) - drop(start), 0)], 0x65757b)
  solid.face([local(start - 0.1, annexRoof(start) + 0.03, w0 + 0.02), local(annexEave, annexRoof(annexEave) + 0.03, w0 + 0.02),
    local(annexEave, annexRoof(annexEave) + 0.03, w0 - 0.24), local(start - 0.1, annexRoof(start) + 0.03, w0 - 0.24)], 0x5a686d)
  // Low eave on the painted wall: a thin edge, rafter ends and an ochre strip.
  const eave = annexRoof(annexEave)
  solid.face([local(annexEave, eave - 0.12, annexBack), local(annexEave, eave - 0.12, frontEdge), local(annexEave, eave - 0.02, frontEdge), local(annexEave, eave - 0.02, annexBack)], 0x4a4d4e)
  solid.face([local(annexEave, eave - 0.12, annexBack), local(annexEave, eave - 0.12, frontEdge), local(R, under(R), frontEdge), local(R, under(R), annexBack)], 0x857a6a)
  for (let w = -0.5; w > -A; w -= 1.06) box(R + 0.16, eave - 0.13, w, 0.32, 0.07, 0.09, 0x4e4438)
  mural.box(A / 2, under(R) - 0.06, 0.03, A, 0.12, 0.05, 0xd79f5d)
  // Metal strip and a short gable between the two roofs above the yard.
  solid.face([side.local(-0.35, annexRoof(annexEave) - 0.26, 0.36), side.local(R - westEave, annexRoof(westEave) - 0.36, 0.36), side.local(R - westEave, annexRoof(westEave) + 0.02, 0.36), side.local(-0.35, annexRoof(annexEave) + 0.02, 0.36)], 0x8fa2ab)
  solid.face([side.local(-0.35, annexRoof(annexEave) - 0.26, 0.36), side.local(R - westEave, annexRoof(westEave) - 0.36, 0.36), side.local(R - westEave, annexRoof(westEave) - 0.3, 0), side.local(0, under(R), 0)], 0x857a6a)
  solid.face([local(meet, mainRoof(meet), annexBack), local(westEave, mainRoof(westEave), annexBack), local(westEave, annexRoof(westEave), annexBack), local(meet, annexRoof(meet), annexBack)], 0x8fa2ab)
  rod(side.local(0.35, 2.7, 0.06), side.local(0.35, 4.35, 0.06), 0.022, 0xd2d1cc)
  rod(side.local(0.1, 2.72, 0.06), side.local(0.62, 2.72, 0.06), 0.014, 0xd2d1cc)

  hoseTower({ frame, wallFrame, local, box, rod, solid, tops, art, random, quad })

  // Forecourt and yard. The older asphalt is browner and starts at a seam
  // running out from the corner of the lean-to.
  const pave = (ring, colour, height, lift = pavingLift) => paving(asphalt, ring.map(([u, w]) => {
    const [X, Z] = at(u, w)
    return [X, Z, u / 4, w / 4]
  }), lift, new T.Color(colour), height)
  const level = base + yardLevel
  for (const ring of forecourt) pave(ring, 0x97928e, H)
  for (const [i, ring] of oldAsphalt.entries()) pave(ring, i < 3 ? 0x8b8580 : 0x92877d, H, i < 3 ? pavingLift : pavingLift - 0.004)
  for (const ring of yard) pave(ring, 0x8c857d, () => level, 0)
  // Close the shallow edge where the yard meets the falling drive.
  for (const [[u, w], [U, W]] of [[yard[0][0], yard[0][1]], [yard[0][1], yard[0][2]], [yard[1][1], yard[1][2]]])
    solid.face([local(u, -0.2, w), local(U, -0.2, W), local(U, yardLevel, W), local(u, yardLevel, w)], 0x6f6a66)
  // Worn white lines in front of the two working bays.
  for (const [[u, w], [U, W]] of [
    [[9.07, 1.2], [10.95, 14.9]], [[11.5, 1.7], [12.9, 15]], [[10.95, 14.9], [12.9, 15]],
    [[14.7, 1.3], [15.6, 15.2]], [[17.55, 2], [17.95, 15.4]], [[15.6, 15.2], [17.95, 15.4]],
  ]) {
    const n = max(1, round(hypot(U - u, W - w) / 1.9)), run = hypot(U - u, W - w), k = 0.05
    const [du, dw] = [-(W - w) / run * k, (U - u) / run * k]
    for (let i = 0; i < n; i++) {
      const p = i / n, q = (i + 0.97) / n
      const ring = [[p, 1], [q, 1], [q, -1], [p, -1]].map(([t, s]) => {
        const [X, Z] = at(u + t * (U - u) + s * du, w + t * (W - w) + s * dw)
        return [X, Z, (s + 1) / 2, 0.6 + 0.36 * t]
      })
      const worn = 0.72 + 0.22 * random()
      paving(paint, ring, pavingLift + 0.012, new T.Color(0xd9dbf4).multiplyScalar(worn), H)
    }
  }

  const stone = new Batch(), caps = new Batch(), soil = new Batch()
  const about = ([u, w], [U, W]) => {
    const [X, Z] = at(u, w)
    return { ...frame(X, base, Z, a + atan2(W - w, U - u)), length: hypot(U - u, W - w) }
  }
  // One block with a textured face, top and ends. +w points out of the wall.
  function chunk({ local }, l, r, lo, hi, back, out, tint) {
    const s = random(), v = n => n / 2.4
    const uv = (p, q, m, n) => [p + s, m, q + s, m, q + s, n, p + s, n]
    stone.face([local(l, lo, out), local(r, lo, out), local(r, hi, out), local(l, hi, out)], tint, uv(v(l), v(r), v(lo), v(hi)))
    stone.face([local(l, lo, back), local(r, lo, back), local(r, hi, back), local(l, hi, back)], tint, uv(v(l), v(r), v(lo), v(hi)))
    // Snow settles on the tops, so they need a material of their own.
    caps.face([local(l, hi, out), local(r, hi, out), local(r, hi, back), local(l, hi, back)], tint, uv(v(l), v(r), 0, v(out - back)))
    for (const u of [l, r])
      stone.face([local(u, lo, out), local(u, hi, out), local(u, hi, back), local(u, lo, back)], tint, uv(v(lo), v(hi), 0, v(out - back)))
  }
  const greys = [0xc4c0b7, 0xb7b1a6, 0xaea89d, 0xbdb6aa, 0xa39b90]
  function layered(line, top, courses, shift = 0) {
    const f = about(...line)
    for (let k = 0; k < courses; k++) {
      let from = 0, next = 2.4 - ((k + shift) % 2) * 1.2
      while (from < f.length - 0.05) {
        const to = min(f.length, from + next), sag = k ? 0 : random() * 0.05, out = random() * 0.05
        const white = k === 1 && line === upper && random() < 0.8
        chunk(f, from + 0.012, to - 0.012, top - (k + 1) * 0.6 + 0.012, top - k * 0.6 - sag, -0.5, out - 0.02, white ? 0xe4ebf0 : greys[floor(random() * 5)])
        from = to
        next = 2.4
      }
    }
    return f
  }
  const lower = [westWall[0], westWall[1]], upper = [westWall[1], westWall[2]]
  layered(lower, wallTop, 3)
  layered(upper, wallTop, 4, 1)
  layered(southWall, wallTop - 0.03, 4)
  // Low kerb blocks beside the gate. Their yard side is whitewashed.
  const low = about(...lower)
  for (let i = 0, from = 0.35; i < 4; i++) {
    const to = min(low.length - 0.05, from + 1.05 + 0.1 * (i % 2))
    chunk(low, from, to - 0.02, wallTop, lowCourse - 0.02 * random(), -0.42, -0.06, [0x8f8983, 0x9a857b, 0x8b8580, 0xa08c82][i])
    solid.face([low.local(from, yardLevel - 0.02, -0.425), low.local(to - 0.02, yardLevel - 0.02, -0.425), low.local(to - 0.02, lowCourse, -0.425), low.local(from, lowCourse, -0.425)], 0xd9d8d2)
    from = to
  }
  const high = about(...upper)
  for (const [l, r] of [[0.02, 2.62], [2.66, high.length - 0.3]]) chunk(high, l, r, wallTop + 0.01, parapet - 0.04 * random(), -0.44, 0.02, 0x9b9185)

  // Rough steps between two short blocks, then a concrete slab by the lane.
  for (let k = 1; k <= stair.risers; k++) {
    const u = stair.top + (k - 0.5) * stair.run, y = treadLevel(u), width = stair.near - stair.far
    const mid = (stair.near + stair.far) / 2 + 0.05 * (random() - 0.5)
    chunk(north, u - stair.run / 2 - 0.02, u + stair.run / 2 + 0.035, y - 0.5, y, mid - width / 2, mid + width / 2 - 0.1 * random(), greys[k % 4])
  }
  chunk(north, stair.top - 0.42, stair.top + 0.75, -0.7, 0.02, stair.near + 0.02, stair.near + 0.42, 0xb1aaa0)
  chunk(north, stair.top - 0.05, stair.top + 0.62, -0.75, -0.06, stair.far - 0.42, stair.far - 0.02, 0xbab4a9)
  chunk(north, stair.top - 0.55, stair.top, -0.4, yardLevel + 0.012, stair.far - 0.1, stair.near + 0.1, 0xa9a297)
  pave(landing, 0x9d9389, H)

  // Garden soil behind the white kerb.
  const mat = (ring, y, scale = 2.6) => soil.face(ring.map(([u, w]) => local(u, y, w)), 0xffffff,
    ring.flatMap(([u, w]) => [u / scale, w / scale]), ring.slice(2).flatMap((_, i) => [0, i + 1, i + 2]))
  for (const ring of garden) {
    mat(ring, gardenLevel)
    // It stands higher than the wall, and ends in a low bank behind the pickets.
    const [, , [u, w], [U, W]] = ring, foot = wallTop - 0.1
    soil.face([local(u, foot, w), local(U, foot, W), local(U, gardenLevel, W), local(u, gardenLevel, w)], 0xffffff, [u / 2.6, 0, U / 2.6, 0, U / 2.6, 0.15, u / 2.6, 0.15])
  }
  const chalk = [0xe4e3dc, 0xd8d7cf, 0xe9e8e1]
  function kerbs(points, y, height = 0.2) {
    for (let i = 1; i < points.length; i++) {
      const f = about(points[i - 1], points[i]), n = max(1, round(f.length / 0.95))
      for (let k = 0; k < n; k++)
        f.box((k + 0.5) * f.length / n, y + height / 2 - 0.02 * random(), 0, f.length / n - 0.02, height, 0.13, chalk[k % 3], 0.02 * (random() - 0.5))
    }
  }
  kerbs([[14.55, -13.6], [14.6, -18.2], [15.4, -19.35], [20.8, -19.8], [24.6, -18.6], [26.5, -17.75]], yardLevel)
  kerbs([[20.1, -10.35], [20.1, -11.45], [15.3, -11.55], [15.2, -10.35]], yardLevel)
  const beds = [[[13.2, -13.6], [14.5, -13.6], [14.55, -18.2], [15.4, -19.35], [13.2, -19.3]], [[15.25, -10.2], [20.1, -10.2], [20.1, -11.42], [15.3, -11.52]]]
  for (const ring of beds) mat(ring, yardLevel + 0.13)
  const tuft = (u, w, y, h) => {
    const p = local(u, y, w)
    plants.grass.push(p.x, p.y - 0.03, p.z, h)
  }
  function tulip(u, w, y, i) {
    const p = local(u, y, w), h = 0.27 + 0.09 * random(), k = 0.032
    petals.face([[p.x - 0.006, p.y, p.z], [p.x + 0.006, p.y, p.z], [p.x, p.y + h, p.z]], 0x5d7a35, null, [0, 1, 2])
    for (const [m, n] of [[1, 0], [0, 1]])
      petals.face([[p.x - k * m, p.y + h, p.z - k * n], [p.x + k * m, p.y + h, p.z + k * n], [p.x + k * m, p.y + h + 0.075, p.z + k * n], [p.x - k * m, p.y + h + 0.075, p.z - k * n]],
        i % 4 ? 0xc5201d : 0xe0b52a)
  }
  for (let i = 0; i < 330; i++) {
    const [u, w] = i % 3 ? [13.3 + random() * 1.1, -13.7 - random() * 5.2] : [15.4 + random() * 4.6, -10.3 - random() * 1.05]
    tuft(u, w, yardLevel + 0.13, 0.18 + random() * 0.23)
    if (i % 9 === 0) tulip(u, w, yardLevel + 0.13, i / 9)
    if (i % 7 === 0) {
      const p = local(u, yardLevel + 0.16, w)
      dandelion(petals, p.x, p.y, p.z, i)
    }
  }
  for (let i = 0; i < 1500; i++) {
    const u = -0.1 + random() * 27.2, w = -18.5 - random() * 4
    const [X, Z] = at(u, w)
    if (!garden.some(ring => within(ring, u, w)) || (u > 13 && u < 14.6 && w > -19.3) || !onFireStation(X, Z)) continue
    tuft(u, w, gardenLevel, 0.15 + random() ** 2 * 0.26)
  }
  // Grass has crept over the edges of the yard and the foot of the walls.
  for (let i = 0; i < 84; i++) {
    const [u, w, y] = i % 3 ? [14.8 + random() * 11, -17.6 - random() * 1.4 - 0.05 * i % 0.4, yardLevel] : [R + 0.08 + random() ** 2 * 0.75, -0.1 - random() * 9, 0]
    if (i % 3 && !yard.some(ring => within(ring, u, w))) continue
    const [X, Z] = at(u, w), p = i % 3 ? base + y : H(X, Z) + pavingLift
    plants.grass.push(X, p - 0.03, Z, 0.07 + random() * 0.11)
  }

  siteFixtures({ frame, local, box, rod, cable, solid, H, at, random, scene, surface, Batch, chunk, north, about, R })
  greenery({ plants, petals, H, at, random })

  const atlas = stationArt(surface), concrete = stationConcrete(surface)
  for (const [batch, map, name] of [
    [brick, stationBricks(surface), 'brick'], [steel, profiled(surface), 'doors'], [stone, concrete, 'retaining wall'], [art, atlas, 'details'],
  ]) {
    const mesh = batch.finish(scene, map, {}, true)
    mesh.name = 'fire station ' + name
    // The lamps over the doors light the walls as well as the forecourt.
    mesh.material.userData.streetObjects = true
  }
  for (const [batch, map, name] of [[sheets, slate(surface), 'roof'], [caps, concrete, 'copings']]) {
    const mesh = batch.finish(scene, map, {}, true)
    mesh.name = 'fire station ' + name
    roofSnow(mesh.material, season)
  }
  const lawn = soil.finish(scene, turfTile(surface))
  lawn.material.onBeforeCompile = shader => {
    shader.uniforms.season = season
    shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.42,1.06,.86),season.y*.7);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.77,.79),season.z*.94);`)
  }
  lawn.name = 'fire station garden'
  const glass = panes.finish(scene, atlas)
  glass.name = 'fire station windows'
  glass.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
  glass.material.userData.homeWindows = 'photo'
}

function within(ring, u, w) {
  let side = 0
  for (let i = 0; i < ring.length; i++) {
    const [p, q] = ring[i], [P, Q] = ring[(i + 1) % ring.length]
    const turn = Math.sign((P - p) * (w - q) - (Q - q) * (u - p))
    if (turn && side && turn !== side) return false
    side ||= turn
  }
  return true
}

// Lapped, weathered boards around the drying tower for the hoses.
function hoseTower({ wallFrame, local, rod, solid, tops, art, random, quad }) {
  const [l, r, back, forward] = [4, 6.12, -11.12, -9.4], top = 10.56, foot = 6.6
  const sides = [[l, forward, 0, r - l], [r, forward, -PI / 2, forward - back], [r, back, PI, r - l], [l, back, PI / 2, forward - back]]
    .map(([u, w, turn, length]) => ({ ...wallFrame(u, w, turn), length }))
  const paints = [0xa9adae, 0x9a9c9b, 0xb5b8b8, 0x8c8d89, 0xa3a6a5, 0x918f88]
  for (const f of sides) {
    const rows = 27, h = (top - foot) / rows
    for (let k = 0; k < rows; k++) {
      const lo = foot + k * h, out = 0.022 + 0.012 * random(), tilt = 0.012 * (random() - 0.5)
      solid.face([f.local(0, lo + tilt, out), f.local(f.length, lo - tilt, out), f.local(f.length, lo + h - tilt, 0), f.local(0, lo + h + tilt, 0)], paints[floor(random() * 6)])
      solid.face([f.local(0, lo - 0.014 + tilt, out + 0.002), f.local(f.length, lo - 0.014 - tilt, out + 0.002), f.local(f.length, lo + 0.004 - tilt, out + 0.002), f.local(0, lo + 0.004 + tilt, out + 0.002)], 0x545450)
    }
    for (const u of [0.03, f.length - 0.03]) rod(f.local(u, foot, 0.03), f.local(u, top, 0.03), 0.038, 0x93958f)
  }
  const [north, west] = sides
  const plate = (f, u, y, width, height, tile) => art.face(quad(f, u - width / 2, u + width / 2, y - height / 2, y + height / 2, 0.06), 0xe8e8e8, part(tile))
  plate(west, 0.86, 9.98, 1.35, 0.95, tiles.tower)
  west.box(0.92, 9.06, 0.02, 0.3, 0.32, 0.05, 0x23272a)
  west.box(0.92, 9.24, 0.04, 0.4, 0.05, 0.05, 0x8e908b)
  // A low hipped roof with a deep fascia.
  const o = 0.26, y = top - 0.04, apex = [(l + r) / 2, top + 0.52, (back + forward) / 2]
  const ring = [[l - o, forward + o], [r + o, forward + o], [r + o, back - o], [l - o, back - o]]
  ring.forEach(([u, w], i) => {
    const [U, W] = ring[(i + 1) % 4]
    tops.face([local(u, y + 0.1, w), local(U, y + 0.1, W), local(...apex)], 0x5a5654, null, [0, 1, 2])
    solid.face([local(u, y - 0.08, w), local(U, y - 0.08, W), local(U, y + 0.1, W), local(u, y + 0.1, w)], 0x55504c)
  })
  solid.face(ring.map(([u, w]) => local(u, y - 0.08, w)), 0x6a645b)
  // Red satellite dish on the corner, turned south.
  const centre = local(6.1, 9.7, -11.72), across = local(7.1, 9.7, -11.52).sub(centre), axis = local(5.92, 10.05, -12.7).sub(centre).normalize()
  across.addScaledVector(axis, -across.dot(axis)).normalize()
  const up = new T.Vector3().crossVectors(axis, across).normalize()
  const rim = Array.from({ length: 16 }, (_, i) => centre.clone().addScaledVector(axis, 0.1)
    .addScaledVector(across, 0.33 * cos(i * PI / 8)).addScaledVector(up, 0.33 * sin(i * PI / 8)))
  rim.forEach((p, i) => solid.face([centre, p, rim[(i + 1) % 16]], i % 2 ? 0xa3262c : 0x98222a, null, [0, 1, 2]))
  rod(centre, local(5.95, 9.55, -11.05), 0.022, 0x6a6d6c)
  rod(rim[4], centre.clone().addScaledVector(axis, 0.42), 0.012, 0x6a6d6c)
  rod(rim[12], centre.clone().addScaledVector(axis, 0.42), 0.012, 0x6a6d6c)
}

function siteFixtures({ frame, local, box, rod, cable, solid, H, at, random, scene, surface, Batch, chunk, north, about }) {
  const ground = (u, w) => H(...at(u, w)) - base
  // Black posts with chain-link. Whitewash covers the feet at the corner.
  const net = new Batch()
  const wire = surface(128, 128, (g, w, h) => {
    g.strokeStyle = '#fff'
    g.lineWidth = 5
    g.beginPath()
    for (let i = -2; i <= 4; i++) {
      g.moveTo(i * 64, 0)
      g.lineTo(i * 64 + 128, h)
      g.moveTo(i * 64, 0)
      g.lineTo(i * 64 - 128, h)
    }
    g.stroke()
  })
  const weave = 0.13
  function mesh(p, q) {
    const run = hypot(p[0] - q[0], p[1] - q[1]) / weave
    const at = ([u, w], y) => local(u, y, w)
    net.face([at(p, p[2]), at(q, q[2]), at(q, q[3]), at(p, p[3])], 0x6f7475,
      [0, p[2] / weave, run, q[2] / weave, run, q[3] / weave, 0, p[3] / weave])
  }
  for (const [i, [u, w, foot, top]] of fencePosts.entries()) {
    const low = min(foot, ground(u, w)) - 0.2, chalked = i > 4
    rod(local(u, low, w), local(u + 0.015 * (random() - 0.5), top, w), 0.062, i < 3 ? 0x3d4447 : 0x1f2124)
    if (chalked) rod(local(u, foot, w), local(u, foot + 0.42, w), 0.067, 0xdadad4)
    if (!i || i === 4) continue
    const [U, W, , T] = fencePosts[i - 1]
    const from = [U, W, max(ground(U, W), fencePosts[i - 1][2]) + 0.05, T - 0.12], to = [u, w, max(ground(u, w), foot) + 0.05, top - 0.12]
    mesh(from, to)
    for (const k of [2, 3]) rod(local(from[0], from[k], from[1]), local(to[0], to[k], to[1]), 0.006, 0x555a5b)
    // A pipe runs along the wall at knee height.
    if (i > 5) rod(local(U, parapet + 0.24, W), local(u, parapet + 0.3, w), 0.034, 0x7d7566)
  }
  // The gate stands open, so visitors can use the steps from Sadovaya.
  {
    const [u, w] = gate.hinge, [U, W] = openGate, lo = yardLevel + 0.05, hi = gate.height
    const corners = [[u, lo, w], [U, lo, W], [U, hi, W], [u, hi, w]].map(p => local(...p))
    corners.forEach((p, i) => rod(p, corners[(i + 1) % 4], 0.024, 0x1f2124))
    mesh([u, w, lo, hi], [U, W, lo, hi])
    rod(local(U, 1.02, W), local(U + 0.14, 1.02, W), 0.018, 0x1f2124)
    const [m, n] = gate.latch
    rod(local(u, 1.97, w), local(m, 2, n), 0.022, 0x1f2124)
  }
  net.finish(scene, wire, { transparent: true, depthWrite: false, forceSinglePass: true, userData: { net: true } }).name = 'fire station fence'

  // Grey pickets and a rail along the top of the wall over the street.
  const wall = about(...southWall)
  for (let l = 0.5; l < wall.length - 0.4; l += 0.2) {
    if (sin(l * 1.7) > 0.93) continue
    const h = 0.46 + 0.1 * random(), y = wallTop - 0.05
    wall.box(l, y + h / 2, -0.24, 0.085, h, 0.03, [0xb5b4ac, 0xa7a69e, 0xc2c1b9][floor(random() * 3)], 0.07 * (random() - 0.5))
  }
  for (let l = 0.4; l < wall.length; l += 2.45) {
    rod(wall.local(l, wallTop - 0.1, -0.3), wall.local(l, wallTop + 0.86, -0.3), 0.04, 0xb9b8b0)
    if (l + 2.45 < wall.length) rod(wall.local(l, wallTop + 0.8, -0.3), wall.local(l + 2.45, wallTop + 0.8, -0.3), 0.024, 0x9d9c94)
  }

  // Workbench and an open timber frame by the kerb.
  {
    const { u, w, length, depth, top } = table, wood = 0x57534b
    box(u, top - 0.03, w, depth, 0.06, length, wood)
    for (const s of [-1, 0, 1]) for (const k of [-1, 1]) box(u + k * depth * 0.4, (gardenLevel + top) / 2, w + s * length * 0.45, 0.1, top - gardenLevel, 0.1, wood)
    for (const k of [-1, 1]) box(u + k * depth * 0.4, gardenLevel + 0.36, w, 0.05, 0.09, length * 0.92, 0x4c4840)
    const beam = ([m, n]) => local(m, 2.38, n)
    for (const [m, n] of arbour) rod(local(m, 0.1, n), local(m, 2.42, n), 0.05, 0x6d6353)
    for (const p of arbour.slice(1)) rod(beam(arbour[0]), beam(p), 0.05, 0x5b5346)
  }
  for (const [i, [u, w]] of flagpoles.entries()) {
    rod(local(u, 0, w), local(u - 0.05 * i, 6.9 - 0.35 * i, w), 0.042, 0x9ba0a1)
  }
  for (const [u, w, width, depth, top] of planters) {
    box(u, top - 0.13, w, width, 0.26, depth, 0xdcdbd2)
    box(u, top + 0.002, w, width - 0.12, 0.01, depth - 0.12, 0x4b4030)
  }
  {
    const [u, w, width, depth, top] = cabinet
    box(u, (gardenLevel + top) / 2, w, width, top - gardenLevel, depth, 0xd3d4cf)
    box(u, top - 0.01, w, width + 0.08, 0.05, depth + 0.08, 0xb7b8b2)
  }

  // Wooden pole with a whitewashed foot outside the corner.
  {
    const [u, w] = streetPole, y = ground(u, w)
    rod(local(u, y - 0.3, w), local(u + 0.1, y + 8.6, w), 0.115, 0x7a6b5a)
    rod(local(u, y, w), local(u, y + 1.35, w), 0.135, 0xe2e1da)
    const head = v => local(u + 0.1, y + 8.35, w + v)
    rod(head(-0.75), head(0.75), 0.045, 0x5f574c)
    for (const v of [-0.65, 0, 0.65]) {
      rod(head(v), head(v).add(new T.Vector3(0, 0.17, 0)), 0.035, 0xcfd2cd)
      if (v) cable(head(v).add(new T.Vector3(0, 0.17, 0)), local(6.1, 10.2 - 0.12 * v, -10.9 + 0.4 * v), 0x33322f)
    }
    rod(local(u + 0.1, y + 7.1, w), local(u + 0.3, y + 7.15, w), 0.05, 0xc77a35)
  }
  // Slim steel street lights between the wall and the side street.
  for (const [u, w] of streetLamps) {
    const [X, Z] = at(u, w), pole = frame(X, H(X, Z), Z, front.a)
    rod(pole.local(0, -0.2, 0), pole.local(0, 8.6, 0), 0.062, 0xa3a9ab)
    pole.lamp([0, 8.5, 0], [0, 8.95, -1.5], 0.9)
  }
  // Pipe rail beyond the lawn, filled with bent rods like spider webs.
  const pipe = 0xa4adae
  const rail = Array.from({ length: railing.posts }, (_, i) => {
    const w = railing.from + i * railing.step, [X, Z] = at(railing.u, w)
    return new T.Vector3(X, H(X, Z), Z)
  })
  rail.forEach((p, i) => {
    const up = (q, h) => new T.Vector3(q.x, q.y + h, q.z)
    rod(up(p, -0.25), up(p, railing.height), 0.045, pipe)
    if (!i) return
    const q = rail[i - 1], on = (t, h) => p.clone().lerp(q, t).add(new T.Vector3(0, h, 0))
    rod(up(q, railing.height), up(p, railing.height), 0.04, pipe)
    const hub = on(0.5, 0.5), tips = [[0.03, 0.12], [0.3, 0.06], [0.72, 0.06], [0.97, 0.12], [0.97, 0.88], [0.68, 0.92], [0.32, 0.92], [0.03, 0.88]]
    for (const [t, h] of tips) rod(hub, on(t, h), 0.008, 0x8b9393)
    for (const k of [0.38, 0.72])
      tips.forEach(([t, h], j) => {
        const [T1, h1] = tips[(j + 1) % 8], inner = (m, n) => on(0.5 + k * (m - 0.5), 0.5 + k * (n - 0.5))
        rod(inner(t, h), inner(T1, h1), 0.007, 0x8b9393)
      })
  })
  // Cracked concrete strip along the east wall and a post at the corner.
  for (let i = 0; i < 11; i++) {
    const w = -0.9 - i * 1.55, y = ground(-0.55, w)
    const low = Math.min(...[-1.05, -0.08].flatMap(u => [ground(u, w), ground(u, w - 1.5)]))
    if (y > -0.5) chunk(north, -1.02 - 0.05 * random(), -0.08, low - 0.1, y + 0.045 + 0.03 * random(), w - 1.5, w, [0xa9a59b, 0x9d998f, 0xb2aea4][i % 3])
  }
  box(-0.28, 0.72, 0.38, 0.12, 1.6, 0.12, 0x9fb0bb)
  box(-0.28, 0.04, 0.38, 0.26, 0.2, 0.24, 0xa39f96)
  // Loose stone on the lawn.
  {
    const [X, Z] = at(-7.4, 1.6)
    frame(X, H(X, Z), Z, front.a).box(0, 0.05, 0, 0.42, 0.2, 0.28, 0xb2aca3, 0.5)
  }
}

function greenery({ plants, petals, H, at, random }) {
  for (const [u, w, h, k] of trees) plants.trees.push([...at(u, w), h, k])
  const lifted = (u, w, h, k) => {
    const [X, Z] = at(u, w)
    plants.trees.push([X, Z, h, k, base + gardenLevel - H(X, Z)])
  }
  for (const tree of gardenTrees) lifted(...tree)
  // Bushes crowd the fence above the street and hang over the wall.
  for (let i = 0; i < 19; i++) lifted(0.6 + i * 1.28 + random() * 0.6, -21.7 - random() * 0.5, 1.3 + random() * 1.5, i % 3 ? 3 : 2)
  // Long grass and dandelions on the banks around the drive and the steps.
  for (let i = 0; i < 3300; i++) {
    const u = 25.4 + random() * 6.6, w = i % 5 < 3 ? -13 - random() * 10.5 : 20 - random() * 30.5
    const [X, Z] = at(u, w)
    if (onFireStation(X, Z, 0.12) || u < 27 && w < -12) continue
    plants.grass.push(X, H(X, Z) - 0.05, Z, 0.12 + random() ** 2 * 0.29)
    if (i % 5 < 2 && sin(u * 1.1) + cos(w * 0.8) > -0.5) dandelion(petals, X, H(X, Z), Z, i)
  }
}

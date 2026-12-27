import { windowAspect } from './windowShadows.js'
import * as T from 'three'
import { eaves, endPlan, joint, levels, openings, paintStrips, plinthTop, reveal, scale, stairWidth, storeys, wallPlan } from './tiledPlan.js'
import {
  addressCells, brownPaint, brownSize, marksPaint, marksSheet, mosaicPaint, mosaicSize, paneCells, paneSheet, panesPaint, plinthPaint, plinthSize,
  rustCell, sealantCells, stains,
} from './tiledPaint.js'

// 4 Novostroyek, the white tiled block with a brown band up every staircase.
// The openings are real holes in one surface. Behind each is either a painted
// window, set back in the wall, or a room that can be walked into. The walls of
// 7 and 8 Gagarina are tiled the same way and use the same artwork.
const { abs, min, max, floor, sin } = Math
const half = joint / 2
// The small lights of the old plaster houses take just the right sash.
// The timber uprights cover the cut edge at the central meeting rail.
const single = paneCells.pair.map(([x, y, w, h]) => [x + w / 2, y, w / 2, h])
const steel = 0x575a59, metal = 0xd9dad5, pale = 0xe9e8e1

export function tiledBlock({ scene, surface, Batch }) {
  const mosaic = new Batch(), brown = new Batch(), plinth = new Batch(), panes = new Batch(), marks = new Batch()
  const rooms = [], aspects = []

  // Cut the holes out of a panel, whatever their order from top to bottom.
  function around(l, r, lo, hi, holes, put) {
    const inside = holes.filter(h => h.left < r && h.right > l && h.sill < hi && h.head > lo)
    if (!inside.length) return put(l, r, lo, hi)
    const ends = [...new Set([lo, hi, ...inside.flatMap(h => [max(lo, h.sill), min(hi, h.head)])])].sort((a, b) => a - b)
    for (let i = 1; i < ends.length; i++) {
      const [a, b] = [ends[i - 1], ends[i]], y = (a + b) / 2
      let start = l
      for (const h of inside.filter(h => h.sill < y && h.head > y).sort((p, q) => p.left - q.left)) {
        if (h.left > start) put(start, h.left, a, b)
        start = h.right
      }
      if (r > start) put(start, r, a, b)
    }
  }

  // What every tiled wall is drawn with, set out along that wall.
  function tools({ x: east, z: south, local, box, shadow, solid }) {
    const quad = (l, r, lo, hi, d = 0) => [local(l, lo, d), local(r, lo, d), local(r, hi, d), local(l, hi, d)]
    const lay = (batch, [w, h], colour, l, r, lo, hi, d) =>
      batch.face(quad(l, r, lo, hi, d), colour, [l / w, lo / h, r / w, lo / h, r / w, hi / h, l / w, hi / h])
    const pick = (a, b, n) => floor(abs(sin(a * 12.9 + b * 78.2 + east * 3.1 + south * 1.7) * 43758.5) % 1 * n)
    // Paint, dirt and sealant lie a few millimetres in front of the tiles.
    const crop = ([x, y, w, h], [across, down]) => [x, y + h, x + w, y + h, x + w, y, x, y].map((v, i) => (i % 2 ? 1 - v / down : v / across))
    const mark = (cell, l, r, lo, hi, d) => marks.face(quad(l, r, lo, hi, d), 0xffffff, crop(cell, marksSheet))
    // The same, turned so that the left of the picture is at the top.
    const upright = (cell, l, r, lo, hi, d) => {
      const uv = crop(cell, marksSheet)
      marks.face(quad(l, r, lo, hi, d), 0xffffff, [...uv.slice(2), ...uv.slice(0, 2)])
    }
    function cheeks({ left, right, sill, head }, depth, colour) {
      solid.face([local(left, sill, 0), local(left, sill, -depth), local(left, head, -depth), local(left, head, 0)], colour)
      solid.face([local(right, sill, 0), local(right, sill, -depth), local(right, head, -depth), local(right, head, 0)], colour)
      solid.face([local(left, head, 0), local(left, head, -depth), local(right, head, -depth), local(right, head, 0)], colour)
      solid.face([local(left, sill, 0), local(left, sill, -depth), local(right, sill, -depth), local(right, sill, 0)], colour)
    }
    // Room lighting is laid out over the whole opening, so it cannot reach
    // the wall. Frames stay dark because they are painted lighter.
    function glass(cells, i, l, r, lo, hi, d, stairs = false, mirror = false) {
      const [x, y, w, h] = cells[i]
      const cell = mirror ? [x + w, y, -w, h] : cells[i]
      panes.face(quad(l, r, lo, hi, d), 0xffffff, crop(cell, [paneSheet, paneSheet]))
      const p = local((l + r) / 2, (lo + hi) / 2, d), noise = sin(p.x * 12.89 + p.y * 3.3 + p.z * 7.41) * 44752
      const aspect = stairs || cells === paneCells.loggia ? 0 : windowAspect(r - l, hi - lo)
      aspects.push(aspect, aspect, aspect, aspect)
      const light = stairs ? 0.999 : noise - floor(noise)
      for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) rooms.push(s * 0.42, t * 0.42, light)
    }
    // Rain has run off both ends of the sill.
    function drips({ u, n, left, right, sill }) {
      shadow(u, sill - 0.03, right - left + 0.13, 0.27)
      mark(stains[pick(u, n, stains.length)], left - 0.09, right + 0.09, sill - 0.75, sill - 0.03, 0.005)
    }
    const previous = []
    function varied(cells, u, n) {
      // Avoid repeating the same plants or curtains in neighbouring flats.
      const candidate = pick(u, n + .94, cells.length)
      const last = previous[n]
      const i = last?.cells === cells && last.i === candidate
        ? (candidate + 1 + pick(u, n, cells.length - 1)) % cells.length : candidate
      previous[n] = { cells, i }
      return i
    }
    // Each apartment gets its own glass and night lighting, even where
    // adjacent loggias share a slab. Keep light off the cladding below.
    function loggiaWindow(u, n, w, sill, head, d, i = pick(u, n, paneCells.loggia.length)) {
      glass(paneCells.loggia, i, u - w / 2, u + w / 2, sill, head, d, false, !!pick(u, n + 1, 2))
    }
    return { quad, lay, pick, mark, upright, cheeks, glass, varied, loggiaWindow, drips }
  }

  // On the older plaster houses, the timber joinery projects in front
  // of the glass and the door panels below it share the same reveal.
  function plasterWindows(data) {
    const { cheeks, glass, varied, drips } = tools(data)
    return (opening, glassSill) => {
      const { left, right, n, sill, head, u } = opening
      const cells = opening.stair ? paneCells.stair : opening.single ? single
        : right - left > 1.8 ? paneCells.triple : paneCells.pair
      cheeks(opening, reveal, 0xc9c1b4)
      glass(cells, varied(cells, u, n), left, right, glassSill, head, -reveal, opening.stair)
      if (sill === glassSill) drips(opening)
    }
  }

  // Brick houses share the painted glazing, reflections and room lights.
  // The narrower sash on the long balconies is the top of the door.
  function brickWindows(data) {
    const { glass, varied, loggiaWindow, pick, mark } = tools(data)
    function brickWindow(u, n, w, sill, head, d, door) {
      const wide = w > 1.8
      let cells = paneCells.sash
      if (wide && !door) cells = paneCells.triple
      if (!wide && (door || pick(u, n, 2))) cells = paneCells.pair
      const i = varied(cells, u, n)
      const mirror = door ? door > 0 : pick(u + 5, n, 2) === 1
      const left = u - w / 2, right = u + w / 2
      glass(cells, i, left, right, sill, head, d, false, mirror)
      if (!door && (n < 2 || data.L < 14))
        mark(stains[pick(u, n, stains.length)], left - .07, right + .07, max(.61, sill - .72), sill - .06, .005)
    }
    function stairWindow(u, n, w, sill, head, depth) {
      const tall = head - sill > 1.2
      const cells = tall ? paneCells.stair : paneCells.landing
      glass(cells, !tall && w > 2.5 ? 2 : n % 2, u - w / 2, u + w / 2, sill, head, depth, true)
    }
    return { brickWindow, loggiaWindow, stairWindow }
  }

  // Long walls of 7 and 8 Gagarina use the same small tiles, reveals and
  // windows as the ends.
  function panels(data) {
    const { lay, pick, cheeks, glass, drips, mark, upright, varied, loggiaWindow } = tools(data)
    const tile = (l, r, lo, hi, colour) => lay(mosaic, [mosaicSize, mosaicSize], colour, l, r, lo, hi)
    function window(hole) {
      const { left, right, sill, head, u, n } = hole
      cheeks(hole, reveal, pale)
      if (hole.landing != null) {
        glass(hole.stair ? paneCells.stair : paneCells.landing, hole.landing, left, right, sill, head, -reveal, true)
      } else {
        const cells = right - left > 1.8 ? paneCells.triple : paneCells.sash
        glass(cells, varied(cells, u, n), left, right, sill, head, -reveal)
      }
      data.box(u, sill - .021, .005, right - left + .13, .042, .26, metal)
      if (hole.landing == null) drips(hole)
      else data.shadow(u, sill - .044, right - left + .15, .2)
    }
    function seal(l, r, y) {
      mark(sealantCells[pick(l, y, 2)], l, r, y - .14, y + .14, .005)
    }
    function seam(u, lo, hi) {
      upright(sealantCells[pick(u, lo, 2)], u - .12, u + .12, lo, hi, .006)
    }
    function balconyDoor(u, n, width, low, high, d, sign) {
      glass(paneCells.sash, pick(u, n, paneCells.sash.length), u - width / 2, u + width / 2, low, high, d, false, sign > 0)
    }
    return { tile, window, seal, seam, loggiaWindow, balconyDoor }
  }

  // One end of 7 or 8 Gagarina, up to the roof. The joints have been smeared
  // over with grey sealant, a hand wide, with an edge that wanders.
  function end(data) {
    const { L, box, eaves: top } = data
    const { lay, pick, mark, upright, cheeks, glass, drips } = tools(data)
    const { floor: storey, parapet, seam, attic, holes, address } = endPlan({ ...data, length: L })
    const size = [mosaicSize, mosaicSize], low = storey(0) + 0.025
    const shade = (a, b) => (0xf6 - pick(a, b, 9)) * 0x10101
    for (const [l, r] of [[0, seam], [seam, L]])
      for (let n = 0; n < storeys; n++) around(l, r, n ? storey(n) : low, storey(n + 1), holes, (...at) => lay(mosaic, size, shade(l, n), ...at))
    const under = [0, ...attic, L]
    for (let i = 1; i < under.length; i++) lay(mosaic, size, shade(under[i], 7), under[i - 1], under[i], parapet, top)
    box(L / 2, storey(0), 0.039, L, 0.045, 0.078, 0x96999b)

    for (const hole of holes) {
      const { u, n, left, right, sill, head } = hole
      cheeks(hole, reveal, pale)
      glass(paneCells.triple, pick(u, n + 0.94, 4), left, right, sill, head, -reveal)
      box(u, sill - 0.012, 0.03, right - left + 0.13, 0.034, 0.2, metal)
      drips(hole)
    }

    // The edge of the roof has rusted on to the panels below it.
    const [x, y, w, h] = rustCell, [first, , last] = attic
    mark([x, y, w, h], first, L, parapet, top, 0.003)
    const [l, r] = seam < L / 2 ? [last, L] : [0, first]
    mark([x + w * 0.62, y, w * 0.38, h], l, r, parapet - 0.94, parapet, 0.003)
    // A piece of sealant ends where another crosses it.
    const half = 0.17
    const across = (cell, l, r, y) => mark(cell, l, r, y - half, y + half, 0.005)
    const up = (cell, u, lo, hi) => upright(cell, u - half, u + half, lo, hi, 0.005)
    const piece = ([x, y, w, h], from, part) => [x + w * from, y, w * part, h]
    for (let n = 1; n <= storeys; n++) {
      across(sealantCells[n % 2], 0, seam, storey(n))
      across(sealantCells[(n + 1) % 2], seam, L, storey(n))
    }
    up(sealantCells[0], seam, storey(0), storey(2))
    up(sealantCells[1], seam, storey(2), storey(4))
    up(piece(sealantCells[0], 0.4, 0.5), seam, storey(4), parapet)
    attic.forEach((u, i) => up(piece(sealantCells[1], 0.1 + i * 0.3, 0.2), u, parapet, top))
    if (address) {
      const { left, low, number } = address
      const put = ([x, y, w, h], u, lo) => mark([x, y, w, h], u, u + w / scale, lo, lo + h / scale, 0.004)
      put(addressCells.street, left, low)
      put(addressCells[number], left + 0.79, low - 0.05)
    }
  }

  function wall(data) {
    const { L, angle, doors, box, tube, local, shadow, solid, concrete, base, bottom, entry, terrace } = data
    const side = { ...data, length: L }
    const { role, columns, loggias, seams, stair } = wallPlan(side)
    const { floor: storey, step, parapet } = levels(base)
    const holes = openings(side, base)
    const { quad, lay, pick, mark, cheeks, glass, drips } = tools(data)

    // White panels between the joints, each a slightly different white.
    const [from, to] = stair === undefined ? [L, L] : [stair - stairWidth / 2, stair + stairWidth / 2]
    const edges = [0, ...seams, L]
    const fields = stair === undefined ? edges.slice(1).map((r, i) => [edges[i], r]) : [[0, from], [to, L]]
    const band = role === 'gable'
    const rows = [[plinthTop, storey(1)], ...[1, 2, 3, 4].map(n => [storey(n), storey(n + 1)])]
    for (const [l, r] of fields) {
      const a = l ? l + half : l, b = r < L ? r - half : r
      rows.forEach(([lo, hi], n) => {
        const tone = 0xf6 - pick(l, n, 9)
        around(a, b, n ? lo + half : lo, hi - half, holes, (...at) => lay(mosaic, [mosaicSize, mosaicSize], tone * 0x10101, ...at))
      })
      if (!band) lay(mosaic, [mosaicSize, mosaicSize], 0xefeeea, a, b, parapet + half, eaves)
    }
    if (stair !== undefined) {
      lay(mosaic, [mosaicSize, mosaicSize], 0xefeeea, from + half, to - half, parapet + half, eaves)
      const low = holes.some(h => h.own && h.n < 0) ? step + 2.66 : bottom
      around(from + half, to - half, low, parapet - half, holes, (...at) => lay(brown, brownSize, 0xffffff, ...at))
    }
    // The joints fill the gaps between the panels in the same plane. Nothing
    // overlaps, so they hold still however far away you stand.
    const dark = 0x85898a
    for (const n of [1, 2, 3, 4, 5]) {
      const y = storey(n), across = n < 5 && stair !== undefined ? [[0, from - half], [to + half, L]] : [[0, L]]
      for (const [l, r] of across) solid.face(quad(l, r, y - half, y + half), dark)
    }
    const upright = (u, lo, hi) => solid.face(quad(u - half, u + half, lo, hi), dark)
    if (stair !== undefined) for (const u of [from, to]) {
      upright(u, plinthTop, parapet - half)
      upright(u, parapet + half, eaves)
    }
    else for (const u of seams) {
      rows.forEach(([lo, hi], n) => upright(u, n ? lo + half : lo, hi - half))
      if (!band) upright(u, parapet + half, eaves)
    }

    if (band) {
      // Brown tile finishes the end walls. Its joints carry on from the one
      // beside the windows, two panels to either side.
      const [s] = seams, cuts = [0, s / 2, s, (s + L) / 2, L]
      for (let i = 1; i < cuts.length; i++)
        lay(brown, brownSize, 0xffffff, cuts[i - 1] + (i > 1 ? half : 0), cuts[i] - (i < 4 ? half : 0), parapet + half, eaves)
      for (const u of cuts.slice(1, 4)) solid.face(quad(u - half, u + half, parapet + half, eaves), 0xb9b6ac)
    } else {
      // Attic vents, one over each column of windows.
      for (const u of [...columns.map(c => c.u), ...stair === undefined ? [] : [stair]]) {
        box(u, parapet + 0.42, 0.004, 0.25, 0.25, 0.03, 0xc4c5c0)
        box(u, parapet + 0.42, 0.012, 0.19, 0.19, 0.03, 0x33383a)
        if (u === stair) data.tops?.roof?.vents?.push({
          ...local(u, parapet + .42, .08), dx: -sin(angle), dz: Math.cos(angle),
        })
      }
    }

    // The foot of the wall stands proud under a narrow concrete ledge.
    const skirt = stair === undefined ? [[-0.06, L + 0.06]] : [[-0.06, stair - 1.57], [stair + 1.57, L + 0.06]]
    for (const [l, r] of skirt) {
      lay(plinth, plinthSize, 0xffffff, l, r, bottom, plinthTop, 0.06)
      box((l + r) / 2, plinthTop, 0.045, r - l + 0.02, 0.045, 0.13, 0x9a958a)
    }
    if (role === 'gable') for (const u of [6.53, 10.8]) tube([u, 0.6, 0.02], [u, 0.6, 0.12], 0.075, 0x302d2a)

    for (const hole of holes) window(hole)
    function window(hole) {
      const { u, n, style, left, right, sill, head, own } = hole
      const width = right - left, stairs = style === 'stair', depth = stairs ? 0.1 : reveal
      if (!own || stairs) cheeks(hole, depth, stairs ? 0x8f7468 : pale)
      if (!own) {
        // The neighbour across the landing has a working casement (yardNeighbours.js).
        if (!hole.neighbour) glass(paneCells[style], pick(u, n + sill, paneCells[style].length), left, right, sill, head, -depth, stairs)
      }
      else if (!stairs) {
        // Stop at the plaster. The sashes and curtains hang close behind.
        for (const x of [left, right]) box(x, (sill + head) / 2, -0.056, 0.081, head - sill, 0.193, 0xd6d6cc)
        box(u, head, -0.052, width + 0.074, 0.07, 0.186, 0xd6d6cc)
        if (role === 'garden') for (const i of [-1, 1]) box(u + (width * i) / 6, (sill + head) / 2, 0, 0.045, head - sill, 0.061, 0xe2ded6)
      }
      box(u, sill - 0.012, own ? 0.02 : 0.03, width + (stairs ? 0.05 : 0.13), 0.034, own ? 0.26 : 0.2, stairs ? 0xb9ab9c : metal)
      if (stairs) return
      drips(hole)
      // Welded bars over the lowest windows, two uprights to each light.
      if (n === 0 && !own && (role !== 'garden' && (role === 'corner' || role === 'gable' || pick(u, 5, 2))) && L < 13) {
        const d = 0.035, white = 0xdedfda
        for (let i = 0; i <= 8; i++) tube([left + (width * i) / 8, sill + 0.02, d], [left + (width * i) / 8, head - 0.02, d], 0.0085, white)
        for (const v of [0.03, 0.5, 0.97]) tube([left, sill + (head - sill) * v, d], [right, sill + (head - sill) * v, d], 0.0085, white)
        const fan = [u, sill + 0.05, d + 0.012]
        for (const x of [left, u - width / 4, u + width / 4, right]) tube(fan, [x, x === left || x === right ? sill + (head - sill) * 0.72 : head - 0.05, d + 0.012], 0.0075, white)
      }
    }

    for (const { u, w, j } of loggias) stack(u, w, j)
    function stack(u, w, j) {
      const d = 1.24
      const top = storey(4) + 2.73
      for (const s of [-1, 1]) box(u + s * (w / 2 - 0.052), (storey(0) - 0.47 + top) / 2, 0.62, 0.082, top - storey(0) + 0.47, 1.24, 0xb9b7ae)
      box(u, top + 0.06, 0.632, w, 0.166, 1.32, 0x6a6e6c)
      box(u, top + 0.42, 1.208, w - 0.022, 0.56, 0.16, 0xc6c7c3)
      for (let n = 0; n < storeys; n++) {
        const y = storey(n) - 0.07, upper = y + 2.72
        // Every balustrade comes from another part of the cast concrete.
        const slip = 0.03 + pick(j, n, 97) / 388, drop = 0.03 + pick(n + 3, j, 89) / 148
        // A level rail over a curved underside, seen from the ground.
        const under = t => y - 0.403 + 0.315 * (1 - (2 * t - 1) ** 2)
        for (let i = 0; i < 12; i++) {
          const a = i / 12, b = (i + 1) / 12, l = u + (a - 0.5) * w, r = u + (b - 0.5) * w
          concrete.face([local(l, under(a), d), local(r, under(b), d), local(r, y + 0.951, d), local(l, y + 0.951, d)], 0xd9d6cd,
            [slip + 0.7 * a, drop, slip + 0.7 * b, drop, slip + 0.7 * b, drop + 0.33, slip + 0.7 * a, drop + 0.33])
          solid.face([local(l, under(a), d), local(r, under(b), d), local(r, under(b), d - 0.195), local(l, under(a), d - 0.195)], 0x817f79)
        }
        box(u, y, (d - 0.03) / 2, w, 0.14, d - 0.03, 0x96958f)
        box(u, y + 0.972, d, w + 0.018, 0.053, 0.138, 0xbdb9ad)
        const cell = (j * 7 + n * 3) % 5
        if (cell < 4) glass(paneCells.loggia, cell, u - w * 0.476, u + w * 0.476, y + 0.998, upper - 0.07, d - 0.07)
        else {
          glass(paneCells.sash, (j + n) % 8, u - 0.87, u + 0.87, y + 0.9, y + 2.4, 0.02)
          shadow(u, upper, w, 1.7)
        }
        shadow(u, y - 0.07, w + 0.32, 1.2)
      }
    }

    // The gas main runs under the first joint, over the lowest windows.
    if (role === 'entrance' || role === 'recess') {
      const y = storey(1) - 0.2, d = 0.13, yellow = 0xc9b57c
      tube([0.3, y, d], [L - 0.3, y, d], 0.034, yellow)
      for (const u of [0.3, L - 0.3]) tube([u, y, d], [u, y, 0], 0.034, yellow)
      for (let u = 1.1; u < L - 0.6; u += 2.1) box(u, y - 0.03, 0.07, 0.04, 0.05, 0.15, steel)
      for (const { u, width } of columns) {
        const x = u + width / 2 + 0.17
        tube([x, y, d], [x, y - 0.62, d], 0.017, yellow)
        tube([x, y - 0.62, d], [x, y - 0.62, 0], 0.017, yellow)
        box(x, y - 0.3, d, 0.05, 0.06, 0.05, 0x9a4a35)
      }
      if (doors[0]?.node === 28) tube([stair + 1.969, y, d], [stair + 1.969, step + 2.76, 0.184], 0.03, yellow)
    }
    if (role === 'gable') {
      // A low guard along the edge of the roof.
      const y = eaves - 0.127
      for (let i = 0; i <= 8; i++) tube([(L * i) / 8, y, 0.04], [(L * i) / 8, y + 0.438, 0.04], 0.016, 0x4b4542)
      for (const v of [0.23, 0.42]) tube([0, y + v, 0.04], [L, y + v, 0.04], 0.013, 0x4b4542)
    }

    if (stair !== undefined && doors[0].node !== 28) {
      // The other entrances stay shut. Their canopies match the open one.
      const start = entry(stair, 20, { roof: false, threshold: 0.232 })
      box(stair, start, 0.756, 2.83, 0.18, 1.69, 0x868886)
      box(stair, start + 0.115, 0.753, 2.98, 0.06, 1.77, 0x59554a)
      box(stair, start + 0.004, 1.599, 2.82, 0.044, 0.095, 0x403e3a)
      data.tops?.roof?.ledges?.push([-1, 1].map(sign => local(stair + 1.41 * sign, start, 1.65)))
      for (const s of [-1, 1]) box(stair + 1.47 * s, 1.3, 0.03, 0.2, 2.7, 0.07, 0x9a958a)
    } else if (stair !== undefined) {
      terrace(stair, 0, 3.47, 4.16)
      data.tops?.roof?.ledges?.push([-1, 1].map(sign => local(stair + 1.9 * sign, step + 2.46, 1.67)))
    }

    for (const strip of paintStrips) {
      if (strip.wall !== role || (role === 'gable' && angle < -1.5) || (role === 'corner' && L < 3.2) || (role === 'entrance' && doors[0].node !== 28)) continue
      const { left, low, width, height, at } = strip
      mark([...at, width * scale, height * scale], left, left + width, low, low + height, 0.006)
    }
  }

  function finish() {
    const fill = material => {
      // The same cool bounce as the other facades have in the shade.
      material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
          'outgoingLight += diffuseColor.rgb * vec3(.154,.179,.205);\n#include <opaque_fragment>')
      }
    }
    for (const [batch, paint, name] of [[mosaic, mosaicPaint, 'tiles'], [brown, brownPaint, 'brown tiles'], [plinth, plinthPaint, 'plinth']]) {
      const mesh = batch.finish(scene, paint(surface), {}, true)
      mesh.name = 'Novostroyek ' + name
      fill(mesh.material)
    }
    const sheet = panesPaint(surface)
    const windows = panes.finish(scene, sheet, { emissive: 0xffffff, emissiveMap: sheet, emissiveIntensity: 0.2 })
    windows.name = 'Novostroyek windows'
    windows.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
    windows.geometry.setAttribute('roomAspect', new T.Float32BufferAttribute(aspects, 1))
    windows.material.userData.homeWindows = 'house'
    windows.material.onBeforeCompile = shader => {
      // More sky in the glass at a shallow angle, none on the frames.
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 toEye=normalize(vViewPosition);
        float incidence=1.-abs(dot(toEye,normal));
        float up=inverseTransformDirection(-toEye,viewMatrix).y;
        vec3 light=mix(vec3(.11,.14,.12),vec3(.59,.76,.92),smoothstep(-.16,.37,up));
        float clear=1.-smoothstep(.26,.5,diffuseColor.g);
        outgoingLight=mix(outgoingLight,light,clear*(.04+.45*pow(incidence,3.5)));
        #include <opaque_fragment>`)
    }
    const paint = marks.finish(scene, marksPaint(surface), {
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    })
    paint.name = 'Novostroyek paint'
    paint.receiveShadow = true
    paint.renderOrder = 1
    fill(paint.material)
  }
  return { wall, end, panels, brickWindows, around, plasterWindows, finish }
}

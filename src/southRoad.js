import * as T from 'three'
import { slate, slateRun, slateWidth } from './fireStation.js'
import { boxed, toLine } from './highway.js'
import { crossSection, paving, roadSections } from './paving.js'
import { lineDistances, mix } from './lineGeometry.js'
import { roadFurniture } from './roadFurniture.js'
import { limeHigh, limeLow, limeWide, part, southRoadPaint, tiles } from './southRoadPaint.js'
import {
  cobbles, creeper, flagpole, flowerBeds, lampRow, lampRowNorth, layby, longHouses, onSouthRoad, plainPoles, sheetFences, southGrowth, southRoad, townStone, vegetableBeds, yardBushes,
} from './southRoadPlan.js'

const { PI, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math
const recess = .1

// The shoulder widens into the dusty pull-off below the town stone.
// Follow the mitres of the highway and tuck each end under the ordinary
// shoulder. The first few metres skirt the birch and bushes above the cut.
export function stoneLayby(road) {
  const stations = lineDistances(road.line)
  const bends = roadSections(road.line, layby.off)
  const edge = (s, off) => {
    const i = stations.findIndex(d => d >= s), t = (s - stations[i - 1]) / (stations[i] - stations[i - 1])
    return mix(crossSection(bends[i - 1], off), crossSection(bends[i], off), t)
  }
  const strip = [edge(layby.from, 1.25), edge(layby.from + 5, 2.8), edge(layby.from + 10, 5)]
  for (let i = 0; i < bends.length; i++)
    if (stations[i] > layby.from + 10 && stations[i] < layby.to - 10) strip.push(crossSection(bends[i], layby.off))
  return [...strip, edge(layby.to - 10, layby.off), edge(layby.to - 6, 4.61), edge(layby.to, 1.25)]
}

// The field stones sit in a bed of fines. Lay them across the two legs
// of the path in staggered rows, retaining the variation of the old stones.
export function stoneTread({ boulder, gravel, strip }, random) {
  strip(gravel, cobbles, 1.34, .05, 0xa08f86)
  const courses = roadSections(cobbles, .65)
  for (let i = 0; i < 150; i++) {
    const row = i % 6, t = (floor(i / 6) + .26 + .43 * (row % 2) + .23 * random()) * 2 / 25
    const offset = (row - 2.5) * .215 + .044 * (random() - .5)
    const a = crossSection(courses[floor(t)], offset), b = crossSection(courses[floor(t) + 1], offset)
    const [x, z] = mix(a, b, t % 1)
    boulder(x, z, .123 + .036 * random(), .061 + .024 * random(), 6.28 * random(), [0xb7ada1, 0xa08f86, 0xc4b6a8, 0x9b978f][i % 4])
  }
}

export function southRoadside({ data, frame, H, V, scene, rod, cable, solid, tops, plants, petals, surface, season, Batch, garageBatches, strip, gravel, roads, boulder }) {
  const road = southRoad(data)
  if (!road || !data.buildings.some(([id]) => id === longHouses[0].id)) return
  const art = new Batch(), panes = new Batch(), sheets = new Batch(), rooms = []
  let seed = 61905
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const quad = ({ local }, l, r, lo, hi, w = 0) => [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)]
  const tone = (hex, k = 1) => new T.Color(hex).multiplyScalar(k)
  const boards = garageBatches.boards

  // ----- Plastered walls with their openings, from one corner to the other -----
  const lime = (f, l, r, lo, hi, w, tint) => {
    if (r - l < 1e-3 || hi - lo < 1e-3) return
    const turn = floor(l / limeWide + 1e-6) * limeWide, up = y => (limeHigh - y) / (limeHigh - limeLow)
    art.face(quad(f, l, r, lo, hi, w), tint, part(tiles.lime, (l - turn) / limeWide, (r - turn) / limeWide, max(0, up(hi)), min(1, up(lo))))
  }
  function wall(f, reach, hi, holes, coat, w = 0, lo = limeLow) {
    const marks = [0, reach, ...coat.flat().filter(v => v < reach && v > 0 && v < 100), ...holes.flatMap(([l, r]) => [l, r])]
    for (let v = limeWide; v < reach; v += limeWide) marks.push(v)
    const cuts = [...new Set(marks)].sort((a, b) => a - b)
    for (let i = 1; i < cuts.length; i++) {
      const [l, r] = [cuts[i - 1], cuts[i]], m = (l + r) / 2, tint = tone(coat.find(([a, b]) => m >= a && m <= b)[2], 1.12)
      let y = lo
      for (const [, , sill, head] of holes.filter(([a, b]) => m > a && m < b).sort((a, b) => a[2] - b[2])) {
        lime(f, l, r, y, sill, w, tint)
        y = head
      }
      lime(f, l, r, y, hi, w, tint)
    }
    for (const [l, r, sill, head, kind] of holes) {
      const tint = coat.find(([a, b]) => l >= a - .01 && l <= b)[2]
      for (const [u, v, U, X] of [[l, sill, l, head], [r, sill, r, head], [l, sill, r, sill], [l, head, r, head]])
        solid.face([f.local(u, v, w), f.local(U, X, w), f.local(U, X, w - recess), f.local(u, v, w - recess)], tint)
      if (kind !== 'white' && kind !== 'brown') { art.face(quad(f, l, r, sill, head, w - recess), 0xffffff, part(tiles[kind])); continue }
      panes.face(quad(f, l, r, sill, head, w - recess), 0xffffff, part(tiles[kind]))
      const lit = random(), glow = lit > .66 ? lit : lit * .5
      rooms.push(-.5, -.5, glow, .5, -.5, glow, .5, .5, glow, -.5, .5, glow)
      f.box((l + r) / 2, sill - .03, w + .05, r - l + .14, .04, .17, 0x9aa09d)
    }
    // The cement foot stands a little proud and stops at the doors.
    let from = -.03
    for (const [l, r] of [...holes.filter(([, , sill]) => sill < .3).sort((a, b) => a[0] - b[0]), [reach + .03]]) {
      for (let u = from; u < l; u += 7) {
        const e = min(l, u + 7)
        art.face(quad(f, u, e, lo - .1, .28, w + .035), 0xffffff, part(tiles.plinth, 0, (e - u) / 7, 0, 1))
        solid.face([f.local(u, .28, w), f.local(e, .28, w), f.local(e, .28, w + .035), f.local(u, .28, w + .035)], 0x8f8878)
      }
      from = r
    }
  }

  // ----- Wavy sheets on battens. Moss is thickest on the lowest rows -----
  function slope(on, l, r, run, tint, moss) {
    const n = ceil(run / slateRun), columns = max(1, Math.round((r - l) / 1.7)), span = (r - l) / columns
    for (let i = 0; i < columns; i++)
      for (let j = 0; j < n; j++) {
        const u = l + i * span, U = u + span, s = j * slateRun, S = min(run, s + slateRun), old = random()
        const green = moss * (1.25 - .75 * j / n) > random() ? .35 + .65 * random() : 0, k = .86 + .26 * old
        sheets.face([on(s, u), on(s, U), on(S, U), on(S, u)], new T.Color(tint[0] * k * (1 - .3 * green), tint[1] * k * (1 - .07 * green), tint[2] * k * (1 - .56 * green)),
          [u / slateWidth, 0, U / slateWidth, 0, U / slateWidth, (S - s) / slateRun, u / slateWidth, (S - s) / slateRun])
      }
    tops.roof.sheet(on(0, l), on(0, r), on(run, l))
  }
  function roof(h, f, { l, r, tint = [1.16, 1.15, 1.12], ridge = h.ridge, knee, gable, boards: planks = tone(0x8d8272, 1.35) }, moss) {
    // Where two roofs of a house meet, each reaches a little past the gable between them.
    const half = h.depth / 2, lap = knee ? .3 : .48, start = l - (l < .1 ? .34 : .04), end = r + (r > h.length - .1 ? .34 : .04)
    // From the eave to the ridge as [distance from the ridge line, height].
    const pitch = knee ? (knee[1] - h.eaves) / knee[0] : (ridge - h.eaves) / half
    const line = [[half + lap, h.eaves - pitch * lap], ...knee ? [[half - knee[0], knee[1]]] : [], [0, ridge]]
    // Follow each pitch separately, including the short overhang at No. 8А.
    const lip = h.eaves - pitch * lap, zinc = 0x8b918f
    f.box((start + end) / 2, lip - .089, lap + .066, end - start, .081, .126, zinc)
    f.box((start + end) / 2, lip - .042, lap + .066, end - start, .014, .1, 0x494e4c)
    f.box((start + end) / 2, lip - .043, lap + .128, end - start, .047, .018, 0xa0a6a2)
    for (const u of [.2, h.length - .2]) {
      if (u < l || u > r || (h.annex?.front && u > h.annex.l && u < h.annex.r)) continue
      const neck = f.local(u, lip - .21, lap + .065), elbow = f.local(u, lip - .48, .124)
      const foot = f.on(u, .29, .124)
      rod(f.local(u, lip - .1, lap + .065), neck, .061, zinc)
      rod(neck, elbow, .047, zinc)
      rod(elbow, foot, .047, zinc)
      rod(foot, f.on(u, .14, .34), .05, zinc)
      for (const y of [foot.y + .28 - h.base, lip - .72]) {
        f.box(u, y, .061, .079, .044, .122, 0x626662)
        rod(f.local(u, y - .023, .124), f.local(u, y + .023, .124), .057, 0x656965)
      }
    }
    for (const k of [-1, 1]) {
      for (let i = 1; i < line.length; i++) {
        const [a, y] = line[i - 1], [b, Y] = line[i], run = hypot(a - b, Y - y)
        const on = (s, u, drop = 0) => f.local(u, y + (Y - y) * s / run - drop, -half + k * (a + (b - a) * s / run))
        slope(on, start, end, run, tint, moss)
        solid.face([on(0, start, .06), on(0, end, .06), on(run, end, .06), on(run, start, .06)], 0x54493f)
        for (const u of [start, end]) solid.face([on(0, u, .19), on(run, u, .19), on(run, u, -.02), on(0, u, -.02)], 0x6f6354)
        if (i > 1) continue
        solid.face([on(0, start, .17), on(0, end, .17), on(0, end), on(0, start)], 0x6f6354)
        solid.face([on(0, start, .17), on(0, end, .17), f.local(end, h.eaves - .1, k > 0 ? 0 : -h.depth), f.local(start, h.eaves - .1, k > 0 ? 0 : -h.depth)], 0x7f7364)
      }
      rod(f.local(start, ridge + .02, -half + k * .05), f.local(end, ridge + .02, -half + k * .05), .075, 0x8d8b84)
    }
    // Planked gables with a strip along the foot.
    for (const e of [face(h, r, 0, -PI / 2), face(h, l, -h.depth, PI / 2)]) {
      const D = h.depth, at = (u, y) => e.local(u, y, 0), uv = (u, y) => [u / 2.35, (y - h.eaves) / 2.4]
      const rim = [[0, h.eaves], [D, h.eaves], ...knee ? [[D - knee[0], knee[1]]] : [], [half, ridge - .03], ...knee ? [[knee[0], knee[1]]] : []]
      for (let i = 2; i < rim.length; i++) boards.face([rim[0], rim[i - 1], rim[i]].map(p => at(...p)), planks, [rim[0], rim[i - 1], rim[i]].flatMap(p => uv(...p)), [0, 1, 2])
      e.box(half, h.eaves + .02, .03, D, .13, .09, 0x746857)
      const [gl, gr, lo, hi] = gable ?? [half - .36, half + .36, h.eaves + .5, h.eaves + 1.3]
      if (hi > ridge - .5) continue
      art.face(quad(e, gl, gr, lo, hi, .03), 0xffffff, part(tiles[gable ? 'dark' : 'white']))
      for (const [u, v, w, y] of [[(gl + gr) / 2, lo - .05, gr - gl + .2, .09], [(gl + gr) / 2, hi + .05, gr - gl + .2, .09], [gl - .05, (lo + hi) / 2, .09, hi - lo], [gr + .05, (lo + hi) / 2, .09, hi - lo]])
        e.box(u, v, .04, w, y, .07, gable ? 0xdedbd0 : 0x74695a)
    }
  }
  function face(h, u, w, turn) {
    const [x, z] = h.at(u, w)
    return frame(x, h.base, z, h.a + turn)
  }
  // A low part along one wall under a single slope.
  function annex(h, f, { l, r, deep, high, coat, tint, holes }) {
    const long = r - l, outer = frame(...f.local(l, 0, deep).toArray(), f === f.front ? h.a : f.turn), top = h.eaves - .16
    wall(outer, long, high, holes, [[0, long, coat]])
    for (const [u, side] of [[l, -1], [r, 1]]) {
      const p = (v, w) => f.local(u, v, w)
      const pts = side > 0 ? [p(limeLow, deep), p(limeLow, 0), p(top, 0), p(high, deep)] : [p(limeLow, 0), p(limeLow, deep), p(high, deep), p(top, 0)]
      art.face(pts, tone(coat, 1.05), part(tiles.lime, .1, .1 + deep / limeWide, .16, 1))
    }
    const run = hypot(deep + .3, top - high + .06), on = (s, u) => f.local(u, high - .06 + (top - high + .06) * s / run, (deep + .3) * (1 - s / run))
    slope(on, l - .2, r + .2, run, tint, .1)
    solid.face([on(0, l - .2), on(0, r + .2), on(run, r + .2), on(run, l - .2)].map(p => p.setY(p.y - .05)), 0x5b5046)
    rod(on(0, l - .2), on(0, r + .2), .045, 0x7d7a72)
  }
  // Dark planks, a sheet door and a little gabled hood.
  function porch(h, f, { l, r, deep, high, rise, door }) {
    const p = f.local, m = (l + r) / 2, wood = tone(0xa89a86, 1.9), low = -1.08, open = l + 1.2
    // The boards already show on both sides. A second copy in the same
    // plane used to make the grain flicker when looking into the porch.
    const side = (a, b, w, up = high) => {
      const uv = [0, 0, w / 2.35, 0, w / 2.35, .98, 0, .98]
      boards.face([a(low), b(low), b(up), a(up)], wood, uv)
    }
    side(v => p(open, v, deep), v => p(r, v, deep), r - open)
    side(v => p(l, v, 0), v => p(l, v, deep), deep, .92)
    side(v => p(r, v, deep), v => p(r, v, 0), deep)
    side(v => p(open, v, 0), v => p(open, v, deep), deep)
    const entry = (l + open) / 2
    f.box(entry, -.42, deep / 2, open - l - .04, .84, deep, 0x8d8475)
    boards.face([p(l, .008, deep), p(open, .008, deep), p(open, .008, 0), p(l, .008, 0)], wood, [0, .2, .5, .2, .5, .98, 0, .98])
    for (const [u, v] of [[l, deep], [open, deep], [r, deep], [l, .05]]) f.box(u, (high + low) / 2, v, .1, high - low, .1, 0x8f8372)
    f.box(l, .93, deep / 2, .14, .06, deep + .13, 0x857a69)
    for (const u of [l, r]) f.box(u, high - .05, deep / 2, .1, .12, deep, 0x857a69)
    f.box(m, high - .05, deep, r - l + .1, .12, .1, 0x857a69)
    // Set the steel door ahead of the projecting cement foot. Its latch
    // follows the light plate on the old sheet. Sections are estimates.
    art.face(quad(f, l + .16, l + 1.06, .02, 2.04, .055), 0xffffff, part(tiles[door]))
    for (const u of [l + .125, l + 1.095]) f.box(u, 1.03, .04, .074, 2.04, .1, 0x57463d)
    f.box(l + .61, 2.072, .04, 1.04, .07, .1, 0x59483b)
    f.box(l + .61, .025, .083, .93, .044, .13, 0x62544a)
    for (const y of [.89, 1.01]) f.box(l + .895, y, .082, .028, .025, .06, 0x847d72)
    f.box(l + .895, .95, .114, .03, .15, .03, 0xb1aa9e)
    const run = (r - l) / 2 + .22, peak = high + rise + .06, fall = rise + .12
    const shoulder = peak - fall * (r - l) / 2 / run - .04
    boards.face([p(l, high, deep), p(r, high, deep), p(r, shoulder, deep), p(m, peak - .04, deep), p(l, shoulder, deep)], wood,
      [0, .2, (r - l) / 2.35, .2, (r - l) / 2.35, .22, (r - l) / 4.7, .6, 0, .22], [0, 1, 2, 0, 2, 3, 0, 3, 4])
    for (const k of [-1, 1]) {
      const edge = (w, drop = 0) => p(m + k * run, peak - fall - drop, w), ridge = (w, drop = 0) => p(m, peak - drop, w)
      const lip = deep + .3
      garageBatches.cover(edge(-.1), edge(lip), ridge(-.1), 0x9b9a92)
      solid.face([edge(0, .045), edge(lip, .045), ridge(lip, .045), ridge(0, .045)], 0x62574b)
      solid.face([edge(lip, .12), edge(lip), ridge(lip), ridge(lip, .12)], 0x8f8372)
      solid.face([edge(0, .12), edge(lip, .12), edge(lip), edge(0)], 0x776b59)
    }
    rod(p(m, peak + .018, 0), p(m, peak + .018, deep + .32), .056, 0x87857b)
    // The ground drops about 46 cm from the threshold in the survey.
    for (let i = 0; i < 2; i++) {
      const tread = -.15 * (1 + i), mid = deep + .17 + .33 * i
      f.box(entry, (tread + low) / 2, mid, 1.3, tread - low, .33, 0x8f897c)
      f.box(entry, tread, mid + .02, 1.34, .035, .35, 0xaaa193)
    }
    // Washing on a line from the porch to a stake beyond the corner, and an old tyre.
    const from = p(r, 1.86, deep - .1), to = p(r + 5.4, 1.8, 1.5)
    rod(to.clone().setY(H(to.x, to.z) - .3), to.clone().setY(to.y + .1), .035, 0x8b8070)
    rod(from, to, .006, 0xd8d5cc)
    for (const [t, wide, drop, tint] of [[.14, .85, .62, 0xe29a86], [.44, .72, .66, 0x5d5f86], [.66, .8, .54, 0xe6dfcf]]) {
      const a = from.clone().lerp(to, t), b = from.clone().lerp(to, t + wide / from.distanceTo(to)), pts = [a.clone().setY(a.y - drop), b.clone().setY(b.y - drop * .92), b, a]
      solid.face(pts, tint)
      solid.face([pts[1], pts[0], pts[3], pts[2]], tint)
    }
    const tyre = p(r + 3.4, 0, 1.3), ground = H(tyre.x, tyre.z)
    rod(tyre.clone().setY(ground - .1), tyre.clone().setY(ground + .2), .33, 0x2d2c2b)
    rod(tyre.clone().setY(ground + .19), tyre.clone().setY(ground + .21), .19, 0x4c4234)
  }

  // A second course on the downhill side, under the usual cement foot.
  // Only fit a vent where the whole grille clears the bank.
  function cellar(f, length, holes) {
    for (let u = -.03; u < length; u += 7) {
      const end = min(length + .03, u + 7)
      if (min(f.on(u, 0, 0).y, f.on(end, 0, 0).y) > f.local(u, limeLow, 0).y) continue
      art.face(quad(f, u, end, 2 * limeLow - .4, limeLow - .1, .035), 0xbfb7ae, part(tiles.plinth, 0, (end - u) / 7))
    }
    for (const [l, r, sill] of holes) {
      const u = (l + r) / 2
      if (sill < .8 || max(f.on(l, 0, .1).y, f.on(r, 0, .1).y) > f.local(u, -.61, 0).y) continue
      f.box(u, -.28, .048, .47, .25, .04, 0x696763)
      solid.face(quad(f, u - .195, u + .195, -.37, -.19, .07), 0x302e2c)
      for (const x of [-.1, 0, .1]) f.box(u + x, -.28, .078, .016, .185, .02, 0x77746b)
    }
  }

  function landing(h, f) {
    const { l, r } = h.steps[0], u = (l + r) / 2
    const low = min(f.on(l, -.14, 1.4).y, f.on(r, -.14, 1.4).y, f.on(u, -.22, 0).y) - h.base
    for (const { from, to, y } of h.steps) {
      const w = (from + to) / 2
      f.box(u, (y + low - .05) / 2, w, r - l - .04, y - low - .05, to - from, 0x827c72)
      f.box(u, y - .025, w + .01, r - l, .05, to - from + .02, 0xa9a49a)
    }
    f.box(u, .035, .02, 1.1, .03, .25, 0x6d6052)
    f.box(u, 2.16, .033, 1.22, .1, .09, 0x76695a)
    const iron = 0x515451
    for (const sign of [-1, 1]) {
      f.box(u + sign * .56, 1.08, .033, .08, 2.06, .09, 0x817566)
      const x = u + sign * .72
      rod(f.local(x, 1.81, 0), f.local(x, 2.24, .76), .028, iron)
      rod(f.local(x, 2.36, 0), f.local(x, 2.22, .92), .032, iron)
    }
    // A shallow folded hood over the landing, held clear of the door.
    const rim = [f.local(l - .1, 2.24, .96), f.local(r + .1, 2.24, .96), f.local(r + .1, 2.39, 0), f.local(l - .1, 2.39, 0)]
    solid.face(rim, 0x818985)
    solid.face([...rim].reverse(), 0x605e55)
    f.box(u, 2.21, .96, r - l + .2, .07, .04, 0x747774)
    f.box(u + .33, 1, -.045, .03, .19, .045, iron)
    for (const y of [.92, 1.08]) f.box(u + .33, y, -.08, .03, .03, .053, iron)
  }

  function longHouse(h) {
    const f = face(h, 0, 0, 0), back = face(h, h.length, -h.depth, PI)
    f.front = f
    back.turn = h.a + PI
    const [right, left] = h.ends
    wall(f, h.length, h.eaves, h.front, h.coat)
    const end = face(h, h.length, 0, -PI / 2), start = face(h, 0, -h.depth, PI / 2)
    wall(end, h.depth, h.eaves, h.right, [[0, h.depth, right]])
    wall(back, h.length, h.eaves, h.rear, [[0, h.length, h.back]])
    wall(start, h.depth, h.eaves, h.left, [[0, h.depth, left]])
    if (h.steps) {
      cellar(f, h.length, h.front)
      cellar(back, h.length, h.rear)
      cellar(start, h.depth, h.left)
      cellar(end, h.depth, h.right)
      landing(h, f)
    }
    for (const piece of h.roofs ?? [{ l: 0, r: h.length }]) roof(h, f, piece, h.moss)
    if (h.annex) annex(h, h.annex.front ? f : back, h.annex)
    if (h.porch) porch(h, f, h.porch)
    // A strip of slate over the foot of the south gable, and a thin iron flue.
    if (h.skirt) {
      const e = face(h, h.length, 0, -PI / 2), on = (s, u) => e.local(u, h.eaves - .1 + .42 * s / .8, .78 * (1 - s / .8))
      slope(on, -.3, h.depth + .3, .8, [1.1, 1.09, 1.06], .1)
      solid.face([on(0, -.3), on(0, h.depth + .3), on(.8, h.depth + .3), on(.8, -.3)].map(p => p.setY(p.y - .05)), 0x5b5046)
    }
    if (h.pipe) {
      const [u, tall] = h.pipe
      rod(f.local(u, h.ridge - .4, -h.depth / 2 + .3), f.local(u, h.ridge + tall, -h.depth / 2 + .3), .09, 0x6b5a4e)
      rod(f.local(u, h.ridge + tall + .06, -h.depth / 2 + .3), f.local(u, h.ridge + tall + .1, -h.depth / 2 + .3), .17, 0x5d544c)
      tops.flues?.push(f.local(u, h.ridge + tall + .1, -h.depth / 2 + .3))
    }
    for (const [u, tall, thick] of h.chimneys) {
      const up = h.ridge + tall
      f.box(u, up - 1, -h.depth / 2 + .7, thick + .12, 2, thick + .12, 0x8d5f4b)
      f.box(u, up, -h.depth / 2 + .7, thick + .24, .1, thick + .24, 0x75503f)
      tops.flues?.push(f.local(u, up + .05, -h.depth / 2 + .7))
    }
  }
  for (const h of longHouses) {
    if (!h.steps) longHouse(h)
    else {
      // Keep the lighting, slate and roadside vegetation of the original street.
      const saved = seed
      seed = h.id
      longHouse(h)
      seed = saved
    }
  }

  // ----- Fences of profiled sheets -----
  for (const { line, high, tint } of sheetFences)
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [X, Z] = line[i], run = hypot(X - x, Z - z), n = ceil(run / 2)
      const at = (k, up) => { const a = x + (X - x) * k / n, b = z + (Z - z) * k / n; return V(a, H(a, b) + up, b) }
      const dx = (X - x) / run, dz = (Z - z) / run
      for (let k = 0; k < n; k++) {
        const pts = [at(k, .06), at(k + 1, .06), at(k + 1, high), at(k, high)], uv = part(tiles.sheet, 0, run / n / 2), shade = tone(tint, 1.18 + .1 * random())
        art.face(pts, shade, uv)
        art.face([pts[1], pts[0], pts[3], pts[2]], shade, uv)
        for (const up of [.42, high - .34]) rod(at(k, up).add(V(-dz * .03, 0, dx * .03)), at(k + 1, up).add(V(-dz * .03, 0, dx * .03)), .02, 0x5b605e)
      }
      for (let k = 0; k <= n; k++) rod(at(k, -.3).add(V(-dz * .05, 0, dx * .05)), at(k, high + .02).add(V(-dz * .05, 0, dx * .05)), .032, 0x4c5350)
    }

  // ----- The town's name on red granite -----
  {
    const { x, z, a, foot, wide, high, thick } = townStone, site = frame(x, H(x, z), z, a), pinks = [0xb79b8d, 0xa5877a, 0x9f9a92, 0xc2a797, 0x8f8379]
    const lay = (u, w, lift, size, tall) => { const p = site.local(u, 0, w); boulder(p.x, p.z, size, tall, 6.28 * random(), pinks[floor(5 * random())], lift + p.y - H(p.x, p.z)) }
    for (const [lift, n, l, r, d] of [[.02, 11, -1.02, .74, .46], [.34, 9, -.86, .62, .36], [.66, 8, -.72, .54, .3]])
      for (let i = 0; i < n; i++) for (const side of [-1, 1]) lay(l + (r - l) * (i + .4 * random()) / (n - 1), side * d * (.8 + .3 * random()), lift, .2 + .07 * random(), .2 + .05 * random())
    for (let i = 0; i < 9; i++) lay(-.6 + 1.1 * random(), .5 * (random() - .5), foot - .16, .2, .15)
    site.box(-.1, foot * .5, 0, 1.4, foot, .5, 0x7d6a60)
    // Large pieces are piled against its right side, up to half the height of the slab.
    for (const block of [[1.05, .12, -.05, .62, .66], [.86, -.3, 0, .66, .8], [1.42, .3, -.05, .42, .4], [.74, .08, .5, .46, .5], [.66, -.16, .92, .4, .44], [1.12, -.1, .46, .36, .34]]) lay(...block)
    const w = wide / 2, rim = [[-w, -.06], [w, -.06], [w * .97, high * .5], [w * 1.02, high * .88], [w * .9, high * .97], [-w * .12, high * .955], [-w * .3, high], [-w * .82, high * .98], [-w * .99, high * .8]]
    const uv = ([u, v]) => { const [l, lo, , , r, hi] = part(tiles.stone); return [l + (r - l) * (u / wide + .5) * .99, lo + (hi - lo) * max(0, v) / high * .99] }
    const at = ([u, v], k) => site.local(u - .08, foot + v, k * thick / 2)
    for (let i = 2; i < rim.length; i++) {
      art.face([rim[0], rim[i - 1], rim[i]].map(p => at(p, 1)), 0xffffff, [rim[0], rim[i - 1], rim[i]].flatMap(uv), [0, 1, 2])
      art.face([rim[0], rim[i], rim[i - 1]].map(p => at(p, -1)), 0xffffff, [.1, .1, .8, .2, .5, .9].map((v, k) => (k % 2 ? 1 - (768 + 246 * v) / 1024 : (390 + 240 * v) / 1024)), [0, 1, 2])
    }
    for (let i = 0; i < rim.length; i++) {
      const p = rim[i], q = rim[(i + 1) % rim.length]
      art.face([at(p, 1), at(p, -1), at(q, -1), at(q, 1)], 0xffffff, part(tiles.rough, 0, .4, .08 * i, .08 * i + .28))
    }
  }
  {
    // The bare pole on its concrete slab. No flag hung from it.
    const [x, z, high] = flagpole, { local, box } = frame(x, H(x, z), z, .74)
    box(0, -.02, 0, 1.4, .3, 1.4, 0xa39c8f)
    rod(local(0, .1, 0), local(0, high * .6, 0), .048, 0xd6d8d3)
    rod(local(0, high * .6, 0), local(0, high, 0), .034, 0xd6d8d3)
    rod(local(0, high, 0), local(0, high + .14, 0), .055, 0xcaa347)
  }
  for (const [x, z, rx, rz] of flowerBeds) {
    const at = (t, k) => [x + rx * k * cos(t), z + rz * k * sin(t)], n = ceil(2 * PI * rx / .3)
    paving(tops, Array.from({ length: 12 }, (_, i) => { const p = at(i * PI / 6, .94); return [...p, 0, 0] }), .07, new T.Color(0x4b3a2c), H)
    for (let i = 0; i < n; i++) boulder(...at(2 * PI * i / n, 1.02), .13 + .05 * random(), .13 + .04 * random(), 6.28 * random(), [0xc9bfb2, 0xb39c8f, 0xa9a49b][i % 3])
    for (let i = 0; i < 64; i++) {
      const [u, w] = at(2.4 * i, .86 * sqrt((i + .5) / 64)), y = H(u, w) + .2 + .16 * random(), r = .032 + .016 * random(), turn = 6.28 * random()
      if (i % 3 === 0) plants.grass.push(u, H(u, w), w, .2 + .12 * random())
      petals.face([V(u - .006, H(u, w), w), V(u + .006, H(u, w), w), V(u, y, w)], 0x5d7a35, null, [0, 1, 2])
      petals.face([0, 1, 2, 3, 4].map(k => V(u + r * cos(turn + k * 1.2566), y + .012 * (k % 2), w + r * sin(turn + k * 1.2566))), [0xc93a2c, 0xd9622a, 0xe08a2c, 0xb92f3a][i % 4], null, [0, 1, 2, 0, 2, 3, 0, 3, 4])
    }
  }
  const pullOff = stoneLayby(road)
  stoneTread({ boulder, gravel, strip }, random)
  strip(roads, pullOff, layby.width, .05, 0xc3ad9c)

  // ----- Poles and wires -----
  const furniture = roadFurniture({ H, V, frame, rod, cable, solid, plants }, road.spot)
  const timber = s => [0x7d7262, 0x867a68, 0x736959][floor(s) % 3]
  for (const lamps of [lampRow, lampRowNorth]) furniture.timberLamps(lamps, timber)
  for (const [x, z, high, a] of plainPoles) {
    const { local, box } = frame(x, H(x, z), z, a)
    rod(local(0, -.3, 0), local(.02, 1.3, 0), .15, 0xd9d6cc)
    rod(local(-.12, .5, 0), local(.1, high, 0), .115, 0x7b6f5f)
    box(.09, high - .5, 0, .09, .09, 1.3, 0x655b4f)
    for (const v of [-.54, .54]) rod(local(.09, high - .46, v), local(.09, high - .26, v), .034, 0xc9ccc6)
  }

  grow()
  function grow() {
    const { trees, bushes } = southGrowth(data)
    plants.trees.push(...trees)
    for (const [x, z, h, kind] of bushes) plants.shrubs.push(x, H(x, z) - .06, z, h, kind, .35 + .4 * random(), .4 + .4 * random(), .25 + .55 * random())
    for (const [x, z, rx, rz, n, high] of yardBushes)
      for (let i = 0; i < n; i++) {
        const q = sqrt((i + .5) / n), a = x + rx * q * cos(2.4 * i), b = z + rz * q * sin(2.4 * i), h = high * (.55 + .5 * random())
        if (!onSouthRoad(a, b, .3 * h - .5)) plants.shrubs.push(a, H(a, b) - .06, b, h, 4 + floor(4 * random()), random(), random(), random())
      }
    {
      const [x, z, high] = creeper, y = H(x, z)
      rod(V(x, y - .3, z), V(x, y + high, z), .11, 0x7b6f5f)
      for (let i = 0; i < 26; i++) plants.shrubs.push(x + .5 * (random() - .5), y + (high - .7) * i / 26, z + .5 * (random() - .5), .95 + .4 * random(), 6, random(), random(), -1)
    }
    const lanes = data.roads.filter(([line]) => line.some(([x, z]) => x > 40 && x < 440 && z > -60 && z < 720))
    const beside = boxed(lanes.map(([line]) => line), i => lanes[i][1] / 2)
    const open = (x, z) => beside(x, z, (line, i) => toLine(line, x, z) > lanes[i][1] / 2)
    const blade = (x, z, tall, low) => { if (!onSouthRoad(x, z, .1) && open(x, z)) (tall ? plants.meadow : plants.grass).push(x, H(x, z) - .03, z, low) }
    // The hilltop is not mown. Long grass bends over the edge of the lay-by.
    for (let i = 0; i < 420; i++) {
      const x = 238 + 26 * random(), z = 187 + 43 * random()
      if (Math.abs(road.along(x, z)[1]) > 4.7) {
        const h = .24 + .42 * random()
        if (toLine(pullOff, x, z) > layby.width / 2 - .1 && toLine(cobbles, x, z) > .7) blade(x, z, i % 3, h)
      }
    }
    for (const [from, to, n] of [[340, 700, 860], [772, 806, 80], [872, 985, 220]])
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1, [x, z] = road.spot(from + (to - from) * random(), side * (4.5 + 4.4 * random() ** 1.4))
        blade(x, z, i % 5 > 2, .16 + .3 * random())
      }
    // Nobody cuts the grass between the long houses either.
    for (let i = 0; i < 340; i++) blade(74 + 80 * random(), -14 + 72 * random(), i % 4 === 0, .16 + .24 * random())
    for (let i = 0; i < 380; i++) {
      const [x, z] = road.spot(988 + 60 * random(), 4.7 + 14 * random())
      blade(x, z, i % 3, .2 + .42 * random())
    }
    for (const [x, z, a, long] of vegetableBeds) {
      const { local } = frame(x, 0, z, a), flat = (u, w) => { const p = local(u, 0, w); return [p.x, p.z] }
      for (let i = 0; i < 4; i++) {
        strip(gravel, [flat(-long / 2, i * 1.15 - 1.7), flat(long / 2, i * 1.15 - 1.7)], .8, .032, 0x6d5a43, 2.09)
        for (let u = -long / 2 + .3; u < long / 2; u += .66) {
          const [p, q] = flat(u, i * 1.15 - 1.7 + .2 * (random() - .5))
          plants.shrubs.push(p, H(p, q) - .04, q, .24 + .3 * random(), 5 + i % 3, random(), random(), random())
        }
      }
    }
  }

  const atlas = southRoadPaint(surface)
  const detail = art.finish(scene, atlas, {}, true)
  detail.name = 'south road details'
  detail.material.userData.streetObjects = true
  // Snow lies on the top of the stone and the ledges, not on the walls.
  const snow = (material, amount, level) => {
    material.onBeforeCompile = shader => {
      shader.uniforms.season = season
      shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        ${level ? 'vec3 flank=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));float level=smoothstep(.5,.8,abs(dot(flank,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)));' : 'float level=1.;'}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.77,.79),season.z*${amount}*level);`)
    }
  }
  snow(detail.material, .92, true)
  const covering = sheets.finish(scene, slate(surface), {}, true)
  covering.name = 'south road roofs'
  snow(covering.material, .93, false)
  const glazing = panes.finish(scene, atlas)
  glazing.name = 'south road windows'
  glazing.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
  glazing.material.userData.homeWindows = 'photo'
}

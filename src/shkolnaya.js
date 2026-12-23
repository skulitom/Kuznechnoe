import * as T from 'three'
import { paving } from './paving.js'
import { blot, roadFurniture, zebraBars } from './roadFurniture.js'
import { dandelion } from './treePlacement.js'
import {
  bays, beds, beltTrees, coop, crossings, east, endTrees, farPlatform, fences, flowers, footing, gateposts, highway, highwayEnd, highwayNorth, highwayWest, houses, lampPoles, lane,
  maples, markers, mouths, north, notice, onShkolnayaFloor, onShkolnayaPlots, platform, poleRuns, post, roadWidth, shell, shelter, sideRoad, signs, snag, tracks, villageTrack,
  west, yards, yardTrees,
} from './shkolnayaPlan.js'

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math
const same = (line, other) => line.length === other.length && line[0][0] === other[0][0] && line[0][1] === other[0][1]
const crossingWays = [[185, 2718.4], [-868.7, 2734.5]]

// Old grey asphalt with bright edges and red-brown grit beside it. The views of 2025 show no line
// down the middle. Returns true when it has laid this line of the map.
export function shkolnayaRoad(line, w, { strip, asphalt, gravel, roads }) {
  for (const [route, street, gaps] of [[highway, east, mouths.east], [highwayNorth, north, mouths.north], [highwayWest, west, mouths.west], [highwayEnd]]) {
    if (!same(line, route)) continue
    strip(asphalt, line, roadWidth, .087, 0x7b7b7d)
    for (const side of [-1, 1]) strip(roads, line, .11, .122, 0xe4e0d4, 8, side * (roadWidth / 2 - .24))
    if (!street) return true
    for (const side of [-1, 1]) {
      let from = 0
      for (const [a, b] of [...gaps.filter(g => g[2] === side).sort((p, q) => p[0] - q[0]), [street.length, 0]]) {
        if (a - from > 4) strip(gravel, street.beside(from, a, side * (roadWidth / 2 + .72)), 1.6, .05, 0xb08d7e)
        from = b
      }
    }
    return true
  }
  if (same(line, lane)) {
    strip(gravel, line, 5.6, .07, 0xc7a28f)
    strip(asphalt, coop.beside(3, 62, .2, 4), 5.2, .092, 0xa59d94)
    return true
  }
  if (same(line, sideRoad)) { strip(gravel, line, 5, .066, 0xbfa592); return true }
  if (same(line, villageTrack)) { strip(gravel, line, 3.8, .07, 0xc3a897); return true }
  return crossingWays.some(([x, z]) => line[0][0] === x && line[0][1] === z)
}

// Three kinds of masonry side by side: pale blocks, light brick and rounded field stones.
function masonry(c, w, h) {
  let seed = 771
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296, third = w / 3
  c.fillStyle = '#7f7d76'
  c.fillRect(0, 0, w, h)
  const course = (x0, wide, rows, columns, tones, joint) => {
    for (let j = 0; j < rows; j++) for (let i = -1; i < columns; i++) {
      const bw = wide / columns, bh = h / rows, x = x0 + (i + (j % 2 ? .5 : 0)) * bw, l = max(x0, x), r = min(x0 + wide, x + bw)
      if (r <= l) continue
      c.fillStyle = tones[floor(tones.length * rand())]
      c.fillRect(l, j * bh, r - l - joint, bh - joint)
      for (let k = 0; k < 26; k++) { c.fillStyle = k % 2 ? 'rgba(60,56,48,.10)' : 'rgba(255,255,250,.12)'; c.fillRect(l + rand() * (r - l - 4), j * bh + rand() * (bh - 4), 1 + 3 * rand(), 1 + 2 * rand()) }
    }
  }
  course(0, third, 12, 6, ['#b9b8b1', '#aeada6', '#c1c0ba', '#b4b2a9'], 2)
  c.fillStyle = '#a89c8c'
  c.fillRect(third, 0, third, h)
  course(third, third, 18, 5, ['#cbb89a', '#c4ad8f', '#d3c3a8', '#bfa588', '#c9b293'], 3)
  c.fillStyle = '#6f6a62'
  c.fillRect(2 * third, 0, third, h)
  for (let i = 0; i < 95; i++) {
    const x = 2 * third + 14 + rand() * (third - 28), y = 14 + rand() * (h - 28), r = 12 + 14 * rand()
    c.fillStyle = ['#a7a199', '#b8a79c', '#8f8b85', '#c0b6aa', '#9b8f86'][floor(5 * rand())]
    c.beginPath(); c.ellipse(x, y, r, r * (.62 + .3 * rand()), 3 * rand(), 0, 7); c.fill()
    c.strokeStyle = 'rgba(50,46,40,.55)'; c.lineWidth = 2; c.stroke()
  }
}
// Window sashes: the old kind with one pane over two, two plain panes, and a white cross.
function sashes(c, w, h) {
  const tile = w / 3
  for (let i = 0; i < 3; i++) {
    const x = i * tile, g = c.createLinearGradient(x, 0, x + tile, h)
    for (const [k, tone] of [[0, '#5a6a70'], [.45, '#27323a'], [1, '#39464a']]) g.addColorStop(k, tone)
    c.fillStyle = g
    c.fillRect(x, 0, tile, h)
    c.fillStyle = i === 1 ? 'rgba(214,206,186,.5)' : 'rgba(236,232,220,.72)'
    for (const [l, r] of [[.06, .3], [.7, .94]]) { c.beginPath(); c.moveTo(x + l * tile, 0); c.lineTo(x + r * tile, 0); c.lineTo(x + (l < .5 ? .16 : .94) * tile, h); c.lineTo(x + (l < .5 ? .06 : .84) * tile, h); c.fill() }
    c.fillStyle = '#eceae2'
    const bar = (u, v, U, W) => c.fillRect(x + u * tile, v * h, U * tile, W * h)
    bar(0, 0, 1, .055); bar(0, .945, 1, .055); bar(0, 0, .065, 1); bar(.935, 0, .065, 1)
    if (i === 0) { bar(0, .29, 1, .05); bar(.47, .29, .06, .71) }
    if (i === 1) bar(.465, 0, .07, 1)
    if (i === 2) { bar(.47, 0, .06, 1); bar(0, .33, 1, .035); bar(0, .65, 1, .035) }
  }
}
const third = (k, l = 0, r = 1, lo = 0, hi = 1) => [[l, lo], [r, lo], [r, hi], [l, hi]].flatMap(([u, v]) => [(k + .004 + .992 * u) / 3, v])
const sashOf = { sash: 0, plain: 1, cross: 2 }
const doorOf = { door: 0x6d4a35, dark: 0x2c2925, green: 0x8a9a8e }

export function shkolnayaStreet(kit) {
  const { H, V, frame, rod, cable, solid, tops, strip, gravel, asphalt, roads, plants, petals, garageBatches, roadLookup, Batch, surface, scene, boulder } = kit
  let seed = 60911
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const stone = new Batch(), panes = new Batch(), rooms = [], { boards, metal } = garageBatches
  const { wire } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, east.spot)
  const at = (x, z, a = 0) => frame(x, H(x, z), z, a)
  const tone = (hex, k) => new T.Color(hex).multiplyScalar(k)
  const quad = ({ local }, l, r, lo, hi, w = 0) => [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)]

  // ----- Walls -----
  // Pieces of a wall between its openings, as [left, right, low, high].
  function pieces(long, high, holes) {
    const cuts = [...new Set([-long / 2, long / 2, ...holes.flatMap(([u, w]) => [u - w / 2, u + w / 2])])].sort((a, b) => a - b), out = []
    for (let i = 1; i < cuts.length; i++) {
      const [l, r] = [cuts[i - 1], cuts[i]], hole = holes.find(([u, w]) => abs((l + r) / 2 - u) < w / 2)
      if (!hole) out.push([l, r, 0, high])
      else { if (hole[2] > .1) out.push([l, r, 0, hole[2]]); if (hole[3] < high) out.push([l, r, hole[3], high]) }
    }
    return out
  }
  // Planks stand upright. Planed timber lies flat, so its picture is turned.
  const skin = (f, l, r, lo, hi, colour, w = 0, flat = false) => boards.face(quad(f, l, r, lo, hi, w), colour,
    flat ? [lo / 2.4, l / 4, lo / 2.4, r / 4, hi / 2.4, r / 4, hi / 2.4, l / 4] : [l / 2.35, lo / 3, r / 2.35, lo / 3, r / 2.35, hi / 3, l / 2.35, hi / 3])
  function wall(h, f, long, holes, end) {
    const { walls, eave, tint, trim } = h, logs = walls === 'logs', high = holes.filter(([, , , head]) => head <= eave)
    for (const [l, r, lo, hi] of pieces(long, eave, high)) {
      skin(f, l, r, lo, hi, tone(tint, logs ? .75 : 1.75), 0, walls === 'timber')
      if (!logs) continue
      // Round logs. They cross at the corners, so those of the end walls lie half a log higher.
      for (let y = end ? .2 : .1, k = 0; y < eave - .06; y += .205, k++) {
        if (y < lo + .02 || y > hi - .02) continue
        const out = .24 + .05 * sin(7 * y + long)
        rod(f.local(l <= -long / 2 + .01 ? l - out : l, y, 0), f.local(r >= long / 2 - .01 ? r + out : r, y, 0), .112, tone(tint, .86 + .22 * abs(sin(3.7 * k + long + l))))
      }
    }
    const deep = logs ? .12 : .02
    for (const [u, w, sill, head, kind] of holes) {
      const y = (sill + head) / 2, tall = head - sill
      if (kind in sashOf) {
        f.box(u, y, deep, w + .2, tall + .2, .07, trim)
        panes.face(quad(f, u - w / 2, u + w / 2, sill, head, deep + .04), 0xffffff, third(sashOf[kind]))
        const lit = rand(), glow = lit > .62 ? lit : lit * .5
        rooms.push(-.5, -.5, glow, .5, -.5, glow, .5, .5, glow, -.5, .5, glow)
        f.box(u, sill - .1, deep + .06, w + .3, .05, .16, trim)
        // Old houses have a carved board over the window.
        if (kind === 'sash') { f.box(u, head + .2, deep + .03, w + .34, .16, .08, trim); f.box(u, head + .31, deep + .05, w * .6, .08, .08, trim) }
      } else {
        f.box(u, y, deep - .02, w + .2, tall + .16, .1, trim)
        skin(f, u - w / 2, u + w / 2, sill, head, tone(doorOf[kind], 1.6), deep + .04)
        f.box(u + w * .36, sill + tall * .48, deep + .07, .05, .16, .05, 0x3a3835)
        if (h.foot < .2) continue
        // Steps down to the ground.
        const p = f.local(u, 0, .9), drop = p.y - H(p.x, p.z), n = max(1, ceil(drop / .19))
        for (let j = 0; j < n; j++) f.box(u, -drop * j / n - (drop - drop * j / n + .1) / 2, .3 + .28 * j, w + .5, drop - drop * j / n + .1, .3, [0x9a9080, 0x7f7666][j % 2])
      }
    }
  }

  // ----- A house with its foundation, walls, gables, roof and chimneys -----
  for (const h of houses) {
    const { x, z, w, d, a, eave, rise, over, knee, trim } = h, ground = h.ring.map(p => H(...p)), low = min(...ground), high = max(...ground)
    const base = max(high + .1, (low + high) / 2 + h.foot), f = frame(x, base, z, a), logs = h.walls === 'logs'
    const face = (u, v, turn) => { const p = f.local(u, 0, v); return frame(p.x, base, p.z, a + turn) }
    const sides = [[face(0, d / 2, 0), w, h.front, false], [face(0, -d / 2, PI), w, h.back, false], [face(-w / 2, 0, PI / 2), d, h.left, true], [face(w / 2, 0, -PI / 2), d, h.right, true]]
    for (const [f, long, holes, end] of sides) {
      wall(h, f, long, holes, end)
      // The foundation goes down to the lowest corner. Sheds stand on stones.
      for (let u = -long / 2; u < long / 2 - .01; u += 2.4) {
        const r = min(long / 2, u + 2.4), v = base - low + .5
        stone.face(quad(f, u, r, -v, .02, .05), h.foot < .2 ? 0x8a8378 : 0xd2cdc2, third(2, 0, (r - u) / 2.4, 0, min(1, v / 2.4)))
      }
      if (!logs) {
        f.box(0, .06, .04, long + .06, .16, .06, trim)
        for (const u of [-long / 2 + .06, long / 2 - .06]) f.box(u, eave / 2, .03, .15, eave, .06, h.corner ?? trim)
      }
    }
    // Half of the section, from the eave up to the ridge, as [distance from the ridge line, height].
    const half = d / 2, pitch = knee ? (knee[1] + .1) / knee[0] : rise / half, slopes = [[half + over * (knee ? .3 : 1), eave - pitch * over * (knee ? .3 : 1)], ...knee ? [[half - knee[0], eave + knee[1]]] : [], [0, eave + rise]]
    for (const [f, long, holes, end] of sides) {
      if (!end) continue
      const hip = h.hip && f === sides[2][0] ? h.hip : 0, rim = [[-half, eave], [half, eave], ...knee ? [[half - knee[0], eave + knee[1]]] : [], ...hip ? [[half * hip / rise, eave + rise - hip], [-half * hip / rise, eave + rise - hip]] : [[0, eave + rise]], ...knee ? [[knee[0] - half, eave + knee[1]]] : []]
      for (let i = 2; i < rim.length; i++) {
        const tri = [rim[0], rim[i - 1], rim[i]]
        boards.face(tri.map(([u, y]) => f.local(u, y, .03)), tone(h.gable, 1.75), tri.flatMap(([u, y]) => h.walls === 'timber' ? [y / 2.4, u / 4] : [u / 2.35, y / 3]), [0, 1, 2])
      }
      f.box(0, eave, .06, d + .1, .14, .08, trim)
      const out = over - .02
      for (const k of [-1, 1]) for (let i = 1; i < slopes.length; i++) {
        const [p, q] = [slopes[i - 1], slopes[i]], stop = hip && i === slopes.length - 1 ? [half * hip / rise, eave + rise - hip] : q
        rod(f.local(k * p[0], p[1] - .06, out), f.local(k * stop[0], stop[1] - .06, out), .06, trim)
      }
      for (const [u, , sill, head, kind] of holes) if (head > eave && kind in sashOf && !knee) f.box(u, head, .1, .2, .1, .1, trim)
      if (!holes.length && rise > 1.5 && !hip) { f.box(0, eave + rise * .38, .05, .72, .72, .05, trim); f.box(0, eave + rise * .38, .075, .54, .54, .05, 0x2f3a3f) }
    }
    const l = -w / 2 - over, r = w / 2 + over
    for (const k of [-1, 1]) {
      for (let i = 1; i < slopes.length; i++) {
        const [[p, y], [q, Y]] = [slopes[i - 1], slopes[i]], on = (u, t, drop = 0) => f.local(u, y + (Y - y) * t - drop, k * (p + (q - p) * t))
        if (h.shingle || h.hip !== undefined) {
          // Felt strips or old sheets, laid in courses. The half hip cuts one upper corner off.
          const cut = h.hip && i === slopes.length - 1 ? h.hip / rise * half / p : 0, rows = 7, bays = ceil((r - l) / 2.1)
          for (let j = 0; j < rows; j++) for (let b = 0; b < bays; b++) {
            const [t, s] = [j / rows, (j + 1) / rows], left = v => l + (v > 1 - cut ? (v - 1 + cut) / cut * (over + .9) : 0), u = (v, m) => m ? l + (r - l) * m / bays : left(v)
            tops.face([on(u(t, b), t), on(u(t, b + 1), t), on(u(s, b + 1), s), on(u(s, b), s)], tone(h.roof, .84 + .3 * abs(sin(5.1 * b + 2.3 * j + k + x))))
          }
          if (cut && k > 0) {
            const top = eave + rise, y = top - h.hip, v = half * h.hip / rise
            tops.face([f.local(l, y - .1, -v - .1), f.local(l, y - .1, v + .1), f.local(l + over + .9, top, 0)], h.roof, null, [0, 1, 2])
          }
        } else garageBatches.cover(on(l, 0), on(r, 0), on(l, 1), h.roof)
        solid.face([on(l, 0, .07), on(r, 0, .07), on(r, 1, .07), on(l + (h.hip ? over + .9 : 0), 1, .07)], 0x4e443a)
        if (h.lights && k > 0 && i === 1) for (const u of h.lights) solid.face([[-.4, .36], [.4, .36], [.4, .7], [-.4, .7]].map(([a, t]) => on(u + a, t, -.05)), 0x39454c)
      }
      f.box(0, slopes[0][1] - .05, k * (slopes[0][0] + .01), r - l, .14, .05, trim)
    }
    rod(f.local(l + (h.hip ? over + .9 : 0), eave + rise + .03, 0), f.local(r, eave + rise + .03, 0), .08, tone(h.roof, .8))
    for (const [u, v] of h.chimneys ?? []) {
      const y = eave + rise * (1 - abs(v) / half), top = eave + rise + .75
      f.box(u, (y + top) / 2 - .2, v, .56, top - y + .4, .56, h.id === 448873397 ? 0x5a5653 : 0x8f5f49)
      f.box(u, top + .03, v, .68, .1, .68, h.id === 448873397 ? 0x474341 : 0x7a4d3a)
      f.box(u, top + .12, v, .34, .1, .34, 0x2c2927)
    }
  }
  porchOfHut(houses.find(({ id }) => id === 1))
  function porchOfHut({ x, z, a, w, d, eave, over }) {
    // Split logs are stacked under the eave of the hut.
    const { local } = at(x, z, a)
    for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) rod(local(-w / 2 - 1.9 + i * .2 + .1 * (row % 2), .1 + .18 * row, d / 2), local(-w / 2 - 1.9 + i * .2 + .1 * (row % 2), .1 + .18 * row, d / 2 - .5), .1, [0xb89c70, 0x8f7450, 0xa88b60][floor(3 * rand())])
    for (const u of [-w / 2, w / 2]) rod(local(u, -.1, d / 2 + over - .1), local(u, eave, d / 2 + over - .1), .06, 0x7d6549)
  }

  // ----- The unfinished house of pale blocks -----
  {
    const base = min(...shell.parts.flatMap(p => p.ring.map(q => H(...q)))) - .3, top = min(...shell.parts[0].ring.map(q => H(...q))) + shell.high
    for (const [n, { x, z, w, d, a }] of shell.parts.entries()) {
      const f = frame(x, 0, z, a), high = v => top + shell.fall * (.5 - v / d) - n * .5
      for (const [u, v, turn, long] of [[0, d / 2, 0, w], [0, -d / 2, PI, w], [-w / 2, 0, PI / 2, d], [w / 2, 0, -PI / 2, d]]) {
        const p = f.local(u, 0, v), s = frame(p.x, 0, p.z, a + turn)
        for (let l = -long / 2; l < long / 2 - .01; l += 2.4) {
          const r = min(long / 2, l + 2.4), rise = m => high(turn === 0 ? d / 2 : turn === PI ? -d / 2 : turn > 0 ? m : -m)
          for (let y = base; y < max(rise(l), rise(r)); y += 2.4) {
            const [t, q] = [rise(l), rise(r)].map(e => min(y + 2.4, max(y, e)))
            stone.face([s.local(l, y, 0), s.local(r, y, 0), s.local(r, q, 0), s.local(l, t, 0)], 0xffffff, [[0, 0], [(r - l) / 2.4, 0], [(r - l) / 2.4, (q - y) / 2.4], [0, (t - y) / 2.4]].flatMap(([e, m]) => [e / 3 * .99, m]))
          }
        }
        if (!n && turn === -PI / 2) s.box(-1.6, top - 1.2, .02, 1.2, 1.1, .05, 0x25282a)
      }
      const on = (u, v) => f.local(u * (w / 2 + .35), high(v * (d / 2 + .35)) + .08, v * (d / 2 + .35))
      garageBatches.cover(on(-1, 1), on(1, 1), on(-1, -1), 0x4a4a4c)
      solid.face([on(-1, 1), on(1, 1), on(1, -1), on(-1, -1)].map(p => p.setY(p.y - .1)), 0x5d5245)
    }
    for (let i = 0; i < 26; i++) { const u = 3 * rand(), v = 3 * rand(), p = shell.parts[1].point(-4.6 + u, -3 + v); boulder(p[0], p[1], .3 + .2 * rand(), .2, 6 * rand(), 0xaaa9a2) }
  }

  // ----- Fences -----
  for (const { points, kind, high, tone: tint, worn } of fences) for (let i = 1; i < points.length; i++) {
    const [[x, z], [X, Z]] = [points[i - 1], points[i]], run = hypot(X - x, Z - z), n = max(1, round(run / (kind === 'pillars' ? 3.3 : 2.5))), a = Math.atan2(Z - z, X - x)
    const p = (k, up) => { const u = x + (X - x) * k, v = z + (Z - z) * k; return V(u, H(u, v) + up, v) }
    for (let j = 0; j <= n; j++) {
      const k = j / n, q = min(1, (j + 1) / n), foot = frame(...p(k, 0), a)
      if (kind === 'pillars') {
        for (const turn of [0, PI / 2, PI, -PI / 2]) { const c = foot.local(.24 * sin(-turn) * -1, 0, .24 * cos(turn)), s = frame(c.x, foot.local(0, 0, 0).y, c.z, a + turn); stone.face(quad(s, -.24, .24, -.3, high + .1), 0xffffff, third(2, .1 * j % .7, .1 * j % .7 + .2, 0, .8)) }
        const top = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => foot.local(.3 * u, high + .1, .3 * v)), peak = foot.local(0, high + .32, 0)
        for (let c = 0; c < 4; c++) tops.face([top[c], top[(c + 1) % 4], peak], 0x2f5fa0, null, [0, 1, 2])
      } else if (kind === 'wire') rod(p(k, -.2), p(k, high), .028, tint)
      else if (!worn || j % 2) rod(p(k, -.2), p(k, high + .06), .05, 0x5f564a)
      if (j === n) continue
      const l = run / n
      if (kind === 'pillars' || kind === 'sheets') metal.face([p(k, .12), p(q, .12), p(q, high - .06), p(k, high - .06)], kind === 'pillars' ? 0x4d82c4 : tint, [0, 0, l / 2.35, 0, l / 2.35, 1, 0, 1])
      else if (kind === 'planks') {
        boards.face([p(k, .06), p(q, .06), p(q, high - .04 * sin(9 * j)), p(k, high + .05 * sin(5 * j))], new T.Color(tint).multiplyScalar(1.5), [0, 0, l / 2.35, 0, l / 2.35, .5, 0, .5])
        rod(p(k, high * .8), p(q, high * .8), .035, 0x6b6052)
      } else if (kind === 'wire') for (const up of [.1, .4, .7, 1, high - .03]) cable(p(k, up), p(q, up), 0x4d5355)
      else {
        // Pickets on two rails. Old ones lean and some are gone.
        for (const up of [.22, high - .2]) if (!worn || rand() > .3) rod(p(k, up), p(q, up), .028, tint)
        for (let t = 0; t < l; t += .145) {
          if (worn && rand() < .34) continue
          const m = k + (q - k) * t / l, lean = worn ? .3 * (rand() - .5) : 0, c = new T.Color(tint).multiplyScalar(.82 + .36 * rand())
          rod(p(m, -.02), p(m + lean / run, high * (.94 + .1 * rand())), .032, c)
        }
      }
    }
  }
  for (const [x, z] of gateposts) {
    const g = at(x, z, .14), y = 1.28
    for (const [u, v, turn] of [[0, .26, 0], [0, -.26, PI], [-.26, 0, PI / 2], [.26, 0, -PI / 2]]) { const c = g.local(u, 0, v); stone.face(quad(frame(c.x, c.y, c.z, .14 + turn), -.26, .26, -.3, y), 0xffffff, third(1, 0, .4, 0, .9)) }
    const rim = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => g.local(.34 * u, y, .34 * v)), peak = g.local(0, y + .26, 0)
    g.box(0, y, 0, .68, .05, .68, 0x8c5646)
    for (let c = 0; c < 4; c++) tops.face([rim[c], rim[(c + 1) % 4], peak], 0x9a5d4c, null, [0, 1, 2])
  }

  // ----- The bus stop, the bins and the low log footing -----
  for (const s of [platform, farPlatform]) {
    // The slab and its kerb follow the slope of the road.
    const { local } = at(s.x, s.z, s.a), half = s.d / 2
    const spot = (u, v, up) => { const p = local(u, 0, v); p.y = H(p.x, p.z) + up; return p }
    const wall = (u, v, a, b, low, high, colour) => solid.face([spot(u, v, low), spot(a, b, low), spot(a, b, high), spot(u, v, high)], colour)
    for (let u = -s.w / 2; u < s.w / 2 - .01; u += 1) {
      const r = u + 1
      tops.face([spot(u, half, .2), spot(r, half, .2), spot(r, -half, .2), spot(u, -half, .2)], 0x77767a)
      tops.face([spot(u, half + .16, .23), spot(r, half + .16, .23), spot(r, half, .23), spot(u, half, .23)], 0xb3aea4)
      wall(u, half + .16, r, half + .16, -.1, .23, r % 2 ? 0xa39e95 : 0x9c978e)
      wall(r, half, u, half, .19, .23, 0xa39e95)
      wall(r, -half, u, -half, -.1, .2, 0x6c6a69)
    }
    for (const k of [-1, 1]) {
      const u = k * s.w / 2
      wall(u, k * half, u, -k * half, -.1, .2, 0x6c6a69); wall(u, k > 0 ? half + .16 : half, u, k > 0 ? half : half + .16, -.1, .23, 0xa39e95)
    }
  }
  for (const s of [platform, farPlatform]) {
    const p = at(s.x, s.z, s.a).local(s.sign[0], 0, s.sign[1]), { box, local } = at(p.x, p.z, s.a + PI / 2)
    rod(local(0, -.2, 0), local(0, 3.5, 0), .038, 0x9aa1a5)
    box(0, 2.95, 0, .36, 1.08, .1, 0x9ca3a6)
    for (const k of [-1, 1]) {
      box(0, 2.95, k * .052, .32, 1.03, .006, 0x1f5fb4)
      box(0, 2.97, k * .056, .26, .38, .006, 0xf2f3f0)
      box(0, 3, k * .06, .19, .15, .006, 0x17191b)
      for (const v of [-.06, .06]) box(v, 2.915, k * .06, .04, .04, .006, 0x17191b)
      box(0, 3.02, k * .064, .15, .05, .004, 0xdfe6ea)
    }
  }
  {
    const { box, local } = at(shelter.x, shelter.z, shelter.a), { w, d } = shelter, green = 0x3f7a4c
    box(0, .03, 0, w + .5, .16, d + .8, 0x9d988c)
    for (const u of [-w / 2, 0, w / 2]) for (const v of [-d / 2, d / 2]) rod(local(u, 0, v), local(u, 2 + .12 * (v < 0), v), .035, 0x3a5f45)
    for (const [p, q] of [[[-w / 2, -d / 2], [w / 2, -d / 2]], [[-w / 2, -d / 2], [-w / 2, d / 2]], [[w / 2, -d / 2], [w / 2, d / 2]]]) metal.face([local(p[0], .15, p[1]), local(q[0], .15, q[1]), local(q[0], 1.7, q[1]), local(p[0], 1.7, p[1])], green, [0, 0, 1.6, 0, 1.6, 1, 0, 1])
    garageBatches.cover(local(-w / 2 - .2, 1.96, d / 2 + .25), local(w / 2 + .2, 1.96, d / 2 + .25), local(-w / 2 - .2, 2.16, -d / 2 - .2), green)
    for (const u of [-1.2, .1, 1.4]) { box(u, .72, .05, 1.1, 1.05, .95, 0x4b8a58); box(u, 1.27, .05, 1.16, .07, 1.02, 0x2f5c3b); for (const v of [-.42, .42]) box(u + v, .16, .35, .1, .16, .1, 0x222422) }
  }
  {
    const { local } = at(footing.x, footing.z, footing.a), { w, d } = footing
    for (const y of [.12, .34]) {
      for (const v of [-1, 1]) rod(local(-w / 2 - .2, y, v * d / 2), local(w / 2 + .2, y, v * d / 2), .11, 0x9d8662)
      for (const u of [-1, 0, 1]) rod(local(u * w / 2, y + .1, -d / 2 - .2), local(u * w / 2, y + .1, d / 2 + .2), .11, 0x8f7955)
    }
  }

  // ----- Poles and wires -----
  const lit = new Set(lampPoles.map(([i, run]) => run + ':' + i))
  poleRuns.forEach((run, n) => {
    let last
    run.forEach(([x, z], i) => {
      const [a, b] = run[i + 1] ?? run[i - 1], turn = Math.atan2(b - z, a - x), pole = at(x, z, turn), high = 8.2 + .5 * sin(2.1 * i + n), lean = .14 * sin(3 * i + n), wood = [0x8f8168, 0x7f7565, 0x9a8a6b][(i + n) % 3]
      rod(pole.local(0, -.3, 0), pole.local(.1 * lean, 1.5, 0), .15, 0xb7b3a8)
      rod(pole.local(.03, .7, .1), pole.local(lean, high, 0), .11, wood)
      pole.box(lean, high - .4, 0, .09, .09, 1.2, 0x5f574d)
      const ends = [-.5, .5].map(v => { rod(pole.local(lean, high - .36, v), pole.local(lean, high - .18, v), .035, 0xc9ccc6); return pole.local(lean, high - .17, v) })
      if (last) { const flip = last[0].distanceTo(ends[0]) > last[0].distanceTo(ends[1]); wire(last[0], ends[+flip]); wire(last[1], ends[+!flip]) }
      last = ends
      if (lit.has(n + ':' + i)) { const side = n === 0 || n === 2 ? (n ? -1 : 1) : 1; pole.lamp([lean, high - 1, side * .1], [lean, high - .55, side * 2], .86) }
    })
  })
  {
    const { box } = at(...post, .6)
    box(0, 1.8, 0, .2, 4.2, .18, 0xa8a59c)
    const drop = (from, x, z, up) => wire(V(from[0], H(...from) + 7.9, from[1]), V(x, H(x, z) + up, z))
    drop(poleRuns[0][3], 186.4, 2694, 3.4); drop(poleRuns[3][3], -789.6, 2645.4, 3.2); drop(poleRuns[2][3], -808, 2784.4, 3)
  }
  {
    const { box } = at(notice.x, notice.z, notice.a)
    for (let i = 0; i < 8; i++) box(0, .1 + .24 * i, 0, .06, .24, .06, i % 2 ? 0xe9e8e1 : 0x25272a)
    box(0, 2.05, .04, .84, .56, .02, 0xe6e7e4)
    for (let i = 0; i < 6; i++) box(.02 * sin(5 * i), 2.24 - .075 * i, .052, .5 + .16 * abs(sin(3.1 * i + 1)), .022, .004, 0x6d747c)
  }
  for (const [x, z] of markers) { const { box } = at(x, z, .3); box(0, .35, 0, .11, 1.1, .07, 0xe9e8e1); box(0, .74, 0, .115, .16, .075, 0x2a2a2a); box(0, .74, .04, .05, .09, .01, 0xb8372c) }
  // The round plate that forbids overtaking hangs under the crossing sign, or alone.
  for (const [x, z, a, kind] of signs) if (kind === 'pass' || kind === 'crossing' && x > 0) {
    const { local } = at(x, z, a), high = kind === 'pass' ? 2.5 : 2.02
    if (kind === 'pass') rod(local(0, -.2, 0), local(0, 2.86, 0), .038, 0x9aa1a5)
    const disc = (r, depth, colour, u = 0, y = high) => solid.face(Array.from({ length: 20 }, (_, i) => local(u + r * cos(i * PI / 10), y + r * sin(i * PI / 10), depth)), colour, null, Array.from({ length: 18 }, (_, i) => [0, i + 1, i + 2]).flat())
    disc(.34, .07, 0xb93329); disc(.275, .074, 0xf0efe9)
    for (const [u, colour] of [[-.12, 0xb93329], [.12, 0x1c1d1e]]) solid.face([[-.08, -.06], [.08, -.06], [.08, .02], [.05, .08], [-.05, .08], [-.08, .02]].map(([p, q]) => local(u + p, high + q, .078)), colour, null, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5])
  }

  {
    const { local } = at(snag.x, snag.z), bark = [0x6d5a4c, 0x7d6250, 0x8a6348], high = snag.high
    const bend = y => [.16 * sin(.5 * y), .1 * sin(.7 * y + 1)]
    for (let y = -.3; y < high; y += 1.1) { const t = min(high, y + 1.14), [u, v] = bend(y), [p, q] = bend(t); rod(local(u, y, v), local(p, t, q), .36 - .012 * y, bark[floor(y / 2.6) % 3] ?? bark[0]) }
    for (let i = 0; i < 9; i++) {
      const y = 3.1 + .48 * i, t = 2.4 * i, [u, v] = bend(y), long = 2.4 + 1.8 * abs(sin(2.3 * i)), way = [cos(t), sin(t)]
      let from = local(u, y, v)
      for (let k = 1; k <= 4; k++) { const to = local(u + way[0] * long * k / 4, y + .5 * sin(.9 * k) - .1 * k, v + way[1] * long * k / 4 + .12 * sin(3 * k + i)); rod(from, to, .1 - .019 * k, k < 3 ? 0xa46a45 : 0x93684c); from = to }
    }
  }

  // ----- Ground -----
  for (const { points, width, tone: tint } of yards) strip(gravel, points, width, .045, tint)
  for (const { points, width, tone: tint } of tracks) strip(gravel, points, width, .08, tint)
  for (const { line, s, long } of crossings) zebraBars({ s, long }, roadWidth / 2, { spot: line.spot, solid, H })
  for (const { line, s, side, long } of bays) {
    strip(gravel, line.beside(s - long / 2 - 5, s + long / 2 + 5, side * 4.4), 1.8, .05, 0xa58d80)
    const at = (u, v) => line.spot(s + u, side * v).slice(0, 2)
    for (let i = 0; i < 10; i++) {
      const [a, b] = [-long / 2 + long * i / 10, -long / 2 + long * (i + 1) / 10]
      paving(asphalt, (side > 0 ? [[a, 3.4], [a, i ? 6.2 : 4], [b, i < 9 ? 6.2 : 4], [b, 3.4]] : [[a, 3.4], [b, 3.4], [b, i < 9 ? 6.2 : 4], [a, i ? 6.2 : 4]]).map(([u, v]) => at(u, v)).map(([x, z]) => [x, z, x / 5.3, z / 5.3]), .094, new T.Color(0x747477).multiplyScalar(.96 + .08 * (i % 2)), H)
    }
    // The zigzag that keeps the bay free for the bus.
    const marks = Array.from({ length: 7 }, (_, i) => [-7.2 + 2.4 * i, i % 2 ? 5.7 : 4])
    for (const [p, q] of [...marks.slice(1).map((q, i) => [marks[i], q]), [[-7.2, 5.7], [7.2, 5.7]]]) {
      const run = hypot(q[0] - p[0], q[1] - p[1]), u = -(q[1] - p[1]) / run * .05, v = (q[0] - p[0]) / run * .05
      const quad = [[p[0] + u, p[1] + v], [q[0] + u, q[1] + v], [q[0] - u, q[1] - v], [p[0] - u, p[1] - v]]
      paving(roads, (side > 0 ? quad.reverse() : quad).map(([a, b]) => [...at(a, b), 0, 0]), .108, new T.Color(0xc79a34), H)
    }
  }
  // Mended patches in the asphalt, and puddles where the track leaves the bus stop.
  const patches = [[east, 88, -1.6, 2.4, 1], [east, 141, 1.4, 3.4, .8], [east, 158, -1.9, 1.7, .9], [east, 176, 1.8, 2.2, 1.2], [east, 232, -.6, 4.2, .7], [east, 268, 2, 2, .9], [west, 88, 1.7, 2.6, .9], [west, 112, -1.4, 3.6, .8], [west, 158, 1.5, 1.8, 1.1], [north, 40, -1.7, 3, .9], [north, 118, 1.6, 4.4, .8], [north, 214, -1.2, 2.4, 1.1], [north, 330, 1.8, 3.2, .9], [north, 452, -1.6, 2.8, 1]]
  for (const [line, s, off, long, wide] of patches) {
    const corners = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([u, v]) => { const [x, z] = line.spot(s + u * long, off + v * wide); return [x, z, x / 5.3, z / 5.3] })
    paving(asphalt, corners, .104, new T.Color(0x5e5c5a), H)
  }
  for (const [x, z, long, wide] of [[159, 2733.6, 1.5, .7], [161, 2734.2, .9, .5], [-804.6, 2716, 1.1, .5], [262, 2779.6, 1.2, .6]]) blot(roads, [0, 0, long, wide], .092, 0x5f574e, { spot: (u, v) => [x + u, z + v], H })

  // ----- Gardens -----
  for (const [x, z, a, long, wide] of beds) {
    const { local, box } = at(x, z, a)
    for (const k of [-1, 1]) box(0, .04, k * wide / 2, long, .24, .04, 0x8b7a62)
    solid.face([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([u, v]) => local(u * long / 2, .12, v * wide / 2)), 0x4c3d2f)
    for (let u = -long / 2 + .3; u < long / 2; u += .5) { const q = local(u, .1, .5 * (rand() - .5)); plants.meadow.push(q.x, q.y, q.z, .14 + .18 * rand()) }
  }
  {
    // Orange tulips inside a ring of stones on the lawn.
    const { x, z, r } = flowers
    for (let i = 0; i < 18; i++) boulder(x + r * cos(i * PI / 9), z + r * sin(i * PI / 9), .2 + .1 * rand(), .16 + .06 * rand(), 6 * rand(), [0xb3aca0, 0x9c948a, 0xc1b5a8][i % 3])
    for (let i = 0; i < 60; i++) {
      const u = x + .86 * r * sqrt((i + .5) / 60) * cos(2.4 * i), v = z + .86 * r * sqrt((i + .5) / 60) * sin(2.4 * i), y = H(u, v), up = .3 + .12 * rand(), s = .05
      petals.face([V(u - .007, y, v), V(u + .007, y, v), V(u, y + up, v)], 0x5d7a35, null, [0, 1, 2])
      for (const t of [0, 1.57]) petals.face([V(u - s * cos(t), y + up + .06, v - s * sin(t)), V(u, y + up - .02, v), V(u + s * cos(t), y + up + .06, v + s * sin(t)), V(u, y + up + .08, v)], [0xe2572a, 0xd9402a, 0xe88432][i % 3])
    }
    // Stones along the drive.
    const [a, b, c] = [[-810.4, 2758.4], [-806, 2767.4], [-802, 2773.4]]
    for (let i = 0; i < 46; i++) { const t = i / 23, [p, q] = t < 1 ? [a, b] : [b, c], k = t % 1; boulder(p[0] + (q[0] - p[0]) * k + 1.9 + .3 * rand(), p[1] + (q[1] - p[1]) * k - .5 + .3 * rand(), .2 + .16 * rand(), .16 + .1 * rand(), 6 * rand(), [0xaaa39a, 0x958f87, 0xb9aa9e][i % 3]) }
  }
  for (const [x, z, h, k] of [...maples, ...yardTrees, ...endTrees]) plants.trees.push([x, z, h, k])
  for (const tree of beltTrees) if (!onShkolnayaPlots(tree[0], tree[1]) && !onShkolnayaFloor(tree[0], tree[1], 1.4) && !roadLookup.blocked(tree[0], tree[1], null, 1.5)) plants.trees.push(tree)
  for (const [x, z, h] of maples) { const y = H(x, z); rod(V(x, y - .1, z), V(x, y + 1.15 + .15 * sin(x), z), .0235 * h, 0xdedbd1) }
  const free = (x, z, margin) => !roadLookup.blocked(x, z, null, margin) && !onShkolnayaFloor(x, z, margin)
  const bush = (x, z, h) => { if (free(x, z, .3 + .5 * h)) plants.shrubs.push(x, H(x, z) - .05 - .1 * h, z, h, 4 + floor(4 * rand()), rand(), rand(), rand()) }
  for (const [x, z, rx, rz, n, high] of [
    [200, 2700, 4, 3, 16, 2.4], [148, 2741, 7, 3, 26, 2.6], [141, 2731, 4, 4, 14, 2.4], [168, 2726, 4, 5, 20, 2.6], [191, 2690, 3, 7, 16, 1.6], [272, 2764, 5, 4, 20, 2.6], [262, 2750, 5, 3, 16, 1.8], [234, 2762, 3, 7, 18, 1.8], [247, 2784, 8, 4, 26, 2.2],
    [-820, 2763, 3, 4, 14, 2.6], [-801, 2766, 4, 4, 14, 1.8], [-826, 2738, 8, 3, 32, 2.8], [-798, 2740, 8, 4, 26, 2.2], [-795, 2652, 7, 1.4, 12, 1.1], [-774, 2645, 2, 7, 14, 1.8], [-808, 2650, 5, 7, 24, 2.4], [-776, 2792, 5, 5, 16, 2], [-826, 2796, 7, 3, 22, 2.4],
  ]) for (let i = 0; i < n; i++) { const t = 2.4 * i, q = sqrt((i + .5) / n); bush(x + rx * q * cos(t), z + rz * q * sin(t), high * (.45 + .55 * rand())) }
  // Mown and trodden grass in the yards, longer along the fences, with dandelions.
  for (const [x0, x1, z0, z1, n, flowersIn] of [[120, 206, 2656, 2748, 6200, 420], [206, 284, 2690, 2796, 5200, 380], [-836, -768, 2750, 2798, 4600, 900], [-822, -750, 2624, 2742, 6400, 620]]) for (let i = 0; i < n + flowersIn; i++) {
    const x = x0 + (x1 - x0) * rand(), z = z0 + (z1 - z0) * rand(), size = rand(), patch = sin(.23 * x + 1.2 * sin(.11 * z)) + cos(.19 * z)
    if (!free(x, z, .2)) continue
    if (i < n) plants.meadow.push(x, H(x, z) - .03, z, .1 + .13 * size + .07 * max(0, patch))
    else if (patch > -.4) dandelion(petals, x, H(x, z), z, i, .9 + .4 * size)
  }

  const masonwork = stone.finish(scene, surface(768, 256, masonry), {}, true)
  masonwork.name = 'shkolnaya masonry'
  const glazing = panes.finish(scene, surface(768, 256, sashes))
  glazing.name = 'shkolnaya windows'
  glazing.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
  glazing.material.userData.homeWindows = 'photo'
}

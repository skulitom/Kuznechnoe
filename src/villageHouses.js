// Wooden village houses with their windows, sheds, fences and garden beds, for the streets beyond the
// old walking limits. A plan gives each house its walls, roof and openings, see shkolnayaPlan.js.
import { dressings, sashes } from './cottagePanes.js'
import { windowAspect } from './windowShadows.js'
import * as T from 'three'
import { away } from './sheet.js'
import { onTrim } from './spatialBatches.js'

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin } = Math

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
// Pale silicate brick below, and plaster with stains and hairline cracks above. Both repeat along a wall.
function render(c, w, h) {
  let seed = 4409
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296, half = h / 2, rows = 48, across = 16
  c.fillStyle = '#b9b5aa'
  c.fillRect(0, half, w, half)
  for (let j = 0; j < rows; j++) for (let i = -1; i < across; i++) {
    const bw = w / across, bh = half / rows, x = (i + (j % 2 ? .5 : 0)) * bw
    c.fillStyle = ['#f1eee6', '#e8e4d9', '#f7f4ed', '#dfdacd', '#ece9e0', '#d5d0c3'][floor(6 * rand())]
    for (const shift of x < 0 ? [0, w] : [0]) c.fillRect(x + shift, half + j * bh, bw - 2, bh - 1.7)
  }
  c.fillStyle = '#efeadf'
  c.fillRect(0, 0, w, half)
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = i % 3 ? 'rgba(96,84,64,.05)' : 'rgba(255,255,250,.10)'
    const r = 2 + 26 * rand() ** 3
    c.beginPath(); c.ellipse(rand() * w, rand() * half, r, r * (.5 + rand()), 3 * rand(), 0, 7); c.fill()
  }
  c.lineWidth = 1.2
  for (let i = 0; i < 16; i++) {
    let x = rand() * w, y = rand() * half
    c.strokeStyle = 'rgba(90,80,64,.32)'
    c.beginPath(); c.moveTo(x, y)
    for (let k = 0; k < 9; k++) c.lineTo(x += 16 * (rand() - .5), y = min(half - 3, y + 14 * rand()))
    c.stroke()
  }
  // Damp rises from the ground, and rain leaves streaks.
  for (const [top, bottom] of [[0, half], [half, h]]) {
    const damp = c.createLinearGradient(0, bottom - .2 * half, 0, bottom)
    damp.addColorStop(0, 'rgba(88,82,62,0)'); damp.addColorStop(1, 'rgba(88,82,62,.34)')
    c.fillStyle = damp
    c.fillRect(0, bottom - .2 * half, w, .2 * half)
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(80,74,60,.05)'; c.fillRect(rand() * w, top + rand() * half * .3, 3 + 9 * rand(), half * (.2 + .4 * rand())) }
  }
}
export const third = (k, l = 0, r = 1, lo = 0, hi = 1) => [[l, lo], [r, lo], [r, hi], [l, hi]].flatMap(([u, v]) => [(k + .004 + .992 * u) / 3, v])
const sashOf = { sash: 0, plain: 1, cross: 2 }
const doorOf = { door: 0x6d4a35, dark: 0x2c2925, green: 0x8a9a8e }

const drawn = new WeakMap()
const pictures = (scene, surface) => drawn.get(scene) ?? drawn.set(scene, [surface(768, 256, masonry), surface(768, 256 * dressings, sashes)]).get(scene)
const coats = new WeakMap()
// The picture of brick and plaster is painted once for all the walls that use it.
export const coatPaint = surface => away(surface, 'coatPaint')(1024, 1024, render)
export const coatPicture = (scene, surface) => coats.get(scene) ?? coats.set(scene, coatPaint(surface)).get(scene)
// The picture holds three and a half metres of height, and gables start again at the eave.
export const mason = (kind, points, from = 0) => points.flatMap(([u, y]) => [u / 4, (kind === 'plaster' ? .503 : .003) + .494 * min(1, (y - from) / 3.6)])
// Pieces of a wall between its openings, as [left, right, low, high].
export function pieces(long, high, holes) {
  const cuts = [...new Set([-long / 2, long / 2, ...holes.flatMap(([u, w]) => [u - w / 2, u + w / 2])])].sort((a, b) => a - b), out = []
  for (let i = 1; i < cuts.length; i++) {
    const [l, r] = [cuts[i - 1], cuts[i]], hole = holes.find(([u, w]) => abs((l + r) / 2 - u) < w / 2)
    if (!hole) out.push([l, r, 0, high])
    else { if (hole[2] > .1) out.push([l, r, 0, hole[2]]); if (hole[3] < high) out.push([l, r, hole[3], high]) }
  }
  return out
}

// One picture of the dressed sashes shared by the village streets and the station.
// Keep each room in a single quad so light and movement continue across its bars.
export function cottageWindows({ Batch, scene, surface }) {
  const panes = new Batch(), rooms = [], aspects = []
  function add(points, kind, row, glow, aspect) {
    const uv = third(sashOf[kind], 0, 1, 1 - (row + .996) / dressings, 1 - (row + .004) / dressings)
    panes.face(points, 0xffffff, uv)
    rooms.push(-.5, .5, glow, .5, .5, glow, .5, -.5, glow, -.5, -.5, glow)
    aspects.push(aspect, aspect, aspect, aspect)
  }
  function finish(name) {
    const glazing = panes.finish(scene, pictures(scene, surface)[1], onTrim)
    glazing.name = name + ' windows'
    glazing.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
    glazing.geometry.setAttribute('roomAspect', new T.Float32BufferAttribute(aspects, 1))
    glazing.material.userData.homeWindows = 'house'
  }
  return { add, finish }
}

// `rand` is the stream of the street that builds, so that its scenery stays the same.
export function village({ H, V, frame, rod, cable, solid, tops, plants, garageBatches, Batch, surface, scene }, rand) {
  const stone = new Batch(), windows = cottageWindows({ Batch, scene, surface })
  // Only streets with brick or plaster pay for its picture.
  let plaster
  const coat = { face: (...face) => (plaster ??= new Batch()).face(...face) }, { boards, metal } = garageBatches
  const at = (x, z, a = 0) => frame(x, H(x, z), z, a)
  const tone = (hex, k) => new T.Color(hex).multiplyScalar(k)
  const quad = ({ local }, l, r, lo, hi, w = 0) => [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)]

  // The lowest 100 of the 640 pixels of the board picture are damp. Keep them at ground
  // level even on two-storey houses. Gables and horizontal timber use only the dry wood.
  const upright = (y, high) => y / max(3, high + .06)
  const turned = (u, long) => .57 + u / max(9.5, long / .8)
  const skin = (f, l, r, lo, hi, colour, w = 0, high = 3, timber = 0) => {
    const x = timber ? lo / 2.4 : l / 2.35, X = timber ? hi / 2.4 : r / 2.35
    const a = timber ? turned(l, timber) : upright(lo, high), b = timber ? turned(r, timber) : upright(hi, high)
    boards.face(quad(f, l, r, lo, hi, w), colour, timber ? [x, a, x, b, X, b, X, a] : [x, a, X, a, X, b, x, b])
  }
  // Brick or plaster.
  const coated = kind => kind === 'brick' || kind === 'plaster'
  function opening(h, f, [u, w, sill, head, kind], deep) {
    const { trim } = h, y = (sill + head) / 2, tall = head - sill
    if (kind in sashOf) {
      f.box(u, y, deep, w + .2, tall + .2, .07, trim)
      const lit = rand(), glow = lit > .62 ? lit : lit * .5
      const row = head > h.eave ? 0 : floor(lit * 53) % dressings
      const aspect = head > h.eave ? 0 : windowAspect(w, tall)
      windows.add(quad(f, u - w / 2, u + w / 2, sill, head, deep + .04), kind, row, glow, aspect)
      f.box(u, sill - .1, deep + .06, w + .3, .05, .16, trim)
      // Old houses have a carved board over the window.
      if (kind === 'sash') { f.box(u, head + .2, deep + .03, w + .34, .16, .08, trim); f.box(u, head + .31, deep + .05, w * .6, .08, .08, trim) }
    } else {
      f.box(u, y, deep - .0275, w + .2, tall + .16, .085, trim)
      skin(f, u - w / 2, u + w / 2, sill, head, tone(doorOf[kind], 1.6), deep + .04)
      f.box(u + w * .36, sill + tall * .48, deep + .07, .05, .16, .05, 0x3a3835)
      if (h.foot < .2) return
      // Steps down to the ground.
      const p = f.local(u, 0, .9), drop = p.y - H(p.x, p.z), n = max(1, ceil(drop / .19))
      for (let j = 0; j < n; j++) f.box(u, -drop * j / n - (drop - drop * j / n + .5) / 2, .16 + .28 * j, w + .5, drop - drop * j / n + .5, .28, [0x9a9080, 0x7f7666][j % 2])
    }
  }
  function wall(h, f, long, holes, end) {
    const { walls, eave, tint } = h, logs = walls === 'logs', high = holes.filter(([, , , head]) => head <= eave)
    for (const [l, r, lo, hi] of pieces(long, eave, high)) {
      if (coated(walls)) { coat.face(quad(f, l, r, lo, hi), tint, mason(walls, [[l, lo], [r, lo], [r, hi], [l, hi]])); continue }
      skin(f, l, r, lo, hi, tone(tint, logs ? .75 : 1.75), 0, eave, walls === 'timber' ? long : 0)
      if (!logs) continue
      // Round logs. They cross at the corners, so those of the end walls lie half a log higher.
      for (let y = end ? .2 : .1, k = 0; y < eave - .06; y += .205, k++) {
        if (y < lo + .02 || y > hi - .02) continue
        // The upper cross logs end under the falling roof. Leave room for
        // their full radius and the underside of the sheets at both ends.
        const pitch = h.knee ? (h.knee[1] + .1) / h.knee[0] : h.rise / (h.d / 2)
        const out = min(.24 + .05 * sin(7 * y + long), end ? (eave - y - .182) / pitch : Infinity)
        rod(f.local(l <= -long / 2 + .01 ? l - out : l, y, 0), f.local(r >= long / 2 - .01 ? r + out : r, y, 0), .112, tone(tint, .86 + .22 * abs(sin(3.7 * k + long + l))))
      }
    }
    const deep = logs ? .12 : .02
    for (const hole of holes) opening(h, f, hole, deep)
  }

  // Painted boards close the gap between the roof sheets and their underside. Mitre
  // the boards at a broken pitch so they keep the same width even on the steep part.
  function verge(f, slope, over, trim, hip) {
    const normals = slope.slice(1).map(([u, y], i) => {
      const [p, h] = slope[i], run = p - u, rise = y - h, length = hypot(run, rise)
      return [rise / length, run / length]
    })
    const foot = slope.map(([u, y], i) => {
      const [x, v] = normals[max(0, i - 1)], [X, V] = normals[i] ?? (hip ? [x, v] : [-x, v])
      const width = .14 / (1 + x * X + v * V)
      return [u - width * (x + X), y - width * (v + V)]
    })
    for (const k of [-1, 1]) {
      const edge = (line, i, out) => f.local(k * line[i][0], line[i][1] + .015, over + out)
      for (let i = 1; i < slope.length; i++) {
        const a = edge(slope, i - 1, .025), b = edge(slope, i, .025), c = edge(foot, i, .025), d = edge(foot, i - 1, .025)
        solid.face([a, b, c, d], trim)
        solid.face([a, b, edge(slope, i, -.025), edge(slope, i - 1, -.025)], trim)
        solid.face([d, c, edge(foot, i, -.025), edge(foot, i - 1, -.025)], tone(trim, .72))
      }
    }
  }

  // The two skylights behind No. 1 on Shkolnaya. Stand the frame clear of the
  // corrugations, measured at right angles to the roof. The section is estimated.
  function skylight(f, u, [p, y], [q, Y], trim) {
    const length = hypot(Y - y, p - q)
    const corner = (x, t, lift) => f.local(u + x, y + (Y - y) * t + lift * (p - q) / length, p + (q - p) * t + lift * (Y - y) / length)
    const rim = (inset, lift) => {
      const w = .4 - inset, lo = .36 + inset / length, hi = .7 - inset / length
      return [corner(-w, lo, lift), corner(w, lo, lift), corner(w, hi, lift), corner(-w, hi, lift)]
    }
    const base = rim(0, 0), top = rim(0, .105), lip = rim(.055, .105), glass = rim(.065, .077)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      solid.face([base[i], base[j], top[j], top[i]], 0x66686a)
      solid.face([top[i], top[j], lip[j], lip[i]], trim)
      solid.face([lip[i], lip[j], glass[j], glass[i]], 0x636566)
    }
    solid.face(glass, 0x39454c)
  }

  // A square brick stove flue. Keep the footprint, the projecting cap and
  // the sooty neck of the plan. The thickness of the lining is estimated.
  function chimney(f, u, v, ridge, slope, soot) {
    const top = ridge + .75, bottom = ridge - slope * (abs(v) + .28) - .08
    tops.flues?.push(f.local(u, top + .17, v))
    const ring = (r, y) => [f.local(u - r, y, v + r), f.local(u + r, y, v + r), f.local(u + r, y, v - r), f.local(u - r, y, v - r)]
    const foot = ring(.28, bottom), shoulder = ring(.28, top - .02), edge = ring(.34, top + .015), cap = ring(.34, top + .08)
    const neck = ring(.17, top + .08), lip = ring(.17, top + .17), mouth = ring(.115, top + .17), inside = ring(.115, top - .12)
    // The brick picture holds five bricks by eighteen courses. Offset each
    // return by half a brick and compensate for the colour of the pale clay.
    const brick = new T.Color(soot ? 0x5a5653 : 0x8f5f49).multiply(new T.Color(1.75, 2.22, 3.2))
    const coping = soot ? 0x474341 : 0x7a4d3a, underside = tone(coping, .7)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, start = i % 2 * .1, join = (a, b) => [a[i], a[j], b[j], b[i]]
      stone.face(join(foot, shoulder), brick, third(1, start, start + .4, 1 - (top - .02 - bottom) / (18 * .08), 1))
      solid.face(join(shoulder, edge), underside)
      solid.face(join(edge, cap), coping)
      solid.face(join(cap, neck), coping)
      solid.face(join(neck, lip), 0x39322e)
      solid.face(join(lip, mouth), 0x49423d)
      solid.face(join(mouth, inside), 0x2c2927)
    }
    solid.face(inside, 0x151413)
  }

  // A house with its foundation, walls, gables, roof and chimneys.
  function house(h) {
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
      if (!logs && !coated(h.walls)) {
        f.box(0, .06, .04, long + .06, .16, .06, trim)
        // Where twin houses meet, one corner board lies over the other.
        for (const [k, thick] of [[-1, .066], [1, .054]]) f.box(k * (long / 2 - .06), eave / 2, thick / 2, .15, eave, thick, h.corner ?? trim)
      }
    }
    // Half of the section, from the eave up to the ridge, as [distance from the ridge line, height].
    const half = d / 2, pitch = knee ? (knee[1] + .1) / knee[0] : rise / half, slopes = [[half + over * (knee ? .3 : 1), eave - pitch * over * (knee ? .3 : 1)], ...knee ? [[half - knee[0], eave + knee[1]]] : [], [0, eave + rise]]
    for (const [f, long, holes, end] of sides) {
      if (!end) continue
      const hip = h.hip && f === sides[2][0] ? h.hip : 0, rim = [[-half, eave], [half, eave], ...knee ? [[half - knee[0], eave + knee[1]]] : [], ...hip ? [[half * hip / rise, eave + rise - hip], [-half * hip / rise, eave + rise - hip]] : [[0, eave + rise]], ...knee ? [[knee[0] - half, eave + knee[1]]] : []]
      const kind = h.gables?.[f === sides[2][0] ? 'left' : 'right']
      for (let i = 2; i < rim.length; i++) {
        const tri = [rim[0], rim[i - 1], rim[i]]
        if (coated(kind)) { coat.face(tri.map(([u, y]) => f.local(u, y, .03)), h.tint, mason(kind, tri, eave), [0, 1, 2]); continue }
        const grain = tri.flatMap(([u, y]) => h.walls === 'timber' ? [y / 2.4, turned(u, long)] : [u / 2.35, .18 + .8 * (y - eave) / max(2.4, rise)])
        boards.face(tri.map(([u, y]) => f.local(u, y, .03)), tone(h.gable, 1.75), grain, [0, 1, 2])
      }
      f.box(0, eave, .06, logs ? d - .22 / pitch : d + .1, .14, .08, trim)
      verge(f, hip ? [...slopes.slice(0, -1), [half * hip / rise, eave + rise - hip]] : slopes, over, trim, hip)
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
        } else garageBatches.cover(on(l, 0), on(r, 0), on(l, 1), h.paint ? tone(h.roof, h.paint) : h.roof)
        solid.face([on(l, 0, .07), on(r, 0, .07), on(r, 1, .07), on(l + (h.hip ? over + .9 : 0), 1, .07)], 0x4e443a)
        if (h.lights && k > 0 && i === 1) for (const u of h.lights) skylight(f, u, slopes[0], slopes[1], trim)
      }
      f.box(0, slopes[0][1] - .05, k * (slopes[0][0] + .01), r - l, .14, .05, trim)
    }
    rod(f.local(l + (h.hip ? over + .9 : 0), eave + rise + .03, 0), f.local(r, eave + rise + .03, 0), .08, tone(h.roof, .8))
    const upperPitch = knee ? (rise - knee[1]) / (half - knee[0]) : pitch
    for (const [u, v] of h.chimneys ?? []) chimney(f, u, v, eave + rise, upperPitch, h.soot)
    return { base, low, sides: { front: [sides[0][0], a], back: [sides[1][0], a + PI], left: [sides[2][0], a + PI / 2], right: [sides[3][0], a - PI / 2] } }
  }

  // The narrow ochre porch beside the enclosed wing at 14 Tsentralnaya
  // and its long brown neighbour on the front. The joinery is inferred.
  function veranda(f, outer, { from, to, out, low, high, trim, tint, side }) {
    const length = to - from, mid = (from + to) / 2
    const left = from + .08, right = to - .08, edge = out - .08
    const stop = right - (side === 'front' ? 1.1 : 0)
    // Keep the decking on the old floor level above the stone base.
    f.box(mid, -.004, out / 2, length, .06, out, 0x594c3c)
    const count = round(out / .17), plank = out / count
    for (let i = 0; i < count; i++)
      f.box(mid, .048, (i + .5) * plank, length, .044, plank - .006, [0x87715b, 0x967f65, 0x8d8069][i % 3])
    f.box(mid, .009, out + .023, length + .05, .123, .058, trim)
    f.box(mid, low - .07, edge, length + .06, .147, .128, trim)
    // End each boarded rail on a post, including the short return to
    // the plaster. The post beyond the opening carries the last rafter.
    const bays = max(1, round((stop - left) / 1.8))
    const posts = Array.from({ length: bays + 1 }, (_, i) => left + i * (stop - left) / bays)
    if (stop < right) posts.push(right)
    for (const u of posts) {
      f.box(u, low / 2, edge, .117, low - .104, .117, trim)
      f.box(u, .151, edge, .153, .17, .153, trim)
      rod(f.local(u, low - .069, edge), f.local(u, high - .054, .02), .045, trim)
    }
    f.box(left, .5, .076, .113, .95, .112, trim)
    for (const y of [.124, .944]) {
      f.box((left + stop) / 2, y, edge, stop - left, .078, .148, trim)
      f.box(left, y, out / 2, .148, .078, out - .16, trim)
    }
    skin(outer, left - mid, stop - mid, .153, .918, tone(tint, 1.6), -.09)
    for (const u of [left, right]) {
      const toward = u === left ? 1 : -1
      rod(f.local(u, low - .606, edge), f.local(u + toward * .511, low - .079, edge), .041, trim)
    }
  }

  // A porch or a lean-to against one side of a house. An open one has posts, a floor and a rail.
  function lean({ base, low: ground, sides }, wing) {
    const { side, from, to, out, high, low, walls, tint, trim, roof, paint, open, front = [], left = [], right = [], foot = .45, over = .22 } = wing
    const [f, a] = sides[side], long = to - from, mid = (from + to) / 2, deep = base - ground + .5
    const face = (u, v, turn) => { const p = f.local(u, 0, v); return frame(p.x, base, p.z, a + turn) }
    const outer = face(mid, out, 0), ends = [[face(from, out / 2, PI / 2), left, 1], [face(to, out / 2, -PI / 2), right, -1]]
    const h = { walls, eave: low, tint, trim, foot }
    if (open && wing.of === 'fourteen') veranda(f, outer, wing)
    else if (open) {
      f.box(mid, .02, out / 2, long, .1, out, 0x8d8069)
      const n = max(1, round(long / 1.9)), post = (u, v, y) => rod(f.local(u, .02, v), f.local(u, y, v), .055, trim)
      for (let i = 0; i <= n; i++) post(from + .08 + (long - .16) * i / n, out - .08, low)
      // The way in is at the far end of the rail.
      const stop = to - .08 - (long > 3.4 ? 1.1 : .02)
      for (const y of [.5, .95]) { rod(f.local(from + .08, y, out - .08), f.local(stop, y, out - .08), .035, trim); rod(f.local(from + .08, y, .1), f.local(from + .08, y, out - .08), .035, trim) }
      skin(outer, -long / 2 + .1, stop - mid, .08, .92, tone(tint, 1.6), -.09)
    } else {
      wall(h, outer, long, front, false)
      for (const [g, holes, k] of ends) {
        const [l, r] = k > 0 ? [high, low] : [low, high], half = out / 2
        boards.face([g.local(-half, 0, 0), g.local(half, 0, 0), g.local(half, r, 0), g.local(-half, l, 0)], tone(tint, 1.75), [-half / 2.35, 0, half / 2.35, 0, half / 2.35, upright(r, high), -half / 2.35, upright(l, high)])
        for (const hole of holes) opening(h, g, hole, .02)
        g.box(k * (half - .06), low / 2, .03, .13, low, .06, trim)
      }
      for (const u of [-long / 2 + .06, long / 2 - .06]) outer.box(u, low / 2, .03, .13, low, .06, trim)
      outer.box(0, low - .06, .05, long + .06, .12, .06, trim)
    }
    // The foundation reaches the lowest corner, as under the house.
    for (const [g, wide] of [[outer, long], [ends[0][0], out], [ends[1][0], out]]) for (let u = -wide / 2; u < wide / 2 - .01; u += 2.4) {
      const r = min(wide / 2, u + 2.4)
      stone.face(quad(g, u, r, -deep, .02, .03), 0xc4bfb2, third(2, 0, (r - u) / 2.4, 0, min(1, deep / 2.4)))
    }
    const l = from - over, r = to + over, drop = (high - low) / out, y = t => low - drop * over + (high - low + drop * over) * t, v = t => (out + over) * (1 - t) + .02
    const on = (u, t, d = 0) => f.local(u, y(t) + .06 - d, v(t))
    garageBatches.cover(on(l, 0), on(r, 0), on(l, 1), paint ? tone(roof, paint) : roof)
    solid.face([on(l, 0, .07), on(r, 0, .07), on(r, 1, .07), on(l, 1, .07)], 0x4e443a)
    f.box((l + r) / 2, y(0) + .01, v(0) + .01, r - l, .12, .04, trim)
    for (const u of [l, r]) rod(on(u, 0, .02), on(u, 1, .02), .05, trim)
  }

  function fence({ points, kind, high, tone: tint, worn, rails, ribs }) {
    for (let i = 1; i < points.length; i++) {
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
        if (ribs) {
          // Folded sheets: every second face catches the light.
          const many = round(l / .13), u = -(Z - z) / run * .06, v = (X - x) / run * .06
          const at = (t, y) => { const e = p(k + (q - k) * t / many, y); if (t % 2) { e.x += u; e.z += v } return e }
          for (let t = 0; t < many; t++) { const s = .3 + .4 * (t * .377 % 1); metal.face([at(t, .1), at(t + 1, .1), at(t + 1, high), at(t, high)], tone(tint, t % 2 ? 1.5 : 1.22), [s, 0, s + .02, 0, s + .02, 1, s, 1]) }
        } else if (kind === 'pillars' || kind === 'sheets') metal.face([p(k, .12), p(q, .12), p(q, high - .06), p(k, high - .06)], kind === 'pillars' ? 0x4d82c4 : tint, [0, 0, l / 2.35, 0, l / 2.35, 1, 0, 1])
        else if (kind === 'planks') {
          boards.face([p(k, .06), p(q, .06), p(q, high - .04 * sin(9 * j)), p(k, high + .05 * sin(5 * j))], new T.Color(tint).multiplyScalar(1.5), [0, 0, l / 2.35, 0, l / 2.35, .5, 0, .5])
          rod(p(k, high * .8), p(q, high * .8), .035, 0x6b6052)
        } else if (kind === 'wire') {
          for (const up of rails ? [.16, .55, .76] : [.1, .4, .7, 1, high - .03]) cable(p(k, up), p(q, up), 0x4d5355)
          if (rails) for (const up of [.36, high - .06]) rod(p(k, up), p(q, up), .045, rails)
        } else if (kind === 'boards') {
          // Wide pointed boards with narrow gaps, on two rails.
          for (const up of [.3, high - .32]) rod(p(k, up), p(q, up), .024, tone(tint, .8))
          const many = round(l / .15)
          for (let t = 0; t < many; t++) {
            const e = u => k + (q - k) * (t + u) / many, [s, m, d] = [e(.06), e(.47), e(.88)], top = high + .03 * (rand() - .5), g = tone(tint, 1.35 + .4 * rand()), x = rand()
            boards.face([p(s, .05), p(d, .05), p(d, top - .06), p(m, top), p(s, top - .06)], g, [x, 0, x + .055, 0, x + .055, .45, x + .03, .47, x, .45], [0, 1, 2, 0, 2, 3, 0, 3, 4])
          }
        }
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
  }

  // Dug earth between two boards.
  function bed([x, z, a, long, wide]) {
    const { on, laid } = at(x, z, a), n = ceil(long / 3)
    for (let i = 0; i < n; i++) {
      const u = long * ((i + .5) / n - .5)
      for (const k of [-1, 1]) laid(u, .04, k * wide / 2, long / n, .24, .04, 0x8b7a62)
      solid.face([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([k, v]) => on(u + k * long / n / 2, .12, v * wide / 2)), 0x4c3d2f)
    }
    // The earth goes down to the ground at the open ends.
    for (const k of [-1, 1]) solid.face([[.12, -1], [.12, 1], [-.06, 1], [-.06, -1]].map(([y, v]) => on(k * long / 2, y, v * (wide / 2 - .02))), 0x4c3d2f)
    for (let u = -long / 2 + .3; u < long / 2; u += .5) { const q = on(u, .1, .5 * (rand() - .5)); plants.meadow.push(q.x, q.y, q.z, .14 + .18 * rand()) }
  }

  // Wooden poles with two wires. The first run follows the road, the others start at its nearest pole.
  function poles(runs, lamps, wire) {
    runs.forEach((run, n) => {
      let last
      run.forEach(([x, z], i) => {
        const [a, b] = run[i + 1] ?? run[i - 1], pole = at(x, z, Math.atan2(b - z, a - x)), high = 8 + .5 * sin(2.3 * i + n), lean = .16 * sin(3 * i + n)
        rod(pole.local(0, -.3, 0), pole.local(.1 * lean, 1.4, 0), .15, 0x9c9488)
        rod(pole.local(.03, .7, .1), pole.local(lean, high, 0), .11, [0x857862, 0x92836a, 0x7a6f5e][(i + n) % 3])
        pole.box(lean, high - .4, 0, .09, .09, 1.2, 0x5f574d)
        const ends = [-.5, .5].map(v => { rod(pole.local(lean, high - .36, v), pole.local(lean, high - .18, v), .035, 0xc9ccc6); return pole.local(lean, high - .17, v) })
        if (last) { const flip = last[0].distanceTo(ends[0]) > last[0].distanceTo(ends[1]); wire(last[0], ends[+flip]); wire(last[1], ends[+!flip]) }
        last = ends
        if (lamps.includes(n + ':' + i)) pole.lamp([lean, high - 1, -.1], [lean, high - .6, -1.8], .86)
      })
      const [x, z] = run[0], from = runs[0].reduce((p, q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < (p[0] - x) ** 2 + (p[1] - z) ** 2 ? q : p)
      if (n && hypot(from[0] - x, from[1] - z) < 90) wire(V(from[0], H(...from) + 7.7, from[1]), V(x, H(x, z) + 7.7, z))
    })
  }

  function finish(name) {
    // Both pictures are drawn once for all the streets.
    const [courses] = pictures(scene, surface)
    if (plaster) plaster.finish(scene, coatPicture(scene, surface), {}, true).name = name + ' brick and plaster'
    const masonwork = stone.finish(scene, courses, {}, true)
    masonwork.name = name + ' masonry'
    windows.finish(name)
  }
  return { stone, coat, mason, at, tone, quad, wall, house, lean, fence, bed, poles, finish }
}

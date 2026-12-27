import { Color } from 'three'
import { along, bend, curve, endPoint, endStations, lid, roofAt } from './carPlan.js'

// Three kinds of wheels, lamps and grilles on one sheet, in cells of 128 pixels.
export const cell = 128
const [steel, , , lamp, square, round, tail, post, slats, mesh, plate, slot] = Array(12).keys()
export function drawParts(g) {
  const { PI, cos, sin } = Math
  const at = (i, draw) => {
    g.save()
    g.translate(i % 4 * cell, Math.floor(i / 4) * cell)
    draw()
    g.restore()
  }
  const box = (x, y, w, h, tint) => { g.fillStyle = tint; g.fillRect(x, y, w, h) }
  const disc = (x, y, r, tint, wide = r) => { g.fillStyle = tint; g.beginPath(); g.ellipse(x, y, wide, r, 0, 0, 2 * PI); g.fill() }
  const fade = (y, h, ...stops) => {
    const fill = g.createLinearGradient(0, y, 0, y + h)
    stops.forEach((c, i) => fill.addColorStop(i / (stops.length - 1), c))
    return fill
  }
  // Pressed steel, slotted trims and alloys share a rolled rim and a recessed
  // hub. Keep the small hardware on the sheet, including the shadow of each lug.
  const alloy = fade(4, 120, '#edf0ef', '#a0a5a9', '#626569', '#c3c6c6')
  function wheel(holes, opening, face = alloy) {
    box(0, 0, cell, cell, '#141519')
    disc(64, 64, 59, alloy)
    disc(64, 64, 56, '#44474b')
    disc(64, 65, 53, fade(12, 106, '#1d2025', '#6d7274', '#d8d8d6'))
    disc(64, 64, 48, face)
    for (let i = 0; i < holes; i++) {
      g.save()
      g.translate(64, 64)
      g.rotate(2 * PI * i / holes)
      opening()
      g.restore()
    }
    disc(64, 64, 25, '#565a60')
    disc(64, 65, 23, fade(42, 46, '#6e7478', '#c5c8c7'))
    for (let i = 0; i < 5; i++) {
      const x = 64 + 17 * sin(2 * PI * i / 5), y = 64 + 17 * cos(2 * PI * i / 5)
      disc(x, y, 4.3, '#353638')
      disc(x, y, 2.6, '#959a9b')
      disc(x, y - 1.3, 1, '#e8e7de', 1.9)
    }
    disc(64, 64, 11, '#44484b')
    disc(64, 63, 9, fade(54, 18, '#eceeef', '#797e82'))
  }
  at(steel, () => wheel(12, () => {
    disc(0, -36, 7, '#a8aaab')
    disc(0, -37, 6.2, '#17181a')
  }, fade(16, 96, '#94989c', '#606467', '#858688')))
  at(1, () => wheel(8, () => {
    box(-6, -47, 12, 15, '#4c4e53')
    box(-5, -45, 10, 14, '#1e2024')
    disc(0, -31, 5, '#1e2024')
  }))
  at(2, () => wheel(6, () => {
    box(-8, -51, 16, 37, '#868a8e')
    box(-6, -50, 12, 34, '#babec1')
    box(-4, -47, 2, 24, '#e1e3e3')
  }, '#222527'))

  // The lamp cells stretch around the wing. Narrow reflectors become round
  // in the glass, with a fluted lens over each indicator and reversing light.
  function lampBowl(x, y, r, w) {
    disc(x, y, r, '#12171b', w)
    disc(x, y, r - 5, fade(y - r, r * 2, '#dbdedd', '#717880', '#e8eae7'), w - 2)
    disc(x, y, r - 11, fade(y - r, r * 2, '#393f43', '#9da4aa', '#f8f7ea'), w - 4)
    disc(x, y, r * .32, '#dfe0cf', w * .33)
    disc(x - 2, y - .45 * r, r * .08, '#ffffffb0', w * .45)
  }
  const amber = ['#8a4114', '#ffb74e', '#c2691d']
  const red = ['#811217', '#e33c32', '#831420']
  const clear = ['#787e80', '#f4f3e7', '#acb1b1']
  function lens(x, y, w, h, tints) {
    box(x, y, w, h, fade(y, h, ...tints))
    for (let k = 2; k < w; k += 5) box(x + k, y, 1, h, '#28190e44')
    box(x, y + 3, w, 2, '#fff8d166')
    box(x, y + h - 4, w, 2, '#29171566')
  }
  at(lamp, () => {
    box(0, 0, cell, cell, '#282b2d')
    box(4, 9, 92, 112, fade(9, 112, '#a3a7a7', '#4f5559', '#c7c9c8'))
    lampBowl(27, 65, 51, 21)
    lampBowl(72, 65, 51, 21)
    lens(99, 9, 26, 112, amber)
  })
  at(square, () => {
    box(0, 0, cell, cell, '#292b2c')
    lens(7, 10, 88, 109, clear)
    lens(98, 10, 27, 109, amber)
  })
  at(round, () => {
    box(0, 0, cell, cell, '#1d1f21')
    lampBowl(62, 70, 55, 36)
    lens(20, 2, 88, 13, amber)
  })
  at(tail, () => {
    box(0, 0, cell, cell, '#421315')
    lens(8, 9, 112, 62, red)
    lens(8, 76, 50, 42, clear)
    lens(62, 76, 58, 42, amber)
  })
  at(post, () => {
    box(0, 0, cell, cell, '#421315')
    lens(8, 9, 112, 49, red)
    lens(8, 63, 112, 25, amber)
    lens(8, 93, 112, 25, clear)
  })
  at(slats, () => {
    box(0, 0, cell, cell, '#17191b')
    for (let i = 0; i < 4; i++) box(18 + i * 31, 0, 3, cell, '#383d40')
    for (let y = 8; y < cell; y += 21) box(0, y, cell, 8, fade(y, 8, '#c2c5c5', '#525559'))
  })
  at(mesh, () => {
    box(0, 0, cell, cell, '#1c1e20')
    for (let i = 0; i < 5; i++) box(0, 12 + i * 26, cell, 5, '#0c0d0e')
  })
  // White takes the paint: a slot below the bonnet, from the middle outwards.
  at(slot, () => {
    box(0, 0, cell, cell, '#ffffff')
    box(0, 0, cell, 7, '#26292b')
    disc(92, 56, 28, '#15171a', 14)
    box(0, 28, 92, 56, '#15171a')
    for (const y of [40, 54, 68]) box(0, y, 94, 5, '#5b6065')
  })
  // The marks stay blank.
  at(plate, () => {
    box(0, 0, cell, cell, '#24272a')
    box(4, 10, 120, 108, fade(10, 108, '#babcba', '#e2e1d9'))
    for (const x of [10, 118]) disc(x, 64, 7, '#575b5e', 1.6)
    box(98, 18, 2, 92, '#55585b')
  })
}

// What a face is made of: a colour, whether the paint goes into it, and a place on the
// sheet. From 2 on, u stands for glass, for paint, for dull parts and for those out of the snow.
export const dull = 6
const matt = (hex, u = dull) => ({ ...new Color(hex), u })
const paint = { r: 1, g: 1, b: 1, dye: 1, u: 4 }, bumper = { ...paint, dye: 2 }, tinted = { ...paint, u: 0 }, white = { r: 1, g: 1, b: 1, u: 0 }
const rubber = matt(0x1f2022, 7), black = matt(0x0b0b0c, 7), seam = matt(0x141516), chrome = matt(0x9a9fa3), pane = { ...matt(0x1a1e21), u: 2 }
export const trim = matt(0x2b2d30)
const patch = (i, s, t) => [(i % 4 + .03 + .94 * s) / 4, 1 - (Math.floor(i / 4) + .97 - .94 * t) / 4]
const { abs, cos, sin, max, min, hypot, PI } = Math
const mix = (a, b, t) => a + (b - a) * t

// Faces in the car's own coordinates: along, up and across. `add` takes one of
// the right side and mirrors it.
class Part {
  faces = []
  put(points, skin, uv) { this.faces.push({ points, skin, uv }) }
  add(points, skin, uv) {
    this.put(points, skin, uv)
    this.put(points.map(([u, h, w]) => [u, h, -w]).reverse(), skin, uv && [...uv].reverse())
  }
  // From one side straight across to the other.
  span(a, b) { this.put([a, b, ...[b, a].map(([u, h, w]) => [u, h, -w])], paint) }
  block([a, b, c], [d, e, f], skin, how = 'add') {
    for (const side of [[4, 5, 7, 6], [1, 0, 2, 3], [6, 7, 3, 2], [5, 1, 3, 7], [0, 4, 6, 2], [0, 1, 5, 4]]) this[how](side.map(i => [i & 1 ? d : a, i & 2 ? e : b, i & 4 ? f : c]), skin)
  }
  // Rings of [radius, depth, skin] around an axis, from the inside out. The last closes in a point.
  turn(place, rings, sides, how) {
    for (let j = 0; j < sides; j++) {
      const a = 2 * PI * j / sides, b = 2 * PI * (j + 1) / sides
      for (let k = 1; k < rings.length; k++) {
        const [r, d, skin] = rings[k - 1], [s, e] = rings[k]
        const points = [place(r, a, d), place(r, b, d), place(s, b, e), place(s, a, e)]
        if (s) this[how](points, skin)
        else this[how](points.slice(0, 3), skin, skin === white ? [[a, .5], [b, .5], [0, 0]].map(([t, q]) => patch(steel, .5 + q * cos(t), .5 + q * sin(t))) : null)
      }
    }
  }
  // Shade across edges of less than 60 degrees, where large faces count for more.
  finish() {
    const corners = new Map(), position = [], normal = [], skins = [], uvs = [], index = []
    for (const face of this.faces) {
      const [a, b, c, d = a] = face.points, [u, v] = [[c, a], [d, b]].map(([p, q]) => p.map((x, i) => x - q[i]))
      face.normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      face.size = hypot(...face.normal)
      face.corners = face.points.map(p => {
        const key = p.reduce((k, x) => k * 12000 + Math.round((x + 3) * 2000), 0)
        if (!corners.has(key)) corners.set(key, { faces: [], made: [] })
        corners.get(key).faces.push(face)
        return corners.get(key)
      })
    }
    for (const { points, normal: n, size, corners, skin, uv } of this.faces) {
      if (size < 1e-7) continue
      const [a, b, c, d] = points.map((p, i) => {
        const { faces, made } = corners[i], m = [0, 0, 0], [s, t] = uv?.[i] ?? [skin.u, p[1]]
        for (const { normal: o, size: other } of faces) if (o[0] * n[0] + o[1] * n[1] + o[2] * n[2] > .5 * size * other) for (let k = 0; k < 3; k++) m[k] += o[k]
        const [x, y, z] = m.map(k => k / hypot(...m)), twin = made.find(q => q.skin === skin && q.s === s && q.t === t && abs(q.x - x) + abs(q.y - y) + abs(q.z - z) < .02)
        if (twin) return twin.id
        made.push({ id: skins.length, skin, s, t, x, y, z })
        position.push(...p)
        normal.push(x, y, z)
        uvs.push(s, t)
        return skins.push(skin) - 1
      })
      if (a !== b && b !== c && c !== a) index.push(a, b, c)
      if (d !== undefined && c !== d && d !== a && a !== c) index.push(a, c, d)
    }
    return { position, normal, skins, uv: uvs, index }
  }
}

// Everything but the wheels. `far` leaves out what is narrower than a pixel from 100 m.
export function shell(body, far) {
  const part = new Part(), { nose, wide, wheel, r, roof, rows, rims, insets, cowl, brow, crown, deck, panes, square, strip, clad, tall, belt } = body
  const arch = r + .05, cap = body.cap, low = rows[0][1]
  const levels = far ? [0, 2, 4, 5, 7] : [...rows.keys()], fronts = far ? [0, .6, .985] : endStations
  // The lid of the boot ends beside the lamps.
  const backs = far ? fronts : [0, .3, .588, .6, .8, .92, .985], sill = levels.indexOf(4)
  // Narrower towards both ends in plan, and round at the corners.
  const flank = (u, h) => {
    let i = 1
    while (i < 7 && along(rims[i], u) < h) i++
    const a = along(rims[i - 1], u), t = max(0, min(1, (h - a) / (along(rims[i], u) - a)))
    return (wide - mix(insets[i - 1][1], insets[i][1], t)) * bend(u)
  }
  // Stations from the nose to the tail: f across the ends, u along the side.
  const stations = fronts.map(f => ({ f, e: 1 })), dip = Math.asin((low - r) / arch)
  for (const e of [1, -1]) {
    if (e > 0) stations.push({ u: nose - cap })
    if (far) stations.push({ u: e > 0 ? cowl[0] - .25 : max(deck[0] + .22, cap - nose + .02) })
    else if (e < 0) for (const u of body.doors) stations.push({ u }, { u: u - .009, shut: true })
    for (let j = 0; j < 10 && !far; j++) {
      // The arch runs straight down below the axle.
      const a = mix(dip, PI - dip, j / 9)
      stations.push({ u: e * wheel + arch * cos(max(0, min(PI, a))), over: r + arch * sin(a), hub: e * wheel, next: j > 0 })
    }
    if (e < 0) stations.push({ u: cap - nose })
  }
  stations.push(...backs.map(f => ({ f, e: -1, shut: f === .588 })).reverse())
  // The points of each station from the underside to the edge of the bonnet.
  const ribs = stations.map(({ f, e, u, over = 0 }) => {
    if (f === undefined) {
      const rib = levels.map(i => { const h = max(over, along(rims[i], u)); return [u, h, flank(u, h)] })
      // The line below the lamps ends here.
      rib[sill] = rib[sill - 1].map((x, i) => mix(x, rib[sill + 1][i], .3))
      return rib
    }
    return levels.map(i => endPoint(body, e, i, f))
  })
  const way = [0]
  for (let j = 1; j < ribs.length; j++) way.push(way[j - 1] + hypot(...ribs[j][sill].map((x, i) => x - ribs[j - 1][sill][i])))
  for (let j = 1; j < ribs.length; j++) {
    const a = stations[j], b = stations[j - 1], p = ribs[j], q = ribs[j - 1], front = j < ribs.length / 2, corner = a.f !== undefined || b.f !== undefined, end = corner || abs(a.u) > wheel
    const from = min(a.f ?? 1, b.f ?? 1), to = max(a.f ?? 1, b.f ?? 1)
    // A picture of the sheet over the stations from lo to hi.
    const print = (i, lo, hi) => {
      const [l, m] = [lo, hi].map(f => way[front ? fronts.indexOf(f) : ribs.length - 1 - backs.indexOf(f)]), [s, t] = [j, j - 1].map(k => (way[k] - l) / (m - l))
      return [i === slot ? tinted : white, [[s, 0], [t, 0], [t, 1], [s, 1]].map(c => patch(i, ...c))]
    }
    for (let k = 1; k < levels.length; k++) {
      const i = levels[k], wing = !corner && i === 4
      let skin = paint, uv
      if (a.shut && i > (corner ? 3 : 1)) skin = seam
      else if (i === 1) skin = square && !clad ? paint : trim
      else if (i === 2) {
        skin = clad ? trim : end && !square ? bumper : paint
        if (!far && !square && front && to <= .6) [skin, uv] = print(mesh, 0, .6)
      } else if (i === 3 && (strip || square && (clad ? end : corner))) skin = trim
      else if (i === 5 && to < 1) {
        if (from >= .6) [skin, uv] = print(front ? body.lamp : tall ? post : tail, .6, .985)
        else if (front) [skin, uv] = print(body.grille, 0, .6)
      }
      part.add([p[k - 1], q[k - 1], q[k + wing], p[k + wing]], skin, uv)
      k += wing
    }
    if (a.next) {
      // A dark lining behind the arch, closed towards the engine, and a plastic lip.
      const deep = ([u, h]) => [u, h, .5], lip = (s, t, d) => { const u = mix(s.hub, s.u, t), h = max(low, mix(r, s.over, t)); return [u, h, flank(u, h) + d] }
      part.add([deep(p[0]), deep(q[0]), q[0], p[0]], black)
      part.add([[a.hub, low, .5], deep(q[0]), deep(p[0])], black)
      if (clad) for (const [s, d, t, o] of [[1, 0, 1, .016], [1, .016, 1.13, .014], [1.13, .014, 1.14, -.004]])
        part.add([lip(a, s, d), lip(b, s, d), lip(b, t, o), lip(a, t, o)], trim)
    }
    // The bonnet and the boot run on below the glass to the ends of both screens.
    const [P, Q] = [p, q].map(rib => rib.at(-1))
    if (Q[0] > cowl[0] - .2 || P[0] < deck[0] + body.wrap) {
      const [R, S] = [P, Q].map(([u, , w]) => [u, lid(body, u, w * .5), w * .5])
      part.add([P, Q, S, R], paint)
      part.span(R, S)
    }
  }
  part.put([[.12 - nose, low, -.5], [nose - .12, low, -.5], [nose - .12, low, .5], [.12 - nose, low, .5]], black)
  part.add([[arch - wheel, low, .5], [wheel - arch, low, .5], [wheel - arch, low, wide - .07], [arch - wheel, low, wide - .07]], black)

  // The windows stand on that ledge and carry the roof. Each post has a foot, a head and
  // the skin of the panel behind it.
  const base = wide - belt, posts = [], rear = tall ? .86 : .93
  const stand = (u, w, U, W, skin) => posts.push({ foot: [u, lid(body, u, w) - .012, w], head: [U, roofAt(body, U, W) - .012, W], skin })
  const screen = (e, f, from, to, wrap, side) => stand(from - e * wrap * curve(f, 3), f * base * bend(from), to - e * .4 * wrap * curve(f, 3), f * roof * .97, side ? paint : pane)
  const steps = far ? [0, 1] : [0, .05, .5, .963, 1]
  for (const f of far ? [0, .93, 1] : [0, .5, .93, 1]) screen(1, f, cowl[0], brow[0], .2, f > .9)
  panes.forEach(([a, b, c, d, door], i) => {
    stand(a, base * bend(a), b, roof, door ? seam : pane)
    stand(c, base * bend(c), d, roof, panes[i + 1]?.length === 4 ? trim : paint)
  })
  for (const f of far ? [1, rear, 0] : [1, rear, body.loads ? .05 : .5, 0]) screen(-1, f, deck[0], crown[0], body.wrap, f > rear || body.loads && f < .1)
  const lean = ({ foot, head }, t) => {
    const p = foot.map((x, i) => mix(x, head[i], t)), bulge = .07 * t * (1 - t)
    if (foot[2] > .7 * base) p[2] += bulge
    else p[0] += bulge * Math.sign(foot[0]), p[1] += bulge
    return p
  }
  const middle = (brow[0] + crown[0]) / 2, inner = ([u, , w], by) => { const U = mix(middle, u, .95), W = w * by; return [U, roofAt(body, U, W), W] }
  for (let j = 1; j < posts.length; j++) {
    const { skin } = posts[j - 1]
    for (let k = 1; k < steps.length; k++) {
      const [s, t] = [steps[k - 1], steps[k]], frame = !far && skin === pane && (k === 1 || k === 4)
      part.add([lean(posts[j], s), lean(posts[j - 1], s), lean(posts[j - 1], t), lean(posts[j], t)], frame ? trim : skin, !frame && skin === pane && [[2, s], [3, s], [3, t], [2, t]])
    }
    const p = posts[j].head, q = posts[j - 1].head
    part.add([p, q, inner(q, .87), inner(p, .87)], paint)
    part.add([inner(p, .87), inner(q, .87), inner(q, .5), inner(p, .5)], paint)
    part.span(inner(p, .5), inner(q, .5))
  }
  if (body.spare) {
    const rings = [[r, 0, rubber], [r, .17, trim], [.9 * r, .2, trim]]
    if (!far) rings.push([.67 * r, .194, white])
    rings.push([0, far ? .2 : .18])
    part.turn((s, a, d) => [.06 - nose - d, 1.02 + s * sin(a), s * cos(a)], rings, far ? 8 : 16, 'put')
  }
  if (far) return part.finish()

  // Each resting blade follows the two lower windscreen panels. Use their
  // actual corners so the blades stay on the glass even on a steep van cab.
  const screenEdges = posts.slice(0, 3).map(post => [lean(post, steps[1]), lean(post, steps[2])])
  for (let j = 0; j < 2; j++) {
    const [[a, A], [b, B]] = screenEdges.slice(j)
    const at = (f, t, lift) => a.map((v, k) =>
      mix(mix(v, A[k], t), mix(b[k], B[k], t), f) + (k === 2 ? 0 : lift))
    const blade = (f, offset) => at(f, .25 - (j + f) * .095 + offset, .006)
    const l = j ? 0 : .21, r = j ? .81 : 1
    part.add([blade(r, 0), blade(l, 0), blade(l, .052), blade(r, .052)], rubber)
    if (!j) part.add([at(.34, -.052, .011), at(.26, -.052, .011), at(.96, .181, .011), at(1, .135, .011)], trim)
  }

  // Mirrors, handles and plates.
  const root = body.mirror, ledge = along(body.edge, root), casing = square ? trim : paint
  const [stern, bow] = [[-.05, 0], [.06, .024]].map(([d, t]) => [[wide - .03, .04 + t], [wide + .155 - t, .04 + t], [wide + .15 - 2 * t, .165 - t], [wide - .03, .165 - 2 * t]].map(([w, h]) => [root + d, ledge + h, w]))
  for (let i = 0; i < 4; i++) part.add([stern[i], stern[(i + 1) % 4], bow[(i + 1) % 4], bow[i]].reverse(), casing)
  part.add([...bow].reverse(), casing)
  // Recess the glass into its rubber seal. Frost follows the edges
  // of the mirror in winter, independently of the height of the car.
  const mirror = stern.map(([u, h, w]) => [u + .005, mix(h, ledge + .102, .16), mix(w, wide + .06, .1)])
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4
    part.add([stern[i], stern[next], mirror[next], mirror[i]], trim)
  }
  part.add(mirror, pane, [[2, 0], [3, 0], [3, 1], [2, 1]])
  part.block([root - .03, ledge - .03, wide - .13], [root + .03, ledge + .06, wide], trim)
  for (const door of body.doors.slice(1)) {
    const u = door + .09, h = along(rims[5], u) - .06, w = flank(u, h)
    // A shadow under the pull, cut to the curve of the door skin.
    const recess = (d, y) => [u + d, h + y, flank(u + d, h + y) + .003]
    part.add([recess(.014, -.017), recess(.136, -.017), recess(.15, .02), recess(0, .02)], trim)
    part.block([u, h, w - .02], [u + .15, h + .026, w + .02], square && !clad ? chrome : casing)
  }
  // The front plate is on the bumper, the rear one between the lamps if there is room.
  const under = rims[4][3], above = rims[5][3]
  const rearPlate = body.spare ? [-1, nose, nose, rims[1][3][1] + .02]
    : [-1, -under[0], -above[0], (under[1] + above[1]) / 2 - .056]
  for (const [e, x, X, h] of [[1, nose, nose, rims[1][0][1] + .02], rearPlate]) {
    const edge = d => [[0, .26], [0, -.26], [.112, -.26], [.112, .26]].map(([H, w]) => [e * ((H ? X : x) + d), h + H, e * w]), face = edge(.008), back = edge(square ? -.065 : -.03)
    part.put(face, white, [[0, 0], [1, 0], [1, 1], [0, 1]].map(c => patch(plate, ...c)))
    for (let i = 0; i < 4; i++) part.put([face[(i + 1) % 4], face[i], back[i], back[(i + 1) % 4]], black)
  }
  // Rails along the roof.
  const spots = [0, .06, .35, .65, .94, 1].map((t, i) => { const u = mix(brow[0] - .22, crown[0] + .12, t); return [u, roofAt(body, u, roof) + (i % 5 ? .055 : -.01)] })
  if (body.rails) for (let i = 1; i < spots.length; i++)
    for (const [w, h, W, H] of [[.015, 0, .012, .025], [.012, .025, -.012, .025], [-.012, .025, -.015, 0]]) {
      const [[a, b], [c, d]] = [spots[i], spots[i - 1]], on = roof - .06
      part.add([[a, b + h, on + w], [c, d + h, on + w], [c, d + H, on + W], [a, b + H, on + W]], trim)
    }
  return part.finish()
}

export function wheels({ wide, wheel, r }, far) {
  const part = new Part(), out = wide - (far ? -.006 : .032)
  const rings = far ? [[r, -.18, rubber], [r, 0, rubber], [.62 * r, .002, chrome], [0, 0]] : [[0, -.19, black], [r, -.19, rubber], [r, -.03, rubber], [.93 * r, -.002, rubber], [.67 * r, -.01, white], [0, -.03]]
  for (const e of [1, -1]) part.turn((s, a, d) => [e * wheel + s * cos(a), r + s * sin(a), out + d], rings, far ? 8 : 16, 'add')
  return part.finish()
}

export function rack(body) {
  const part = new Part(), w = body.roof
  for (const u of [body.brow[0] - .3, body.brow[0] - 1.05]) {
    const h = roofAt(body, u, w)
    part.block([u - .025, h + .1, -w - .04], [u + .025, h + .125, w + .04], trim, 'put')
    part.block([u - .03, h - .03, w - .05], [u + .03, h + .1, w - .01], trim)
  }
  return part.finish()
}

export function towBar({ nose }) {
  const part = new Part()
  part.block([-nose - .1, .33, -.025], [.1 - nose, .38, .025], black, 'put')
  part.block([-nose - .1, .38, -.022], [-nose - .055, .46, .022], chrome, 'put')
  return part.finish()
}

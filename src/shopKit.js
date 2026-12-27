import { lightLevel } from './daylight.js'
import * as T from 'three'
import { inSlices, stepwise } from './frameBudget.js'
import { mains } from './powerCut.js'
import { lamplit } from './roomLamps.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Tools shared by the shops that can be walked into: drawing on canvas,
// fitting out one wall at a time, porch blocks, door leaves and iron scrolls.
export const bright = (r, g = r, b = r) => new T.Color(r, g, b)
const light = bright(1.2), dim = bright(0.5)
const chrome = 0xb9bdbf, wire = 0xe9eae8, iron = 0x2c2826, brass = 0x8c7a4b
const pick = (from, to, t) => from + (to - from) * t
export const cycle = (list, i) => list[((i % list.length) + list.length) % list.length]
export const spread = (l, r, n, draw) => { for (let i = 0; i < n; i++) draw(l + (i + 0.5) * (r - l) / n, i) }

// A wall from l to r with openings in it: whole pieces between them, and
// what is left below and above each one.
export function pierced(l, r, low, high, gaps, put) {
  let start = l
  for (const { left, right, sill = low, top } of [...gaps].sort((a, b) => a.left - b.left)) {
    if (left > start) put(start, left, low, high)
    if (sill > low) put(left, right, low, sill)
    if (top < high) put(left, right, top, high)
    start = right
  }
  if (r > start) put(start, r, low, high)
}

// Which way the goods on a wall look, as `offer` wants it.
export const faces = ({ nx, nd }) => Math.atan2(nx, -nd)

// Work against one wall at a time: t runs to the right as the customer sees
// it, y up from the floor and v out into the room.
export function side({ box, cylinder, produce, panel, sheet, print }, x, d, nx, nd) {
  const at = (t, y, v) => [x - t * nd + v * nx, y, d + t * nx + v * nd]
  const lean = a => (nd ? [-nd * a, 0] : [0, -nx * a])
  const sway = a => (nd ? [0, nd * a] : [-nx * a, 0])
  const turned = (a, b) => (nd ? [a, b] : [b, a])
  const w = {
    at, nx, nd, plain: print.plain, crop: print.crop,
    glow: (pts, color) => print.glow(pts.map(p => at(...p)), color),
    pane: (map, pts) => panel(map, pts.map(p => at(...p))),
    box(t, y, v, w, h, l, color, tilt = 0, roll = 0) {
      const [a, , b] = at(t, y, v), [p, q] = lean(tilt), [r, s] = sway(roll), [i, k] = turned(w, l)
      box(a, y, b, i, h, k, color, 0, p + r, q + s)
    },
    ball(t, y, v, w, h, l, color, tilt = 0, roll = 0) {
      const [a, , b] = at(t, y, v), [p, q] = lean(tilt), [r, s] = sway(roll), [i, k] = turned(w, l)
      produce(a, y, b, i, h, k, color, p + r, q + s)
    },
    rod(t, y, v, r, h, color, tilt = 0, roll = 0) {
      const [a, , b] = at(t, y, v), [p, q] = lean(tilt), [m, s] = sway(roll)
      cylinder(a, y, b, r, h, color, p + m, q + s)
    },
    // A flat or gently folded print, from its top edge down.
    cloth({ map, uv }, rows, color = light, shade) {
      sheet(map, rows.map(points => points.map(p => at(...p))), { uv, color, shade })
    },
    art(id, t, y, v, w, h, color = light) {
      const l = t - w / 2, r = t + w / 2, print1 = typeof id === 'string' ? print.crop(id) : id
      this.cloth(print1, [[[l, y + h / 2, v], [r, y + h / 2, v]], [[l, y - h / 2, v], [r, y - h / 2, v]]], color)
    },
    slats(l, r, low, high) {
      this.art({ map: print.slats, uv: [0, 0, r - l, (high - low) / 0.6] }, (l + r) / 2, (low + high) / 2, 0.014, r - l, high - low)
      for (const u of [l, r]) this.box(u, (low + high) / 2, 0.01, 0.016, high - low, 0.026, 0xc9cac6)
    },
    // An open wire basket or shelf edge, the front and both ends.
    basket(l, r, y, v, h) {
      const fit = (a, b) => ({ map: print.wire, uv: [0, 0, Math.abs(b - a) / 0.2, 1] })
      this.art(fit(l, r), (l + r) / 2, y + h / 2, v, r - l, h)
      for (const u of [l, r]) this.cloth(fit(0, v), [[[u, y + h, 0.02], [u, y + h, v]], [[u, y, 0.02], [u, y, v]]])
      this.box((l + r) / 2, y, v / 2, r - l, 0.008, v, wire)
    },
    // One garment hung facing the room, with the rest of the rail behind it.
    hang(id, t, y, v, wide, tall, { behind = 2, step = 0.035, bulge = 0.045, color = light } = {}) {
      const print1 = print.crop(id), l = t - wide / 2
      this.cloth(print1, [0, 0.13, 0.35, 0.65, 1].map((f, j) => Array.from({ length: 7 }, (_, i) => {
        const s = i / 6, body = Math.sin(Math.PI * s) * (0.5 + 0.5 * Math.min(1, f * 3))
        return [l + s * wide, y - f * tall, v + bulge * body + 0.011 * Math.sin(s * 12 + t * 9 + j) * f]
      })), color)
      for (let k = 1; k <= behind; k++) this.art(id, t + 0.012 * (k % 2 ? 1 : -1), y - tall / 2 - 0.006 * k, v - k * step, wide, tall, dim)
      this.rod(t, y + 0.015, v - 0.012, 0.0055, 0.09, chrome)
    },
    rail(l, r, y, v) {
      this.box((l + r) / 2, y, v, r - l, 0.024, 0.024, chrome)
      for (let u = l + 0.12; u < r; u += 0.6) this.box(u, y, v / 2, 0.02, 0.03, v, chrome)
    },
  }
  return w
}

// Things built to face the front wall, turned to face (nx, nd) instead and
// placed round (x, d).
export function facing(kit, x, d, nx, nd) {
  const w = side(kit, x, d, nx, nd)
  return {
    ...kit,
    box: (u, y, v, w1, h, l, color, angle = 0, tilt = 0, roll = 0) => w.box(u, y, -v, w1, h, l, color, tilt, -roll),
    cylinder: (u, y, v, r, h, color, tilt = 0, roll = 0) => w.rod(u, y, -v, r, h, color, tilt, -roll),
    produce: (u, y, v, a, b, l, color, tilt = 0, roll = 0) => w.ball(u, y, -v, a, b, l, color, tilt, -roll),
    print(id, u, y, v, wide, tall, p = 0, q = -1, color) {
      const [a, , b] = w.at(u, y, -v)
      kit.print(id, a, y, b, wide, tall, -p * nd - q * nx, p * nx - q * nd, color)
    },
  }
}

// A flat print on the porch atlas, repeated over its own size in metres.
export function tiled(faces, uv) {
  return (id, at, wide, deep, color = 0xffffff) => {
    const { box: [x, y, w, h], size: [sw, sh] } = uv(id)
    for (let i = 0; i < wide - 1e-6; i += sw) for (let j = 0; j < deep - 1e-6; j += sh) {
      const a = Math.min(sw, wide - i), b = Math.min(sh, deep - j)
      const u = x + w * a / sw, v = y + h * b / sh
      faces.face([at(i, j), at(i + a, j), at(i + a, j + b), at(i, j + b)], color, [x, y, u, y, u, v, x, v])
    }
  }
}

// Curled iron between two rails, mirrored about the middle of each panel. A
// rail runs between two points on the porch and stands on a foot height at
// each end.
export function scrollRail({ rod, local }, { from, to, foot }) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1])
  const at = (t, y) => local(pick(from[0], to[0], t), pick(foot[0], foot[1], t) + y, pick(from[1], to[1], t))
  const bar = (a, b, r, color = iron) => rod(at(...a), at(...b), r, color)
  for (const y of [0.12, 0.93]) bar([0, y], [1, y], y > 0.5 ? 0.021 : 0.013)
  for (const t of [0, 1]) bar([t, -0.08], [t, 0.96], 0.022)
  const panels = Math.round(long / 0.75)
  for (let k = 0; k < panels; k++) {
    const mid = (k + 0.5) / panels, half = 0.5 / panels
    if (k) bar([k / panels, 0.12], [k / panels, 0.93], 0.011)
    for (const side of [-1, 1]) for (const up of [-1, 1]) {
      // Each scroll unwinds from its eye and meets its twin in the middle.
      const eye = [mid + side * half * 0.52, 0.525 + up * 0.22]
      let last
      for (let i = 0; i <= 15; i++) {
        const turn = i * 0.62, r = 0.03 + 0.0105 * i
        const p = [eye[0] - side * r * Math.cos(turn) / long, eye[1] + up * r * Math.sin(turn) * 0.9]
        if (last) bar(last, p, 0.0085)
        last = p
      }
      bar(last, [mid, 0.525 + up * 0.05], 0.0085)
    }
    bar([mid - 0.02 / long, 0.525], [mid + 0.02 / long, 0.525], 0.02, brass)
  }
}

export function doorBlocks(Batch) {
  const parts = new Batch()
  function block(x, y, z, w, h, l, color) {
    const p = (i, j, k) => [x + i * w / 2, y + j * h / 2, z + k * l / 2]
    const back = [0, 2, 1, 0, 3, 2]
    for (const s of [-1, 1]) {
      parts.face([p(-1, -1, s), p(1, -1, s), p(1, 1, s), p(-1, 1, s)], color, null, s > 0 ? undefined : back)
      parts.face([p(s, -1, 1), p(s, -1, -1), p(s, 1, -1), p(s, 1, 1)], color, null, s > 0 ? undefined : back)
      parts.face([p(-1, s, 1), p(1, s, 1), p(1, s, -1), p(-1, s, -1)], color, null, s > 0 ? undefined : back)
    }
  }
  return { parts, block }
}
export const leafGroup = (root, { x, w }) => {
  const hinge = new T.Group()
  hinge.position.set(x, 0, w)
  root.add(hinge)
  return hinge
}

// Straight steel bars between two rails, on the same terms as a scroll rail.
export function barRail({ rod, local }, { from, to, foot }, color = 0x6d7780) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]), count = Math.max(1, Math.round(long / 0.125))
  const at = (t, y) => local(pick(from[0], to[0], t), pick(foot[0], foot[1], t) + y, pick(from[1], to[1], t))
  for (const y of [0.1, 0.84, 0.95]) rod(at(0, y), at(1, y), y > 0.9 ? 0.024 : 0.016, color)
  for (let i = 0; i <= count; i++) {
    const end = i === 0 || i === count
    rod(at(i / count, end ? 0 : 0.1), at(i / count, end ? 0.95 : 0.84), end ? 0.022 : 0.0095, color)
  }
}

// Flat panes of one material, listed as [x, y, z, width, height, turn], drawn as one.
export function sheets(list, material) {
  return new T.Mesh(mergeGeometries(list.map(([x, y, z, w, h, turn = 0]) => new T.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z))), material)
}

// The warm-up queue prepares geometry, then sends its textures and programs
// to the card. Showing a finished batch before that second step would make
// the walk pay for all the uploads at once.
export function shopRoom(root, fill, range, reach) {
  let inside, started = false, ready = false
  const furnish = stepwise(function* () {
    started = true
    const group = lamplit(new T.Group())
    yield* fill(group) ?? []
    group.visible = false
    root.add(inside = group)
    return inside
  }, root, reach)
  furnish.sent = () => { ready = true }
  function show(distance, close, hidden = false) {
    if (!ready && close) {
      // A jump straight inside can overtake even the nearest room.
      furnish()
      ready = true
    } else if (!started && distance < range ** 2) {
      // The queue can still be busy with another building after a map
      // jump. Give these shelves a turn in the same idle budget meanwhile.
      started = true
      inSlices(furnish.ahead())
    }
    if (inside) inside.visible = ready && !hidden && distance < range ** 2
    return inside?.visible
  }
  return { furnish, show }
}

// The room behind a street door. It is fitted out as someone comes near, or in
// advance, and put away when they leave. From far off only a dim doorway shows, or a dim
// pane in each of the openings listed as [x, y, z, width, height, turn]. How near counts from
// `middle`, in metres along the front, for a house with doors at both ends.
export function shopInside({ scene, local, angle }, { along, sill, room, doors: [{ opening }] }, dusk, furnish, dark = [[
  (opening.left + opening.right) / 2, opening.top / 2, -room.front + 0.01, opening.right - opening.left, opening.top, 0]], middle = 0) {
  const root = new T.Group(), centre = local(along + middle, sill, 0)
  root.position.copy(local(along, sill, 0))
  root.rotation.y = -angle
  scene.add(root)
  const shade = new T.MeshBasicMaterial({ color: dusk }), dim = sheets(dark, shade)
  root.add(dim)
  const range = 54, shop = shopRoom(root, furnish, range, 60 + Math.abs(middle))
  const c = Math.cos(angle), s = Math.sin(angle)
  const panes = dark.map(([x, , z, width, , turn = 0]) => ({ x, z, half: width / 2, nx: Math.sin(turn), nz: Math.cos(turn) }))
  return {
    root, shade,
    furnish: shop.furnish,
    update(eye) {
      const distance = eye.distanceToSquared(centre)
      let close = false, hidden = false
      if (distance < range ** 2) {
        const dx = eye.x - root.position.x, dz = eye.z - root.position.z
        const x = c * dx + s * dz, z = c * dz - s * dx, y = eye.y - root.position.y
        // Finish in one go only on the shop floor or a few steps from a
        // door or window. A long building can span a road behind the shop.
        const floor = y > -1 && y < 4
        close = floor && x > room.left - 0.5 && x < room.right + 0.5 && -z > room.front - 0.5 && -z < room.back + 0.5
        hidden = -z > room.back + 0.5
        for (const pane of panes) {
          const u = x - pane.x, w = z - pane.z
          const out = u * pane.nx + w * pane.nz
          // Even from behind, an end door can give a view into the room.
          if (out < -0.5) continue
          hidden = false
          if (floor && out < 3.5 && Math.abs(u * pane.nz - w * pane.nx) < pane.half + 3) close = true
        }
      }
      dim.visible = !shop.show(distance, close, hidden)
    },
  }
}
// What a lit room and a lit sign look like from outside after dark.
const lamps = { daytime: 0, night: 0.8, evening: 0.62, morning: 0.12 }
export const lamplight = (s, power = mains(s)) => lightLevel(s, lamps) * power
export function litSign(map) {
  const sign = new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0 })
  // Everything in the street is darkened by the hour, in atmosphere.js. A lamp
  // behind the letters is as bright as ever.
  sign.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight += totalEmissiveRadiance * (1. / max(daylight, vec3(.12)) - 1.);
      #include <opaque_fragment>`)
  }
  return sign
}
export const shopGlass = () => new T.MeshBasicMaterial({ color: 0xc4dfe2, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false })

// The four walls of a room in coats of paint, from the skirting up, as a list
// of [top, colour, thickness]. Doors and windows are cut out of the street
// wall. Every wall is divided at the same heights, so that the shading runs on
// from one piece to the next.
export function coatedWalls({ box }, { room: { left, right, front, back }, height }, gaps, coats) {
  const levels = [...new Set([0, 0.1, 0.91, height, ...coats.map(([top]) => top), ...gaps.flatMap(({ low, high }) => [low, high])])].filter(y => y <= height).sort((a, b) => a - b)
  for (const [i, lo] of levels.slice(0, -1).entries()) {
    const hi = levels[i + 1], y = (lo + hi) / 2, tall = hi - lo, [, color, out = 0] = coats.find(([top]) => hi <= top + 1e-9)
    pierced(left, right, 0, 1, gaps.filter(({ low, high }) => low < hi - 1e-9 && high > lo + 1e-9).map(({ left: l, right: r }) => ({ left: l, right: r, top: 1 })),
      (l, r) => box((l + r) / 2, y, front - 0.02 + out / 2, r - l, tall, 0.04 + out, color))
    for (const [x, s] of [[left, -1], [right, 1]]) box(x + s * (0.05 - out / 2), y, (front + back) / 2, 0.1 + out, tall, back - front + 0.1, color)
    box((left + right) / 2, y, back + 0.05 - out / 2, right - left, tall, 0.1 + out, color)
  }
}

// Four plain walls, the ceiling and the skirting of a room with doors in its
// street wall. Upright boxes lose a quarter of their light, so pale walls
// start brighter than they should look.
export function plainWalls({ box, panel, print }, { room, doors, partitions = [] }, high, { floor, ceiling, wall, trim, skirt, shade = bright(1.85) }) {
  const { left, right, front, back } = room, long = back - front, wide = right - left, mid = (left + right) / 2, deep = (front + back) / 2
  panel(floor, [[left, 0.002, back], [right, 0.002, back], [right, 0.002, 0], [left, 0.002, 0]], [0, 0, 1, 1], shade)
  panel(ceiling.map, [[left, high, front], [right, high, front], [right, high, back], [left, high, back]], [0, 0, wide / ceiling.size, long / ceiling.size], ceiling.color)
  for (const [x, out] of [[left, -1], [right, 1]]) box(x + out * 0.05, high / 2, deep, 0.1, high, long + 0.2, wall)
  box(mid, high / 2, back + 0.05, wide, high, 0.1, wall)
  pierced(left, right, 0, high, doors.map(({ opening }) => opening), (l, r, lo, hi) => box((l + r) / 2, (lo + hi) / 2, front - 0.02, r - l, hi - lo, 0.04, wall))
  for (const { opening: { left: l, right: r, top } } of doors) {
    for (const x of [l - 0.035, r + 0.035]) box(x, top / 2, front + 0.008, 0.07, top, 0.016, trim)
    box((l + r) / 2, top + 0.035, front + 0.008, r - l + 0.14, 0.07, 0.016, trim)
  }
  for (const p of partitions) box((p.left + p.right) / 2, high / 2, (p.front + p.back) / 2, p.right - p.left, high, p.back - p.front, wall)
  for (const [x, s] of [[left, 1], [right, -1]]) box(x + s * 0.007, 0.045, deep, 0.014, 0.09, long, skirt)
  const runs = [[left, right, back, -1], ...partitions.flatMap(p => [[p.left, p.right, p.front, -1], [p.left, p.right, p.back, 1]])]
  pierced(left, right, 0, 1, doors.map(({ opening: { left: l, right: r } }) => ({ left: l, right: r, top: 1 })), (l, r) => runs.push([l, r, front, 1]))
  for (const [l, r, d, s] of runs) box((l + r) / 2, 0.045, d + s * 0.007, r - l, 0.09, 0.014, skirt)
}
// One leaf of a pot plant: it leaves the stem at a bearing, rises and then
// droops. A fern's frond is the same with a toothed edge.
export function blade({ sheet, print }, [x, y, d], bearing, long, half, { rise = 0.5, droop = 0.6, color = 0x4c8a3f, teeth = 0, rows = 6 } = {}) {
  const c = Math.cos(bearing), s = Math.sin(bearing), { map, uv } = print.plain
  sheet(map, Array.from({ length: rows + 1 }, (_, i) => {
    const t = i / rows, w = half * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94) ** 0.8) * (teeth && i % 2 ? 1 - teeth : 1)
    const h = y + long * (rise * t - droop * t * t), a = long * t * 0.9
    return [-1, 0, 1].map(k => [x + a * c - k * w * s, h - (k ? 0 : half * 0.18), d + a * s + k * w * c])
  }), { uv, color: new T.Color(color).multiplyScalar(1.25) })
}

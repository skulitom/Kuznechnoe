import * as T from 'three'
import { gloss, merge, plain } from './foodParts.js'

// A telescopic rod with a round "Nevskaya" reel. The grip is at the origin and
// the rod goes up from it. Folded, the joints slide into the first one.
// In winter it is a short one with a foam handle, a small spool and a nod.
const { sin, cos, max, PI } = Math
const joints = 5, joint = .56, foot = .1, folded = .035, sides = 8, eye = joint * .965
export const rodLong = foot + joints * joint
const thickness = y => .0098 - .0082 * (y / rodLong) ** .8
const eyeRadius = k => .0105 - .0016 * k
const eyeDrop = k => thickness(foot + (k + 1) * joint) + eyeRadius(k)
const amber = new T.Color(0x8c5a30), dark = new T.Color(0x2a1a12), honey = new T.Color(0xd9ad62), red = new T.Color(0xc6402c)

// Every point of it says which joint it is on, how far along, and how far out.
let plan
function blank() {
  if (plan) return plan
  const at = [], colors = [], normals = [], index = [], color = new T.Color()
  const add = (k, y, x, z, nx, ny, nz, c) => {
    at.push(k, y, x, z)
    normals.push(nx, ny, nz)
    colors.push(c.r, c.g, c.b)
  }
  for (let k = 0; k < joints; k++) {
    // A narrow brass ferrule and thread binding on each section.
    const wood = amber.clone().lerp(honey, k / joints), binding = k === joints - 1 ? red : dark
    const rows = [[0, wood], [.3, wood], [.6, wood], [.935, wood], [.938, binding],
      [.95, binding], [.956, honey], [.962, binding], [.99, binding], [1, k === joints - 1 ? red : honey]]
    rows.forEach(([f, ink], i) => {
      const y = f * joint, r = thickness(foot + k * joint + y) * (i > 3 ? 1.25 : 1)
      for (let j = 0; j <= sides; j++) {
        const a = j * 2 * PI / sides
        add(k, y, r * sin(a), r * cos(a), sin(a), 0, cos(a), ink)
        if (i && j < sides) {
          const n = at.length / 4 - 1, m = n - sides - 1
          index.push(m, m + 1, n, m + 1, n + 1, n)
        }
      }
    })
    // Wire guides have an open bore, even seen edge on with the rod folded.
    const first = at.length / 4, radius = eyeRadius(k)
    const loop = new T.TorusGeometry(radius, .00135 - k * .00015, 4, 12).rotateX(PI / 2)
    const { position: p, normal: n } = loop.attributes
    for (let i = 0; i < p.count; i++) {
      color.set(n.getZ(i) < -.5 ? 0x46433e : 0x979689)
      add(k, eye + p.getY(i), p.getX(i), p.getZ(i) - eyeDrop(k), n.getX(i), n.getY(i), n.getZ(i), color)
    }
    for (const i of loop.index.array) index.push(first + i)
  }
  return plan = { at, colors, normals, index }
}

// The fittings are turned in millimetres. Keep the indexed rings and share
// the fixed and moving parts separately, so winding only spins one mesh.
const iron = 0x262b2b, pewter = 0x737975, steel = 0xb8bbb1, brass = 0xaf8549
function paint(g, ink) {
  const p = g.attributes.position, colors = new T.BufferAttribute(new Float32Array(3 * p.count), 3), c = new T.Color()
  for (let i = 0; i < p.count; i++) {
    c.set(typeof ink === 'function' ? ink(i, p.getX(i), p.getY(i), p.getZ(i)) : ink)
    colors.setXYZ(i, c.r, c.g, c.b)
  }
  return g.setAttribute('color', colors)
}
function turn(profile, sides = 18) {
  const g = new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(r, y)), sides)
  return paint(g, (i, x, y, z) => {
    const ink = profile[i % profile.length][2]
    return typeof ink === 'function' ? ink(x, y, z) : ink
  })
}
const block = (x, y, z, w, h, d, ink) => paint(new T.BoxGeometry(w, h, d).translate(x, y, z), ink)
const along = (profile, sides) => turn(profile, sides).rotateZ(-PI / 2)
const spoolAt = [.115, -.034], reelAt = [.138, -.064]
const summerLine = 29, winterLine = 17

// The gaps between the spokes show the coils of line wound on the drum.
// One ivory handle on the ice reel, two on the larger centrepin.
function wheel(ice) {
  const rim = ice ? 26 : 45, hub = ice ? 9 : 16, spoke = ice ? 21 : 38
  const front = ice ? -10 : -14, back = ice ? 9 : 9.5, n = ice ? 20 : 28
  const metal = ice ? 0x355467 : 0x424947, lip = ice ? 0x70919e : steel
  const depth = ice ? winterLine : summerLine, count = ice ? 5 : 8
  const coils = Array.from({ length: 11 }, (_, i) => [
    front + 3 + (back - front - 6) * i / 10, depth - .22 * (i % 2), i % 2 ? 0x879684 : 0xc5d1b5,
  ])
  const parts = [
    along([[front, spoke, iron], [front, rim - 2, metal], [front + 1, rim, lip], [front + 3, rim, metal],
      [front + 3, spoke, iron], [front, spoke, iron]], n),
    along([[back - 3, depth - 1, iron], [back - 3, rim - 1, metal], [back - 2, rim, lip], [back, rim - 1, metal], [back, 0, iron]], n),
    along([[front - 5, 0, steel], [front - 5, 4, brass], [front - 4, 5, brass], [front - 3, 6, iron],
      [front - 2, hub - 2, metal], [front, hub, lip], [front + 3, hub, iron]], 16),
    block(front - 5, 0, 0, .3, 1.2, 6.5, iron).rotateX(.45),
    along([[front + 3, 0, iron], [front + 3, hub, 0x414e47], [front + 3, depth - 1, 0x83937d], ...coils], n),
  ]
  for (let i = 0; i < count; i++)
    parts.push(block(front + 1.5, 0, (hub + spoke) / 2, 2.8, ice ? 5 : 8, spoke - hub + 2, metal).rotateX(2 * PI * i / count))
  const end = ice ? -25 : -30.5, r = ice ? 4 : 5.8
  for (const z of ice ? [17] : [-31, 31]) {
    parts.push(along([[end, 0, pewter], [end, 2, brass], [end + .5, r - .8, 0xf3e8c6], [end + 2, r, 0xe0d4b1],
      [front - 4, r * .79, 0xa49477], [front - 3, r, 0xe3d4ad], [front - 2, r, brass], [front, 3.5, iron]], 12).translate(0, 0, z))
  }
  return merge(parts).scale(.001, .001, .001)
}

let handle, drum
function fittings() {
  // Short sections of cork with dark pits and worn seams between them.
  const cork = (x, y, z) => sin(x * .91 + y * 1.37 + z * .71) * cos(y * .41 - z * .91) > .63 ? 0x96693f : 0xc49b69
  handle ??= merge([
    turn([[-235, 0, iron], [-235, 13.5, iron], [-231, 15.5, iron], [-219, 15.5, 0x393e39],
      [-218, 15, brass], [-215, 14.2, iron], [-214, 14.2, cork],
      ...Array.from({ length: 9 }, (_, i) => {
        const y = -186 + 30 * i, r = 15.2 - .8 * ((y + 100) / 150) ** 2
        return [[y - 2, r, cork], [y, r, 0x93683f], [y + 2, r, cork]]
      }).flat(),
      [73, 13.5, cork], [78, 13.3, 0x8c633f], [81, 13.1, cork], [96, 11, cork],
      [98, 11, iron], [101, 12, brass], [104, 12, iron], [106, 12, steel], [115, 12, pewter],
      [117, 11, iron], [159, 11, iron], [161, 12, pewter], [170, 12, steel], [172, 11, brass], [178, 10, iron], [178, 8, iron]]),
    // The shoe clamps to the shaft and joins the stationary back plate.
    block(0, 138, -11, 12, 54, 4, pewter), block(8, 138, -16, 11, 23, 11, iron),
    along([[10, 0, iron], [10, 45, iron], [11, 46.5, pewter], [13, 46.5, steel],
      [14, 45, 0x555f5b], [14, 9, 0x555f5b], [15, 7, brass], [15, 0, pewter]], 28).translate(0, 138, -64),
  ]).scale(.001, .001, .001)
  drum ??= wheel(false)
  return { handle, drum }
}

// The whip and the nod of the winter rod, as [how far up, thickness, colour].
// The nod is a flat strip of spring with a red end, so it can be seen.
const whipFrom = .15, whip = .27, nod = .12, around = 6
const whipAt = [0, .25, .5, .75, .95, .96, .98, 1].map(k =>
  [k * whip, k >= .96 ? .003 : .0036 - .0021 * k, k >= .96 ? red : new T.Color(0x3d6a4c).lerp(honey, .25 * k)])
// A second short band shows up against snow even when a bite pulls the tip down.
const nodAt = Array.from({ length: 11 }, (_, i) => [i / 10 * nod, .0052 - .0022 * i / 10, new T.Color(i === 5 || i > 7 ? 0xe2341c : 0xf0e6cc)])
let grip, spool
function winterFittings() {
  const foam = (x, y, z) => sin(x * 1.51 + y * 1.18 + z * 1.91) * cos(y * .92 - z * 1.31) > .55 ? 0xc8c6ba : 0xede8d9
  const resin = 0x90382b
  grip ??= merge([
    turn([[-85, 0, pewter], [-85, 11, foam], [-78, 14.5, foam], [-60, 15.2, foam], [-20, 15, foam], [30, 15, foam],
      [56, 14.7, foam], [62, 14.2, foam], [68, 12.8, foam], [70, 12.5, 0xc4ab86], [71, 10, brass],
      [73, 10, iron], [77, 10, resin], [80, 9, resin], [88, 9, resin], [89, 9.5, 0xc68658], [91, 9.5, resin],
      [129, 9, resin], [131, 9.5, 0x70251a], [133, 9.5, 0xb86842], [134, 9, resin], [140, 9, resin],
      [144, 8, iron], [148, 8, steel], [152, 7, iron], [153, 3, iron]], 20),
    block(8, 115, -17, 5, 18, 27, resin), block(0, 115, -8, 12, 22, 4, iron),
  ]).scale(.001, .001, .001)
  spool ??= wheel(true)
  return { grip, spool }
}
function winterRod() {
  const { grip, spool } = winterFittings(), group = new T.Group(), rows = [...whipAt, ...nodAt], count = rows.length * (around + 1)
  const geometry = new T.BufferGeometry(), position = new T.BufferAttribute(new Float32Array(3 * count), 3).setUsage(T.DynamicDrawUsage)
  const colors = [], normals = [], index = []
  rows.forEach(([, , c], i) => {
    for (let j = 0; j <= around; j++) {
      const a = j * 2 * PI / around
      colors.push(c.r, c.g, c.b)
      normals.push(sin(a), 0, cos(a))
      const n = i * (around + 1) + j, m = n - around - 1
      if (i && i !== whipAt.length && j < around) index.push(m, m + 1, n, m + 1, n + 1, n)
    }
  })
  geometry.setAttribute('position', position)
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(2 * count), 2))
  geometry.setIndex(index)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, .25, 0), .5)
  const drum = new T.Mesh(spool, gloss())
  drum.position.set(0, ...spoolAt)
  group.add(new T.Mesh(geometry, plain()), new T.Mesh(grip, plain()), drum)
  const guides = [new T.Vector3(0, spoolAt[0], spoolAt[1] + winterLine * .001), new T.Vector3(), new T.Vector3()], tip = guides[2]
  let was = ''
  function pose(bend = 0, x = 0, z = -1, dip = 0) {
    const key = [bend, x, z, dip].map(v => v.toFixed(3)).join()
    if (key === was) return
    was = key
    const far = Math.hypot(x, z) || 1, dx = x / far, dz = z / far
    // Along the whip it leans more and more, and along the nod more still.
    let y = whipFrom, out = 0, lean = 0, n = 0, before = 0
    rows.forEach(([up, thick], i) => {
      const flat = i >= whipAt.length, at = flat ? whip + up : up, step = at - before
      before = at
      if (flat) lean = .95 * bend + dip * up / nod
      else lean = .95 * bend * (up / whip) ** 1.6
      y += step * cos(lean)
      out += step * sin(lean)
      for (let j = 0; j <= around; j++) {
        // The strip is wide across the way it bends, and thin along it.
        const a = j * 2 * PI / around, u = thick * sin(a), v = thick * cos(a) * (flat ? .22 : 1)
        const side = flat ? u : 0, along = flat ? v : 0
        position.setXYZ(n++, dx * (out + along * cos(lean)) - dz * side + (flat ? 0 : u), y - along * sin(lean), dz * (out + along * cos(lean)) + dx * side + (flat ? 0 : v))
      }
      if (i === whipAt.length - 1) guides[1].set(dx * out, y, dz * out)
    })
    tip.set(dx * out, y, dz * out)
    position.needsUpdate = true
  }
  pose()
  return { group, guides, tip, pose, drum, knob: [-.03, ...spoolAt, .017] }
}

// `pose(long, bend, x, z)` pulls it out from 0 to 1 and bends the end of it
// towards a level direction. `guides` are the places that the line goes through.
// `winter(true)` changes it for the short one, which also takes how far the nod
// is down. `knob` is where the reel is held: how far left, up and in front its
// middle is, and how far from that middle the knob goes round.
export function rodModel() {
  const { at, colors, normals, index } = blank(), count = at.length / 4, group = new T.Group(), parts = fittings()
  const geometry = new T.BufferGeometry(), position = new T.BufferAttribute(new Float32Array(3 * count), 3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', position)
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(2 * count), 2))
  geometry.setIndex(index)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, rodLong / 2, 0), rodLong)
  const reel = new T.Mesh(parts.drum, gloss())
  reel.position.set(0, ...reelAt)
  group.add(new T.Mesh(geometry, gloss()), new T.Mesh(parts.handle, plain()), reel)
  const guides = [new T.Vector3(0, reelAt[0], reelAt[1] + summerLine * .001), ...Array.from({ length: joints }, () => new T.Vector3())], tip = guides.at(-1)
  let was = ''
  function pose(long, bend = 0, x = 0, z = -1) {
    const key = [long, bend, x, z].map(v => v.toFixed(3)).join()
    if (key === was) return
    was = key
    const step = folded + (joint - folded) * long, whole = foot + (joints - 1) * step + joint, far = Math.hypot(x, z) || 1
    // Nearly all of the bend is in the thin end.
    const curve = (y, out) => {
      const t = max(0, y) / whole, d = .5 * bend * whole * t ** 2.7
      out.y = y - .62 * d * d / max(.2, y)
      out.x = d * x / far
      out.z = d * z / far
      return out
    }
    const p = {}
    let last
    for (let i = 0; i < count; i++) {
      const k = at[4 * i], y = foot + k * step + at[4 * i + 1]
      // A whole ring of vertices bends together.
      if (y !== last) {
        curve(y, p)
        last = y
      }
      // What is still inside the joint below it does not show.
      position.setXYZ(i, p.x + at[4 * i + 2], p.y, p.z + at[4 * i + 3])
    }
    position.needsUpdate = true
    for (let k = 0; k < joints; k++) {
      const y = foot + k * step + eye
      curve(y, p)
      guides[k + 1].set(p.x, p.y, p.z - eyeDrop(k))
    }
  }
  pose(0)
  const summer = [...group.children]
  let short, cold = false
  function winter(on) {
    if (on === cold) return
    cold = on
    if (on && !short) group.add((short = winterRod()).group)
    for (const part of summer) part.visible = !on
    short.group.visible = on
  }
  return {
    group, winter,
    get guides() { return cold ? short.guides : guides },
    get tip() { return cold ? short.tip : tip },
    get knob() { return cold ? short.knob : [-.034, ...reelAt, .031] },
    pose: (long, bend, x, z, dip) => cold ? short.pose(bend, x, z, dip) : pose(long, bend, x, z),
    wind: angle => { (cold ? short.drum : reel).rotation.x = angle },
  }
}

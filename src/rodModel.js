import * as T from 'three'
import { gloss, merge, oval, part, plain, solid } from './foodParts.js'

// A telescopic rod with a round "Nevskaya" reel. The grip is at the origin and
// the rod goes up from it. Folded, the joints slide into the first one.
// In winter it is a short one with a foam handle, a small spool and a nod.
const { sin, cos, max, PI } = Math
const joints = 5, joint = .56, foot = .1, folded = .035, sides = 7, rings = 6
export const rodLong = foot + joints * joint
const thickness = y => .0098 - .0082 * (y / rodLong) ** .8
const amber = new T.Color(0x8c5a30), dark = new T.Color(0x2a1a12), honey = new T.Color(0xd9ad62), red = new T.Color(0xc6402c)

// Every point of it says which joint it is on, how far along, and how far out.
let plan
function blank() {
  if (plan) return plan
  const at = [], colors = [], normals = [], index = [], color = new T.Color()
  const add = (k, y, x, z, nx, nz, c) => {
    at.push(k, y, x, z)
    normals.push(nx, 0, nz)
    colors.push(c.r, c.g, c.b)
  }
  for (let k = 0; k < joints; k++) {
    for (let i = 0; i < rings; i++) {
      // A dark binding at the top of each joint.
      const y = joint * [0, .3, .6, .93, .93, 1][i], r = thickness(foot + k * joint + y) * (i > 3 ? 1.25 : 1)
      color.copy(i > 3 ? k === joints - 1 ? red : dark : amber).lerp(honey, i > 3 ? 0 : k / joints)
      for (let j = 0; j <= sides; j++) {
        const a = j * 2 * PI / sides
        add(k, y, r * sin(a), r * cos(a), sin(a), cos(a), color)
        if (i && i !== 4 && j < sides) {
          const n = at.length / 4 - 1, m = n - sides - 1
          index.push(m, m + 1, n, m + 1, n + 1, n)
        }
      }
    }
    // The ring that the line runs through, on the underside.
    const r = thickness(foot + (k + 1) * joint), big = .0105 - .0016 * k
    const first = at.length / 4
    for (let j = 0; j <= 10; j++) {
      const a = j * PI / 5, s = sin(a), c = cos(a)
      for (const wide of [.8, 1.12]) add(k, joint * .965, big * wide * s, -r - big + big * wide * c, 0, -1, dark)
      if (j < 10) index.push(first + 2 * j, first + 2 * j + 1, first + 2 * j + 2, first + 2 * j + 1, first + 2 * j + 3, first + 2 * j + 2)
    }
  }
  return plan = { at, colors, normals, index }
}

let handle, drum
function fittings() {
  handle ??= merge([
    solid([[-.235, 0], [-.235, .0135], [-.222, .0155], [-.215, .0145]], 0x2b2f33, 18),
    solid([[-.215, .0142], [-.12, .0152], [.03, .0148], [.085, .0125], [.1, .0108]], (x, y, z) => sin(x * 911 + y * 1377 + z * 713) * cos(y * 417 - z * 907) > .74 ? 0x8a6038 : 0xc89c68, 18),
    solid([[.098, .0108], [.105, .0118], [.17, .0118], [.178, .0104]], 0x9aa2a6, 18),
    // The foot of the reel.
    part(new T.BoxGeometry(.011, .05, .02).translate(0, .138, -.02), 0x7f878b),
    part(new T.CylinderGeometry(.0465, .0465, .004, 28).rotateZ(PI / 2).translate(.012, .138, -.064), 0x84898c),
  ])
  drum ??= merge([
    part(new T.CylinderGeometry(.045, .045, .0035, 28).rotateZ(PI / 2).translate(-.0125, 0, 0), 0x23272b),
    part(new T.CylinderGeometry(.045, .045, .0035, 28).rotateZ(PI / 2).translate(.0075, 0, 0), 0x23272b),
    part(new T.CylinderGeometry(.029, .029, .018, 24).rotateZ(PI / 2).translate(-.0025, 0, 0), 0xc9d6c4),
    ...[-1, 1].map(s => part(new T.CylinderGeometry(.0052, .0066, .017, 12).rotateZ(PI / 2).translate(-.022, 0, .031 * s), 0xe4ddc9)),
    ...[0, 1, 2, 3, 4, 5].map(i => oval(-.0146, .034 * sin(i * PI / 3), .034 * cos(i * PI / 3), .0012, .0062, .0062, 0x8f979b, undefined, .35)),
  ])
  return { handle, drum }
}

// The whip and the nod of the winter rod, as [how far up, thickness, colour].
// The nod is a flat strip of spring with a red end, so it can be seen.
const whipFrom = .15, whip = .27, nod = .12, around = 6
const whipAt = [0, .25, .5, .75, .97, 1].map(k => [k * whip, .0036 - .0021 * k, k > .96 ? red : new T.Color(0x3d6a4c).lerp(honey, .25 * k)])
const nodAt = Array.from({ length: 11 }, (_, i) => [i / 10 * nod, .0052 - .0022 * i / 10, new T.Color(i > 6 ? 0xe2341c : 0xf0e6cc)])
const spoolAt = [.115, -.034]
let grip, spool
function winterFittings() {
  grip ??= merge([
    // Pressed white foam, a little worn, with a cork-coloured collar.
    solid([[-.085, 0], [-.085, .011], [-.078, .0145], [-.06, .0152], [.03, .015], [.062, .0142], [.07, .0125], [.0705, .009]], (x, y, z) => sin(x * 1511 + y * 1177 + z * 1913) * cos(y * 917 - z * 1307) > .55 ? 0xcfcdc2 : 0xefece2, 20),
    solid([[.07, .0088], [.072, .0098], [.14, .0092], [.152, .0068], [.153, 0]], 0x8f3327, 16),
    part(new T.BoxGeometry(.007, .024, .022).translate(0, spoolAt[0], -.014), 0x7c2b20),
  ])
  spool ??= merge([
    ...[-.0085, .0075].map(x => part(new T.CylinderGeometry(.026, .026, .003, 24).rotateZ(PI / 2).translate(x, 0, 0), 0x2b4d7a)),
    part(new T.CylinderGeometry(.017, .017, .015, 20).rotateZ(PI / 2).translate(-.0005, 0, 0), 0xdce4dc),
    part(new T.CylinderGeometry(.0042, .005, .015, 10).rotateZ(PI / 2).translate(-.0175, 0, .017), 0xe4ddc9),
  ])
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
  const guides = [new T.Vector3(0, spoolAt[0] + .018, spoolAt[1] + .012), new T.Vector3(), new T.Vector3()], tip = guides[2]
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
  reel.position.set(0, .138, -.064)
  group.add(new T.Mesh(geometry, gloss()), new T.Mesh(parts.handle, plain()), reel)
  const guides = [new T.Vector3(0, .138, -.04), ...Array.from({ length: joints }, () => new T.Vector3())], tip = guides.at(-1)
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
    for (let i = 0; i < count; i++) {
      const k = at[4 * i], y = foot + k * step + at[4 * i + 1]
      curve(y, p)
      // What is still inside the joint below it does not show.
      position.setXYZ(i, p.x + at[4 * i + 2], p.y, p.z + at[4 * i + 3])
    }
    position.needsUpdate = true
    for (let k = 0; k < joints; k++) {
      const y = foot + k * step + joint * .965
      curve(y, p)
      guides[k + 1].set(p.x, p.y, p.z - thickness(foot + (k + 1) * joint) - .0095)
    }
    tip.z += .0095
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
    get knob() { return cold ? short.knob : [-.034, .138, -.064, .031] },
    pose: (long, bend, x, z, dip) => cold ? short.pose(bend, x, z, dip) : pose(long, bend, x, z),
    wind: angle => { (cold ? short.drum : reel).rotation.x = angle },
  }
}

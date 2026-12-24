import * as T from 'three'
import { gloss, merge, oval, part, plain, solid } from './foodParts.js'

// A telescopic rod with a round "Nevskaya" reel. The grip is at the origin and
// the rod goes up from it. Folded, the joints slide into the first one.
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

// `pose(long, bend, x, z)` pulls it out from 0 to 1 and bends the end of it
// towards a level direction. `guides` are the places that the line goes through.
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
  return { group, guides, tip, pose, wind: angle => { reel.rotation.x = angle } }
}

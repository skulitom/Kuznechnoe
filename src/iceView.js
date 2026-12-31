import * as T from 'three'
import { atOnce } from './frameBudget.js'
import { merge, part } from './foodParts.js'
import { late } from './liquid.js'
import { holeWide, icePlaces, seatBack, seatHigh } from './icePlan.js'

// The holes in the ice, the slush round them that has frozen again, and what
// other anglers have left to sit on. Each place has two meshes: one of solid
// things, and one of loose snow that thins out over the ice.
const { sin, cos, hypot, PI } = Math
// The frozen lake has the colour of the hour and no sun on it, and what lies on
// it has to match. So its light is painted on: a slope to the south-west is
// brighter, and a hollow is darker.
function painted(g) {
  if (!g.attributes.normal) g.computeVertexNormals()
  const { normal: n, color: c } = g.attributes, colors = []
  for (let i = 0; i < n.count; i++) {
    const lit = .74 + .26 * n.getY(i) - .13 * n.getX(i) + .16 * n.getZ(i)
    colors.push(c.getX(i) * lit, c.getY(i) * lit, c.getZ(i) * lit, c.itemSize > 3 ? c.getW(i) : 1)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  for (const name of ['normal', 'uv']) g.deleteAttribute(name)
  if (!g.index) g.setIndex([...Array(n.count).keys()])
  return g
}
const smooth = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
const wave = (a, seed) => .5 + .22 * sin(a * 3 + seed) + .17 * sin(a * 5 + seed * 2.3) + .11 * sin(a * 9 + seed * 4.1)

// The ice cannot be cut, so the water lies a finger above it and the crust
// round it hides the step. `height` is how far the crust stands up.
const water = .012, brink = 32
const crust = [[1, .006], [1.03, .03], [1.12, .75], [1.32, 1], [1.7, .62], [2.3, .34], [3.1, .18], [4, .12], [5.2, .1]]
const thin = [1, 1, 1, 1, 1, 1, .8, .36, 0]
function hole(seed) {
  const at = [], colors = [], index = [], c = new T.Color(), deep = new T.Color(0x04090c), edge = new T.Color(0x24424c), wet = new T.Color(.27, .38, .45), snow = new T.Color(.68, .77, .85), shade = new T.Color(.52, .62, .71)
  const add = (x, y, z, color, there = 1) => {
    at.push(x, y, z)
    colors.push(color.r, color.g, color.b, there)
  }
  add(0, water, 0, deep)
  for (const [k, tone] of [[.62, 0], [.9, .45], [1, 1]]) for (let i = 0; i < brink; i++) {
    const a = i / brink * 2 * PI
    add(holeWide * k * cos(a), water, holeWide * k * sin(a), c.copy(deep).lerp(edge, tone))
  }
  for (let i = 0; i < brink; i++) {
    index.push(0, 1 + (i + 1) % brink, 1 + i)
    for (let r = 0; r < 2; r++) {
      const p = 1 + r * brink, q = p + brink, j = (i + 1) % brink
      index.push(p + i, p + j, q + i, p + j, q + j, q + i)
    }
  }
  const first = at.length / 3
  crust.forEach(([k, high], r) => {
    for (let i = 0; i < brink; i++) {
      const a = i / brink * 2 * PI, rough = wave(a, seed), lumps = wave(a * 2 + r, seed + 7 * r)
      const far = holeWide * (k < 1.1 ? k : 1 + (k - 1) * (.72 + .62 * rough)), up = r < 2 ? water + high * .1 : high * (.022 + .04 * rough) * (.72 + .56 * lumps)
      add(far * cos(a), up, far * sin(a), c.copy(wet).lerp(snow, smooth(r, .6, 2.4)).lerp(shade, r > 2 ? .55 * lumps * (1 - high) : 0), thin[r])
    }
  })
  for (let r = 0; r < crust.length - 1; r++) for (let i = 0; i < brink; i++) {
    const p = first + r * brink, q = p + brink, j = (i + 1) % brink
    index.push(p + i, p + j, q + i, p + j, q + j, q + i)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  g.setIndex(index)
  return painted(g)
}
// Bits of ice that the drill brought up.
function crumbs(seed) {
  const list = []
  for (let i = 0; i < 11; i++) {
    const a = seed * 3 + i * 2.4, far = holeWide * (2.1 + 2.6 * ((i * .618 + seed) % 1)), size = .007 + .011 * ((i * .37 + seed) % 1)
    list.push(part(new T.IcosahedronGeometry(size, 0).scale(1.3, .7, 1).rotateY(a).translate(far * cos(a), size * .35 + .004, far * sin(a)), i % 3 ? 0xd9e3ea : 0xb5ccd8))
  }
  return painted(merge(list))
}

// A sawn round of pine, stood on its end.
function log() {
  const h = seatHigh.log, r = .165, bark = (x, y, z) => {
    const a = Math.atan2(z, x), v = sin(a * 17 + 3 * sin(y * 21)) * sin(y * 37 + a * 5)
    return v > .35 ? 0x4a372b : v > -.3 ? 0x6d4f3b : 0x86624a
  }
  const side = new T.CylinderGeometry(r, r * 1.05, h - .012, 40, 9, true), { position: p } = side.attributes
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .028 * sin(a * 5 + 1) + .018 * sin(a * 11 + p.getY(i) * 9)
    p.setXYZ(i, p.getX(i) * k, p.getY(i) + (h - .012) / 2, p.getZ(i) * k)
  }
  side.computeVertexNormals()
  // Yearly rings, and the crack that opens as it dries.
  const top = new T.RingGeometry(.0001, r * .985, 40, 16).rotateX(-PI / 2), { position: q } = top.attributes
  for (let i = 0; i < q.count; i++) {
    const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + (hypot(q.getX(i), q.getZ(i)) > r * .8 ? .028 * sin(a * 5 + 1) : 0)
    q.setXYZ(i, q.getX(i) * k, h - .012 + .004 * (1 - hypot(q.getX(i), q.getZ(i)) / r), q.getZ(i) * k)
  }
  const face = (x, y, z) => {
    const far = hypot(x, z) / r
    if (far > .1 && Math.abs(z - .22 * x) < .004 && x > 0) return 0x6b4a30
    return far > .93 ? 0x6d4f3b : sin(far * 58) > .25 ? 0xd2ab77 : 0xbd9360
  }
  return merge([part(side, bark), part(top, face)])
}
// The box that every winter angler has: plywood in worn green paint, a padded
// lid, a strap for the shoulder and a little door for the catch.
function box() {
  const w = .43, d = .27, h = seatHigh.box, y = h - .075, paint = (x, up, z) => sin(x * 91 + up * 37) * sin(z * 83 - up * 59) > .86 ? 0x9a8a68 : up < .03 ? 0x33453c : 0x47604f
  const slab = (x, up, z, a, b, c, color) => part(new T.BoxGeometry(a, b, c, 6, 6, 4).translate(x, up, z), color)
  const strap = new T.CatmullRomCurve3([[w / 2 + .006, y - .05, .02], [w / 2 + .05, .2, .05], [w / 2 + .075, .03, .1], [w / 2 + .03, .006, .17], [.1, .006, d / 2 + .1], [-.12, .006, d / 2 + .08], [-w / 2 - .06, .008, d / 2 + .02], [-w / 2 - .05, .15, .04], [-w / 2 - .006, y - .05, .02]].map(p => new T.Vector3(...p)))
  return merge([
    slab(0, y / 2, 0, w, y, d, paint),
    slab(0, y + .012, 0, w + .02, .026, d + .02, 0x3a4f42),
    // The pad is pressed down in the middle.
    part(new T.BoxGeometry(w - .01, .05, d - .01, 12, 2, 8).translate(0, y + .05, 0), (x, up, z) => sin(x * 210) * sin(z * 190) > .8 ? 0x2b2f33 : 0x3b4046),
    slab(-.02, .19, -d / 2 - .003, .15, .1, .008, 0x55705d),
    slab(.045, .19, -d / 2 - .009, .014, .02, .008, 0xb8bcb8),
    ...[-.13, .13].map(x => slab(x, y - .004, d / 2 + .013, .022, .05, .006, 0xaeb3b0)),
    part(new T.TubeGeometry(strap, 44, .009, 5).scale(1, 1, 1), 0x4c4438),
  ])
}
// Snow swept up against the foot of it.
const drift = (r, seed) => {
  const g = new T.RingGeometry(r * .55, r * 2.1, 36, 7).rotateX(-PI / 2), { position: p } = g.attributes, colors = [], c = new T.Color(.67, .755, .83)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), far = hypot(x, z) / r, a = Math.atan2(z, x)
    p.setY(i, .055 * (1 - smooth(far, .75, 1.7)) * (.5 + wave(a, seed)) + .004)
    colors.push(c.r, c.g, c.b, 1 - smooth(far, 1.2, 2 - .3 * wave(a, seed)))
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  g.computeVertexNormals()
  return painted(g)
}
// A fir branch stuck in the ice, so that nobody steps in a hole in the dark.
function twig(seed) {
  const list = [part(new T.CylinderGeometry(.005, .011, .92, 6).translate(0, .45, 0), 0x5b4431)]
  for (let i = 0; i < 15; i++) {
    const up = .2 + .72 * i / 15, long = .3 * (1 - .72 * i / 15) * (.8 + .4 * ((i * .618 + seed) % 1)), a = i * 2.4 + seed, lean = .55 + .3 * (i / 15)
    const spray = new T.ConeGeometry(.055 * long / .2, long, 5, 1).scale(1, 1, .28).translate(0, long / 2, 0).rotateX(PI / 2 - lean).rotateY(a).translate(0, up, 0)
    list.push(part(spray, (x, y, z) => hypot(x, z) > long * .5 ? 0x4c6a42 : 0x2f4a33))
  }
  list.push(part(new T.ConeGeometry(.035, .2, 5).translate(0, .98, 0), 0x3d5a3a))
  return merge(list).rotateZ(.09).rotateX(-.06)
}

const slush = () => new T.MeshBasicMaterial({ userData: late, vertexColors: true, transparent: true, depthWrite: false })

// The fading edge uses four colour channels. One hole gives the renderer
// the right program without building every fishing spot on a summer walk.
export const iceSample = () => new T.Mesh(hole(0), slush())

export const iceView = () => atOnce(iceSpots())

// Pause between holes. The same group can be finished immediately
// when a winter walk starts before the last spot is ready.
export function* iceSpots() {
  const group = new T.Group(), made = {}
  group.name = 'ice-fishing'
  const paint = new T.MeshLambertMaterial({ userData: late, vertexColors: true, side: T.DoubleSide })
  const powder = slush()
  const seat = { log, box }
  for (const [n, { level, holes, twig: [tx, tz] }] of icePlaces.entries()) {
    const [ox, oz] = holes[0], parts = [], snow = [], set = (g, x, z, yaw = 0, to = parts) => to.push(g.clone().rotateY(yaw).translate(x - ox, 0, z - oz))
    for (const [i, [x, z, kind, yaw]] of holes.entries()) {
      const seed = 1.7 * i + 3.1 * n
      set(hole(seed), x, z, 0, snow)
      set(crumbs(seed), x, z, 0, snow)
      yield
      if (!kind) continue
      const sx = x + seatBack * sin(yaw), sz = z + seatBack * cos(yaw)
      set(made[kind] ??= seat[kind](), sx, sz, yaw)
      set(drift(kind === 'log' ? .17 : .21, seed), sx, sz, 0, snow)
      yield
    }
    set(twig(n), tx, tz)
    set(drift(.07, n), tx, tz, 0, snow)
    const things = new T.Mesh(merge(parts), paint), loose = new T.Mesh(merge(snow), powder)
    things.castShadow = things.receiveShadow = true
    for (const mesh of [loose, things]) {
      mesh.position.set(ox, level, oz)
      group.add(mesh)
    }
    yield
  }
  return group
}

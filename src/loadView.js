import * as T from 'three'
import { pieces } from './pickerModel.js'
import { loadHomes } from './loadPlan.js'

const { PI, cos, sin, hypot, atan2 } = Math
const sides = [-1, 1], steel = 0x51585a, rust = 0x7d4630, rubber = 0x2a2b2c

// A planked lid, skids underneath, two diagonal timber braces and the nail heads.
function crate({ width: w, depth: d, h }) {
  const { slab, rod, finish } = pieces(), batten = 0xac865d, edge = 0x886543
  slab(0x60482f, 0, h / 2, 0, w - .07, h - .14, d - .1)
  const count = Math.ceil(h / .15), high = (h - .14) / count
  for (let i = 0; i < count; i++) slab([0x9a734f, 0x926e48, 0xa07d54][i % 3], 0, .07 + high * (i + .5), 0, w - .045, high - .007, d - .07)
  for (let i = 0; i < 6; i++) slab(i % 2 ? batten : 0x98734e, 0, h - .036, d * ((i + .5) / 6 - .5), w, .069, d / 6 - .005)
  for (const side of sides) {
    const x = side * (w / 2 - .07), z = side * (d / 2 - .019)
    slab(edge, x, .037, 0, .13, .074, d - .03)
    slab(batten, x, h / 2, 0, .12, h - .14, d)
    slab(batten, 0, h / 2, z, hypot(w - .29, h - .26), .11, .036, side * atan2(h - .26, w - .29))
    for (const sign of sides) for (const y of [.145, h - .145]) rod(steel, [sign * x, y, z], [sign * x, y, z + side * .024], .011)
  }
  return finish()
}

function barrow() {
  const { rod, slab, finish } = pieces()
  // Open tray with a rolled lip, two steel stays either side of the axle.
  slab(0x623d2e, -.18, .333, 0, .67, .04, .51)
  for (const s of sides) {
    const z = s * .266
    slab(rust, -.18, .47, z, .78, .3, .029)
    slab(0x884932, -.18 + s * .352, .47, 0, .034, .305, .51, -.25 * s)
    rod(0xa5775c, [-.58, .622, z], [.22, .622, z], .018)
    rod(steel, [-.61, .18, z * .5], [.79, .617, z], .022)
    rod(rubber, [.58, .55, z * .92], [.79, .617, z], .033)
    rod(steel, [.025, .35, z * .8], [.14, .02, z * .8], .02)
    rod(steel, [.14, .02, z * .8], [.26, .435, z * .8], .018)
  }
  rod(steel, [-.61, .185, -.16], [-.61, .185, .16], .028)
  return finish()
}

function wheel() {
  const { rod, ring, finish } = pieces()
  ring(rubber, 0, 0, 0, .132, .054)
  rod(0x8e938f, [0, 0, -.047], [0, 0, .047], .1, .1, 18)
  for (let i = 0; i < 5; i++) {
    const x = .064 * sin(i * 2 * PI / 5), y = .064 * cos(i * 2 * PI / 5)
    rod(steel, [x, y, -.05], [x, y, .05], .015)
  }
  return finish()
}

function body(home) {
  if (home.kind === 'crate') return crate(home)
  if (home.kind === 'barrow') return barrow()
  const { rod, slab, turn, finish } = pieces()
  if (home.kind === 'tyre') {
    turn(rubber, 0, 0, 0, [[.19, .16], [.19, .02], [.21, 0], [.32, 0], [.36, .03], [.36, .15], [.32, .18], [.21, .18], [.19, .16]], 1, 22)
  } else if (home.kind === 'chair') {
    const white = 0xe8eaea
    slab(white, 0, .42, 0, .44, .04, .44)
    slab(white, 0, .714, -.2, .44, .435, .04)
    for (const x of [-.19, .19]) for (const z of [-.19, .19]) rod(white, [x, 0, z], [x, z > 0 ? .42 : .6, z], .018, .024)
  } else if (home.kind === 'table') {
    slab(0xe3e6e8, 0, .66, 0, 1, .05, .7)
    slab(0xd8dcdf, 0, .5, .34, 1, .3, .02)
    slab(0x6f6a62, 0, .33, 0, .7, .66, .4)
  } else {
    const lying = home.kind === 'drum', r = lying ? .29 : .275, h = lying ? 1 : .85
    rod(home.tint ?? rust, [0, .01, 0], [0, h - .01, 0], r - .014, r - .014, 20)
    for (const y of [.017, h * .32, h * .68, h - .017]) rod(0x4b443c, [0, y - .017, 0], [0, y + .017, 0], r, r, 20)
    rod(0x393d39, [0, h - .014, 0], [0, h + .002, 0], r - .034, r - .034, 20)
    rod(0x948778, [.15, h, 0], [.15, h + .017, 0], .035)
    if (lying) return finish().translate(0, -.5, 0).rotateZ(-PI / 2)
  }
  return finish()
}

export function loadView(scene, ground) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true }), shapes = new Map()
  const put = (root, key, build) => {
    if (!shapes.has(key)) shapes.set(key, build())
    const mesh = new T.Mesh(shapes.get(key), mat)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
    return mesh
  }
  const items = loadHomes.map(home => {
    const root = new T.Group(), { kind, width, turn } = home
    scene.add(root)
    const mesh = put(root, kind + (home.tint ?? width), () => body(home))
    let rolling
    if (kind === 'drum') {
      mesh.position.y = .29
      rolling = mesh
    } else if (kind === 'barrow') {
      rolling = put(root, 'wheel', wheel)
      rolling.position.set(-.61, .185, 0)
    }
    // A wheel and both stays should rest on the slope. Take the grade
    // across the contact points only when the load actually moves.
    const c = cos(turn), t = sin(turn), length = width * .42, half = home.depth * .42
    const place = (x, y, z) => {
      const rise = (u, v) => ground(x + c * u - t * v, z + t * u + c * v)
      const pitch = atan2(rise(length, 0) - rise(-length, 0), length * 2)
      const tilt = atan2(rise(0, -half) - rise(0, half), half * 2)
      root.rotation.set(tilt, -turn, pitch, 'YXZ')
      root.position.set(x, y, z)
    }
    place(home.x, ground(home.x, home.z), home.z)
    return { home, root, rolling, place }
  })
  return (loads, seen) => {
    for (const [i, b] of loads.entries()) {
      const { home, root, rolling, place } = items[i]
      root.visible = seen(b, 170)
      if (!root.visible) continue
      if (root.position.x !== b.x || root.position.z !== b.z || root.position.y !== b.y) place(b.x, b.y, b.z)
      if (!rolling) continue
      const x = b.x - home.x, z = b.z - home.z
      // The hub follows travel along the handles, the drum turns across its axis.
      if (b.kind === 'barrow') rolling.rotation.z = -(x * b.s + z * b.c) / .185
      else rolling.rotation.x = (z * b.s - x * b.c) / .29
    }
  }
}

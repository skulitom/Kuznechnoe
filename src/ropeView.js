import * as T from 'three'
import { knotOf, tight } from './belay.js'

// The ropes that hang down the rocks: two turns round the tree, over the ground to the edge and down,
// with a knot every 35 cm and what is left of it in loose turns at the foot. A new one runs out over
// the ground and falls.
const { abs, ceil, cos, hypot, max, min, PI, sin } = Math
const thick = .0065, sides = 6, seen = 110
// Metres of rope in one repeat of its pattern.
const plait = .075

// Red braid with dark flecks, as it is sold for climbing.
function braid() {
  const canvas = document.createElement('canvas'), size = 32
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')
  g.fillStyle = '#c8452c'
  g.fillRect(0, 0, size, size)
  for (const [color, from, step] of [['#a93620', 0, 4], ['#2c2f36', 6, 16], ['#e9c86a', 14, 32]]) {
    g.strokeStyle = color
    g.lineWidth = step === 4 ? 1 : 2.6
    for (let i = from - size; i < 2 * size; i += step) for (const way of step === 4 ? [1, -1] : [1]) {
      g.beginPath()
      g.moveTo(i, way > 0 ? 0 : size)
      g.lineTo(i + size, way > 0 ? size : 0)
      g.stroke()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
let paint
export const ropePaint = () => paint ??= new T.MeshLambertMaterial({ map: braid(), userData: { unpainted: true } })

// A tube along points, with `u` round it and `v` along. `at` is how much rope there is up to each point.
export function strand(points, radius = thick, n = sides) {
  const count = points.length, position = new Float32Array(3 * count * (n + 1)), normal = new Float32Array(3 * count * (n + 1)), uv = new Float32Array(2 * count * (n + 1)), index = [], at = [0]
  const way = new T.Vector3(), side = new T.Vector3(1, 0, 0), over = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3()
  for (let i = 0; i < count; i++) {
    a.copy(points[max(0, i - 1)])
    b.copy(points[min(count - 1, i + 1)])
    way.subVectors(b, a).normalize()
    // Carried along from the point before, so that the tube does not twist.
    side.addScaledVector(way, -side.dot(way))
    if (side.lengthSq() < 1e-4) side.set(way.z, 0, -way.x).addScaledVector(way, -(side.x * way.x + side.z * way.z))
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0).addScaledVector(way, -way.x)
    side.normalize()
    over.crossVectors(way, side)
    if (i) at.push(at[i - 1] + a.copy(points[i]).distanceTo(points[i - 1]))
    for (let j = 0; j <= n; j++) {
      const w = 2 * PI * j / n, x = cos(w), y = sin(w), k = i * (n + 1) + j, p = points[i]
      const nx = side.x * x + over.x * y, ny = side.y * x + over.y * y, nz = side.z * x + over.z * y
      normal.set([nx, ny, nz], 3 * k)
      position.set([p.x + radius * nx, p.y + radius * ny, p.z + radius * nz], 3 * k)
      uv.set([j / n, at[i] / plait], 2 * k)
      if (i && j < n) index.push(k - n - 1, k - n, k, k, k - n, k + 1)
    }
  }
  return { position, normal, uv, index, at }
}

// Everything of one rope in a single mesh, its triangles in the order in which it runs out.
export function ropeShape({ rope, path, r = .12 }) {
  const { dx, dz } = path, line = [], middle = { x: rope.x, z: rope.z }
  // Round the trunk, a little lower with every turn, and out at the front.
  const wide = r + thick * 1.2, turns = 2.25, steps = ceil(turns * 18)
  for (let i = 0; i <= steps; i++) {
    const w = 2 * PI * turns * (i / steps - 1), c = cos(w), k = sin(w)
    line.push(new T.Vector3(middle.x + wide * (dx * c - dz * k), rope.y + .05 * (.5 - i / steps), middle.z + wide * (dz * c + dx * k)))
  }
  const tie = line.at(-1).clone(), first = path.points[0]
  for (const p of path.points) if (hypot(p.x - first.x, p.z - first.z) > .05 || abs(p.y - first.y) > .05) line.push(new T.Vector3(p.x, p.y, p.z))
  // What is left over lies in loose turns.
  const { end } = path, loops = end.landed ? min(5, path.spare / 1.15) : 0
  if (loops > .4) for (let i = 1, n = ceil(loops * 14); i <= n; i++) {
    const w = 2 * PI * loops * i / n, wobble = .17 + .025 * sin(2.6 * w) + .02 * sin(.7 * w + 1)
    line.push(new T.Vector3(end.x + dx * (.2 - .2 * cos(w) * (wobble / .17)) + dz * wobble * sin(w), end.y + .004 + .011 * w / (2 * PI) + .006 * abs(sin(3 * w)), end.z + dz * (.2 - .2 * cos(w) * (wobble / .17)) - dx * wobble * sin(w)))
  }
  const tube = strand(line), balls = [{ p: tie, r: .021, at: 0 }, ...path.knots.map(p => ({ p, r: .0185 }))]
  if (!end.landed) balls.push({ p: end, r: .026 })
  const ball = new T.IcosahedronGeometry(1, 1), corners = ball.attributes.position.count, tubes = tube.position.length / 3, total = tubes + balls.length * corners
  const position = new Float32Array(3 * total), normal = new Float32Array(3 * total), uv = new Float32Array(2 * total), pieces = []
  position.set(tube.position)
  normal.set(tube.normal)
  uv.set(tube.uv)
  for (let i = 1; i < line.length; i++) pieces.push({ at: tube.at[i], index: tube.index.slice((i - 1) * 6 * sides, i * 6 * sides) })
  let near = steps
  balls.forEach(({ p, r: size, at }, n) => {
    if (at === undefined) {
      const far = i => hypot(line[i].x - p.x, line[i].y - p.y, line[i].z - p.z)
      while (near < line.length - 1 && far(near + 1) <= far(near)) near++
      at = tube.at[near]
    }
    const start = tubes + n * corners, g = ball.attributes.position.array
    for (let i = 0; i < corners; i++) {
      const x = g[3 * i], y = g[3 * i + 1], z = g[3 * i + 2]
      normal.set([x, y, z], 3 * (start + i))
      position.set([p.x + size * x, p.y + size * 1.25 * y, p.z + size * z], 3 * (start + i))
      uv.set([x * .8, y * .35 + n * .37], 2 * (start + i))
    }
    pieces.push({ at, index: Array.from({ length: corners }, (_, i) => start + i) })
  })
  pieces.sort((a, b) => a.at - b.at)
  const g = new T.BufferGeometry(), index = [], marks = []
  for (const piece of pieces) {
    for (const i of piece.index) index.push(i)
    marks.push([piece.at, index.length])
  }
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeBoundingSphere()
  // How many corners to draw while only so many metres have run out.
  g.userData.upTo = length => {
    let low = 0, high = marks.length
    while (low < high) {
      const m = (low + high) >> 1
      if (marks[m][0] <= length) low = m + 1
      else high = m
    }
    return low ? marks[low - 1][1] : 0
  }
  g.userData.whole = tube.at.at(-1)
  return g
}
// How much of a rope is out some time after it was thrown: over the ground first, then it falls.
export const thrown = (age, tied) => tied * min(1, age / .4) + 4.9 * max(0, age - .35) ** 2

export function ropeView(scene) {
  const shown = new Map()
  let begun = false
  // While a friend is tied to one, only its upper part lies there, as far as the edge: `tied` has those.
  return function show(hung, eye, time, tied = []) {
    for (const [way, mesh] of shown) if (!hung.includes(way)) {
      scene.remove(mesh)
      mesh.geometry.dispose()
      shown.delete(way)
    }
    let moving = false
    for (const way of hung) {
      let mesh = shown.get(way)
      const { path, rope } = way, far = eye ? hypot(eye.x - rope.x, eye.y - rope.y, eye.z - rope.z) : 0
      if (!mesh) {
        // Nobody is there to see how the far ones were tied.
        mesh = new T.Mesh(ropeShape(way), ropePaint())
        mesh.name = 'rope'
        mesh.userData.loose = true
        mesh.userData.born = begun && far < seen ? time : -Infinity
        mesh.castShadow = mesh.receiveShadow = true
        scene.add(mesh)
        shown.set(way, mesh)
      }
      mesh.visible = far < seen + path.drop
      const { upTo, whole } = mesh.geometry.userData, edge = path.tied + .1 + 2 * PI * way.r * 2.25, out = thrown(time - mesh.userData.born, edge)
      if (out < whole) {
        moving = true
        mesh.geometry.setDrawRange(0, upTo(out))
      } else mesh.geometry.setDrawRange(0, tied.includes(way.id) ? upTo(edge) : Infinity)
    }
    begun = true
    return moving
  }
}

// The rope that a friend holds, see belay.js: out of a coil through both hands, over the edge and tight
// down to whoever is tied in. `at(p)` is where somebody is drawn, and `hands(p, at)` their two hands.
const most = 96
export function tautView(scene, faces) {
  const shown = new Map(), bend = new T.IcosahedronGeometry(1, 1).scale(.026, .036, .026)
  function build() {
    const g = new T.BufferGeometry(), index = [], n = sides + 1
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(name, new T.BufferAttribute(new Float32Array(most * n * size), size).setUsage(T.DynamicDrawUsage))
    for (let i = 1; i < most; i++) for (let j = 0; j < sides; j++) {
      const k = i * n + j
      index.push(k - n, k - n + 1, k, k, k - n + 1, k + 1)
    }
    g.setIndex(index)
    const mesh = new T.Mesh(g, ropePaint()), knot = new T.Mesh(bend, ropePaint())
    mesh.name = 'tight rope'
    mesh.userData.loose = true
    mesh.frustumCulled = false
    mesh.castShadow = true
    mesh.add(knot)
    scene.add(mesh)
    return { mesh, knot, ways: [{}, {}] }
  }
  // Where it touches the rock is only asked again after a hand's breadth.
  function way(kept, path, to) {
    if (!kept.line || hypot(kept.x - to.x, kept.y - to.y, kept.z - to.z) > .12) Object.assign(kept, { x: to.x, y: to.y, z: to.z, line: tight(path, to, faces) })
    return [...kept.line.slice(0, -1), to]
  }
  return function show(strung, at, hands) {
    for (const [id, { mesh }] of shown) if (!strung.some(rope => rope.id === id)) {
      scene.remove(mesh)
      mesh.geometry.dispose()
      shown.delete(id)
    }
    for (const { id, path, top, p, climber } of strung) {
      const feet = at(p), both = hands(p, feet)
      if (!both) continue
      let rope = shown.get(id)
      if (!rope) shown.set(id, rope = build())
      const { mesh, knot, ways } = rope, [guide, brake] = both, { lip } = path, X = brake.x - feet.x, Z = brake.z - feet.z
      // What is left lies at their feet.
      const line = [], coil = { x: feet.x + 1.5 * X, y: feet.y + .012, z: feet.z + 1.5 * Z }
      for (let i = 0; i <= 26; i++) {
        const w = i / 26 * 4 * PI, r = .17 + .02 * sin(2.3 * w)
        line.push({ x: coil.x + r * cos(w), y: coil.y + .012 * i / 26 + .006 * abs(sin(3 * w)), z: coil.z + r * sin(w) })
      }
      for (const [k, h] of [[.25, .12], [.12, .5]]) line.push({ x: brake.x + k * (coil.x + .17 - brake.x), y: feet.y + h, z: brake.z + k * (coil.z - brake.z) })
      line.push(brake, guide)
      if (climber) {
        const place = at(climber), end = knotOf(path, place), fists = climber.fists ?? []
        // Up from the foot of the rock it goes the same way.
        line.push(...top ? [lip] : way(ways[1], path, guide).reverse(), ...way(ways[0], path, fists[0] ?? end).slice(1), ...fists.length ? [...fists.slice(1), end] : [])
        knot.position.copy(end)
      } else if (top) line.push(lip)
      else line.push(path.knots.reduce((a, b) => abs(b.y - feet.y - .9) < abs(a.y - feet.y - .9) ? b : a))
      knot.visible = !!climber
      // Never more than there is room for.
      while (line.length > most) line.splice(line.length >> 1, 1)
      const tube = strand(line), { attributes } = mesh.geometry, whole = tube.at.at(-1) / plait
      // The pattern stays with the climber, and so the rope is seen to run through the hands.
      for (let i = 1; i < tube.uv.length; i += 2) tube.uv[i] -= whole
      for (const name of ['position', 'normal', 'uv']) {
        attributes[name].array.set(tube[name])
        attributes[name].needsUpdate = true
      }
      mesh.geometry.setDrawRange(0, (line.length - 1) * sides * 6)
    }
  }
}

import * as T from 'three'
import { furniture } from './flatPlan.js'
import { camera, remote } from './flatToys.js'
import { homes, long, thick, wide } from './fortPlan.js'

// The six cushions of the corner sofa, wherever they are: on the sofa, in somebody's arms or built
// into a house. They are drawn in their places on the sofa. Whoever moves one moves its points, so
// the light of the room falls on it where it is now, and all of them stay one drawing.
const [l, a, r, b] = furniture.sofa, [, , end] = furniture.returnSeat, mid = (l + r) / 2
const velour = 0xb99d7d, under = 0x957a60, lounge = { size: 0.3 }

// All six sides of a block. The good side is covered by something softer.
function slab({ sheet, print }, [x0, x1], [y0, y1], [d0, d1], tint) {
  const [map, uv] = print('plush'), stops = (p, q) => { const n = Math.ceil(Math.abs(q - p) / 0.3 - 1e-6); return Array.from({ length: n + 1 }, (_, i) => p + (q - p) * Math.min(1, i * 0.3 / Math.abs(q - p))) }
  const side = (us, vs, at) => sheet(map, vs.map(v => us.map(u => at(u, v))), { uv, size: lounge.size, color: tint })
  for (const [x, way] of [[x0, 1], [x1, -1]]) side(way > 0 ? stops(d0, d1) : stops(d1, d0), stops(y1, y0), (u, v) => [x, v, u])
  for (const [d, way] of [[d0, 1], [d1, -1]]) side(way > 0 ? stops(x1, x0) : stops(x0, x1), stops(y1, y0), (u, v) => [u, v, d])
  for (const y of [y0, y1]) side(stops(x0, x1), stops(d1, d0), (u, v) => [u, y, v])
}
function drawCushion(kit, i) {
  const { at: [x, y, d], along, back } = homes[i], lengthways = along[2] === 1
  const w = lengthways ? wide : long, h = lengthways ? long : wide
  if (!back) {
    kit.pad('plush', x, y - 0.045, d, w - 0.024, h - 0.024, 0.11, { skirt: 0.02, turn: lengthways, size: 0.3, tint: velour })
    slab(kit, [x - w / 2 + 0.002, x + w / 2 - 0.002], [y - thick / 2, y + 0.012], [d - h / 2 + 0.002, d + h / 2 - 0.002], under)
    return
  }
  const top = y + wide / 2, low = y - wide / 2
  if (lengthways) {
    kit.quilt('sprigs', [l + 0.17, d - long / 2], [l + 0.17, d + long / 2], top, low, 0.06, { columns: 6 })
    slab(kit, [l + 0.07, l + 0.168], [low, top], [d - long / 2, d + long / 2], under)
  } else {
    kit.quilt('sprigs', [x - long / 2, b - 0.165], [x + long / 2, b - 0.165], top, low, 0.055, { columns: 4, rows: 3 })
    slab(kit, [x - long / 2, x + long / 2], [low, top], [b - 0.163, b - 0.065], under)
  }
}
// The blue blanket over the seat, or over the arm while the seat is somewhere else.
function drawBlanket({ pad }) {
  pad('swans', mid + 0.07, 0.492, 6.03, r - l - 0.1, 1.22, 0.022, { skirt: 0.2, turn: true, wrinkle: 0.004, tint: 0xe6ebf0 })
}
function drawFolded({ pad }) {
  pad('swans', mid + 0.06, 0.69, a + 0.115, 0.52, 0.25, 0.04, { skirt: 0.2, wrinkle: 0.003, tint: 0xe6ebf0 })
}
// A flowered basket with a camera in it, at the end of the seat.
function drawThings(kit) {
  kit.lathe(0.9, 0.495, 7.28, [[0.108, 0.108], [0.118, 0.1], [0.124, 0.06], [0.112, 0.02], [0.098, 0.004]], new T.Color(1.5, 0.74, 1.3), { segments: 32, key: 'sprigs', size: 0.42, stretch: 0.86 })
  kit.lathe(0.9, 0.5, 7.28, [[0, 0.06], [0.104, 0.064], [0.108, 0.103]], 0xa76a83, { segments: 32, stretch: 0.86 })
  for (const s of [-1, 1]) kit.tube(Array.from({ length: 13 }, (_, i) => { const a = (i * Math.PI) / 12; return [0.9 + 0.066 * Math.cos(a), 0.59 + 0.062 * Math.sin(a), 7.28 + s * (0.09 + 0.02 * Math.sin(a))] }), 0.0065, 0xd98fae, { segments: 8 })
  camera(kit, 0.885, 0.565, 7.275)
  remote(kit, 0.62, 0.499, 7.03, 0.6)
}

const v = ([x, y, d]) => new T.Vector3(x, y, -d)
function basis({ along, out }) {
  const o = v(out).normalize(), t = v(along).normalize()
  return new T.Matrix4().makeBasis(new T.Vector3().crossVectors(t, o), t, o)
}
export function sofaCushions(root, make) {
  const bins = new Map()
  homes.forEach((_, i) => {
    const group = new T.Group(), kit = make(group)
    drawCushion(kit, i)
    kit.finish()
    group.traverse(({ geometry: g, material }) => {
      if (!g) return
      const key = material.map?.uuid ?? '', bin = bins.get(key) ?? bins.set(key, { material, position: [], uv: [], color: [], index: [], owner: [] }).get(key), from = bin.owner.length
      for (const name of ['position', 'uv', 'color']) bin[name].push(...g.attributes[name].array)
      bin.index.push(...Array.from(g.index.array, k => k + from))
      for (let k = 0; k < g.attributes.position.count; k++) bin.owner.push(i)
    })
  })
  const meshes = [...bins.values()].map(({ material, position, uv, color, index, owner }) => {
    const g = new T.BufferGeometry()
    g.setIndex(index)
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    const mesh = new T.Mesh(g, material)
    // What is thrown meets each cushion where it is now.
    mesh.userData.shifts = true
    root.add(mesh)
    return { g, base: Float32Array.from(position), spans: homes.map((_, i) => [owner.indexOf(i), owner.lastIndexOf(i) + 1]) }
  })
  // From its place on the sofa to where it is now.
  const undo = homes.map(h => new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromRotationMatrix(basis(h))).setPosition(v(h.at)).invert())
  const now = homes.map(h => ({ at: v(h.at), turn: new T.Quaternion().setFromRotationMatrix(basis(h)) }))
  const matrix = new T.Matrix4(), one = new T.Vector3(1, 1, 1), point = new T.Vector3(), to = new T.Vector3(), turn = new T.Quaternion()
  const extra = {}, piece = (name, draw) => {
    if (extra[name]) return extra[name]
    const group = extra[name] = new T.Group(), kit = make(group)
    draw(kit)
    kit.finish()
    root.add(group)
    return group
  }
  let last = 0
  return (fort, time) => {
    const dt = time - last, k = dt > 0 && dt < 0.5 ? 1 - Math.exp(-13 * dt) : 1
    last = time
    let moved = false
    now.forEach((p, i) => {
      const goal = fort?.shown(i) ?? homes[i]
      to.copy(v(goal.at))
      turn.setFromRotationMatrix(basis(goal))
      if (p.at.distanceToSquared(to) < 1e-7 && Math.abs(p.turn.dot(turn)) > 1 - 1e-7) return
      p.at.lerp(to, k)
      p.turn.slerp(turn, k)
      if (p.at.distanceToSquared(to) < 4e-7) p.at.copy(to)
      moved = true
      matrix.compose(p.at, p.turn, one).multiply(undo[i])
      for (const { g, base, spans } of meshes) {
        const [first, stop] = spans[i], array = g.attributes.position
        if (first < 0) continue
        for (let j = first; j < stop; j++) {
          point.fromArray(base, 3 * j).applyMatrix4(matrix)
          array.setXYZ(j, point.x, point.y, point.z)
        }
        array.needsUpdate = true
      }
    })
    if (moved) for (const { g } of meshes) g.computeBoundingSphere()
    const away = i => !!fort && fort.list[i].at !== 'home', bare = away(0) || away(1)
    piece('blanket', drawBlanket).visible = !bare
    if (bare || extra.folded) piece('folded', drawFolded).visible = bare
    // Without the cushion under it the basket stands on the boards.
    piece('things', drawThings).position.y = away(2) ? -0.1 : 0
  }
}

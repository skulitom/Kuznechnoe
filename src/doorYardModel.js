import * as T from 'three'
import { bench, doorYards } from './doorYards.js'
import { merge, part } from './foodParts.js'
import { drawLitter, weathered } from './litterModel.js'
import { parkBench } from './litterPlan.js'
import { paving } from './paving.js'
import { cellKey } from './spatialBatches.js'

const { hypot, max, round, sin } = Math
const green = 0x46ab66, iron = 0x252a38, concrete = 0x9b9586

const box = (x, y, z, w, h, d, color, turn = 0, tip = 0) =>
  part(new T.BoxGeometry(w, h, d).rotateZ(tip).rotateY(turn).translate(x, y, z), color)

// Three painted planks on two steel posts. The posts stand in old kerb stones that
// lie across the bench, and both go on below the ground where it falls away.
export function benchParts() {
  const { length, height } = bench, planks = []
  for (const [z, off, long, shade] of [[-.17, .012, 0, green], [-.021, -.008, .03, 0x40a25f], [.171, .004, -.02, 0x4cb36e]])
    planks.push(box(off, height - .021, z, length + long, .042, .138, shade))
  const feet = [-1, 1].flatMap(s => {
    const x = .64 * s
    return [
      box(x, .07, 0, .062, .71, .062, iron),
      box(x, height - .054, 0, .056, .026, .43, iron),
      box(x + .012, -.045, -.085, .165, .34, .55, concrete, .05 * s),
      ...[-.17, -.021, .171].map(z => part(new T.CylinderGeometry(.0105, .0105, .006, 6).translate(x, height + .002, z), 0x55605a)),
    ]
  })
  return merge([...planks, ...feet])
}

// A yard with its bench to the left lists its corners the other way round.
function facingUp(ring) {
  let area = 0
  ring.forEach(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length]
    area += x * v - u * z
  })
  return area < 0 ? ring : [...ring].reverse()
}

// The paving goes with the rest of the ground, the furniture in blocks of the town.
export function drawDoorYards({ scene, data, H, season, asphalt, apron, solid }) {
  const yards = doorYards(data)
  if (!yards.length) return
  const tone = new T.Color()
  const lay = (batch, ring, lift, color, scale) => paving(batch, facingUp(ring).map(([x, z]) => [x, z, x / scale, z / scale]), lift, tone.set(color).clone(), H)
  for (const [i, { slabs, paths, kerbs, bin, along, lift }] of yards.entries()) {
    for (const ring of slabs) lay(apron, ring, lift + .058, [0xb4aea3, 0xaaa499, 0xbab3a6][i % 3], 3)
    for (const ring of paths) lay(asphalt, ring, lift + .066, 0x808080, 5.2)
    for (const kerb of kerbs) kerbstones(kerb, i, { H, apron, solid, lift })
    // Bare earth where the bin keeps the ground dry.
    if (bin && !along) lay(apron, [[-.3, -.27], [-.3, .29], [.29, .31], [.31, -.25]].map(p => bin.point(...p)), lift + .0705, 0x6d5c49, 3)
  }
  const cells = new Map()
  for (const seat of [...yards.map(({ bench, hand, id }) => ({ ...bench, id, way: hand > 0 ? Math.PI : 0 })), { ...parkBench, id: 0, way: 0 }]) {
    const key = cellKey(seat.x, seat.z, 208)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(seat)
  }
  const material = weathered(season), geometry = benchParts(), up = new T.Vector3(0, 1, 0), turn = new T.Quaternion(), one = new T.Vector3(1, 1, 1)
  for (const list of cells.values()) {
    const mesh = new T.InstancedMesh(geometry, material, list.length)
    mesh.name = 'door benches'
    list.forEach(({ x, z, a, id, way }, i) => {
      // The two planks that lie close together are on the side of the slab.
      mesh.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(x, H(x, z) + .05, z), turn.setFromAxisAngle(up, way - a), one))
      // Every house was painted on a different spring day.
      const age = .5 + .5 * sin(id * .37)
      mesh.setColorAt(i, tone.setRGB(.86 + .16 * age, .9 + .1 * age, .84 + .22 * (1 - age)))
    })
    mesh.castShadow = mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
  drawLitter({ scene, data, H, material, season, lay: (ring, color) => lay(apron, ring, .06, color, 3) })
}

// Metre stones sunk almost to the level of the ground.
function kerbstones([[x, z], [u, v]], n, { H, apron, solid, lift: base }) {
  const dx = u - x, dz = v - z, length = hypot(dx, dz), count = max(1, round(length / 1.02))
  const nx = -dz / length * .08, nz = dx / length * .08, tint = new T.Color()
  for (let j = 0; j < count; j++) {
    const lift = base + .083 + .016 * sin(n * 2.3 + j * 1.9), ends = [j / count, (j + 1) / count - .014 / length]
    const at = (k, s) => [x + dx * ends[k] + s * nx, z + dz * ends[k] + s * nz]
    const ring = facingUp([at(0, 1), at(1, 1), at(1, -1), at(0, -1)])
    paving(apron, ring.map(([a, b]) => [a, b, a / 3, b / 3]), lift, tint.set([0xa9a294, 0x9b9485, 0xb3ac9f][(n + j) % 3]).clone(), H)
    const p = ([a, b], h) => new T.Vector3(a, H(a, b) + h, b)
    for (const [a, b] of [[ring[0], ring[1]], [ring[2], ring[3]]]) solid.face([p(a, -.05), p(b, -.05), p(b, lift), p(a, lift)], 0x7f796c)
  }
}

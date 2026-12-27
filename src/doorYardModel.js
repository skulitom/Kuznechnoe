import * as T from 'three'
import { bench, doorYards } from './doorYards.js'
import { pieces } from './pickerModel.js'
import { drawLitter, weathered } from './litterModel.js'
import { parkBench } from './litterPlan.js'
import { paving } from './paving.js'
import { boundFurniture, cellKey } from './spatialBatches.js'

const { hypot, max, round, sin } = Math
const green = 0x46ab66, iron = 0x252a38, concrete = 0x9b9586

// Turn the middle row into a shoulder, then draw in just the top. The boards
// get a few extra strips across their width for grain in the green paint.
function chamfer(parts, w, h, d, cut, paint, plank = false) {
  const g = parts.add(new T.BoxGeometry(w, h, d, 1, 2, plank ? 4 : 1), paint)
  const { position, normal, color } = g.attributes
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) === 0) position.setY(i, h / 2 - cut)
    else if (position.getY(i) > 0) position.setXYZ(i, position.getX(i) * (1 - 2 * cut / w), h / 2, position.getZ(i) * (1 - 2 * cut / d))
  }
  g.computeVertexNormals()
  const tint = new T.Color(), worn = new T.Color(0xbda276)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i), up = normal.getY(i)
    tint.set(paint)
    if (plank && up > .99) tint.multiplyScalar(1 + .085 * sin(117 * z + .9 * x + paint))
    else if (plank && up > .1) tint.lerp(worn, .19 + .16 * sin(44 * z + x + paint))
    else if (up < .1) tint.multiplyScalar(position.getY(i) < 0 ? .52 : .92)
    color.setXYZ(i, tint.r, tint.g, tint.b)
  }
  return g
}

// A shallow carriage bolt with a dark ring where it bites into the paint.
function bolt(parts, x, z) {
  const head = new T.CircleGeometry(.015, 8).rotateX(-Math.PI / 2)
  head.attributes.position.setY(0, .005)
  head.computeVertexNormals()
  parts.add(head, 0x27372e).translate(x, bench.height + .0003, z)
  new T.Color(0xb8bcae).toArray(head.attributes.color.array)
}

// Three painted planks on two steel posts. Old kerb stones support the feet
// and continue below the ground where it falls away.
export function benchParts() {
  const { length, height } = bench, parts = pieces()
  const boards = [[-.17, .012, 0, green], [-.021, -.008, .03, 0x40a25f], [.171, .004, -.02, 0x4cb36e]]
  for (const [z, off, long, shade] of boards)
    chamfer(parts, length + long, .042, .138, .006, shade, true).translate(off, height - .021, z)
  for (const s of [-1, 1]) {
    const x = .64 * s
    chamfer(parts, .165, .34, .55, .015, concrete).rotateY(.05 * s).translate(x + .012, -.045, -.085)
    parts.slab(0x60483a, x, .131, 0, .099, .012, .135)
    parts.slab(iron, x, .26, 0, .062, .29, .062)
    parts.slab(iron, x, height - .055, 0, .076, .026, .43)
    // Diagonal struts carry the outer boards back to the post.
    for (const end of [-1, 1])
      parts.slab(0x414445, 0, 0, 0, .032, .022, .18).rotateX(-end * .7).translate(x, height - .12, end * .09)
    for (const [z] of boards) bolt(parts, x, z)
  }
  return parts.finish()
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
    boundFurniture(mesh, .6)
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

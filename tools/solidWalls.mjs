// Shoots lines through the houses that hide what is behind them in the walk, and tells which let
// one through. Unlike solid_houses.py it needs no browser, but it only knows what town() builds.
import * as T from 'three'

const size = 16, key = (x, z) => Math.floor(x / size) * 1000 + Math.floor(z / size)

// The triangles that light cannot pass, for each house those within two metres.
function plaster(scene, houses) {
  const cells = new Map(), near = houses.map(({ ring }) => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), house = { triangles: [], last: null }
    Object.assign(house, { west: Math.min(...xs) - 2, east: Math.max(...xs) + 2, north: Math.min(...zs) - 2, south: Math.max(...zs) + 2 })
    for (let x = house.west; x < house.east + size; x += size) for (let z = house.north; z < house.south + size; z += size) {
      if (!cells.has(key(x, z))) cells.set(key(x, z), [])
      cells.get(key(x, z)).push(house)
    }
    return house
  })
  const corners = [new T.Vector3(), new T.Vector3(), new T.Vector3()], place = new T.Matrix4(), copy = new T.Matrix4()
  scene.updateMatrixWorld(true)
  scene.traverse(mesh => {
    const { geometry, material } = mesh
    if (!mesh.isMesh || !mesh.visible || geometry.isInstancedBufferGeometry || [material].flat().some(m => m.transparent || m.alphaTest > 0 || m.opacity < 1)) return
    const { index, attributes: { position } } = geometry, count = index?.count ?? position?.count ?? 0
    for (let n = 0; n < (mesh.isInstancedMesh ? mesh.count : 1); n++) {
      place.copy(mesh.matrixWorld)
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(n, copy)
        place.multiply(copy)
        if (!cells.has(key(place.elements[12], place.elements[14]))) continue
      }
      for (let i = 0; i < count; i += 3) {
        corners.forEach((corner, k) => corner.fromBufferAttribute(position, index ? index.array[i + k] : i + k).applyMatrix4(place))
        const [a, b, c] = corners, west = Math.min(a.x, b.x, c.x), east = Math.max(a.x, b.x, c.x), north = Math.min(a.z, b.z, c.z), south = Math.max(a.z, b.z, c.z)
        // Nothing this large is a wall.
        if (east - west > 160 || south - north > 160) continue
        const triangle = {}
        for (let x = Math.floor(west / size); x <= east / size; x++) for (let z = Math.floor(north / size); z <= south / size; z++) for (const house of cells.get(x * 1000 + z) ?? []) {
          if (house.last === triangle || east < house.west || west > house.east || south < house.north || north > house.south) continue
          house.last = triangle
          house.triangles.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
        }
      }
    }
  })
  return near.map(house => house.triangles)
}

// How far along a line the triangle that starts at `k` is met.
function meets(t, k, ox, oy, oz, dx, dy, dz) {
  const ax = t[k + 3] - t[k], ay = t[k + 4] - t[k + 1], az = t[k + 5] - t[k + 2], bx = t[k + 6] - t[k], by = t[k + 7] - t[k + 1], bz = t[k + 8] - t[k + 2]
  const px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz
  if (Math.abs(det) < 1e-9) return NaN
  const sx = ox - t[k], sy = oy - t[k + 1], sz = oz - t[k + 2], u = (sx * px + sy * py + sz * pz) / det
  if (u < 0 || u > 1) return NaN
  const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) / det
  return v < 0 || u + v > 1 ? NaN : (bx * qx + by * qy + bz * qz) / det
}

export function gaps({ scene, data, H }, houses, lines) {
  let seed = 5
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const rings = new Map(data.buildings.map(([id, ring]) => [id, ring])), found = []
  plaster(scene, houses).forEach((triangles, h) => {
    const { id, ring, top } = houses[h], foot = Math.max(...rings.get(id).map(p => H(...p)))
    let lowest = Infinity
    for (let n = 0; n < lines; n++) {
      // Level or nearly so, through any point of the walls and in any direction.
      const i = Math.floor(rand() * ring.length), [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], along = rand(), turn = 6.283 * rand()
      const x = ax + (bx - ax) * along, z = az + (bz - az) * along, height = .2 + (top - foot - .2) * rand(), dx = Math.cos(turn), dz = Math.sin(turn), dy = .1 * rand() - .05
      const ways = ring.map(([px, pz], j) => {
        const [qx, qz] = ring[(j + 1) % ring.length], p = (pz - z) * dx - (px - x) * dz, q = (qz - z) * dx - (qx - x) * dz, t = p / (p - q)
        return p >= 0 === q >= 0 ? NaN : (px + (qx - px) * t - x) * dx + (pz + (qz - pz) * t - z) * dz
      }).filter(d => !Number.isNaN(d))
      const first = Math.min(...ways), last = Math.max(...ways)
      if (!(last > first)) continue
      // A line of sight that the walk counts on keeps a tenth of a metre from both sides of the
      // house, even if the walker has moved 2 m since. Closer ones only follow the plaster.
      const aside = ring.map(([px, pz]) => (pz - z) * dx - (px - x) * dz)
      if (Math.min(-Math.min(...aside), Math.max(...aside)) < .1) continue
      let met = false
      // Lines that run under the ground show nothing either.
      for (let d = first; d <= last + 1.5 && !met; d++) met = foot + height + dy * (d - first) < H(x + dx * d, z + dz * d) - .3
      // A line that all but follows a wall enters the plaster long before it enters the house.
      for (let k = 0; k < triangles.length && !met; k += 9) {
        const d = meets(triangles, k, x, foot + height - dy * first, z, dx, dy, dz)
        met = d > first - 60 && d < last + 1.5
      }
      if (!met) lowest = Math.min(lowest, height)
    }
    if (lowest < Infinity) found.push({ id, height: +lowest.toFixed(1), top: +(top - foot).toFixed(1) })
  })
  return found
}

import * as T from 'three'

// The chain between a dog's collar and the iron peg by its kennel. It hangs from the collar,
// lies in curves on the ground where it is slack, and draws straight as the dog pulls.
const { PI, cos, hypot, max, min, sin, sqrt } = Math
const links = 52, dogs = 4

// The middles of the links from the peg [x, y, z] to the hook, for a chain `long` metres long.
export function chainLine([x, y, z], [X, Y, Z], long, ground, seed = 0, count = links) {
  const dx = X - x, dz = Z - z, across = hypot(dx, dz), slack = max(0, long - hypot(dx, dz, Y - y)), sag = .06 + .6 * slack
  const wide = min(.36, sqrt(slack * (across + .1)) * .24), [u, v] = across > .01 ? [dz / across, -dx / across] : [1, 0]
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1), bow = sin(PI * t), off = wide * bow * sin(2 * PI * (1.4 * t) + seed), a = x + dx * t + u * off, b = z + dz * t + v * off
    return [a, max(ground(a, b) + .014, y + (Y - y) * t ** 1.4 - sag * bow), b]
  })
}

export function chains(scene, prepare) {
  const shape = new T.TorusGeometry(.021, .0058, 5, 10).scale(1, 1.75, 1), material = new T.MeshLambertMaterial({ color: 0x8b8a86 })
  material.userData.unpainted = true
  prepare(material)
  const mesh = new T.InstancedMesh(shape, material, links * dogs)
  mesh.count = 0
  mesh.visible = mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name = 'chains'
  scene.add(mesh)
  const at = new T.Vector3(), way = new T.Vector3(), up = new T.Vector3(0, 1, 0), turn = new T.Quaternion(), twist = new T.Quaternion(), size = new T.Vector3(1, 1, 1), matrix = new T.Matrix4()
  // The peg is driven into the soil, and the chain lies on whatever covers it.
  return (list, ground, stand = ground) => {
    mesh.count = 0
    for (const { ring, hook, chain, seed } of list) {
      if (mesh.count + links > links * dogs) break
      const line = chainLine([ring[0], ground(...ring) + .19, ring[1]], hook, chain, stand, seed)
      for (let i = 0; i < links; i++) {
        const a = line[max(0, i - 1)], b = line[min(links - 1, i + 1)], gap = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (i && i < links - 1 ? 2 : 1)
        way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
        turn.setFromUnitVectors(up, way).multiply(twist.setFromAxisAngle(up, i % 2 ? PI / 2 : .1 * cos(i)))
        matrix.compose(at.set(...line[i]), turn, size.set(1, max(.8, min(1.7, gap / .062)), 1))
        mesh.setMatrixAt(mesh.count++, matrix)
      }
    }
    mesh.visible = mesh.count > 0
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
  }
}

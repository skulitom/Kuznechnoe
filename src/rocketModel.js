import * as T from 'three'

// Origin at the grip. Share the striped paper, brass collars and pointed
// red cap across first-person hands, other walkers and dropped items.
let geometry, material
export function rocketModel() {
  if (!geometry) {
    const positions = [], colours = [], faces = []
    const colour = new T.Color()
    function band(bottom, top, r, end, paint) {
      const first = positions.length / 3
      colour.set(paint)
      for (let j = 0; j <= 20; j++) {
        for (let i = 0; i < 2; i++) {
          const a = j * Math.PI / 10
          const radius = i ? end : r
          const y = i ? top : bottom
          const slant = y > .174 && y < .325 ? .014 * Math.cos(a) : 0
          positions.push(Math.cos(a) * radius, y + slant, Math.sin(a) * radius)
          colours.push(colour.r, colour.g, colour.b)
        }
        const k = first + 2 * j
        if (j) faces.push(k - 2, k - 1, k, k, k - 1, k + 1)
      }
    }
    const gold = 0xffbc38, red = 0xff3036
    band(-.21, .116, .009, .009, 0xe6ac67)
    band(.116, .117, .01, .047, 0x361734)
    band(.117, .134, .047, .047, gold)
    band(.134, .173, .046, .046, 0x232572)
    // Alternate red and ivory in slanting strips around the barrel.
    for (let i = 0; i < 9; i++) {
      const y = .173 + .017 * i
      band(y, y + .017, .046, .046, i % 2 ? 0xffeec3 : red)
    }
    band(.326, .362, .046, .046, 0x232572)
    band(.362, .375, .048, .048, gold)
    band(.375, .376, .047, .066, 0xb41425)
    band(.376, .387, .066, .066, gold)
    band(.387, .517, .066, .001, red)
    geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    geometry.setIndex(faces)
    geometry.computeVertexNormals()
    material = new T.MeshLambertMaterial({ userData: { late: true }, vertexColors: true })
  }
  return new T.Mesh(geometry, material)
}

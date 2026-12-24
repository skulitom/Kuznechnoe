import * as T from 'three'

// Origin at the grip. Share the striped paper, brass collars and pointed
// red cap across first-person hands, other walkers and dropped items.
const papers = [
  { end: 0x232572, stripes: [0xff3036, 0xffeec3], cap: 0xff3036, under: 0xb41425 },
  // The rare ones, by number.
  { end: 0x1f4a37, stripes: [0x2c6a4c, 0xf0c257], cap: 0xe2ab33, under: 0x9c7018 },
  { end: 0x22301f, stripes: [0x35502c, 0xc3ea6b], cap: 0x9fd13f, under: 0x5c7f22 },
  { end: 0x7a1c4d, stripes: [0xd23b78, 0xffd6e3], cap: 0xffc45c, under: 0xb4822c },
  { end: 0x4b4096, stripes: [0xff7fae, 0xfff1d2, 0x9a92ff, 0xffce5a], cap: 0x7f74e6, under: 0x4b4096 },
  { end: 0x5b8fc4, stripes: [0xf6fbff, 0xa9d4f4], cap: 0xf6fbff, under: 0x8fb4d2 },
]
const shapes = []
let material
export function rocketModel(rare = 0) {
  if (!shapes[rare]) {
    const { end, stripes, cap, under } = papers[rare]
    const positions = [], colours = [], faces = []
    const colour = new T.Color()
    function band(bottom, top, r, wide, paint) {
      const first = positions.length / 3
      colour.set(paint)
      for (let j = 0; j <= 20; j++) {
        for (let i = 0; i < 2; i++) {
          const a = j * Math.PI / 10
          const radius = i ? wide : r
          const y = i ? top : bottom
          const slant = y > .174 && y < .325 ? .014 * Math.cos(a) : 0
          positions.push(Math.cos(a) * radius, y + slant, Math.sin(a) * radius)
          colours.push(colour.r, colour.g, colour.b)
        }
        const k = first + 2 * j
        if (j) faces.push(k - 2, k - 1, k, k, k - 1, k + 1)
      }
    }
    const gold = 0xffbc38
    band(-.21, .116, .009, .009, 0xe6ac67)
    band(.116, .117, .01, .047, 0x361734)
    band(.117, .134, .047, .047, gold)
    band(.134, .173, .046, .046, end)
    // Slanting strips around the barrel, red and ivory on an ordinary one.
    for (let i = 0; i < 9; i++) {
      const y = .173 + .017 * i
      band(y, y + .017, .046, .046, stripes[i % stripes.length])
    }
    band(.326, .362, .046, .046, end)
    band(.362, .375, .048, .048, gold)
    band(.375, .376, .047, .066, under)
    band(.376, .387, .066, .066, gold)
    band(.387, .517, .066, .001, cap)
    const geometry = shapes[rare] = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    geometry.setIndex(faces)
    geometry.computeVertexNormals()
    material ??= new T.MeshLambertMaterial({ userData: { late: true }, vertexColors: true })
  }
  return new T.Mesh(shapes[rare], material)
}

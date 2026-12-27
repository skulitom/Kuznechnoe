import * as T from 'three'
import { indexedNormals } from './meshNormals.js'
import { measure } from './stretches.js'

// The land beyond the edge of the map, from the grid of real heights that
// tools/far_hills.py bakes: low wooded hills to the west, the bays of Ladoga to the
// north-east. The woods stand a little higher here than in the survey, which looks
// down between the crowns.
const { abs, sin, cos, min, max, round, floor } = Math
const edge = 2800, reach = 6400, grid = 100, wide = (2 * reach) / grid + 1
const crown = 5.4
const clamp = (v) => min(1, max(0, v))

export function farGround(bytes) {
  const code = new Uint8Array(bytes)
  const at = (i, j) => code[min(wide - 1, max(0, j)) * wide + min(wide - 1, max(0, i))]
  return {
    height(x, z) {
      const u = (x + reach) / grid, v = (z + reach) / grid, i = floor(u), j = floor(v), a = u - i, b = v - j
      const h = (i, j) => (at(i, j) & 127) * 0.6
      return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b
    },
    water: (x, z) => at(round((x + reach) / grid), round((z + reach) / grid)) > 127,
  }
}

const hash = (x, z) => {
  const n = sin(x * 0.1271 + z * 0.3117) * 43758.5453
  return n - floor(n)
}
// Birch and aspen stand in patches among the dark conifers.
const leafy = (x, z) => clamp(0.42 + 0.3 * sin(x * 0.0071 + z * 0.0043) + 0.3 * sin(z * 0.0113 - x * 0.0061) + 0.24 * (hash(x, z) - 0.5))

// Positions, a look of [birch, water, shade] and triangles for each piece. `heights` is the
// game's own ground in centimetres.
export function farShape(heights, far) {
  const dim = Math.sqrt(heights.length), cell = (2 * edge) / (dim - 1)
  const ground = (x, z) => heights[round((min(edge, max(-edge, z)) + edge) / cell) * dim + round((min(edge, max(-edge, x)) + edge) / cell)] * 0.01
  const pieces = []
  const piece = () => {
    const part = { positions: [], look: [], index: [] }
    pieces.push(part)
    return part
  }
  const put = (part, x, y, z, birch, wet, shade) => {
    part.positions.push(x, y, z)
    part.look.push(birch, wet, shade)
    return part.positions.length / 3 - 1
  }
  const wood = (part, x, z, rough, lower = 0) => {
    const wet = far.water(x, z), n = hash(x, z)
    return put(part, x, far.height(x, z) - lower + (wet ? 0 : crown + rough * (n - 0.5)), z, leafy(x, z), +wet, 0.72 + 0.5 * n)
  }
  // The first trees, in a fine strip along the edge of the ground.
  const step = 8, count = (2 * edge) / step
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2, part = piece()
    for (let i = 0; i <= count; i++) {
      const v = i * step - edge
      const at = (out) => {
        const t = (v * out) / edge
        return [round((out * cos(a) - t * sin(a)) * 10) / 10, round((out * sin(a) + t * cos(a)) * 10) / 10]
      }
      const [x, z] = at(edge), y = ground(x, z), n = hash(x, z), lake = far.water(...at(edge + 45))
      // Beside the trail in the west planted trees go on past the edge, so the wall waits behind them.
      // The two pieces of Shkolnaya and the garden streets leave the map in the south, and Almaz does in
      // the north, with trees of their own past the edge.
      const open = side === 2 ? clamp(5 - abs(z + 830) / 80) : side === 1 ? max(clamp(5 - abs(x - 230) / 42), clamp(5 - abs(x + 830) / 40), clamp(5 - abs(x - 2166) / 37), clamp(5 - abs(x - 2636) / 30)) : side === 3 ? clamp(5 - abs(x + 935) / 30) : 0
      const foot = at(edge - 3)
      put(part, foot[0], min(y, ground(...foot)) - 2.5, foot[1], 0, 0, 0.45)
      const tall = lake ? 0.4 : (10 + 4 * leafy(x, z) + 6 * n) * (1 - open) - open
      const [p, q] = at(edge + 5)
      put(part, p, y + tall, q, leafy(x, z), 0, 0.7 + 0.5 * n)
      const [r, s] = at(edge + 45), m = hash(r, s)
      if (open || !lake) put(part, r, open ? y + 0.5 + (1 - open) * 12 : max(y + 9, far.height(r, s) + crown) + 5 * (m - 0.5), s, leafy(r, s), 0, 0.72 + 0.5 * m)
      else wood(part, r, s, 0)
      wood(part, ...at(edge + 105), 6)
      if (i) for (let k = 0; k < 3; k++) {
        const b = i * 4 + k, c = b - 4
        part.index.push(c, b, c + 1, c + 1, b, b + 1)
      }
    }
  }
  // Two rings of squares, finer near the map. Each side is one piece.
  for (const [from, to, size, rough, lower] of [[edge + 50, edge + 1400, 50, 7, 0], [edge + 1300, reach, 100, 7, 2]])
    for (let side = 0; side < 4; side++) {
      const part = piece(), [west, east, north, south] = [[-to, to, -to, -from], [-to, to, from, to], [-to, -from, -from, from], [from, to, -from, from]][side]
      const cols = round((east - west) / size), rows = round((south - north) / size)
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const k = wood(part, west + i * size, north + j * size, rough, lower)
          // Turn the diagonals in turn, so that no grain runs over the hills.
          if (i && j) (i + j) % 2 ? part.index.push(k - cols - 2, k - 1, k - cols - 1, k - cols - 1, k - 1, k)
            : part.index.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
        }
    }
  return pieces
}

export function farHills(scene, heights, bytes, season) {
  const material = new T.MeshLambertMaterial()
  material.userData.unpainted = true
  material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.vertexShader = 'attribute vec3 look;varying vec3 vLook;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook=look;')
    s.fragmentShader = 'uniform vec3 season;varying vec3 vLook;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 birch=mix(vec3(.078,.125,.042),vec3(.36,.23,.05),season.y);
      birch=mix(birch,vec3(.17,.14,.125),season.z);
      vec3 wood=mix(vec3(.036,.064,.032),birch,smoothstep(.3,.8,vLook.x))*vLook.z;
      wood=mix(wood,vec3(.5,.55,.62),season.z*.3*vLook.z);
      vec3 lake=mix(vec3(.27,.36,.42),vec3(.72,.78,.85),season.z);
      diffuseColor.rgb=mix(wood,lake,smoothstep(.4,.6,vLook.y));`)
  }
  // Keep one mesh, but group the three rings by compass direction. A
  // turn can now skip the unseen arc in all three with the same cut.
  const positions = [], looks = [], triangles = []
  for (const { positions: at, look, index } of farShape(heights, farGround(bytes))) {
    const first = positions.length / 3
    for (const v of at) positions.push(v)
    for (const v of look) looks.push(v)
    for (const i of index) triangles.push(first + i)
  }
  const arcs = Array.from({ length: 128 }, () => [])
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i], b = triangles[i + 1], c = triangles[i + 2]
    const angle = Math.atan2(positions[3 * a + 2], positions[3 * a])
    arcs[Math.floor(angle * arcs.length / (2 * Math.PI)) & (arcs.length - 1)].push(a, b, c)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('look', new T.Float32BufferAttribute(looks, 3))
  geo.setIndex(triangles)
  indexedNormals(geo)
  let start = 0
  for (const arc of arcs) {
    geo.index.array.set(arc, start)
    start += arc.length
  }
  measure(geo, 3 * 256)
  const mesh = new T.Mesh(geo, material)
  mesh.frustumCulled = false
  scene.add(mesh)
}

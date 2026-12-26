import * as T from 'three'
import { terrainHalf, tileGrid, tilesAcross } from './terrainGrid.js'
import { pathDistance, sandDistance, sedgeDistance, stripDistance } from './ridgeClearings.js'
import { thicketDistance } from './churchThicket.js'
import { basinDistance, pineDistance } from './eastRidge.js'
import { gridFaces, roomsAlong } from './stretches.js'

const clamp = (x, low, high) => Math.max(low, Math.min(high, x))

// The shape of the ground, in 14 by 14 tiles. This is plain arithmetic on two
// million points, so a worker does it while the page builds the town. What a
// tile has in common with the others stays empty here: its list of faces, its
// dryness and its lack of infill. A worker has the time to measure the stretches
// of the lists as well (see stretches.js). The page does that later, bit by bit.
export function groundTiles(heights, streams, infill, measuring = false) {
  const dim = Math.sqrt(heights.length),
    { cell, n, points: count } = tileGrid(dim),
    whole = measuring && gridFaces(n)
  const tiles = []
  for (let row = 0; row < tilesAcross; row++)
    for (let col = 0; col < tilesAcross; col++) {
      const g = new T.BufferGeometry()
      const positions = new Float32Array(count * 3),
        uv = new Float32Array(count * 2),
        normals = new Float32Array(count * 3)
      for (let j = 0, k = 0; j <= n; j++)
        for (let i = 0; i <= n; i++, k++) {
          const x = col * n + i,
            z = row * n + j,
            q = z * dim + x
          positions[k * 3] = x * cell - terrainHalf
          positions[k * 3 + 1] = heights[q] * 0.01
          positions[k * 3 + 2] = z * cell - terrainHalf
          uv[k * 2] = x / (dim - 1)
          uv[k * 2 + 1] = 1 - z / (dim - 1)
          const a = (heights[q - 1] ?? 0) - (heights[q + 1] ?? 0),
            b = cell * 200,
            c = (heights[q - dim] ?? 0) - (heights[q + dim] ?? 0),
            f = 1 / Math.sqrt(a * a + b * b + c * c)
          normals[k * 3] = a * f
          normals[k * 3 + 1] = b * f
          normals[k * 3 + 2] = c * f
        }
      g.setAttribute('position', new T.BufferAttribute(positions, 3))
      g.setAttribute('normal', new T.BufferAttribute(normals, 3))
      g.setAttribute('uv', new T.BufferAttribute(uv, 2))
      const banks = []
      const index = streams.carve(row, col, g, null, banks)
      const { array } = g.attributes.position, points = array.length / 3
      // Four local masks in the same four bytes as a single float. Interpolate
      // on the ground mesh so the trails follow the slope without decals.
      let fill = null
      if ((col === 10 || col === 11) && row >= 6 && row <= 8) {
        fill = new Uint8Array(points * 4)
        const pack = (t) => Math.round(255 * clamp(t, 0, 1))
        for (let k = 0; k < points; k++) {
          const x = array[3 * k],
            z = array[3 * k + 2]
          fill[4 * k] = pack((Math.max(basinDistance(infill, x, z), pineDistance(x, z)) + 4) / 9)
          fill[4 * k + 1] = pack((Math.max(stripDistance(x, z), sedgeDistance(x, z)) + 5) / 10)
          fill[4 * k + 2] = pack((thicketDistance(x, z) + 5) / 10)
          // Feet and tyres wear the ground a little beyond the drawn tracks.
          fill[4 * k + 3] = pack(1 - Math.min(sandDistance(x, z), pathDistance(x, z) + 2.1) / 6)
        }
      }
      g.computeBoundingSphere()
      g.computeBoundingBox()
      tiles.push({
        position: array,
        normal: g.attributes.normal.array,
        uv: g.attributes.uv.array,
        wet: index && g.attributes.wet.array,
        fill,
        index: index && index.array,
        rooms: measuring && roomsAlong(index ? index.array : whole, g.attributes.position),
        banks: banks.map(({ box, index }) => ({ box: [...box.min, ...box.max], index: index.array, rooms: measuring && roomsAlong(index.array, g.attributes.position) })),
        box: [...g.boundingBox.min, ...g.boundingBox.max],
        sphere: [...g.boundingSphere.center, g.boundingSphere.radius],
      })
    }
  return tiles
}

// The memory behind the tiles, to hand over instead of copying it.
export function buffersOf(tiles) {
  const found = new Set()
  for (const { position, normal, uv, wet, fill, index, rooms, banks } of tiles)
    for (const array of [position, normal, uv, wet, fill, index, rooms, ...banks.flatMap(bank => [bank.index, bank.rooms])]) if (array) found.add(array.buffer)
  return [...found]
}

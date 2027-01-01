import * as T from 'three'
import { terrainHalf, tileGrid, tilesAcross } from './terrainGrid.js'
import { pathDistance, sandDistance, sedgeDistance, stripDistance } from './ridgeClearings.js'
import { thicketDistance } from './churchThicket.js'
import { basinDistance, pineDistance } from './eastRidge.js'
import { coarseStep, gridFaces, roomsAlong, terrainLevels } from './stretches.js'

function surveyBuffers(points) {
  return {
    positions: new Float32Array(points * 3),
    normals: new Float32Array(points * 3),
  }
}

// Adjacent tiles calculate normals from the same neighbours on the original
// height grid, including the samples across the tile boundary.
function surveyTile(heights, dim, { n, cell }, row, col, { positions, normals }) {
  const g = new T.BufferGeometry()
  for (let j = 0, k = 0; j <= n; j++)
    for (let i = 0; i <= n; i++, k++) {
      const x = col * n + i,
        z = row * n + j,
        q = z * dim + x
      positions[k * 3] = x * cell - terrainHalf
      positions[k * 3 + 1] = heights[q] * 0.01
      positions[k * 3 + 2] = z * cell - terrainHalf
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
  return g
}

// Four local masks in the same four bytes as a single float. Interpolate
// on the ground mesh so the trails follow the slope without decals.
const pack = t => Math.round(255 * Math.max(0, Math.min(1, t)))
function groundMasks(row, col, array, infill) {
  if ((col !== 10 && col !== 11) || row < 6 || row > 8) return null
  const points = array.length / 3, fill = new Uint8Array(points * 4)
  for (let k = 0; k < points; k++) {
    const x = array[3 * k],
      z = array[3 * k + 2]
    fill[4 * k] = pack((Math.max(basinDistance(infill, x, z), pineDistance(x, z)) + 4) / 9)
    fill[4 * k + 1] = pack((Math.max(stripDistance(x, z), sedgeDistance(x, z)) + 5) / 10)
    fill[4 * k + 2] = pack((thicketDistance(x, z) + 5) / 10)
    // Feet and tyres wear the ground a little beyond the drawn tracks.
    fill[4 * k + 3] = pack(1 - Math.min(sandDistance(x, z), pathDistance(x, z) + 2.1) / 6)
  }
  return fill
}

// Use the same box for culling and the sphere centre. Computing the two
// independently makes Three scan all the positions for this box twice.
function bounds(array) {
  const box = new T.Box3().setFromArray(array)
  const { x, y, z } = box.getCenter(new T.Vector3())
  let radiusSq = 0
  for (let i = 0; i < array.length; i += 3) {
    const dx = array[i] - x, dy = array[i + 1] - y, dz = array[i + 2] - z
    radiusSq = Math.max(radiusSq, dx * dx + dy * dy + dz * dz)
  }
  return { box: [...box.min, ...box.max], sphere: [x, y, z, Math.sqrt(radiusSq)] }
}

// Three uploads every attribute of a visible mesh before it chooses a
// level of detail. Number each bank from zero so it can use just its
// slice of the tile. Keep tile-wide indices for measuring the stretches.
function localFaces(list, first, count) {
  const faces = count > 65535 ? new Uint32Array(list.length) : new Uint16Array(list.length)
  for (let i = 0; i < list.length; i++) faces[i] = list[i] - first
  return faces
}

// The shape of the ground, in 14 by 14 tiles. This is plain arithmetic on two
// million points, so a worker does it while the page builds the town. What a
// tile has in common with the others stays empty here: its list of faces, its
// dryness and its lack of infill. A worker has the time to measure the stretches
// of the lists as well (see stretches.js). The page does that later, bit by bit.
export function groundTiles(heights, streams, infill, measuring = false) {
  const dim = Math.sqrt(heights.length), grid = tileGrid(dim)
  const whole = measuring && gridFaces(grid.n)
  // Phones can release positions after upload, before a change of lens
  // or a walk ever asks for the other levels. Keep their small bounds.
  const levels = measuring && terrainLevels(grid.n)
  const tiles = []
  let survey
  for (let row = 0; row < tilesAcross; row++)
    for (let col = 0; col < tilesAcross; col++) {
      survey ??= surveyBuffers(grid.points)
      const g = surveyTile(heights, dim, grid, row, col, survey)
      const banks = []
      const index = streams.carve(row, col, g, null, banks)
      const { position, normal, wet } = g.attributes
      // Plain tiles keep the survey buffers. Only reuse them when carving
      // has copied both into longer arrays.
      if (position.array.buffer === survey.positions.buffer || normal.array.buffer === survey.normals.buffer) survey = null
      const { box, sphere } = bounds(position.array)
      tiles.push({
        position: position.array,
        normal: normal.array,
        wet: index && wet.array,
        fill: groundMasks(row, col, position.array, infill),
        index: banks.length ? localFaces(index.array, 0, grid.points) : index && index.array,
        rooms: measuring && roomsAlong(index ? index.array : whole, position),
        middleRooms: measuring && !index && levels.middle !== levels.coarse && roomsAlong(levels.middle.array, position),
        coarseRooms: measuring && roomsAlong(levels.coarse.array, position, coarseStep),
        banks: banks.map(({ box, index, first, count }) => ({
          first, count,
          box: [...box.min, ...box.max],
          index: localFaces(index.array, first, count),
          rooms: measuring && roomsAlong(index.array, position),
        })),
        box,
        sphere,
      })
    }
  return tiles
}

// The memory behind the tiles, to hand over instead of copying it.
export function buffersOf(tiles) {
  const found = new Set()
  for (const { position, normal, wet, fill, index, rooms, middleRooms, coarseRooms, banks } of tiles)
    for (const array of [position, normal, wet, fill, index, rooms, middleRooms, coarseRooms, ...banks.flatMap(bank => [bank.index, bank.rooms])]) if (array) found.add(array.buffer)
  return [...found]
}

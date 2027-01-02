import * as T from 'three'
import { tileGrid, tilesAcross } from './terrainGrid.js'
import { cullByBox } from './spatialBatches.js'
import { coarseStep, gridFaces, remember, terrainLevels } from './stretches.js'
import { besideGrid, groves } from './groveGround.js'

// The grid and its banks arrive together for each attribute. Give each
// piece just its rows, without copying the data on the page.
function pieceOf(values, width, first, count) {
  return count == null ? values : values.subarray(width * first, width * (first + count))
}

// Geometry arrives once the ground has been cut. Shade arrives later, after planting.
export function terrainMeshes(scene, dim, grounds, uses, software = false) {
  const { n } = tileGrid(dim)
  const fine = new T.Uint16BufferAttribute(gridFaces(n), 1)
  const { middle, coarse } = terrainLevels(n)
  const boxOf = ([x, y, z, u, v, w]) => new T.Box3(new T.Vector3(x, y, z), new T.Vector3(u, v, w))
  const laid = []
  // Lay the tiles once their shapes are known. See groundTiles.js.
  function lay(shapes) {
    // Size the shared zeros for the largest grid or bank.
    let largest = 0, empty = 0
    for (const { fill, banks, position } of shapes) {
      let points = banks[0]?.first ?? position.length / 3
      for (const bank of banks) if (bank.count) points = Math.max(points, bank.count)
      largest = Math.max(largest, points)
      if (!fill) empty = Math.max(empty, points)
    }
    const blank = new T.BufferAttribute(new Uint8Array(4 * empty), 4, true)
    const dry = new T.BufferAttribute(new Float32Array(largest), 1)
    // Wet banks arrive in the same array as the dry grid. Trails can
    // also be dry throughout. Upload only pieces with water of their own.
    function moisture(wet, first, count) {
      if (!wet) return dry
      const rows = pieceOf(wet, 1, first, count)
      for (let i = 0; i < rows.length; i++) if (rows[i] !== 0) return new T.BufferAttribute(rows, 1)
      return dry
    }
    function surface({ position, normal, wet, fill }, first, count) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.BufferAttribute(pieceOf(position, 3, first, count), 3))
      g.setAttribute('normal', new T.BufferAttribute(pieceOf(normal, 3, first, count), 3))
      g.setAttribute('wet', moisture(wet, first, count))
      g.setAttribute('fillDepth', fill ? new T.BufferAttribute(pieceOf(fill, 4, first, count), 4, true) : blank)
      return g
    }
    shapes.forEach((shape, i) => {
      const row = Math.floor(i / tilesAcross), col = i % tilesAcross
      const count = shape.banks[0]?.first
      const g = surface(shape, 0, count)
      const near = shape.index ? new T.BufferAttribute(shape.index, 1) : fine
      g.setIndex(near)
      if (shape.rooms) remember(g, shape.rooms)
      if (shape.middleRooms) remember(g, shape.middleRooms, undefined, middle)
      if (shape.coarseRooms) remember(g, shape.coarseRooms, coarseStep, coarse)
      g.userData.full = near
      g.boundingSphere = new T.Sphere(new T.Vector3(...shape.sphere), shape.sphere[3])
      g.boundingBox = boxOf(shape.box)
      const m = new T.Mesh(g, grounds[uses[i]])
      const parts = [{ geometry: g, first: 0, count }]
      laid.push({ parts, length: shape.position.length })
      cullByBox(m, g.boundingBox)
      m.matrixAutoUpdate = false
      // The costliest surface to shade goes after everything that stands on it.
      m.renderOrder = 50
      m.receiveShadow = true
      const far = row <= 4 && col >= 6 && col <= 10 ? 1800 : 1150
      // A software walk draws fewer pixels. Use the existing stitched
      // hillside grid sooner, keeping zoomed and aerial views unchanged.
      const reachOf = camera => software && camera.near < .2 && camera.fov >= 50 ? 550 : far
      m.onBeforeRender = (_, scene, camera) => {
        const reach = reachOf(camera), dist = camera.position.distanceTo(g.boundingSphere.center)
        // Leave stream cuts and their banks intact. Plain hillside tiles
        // can drop interior vertices sooner without changing their seams.
        const mid = near === fine && dist > reach * 0.7 && camera.fov >= 50
        g.setIndex(dist >= reach ? coarse : mid ? middle : near)
      }
      scene.add(m)
      // The coarse grid covers the cuts too. Beyond this distance from
      // any bank box the centre of the tile is certainly out of range.
      const reach = () => far + g.boundingSphere.radius
      for (const bank of shape.banks) {
        const box = boxOf(bank.box), index = new T.BufferAttribute(bank.index, 1)
        const { first, count } = bank
        const part = first == null ? new T.BufferGeometry() : surface(shape, first, count)
        // Banks indexed directly into the grid still share its attributes.
        if (first == null) Object.assign(part.attributes, g.attributes)
        parts.push({ geometry: part, first, count })
        part.setIndex(index)
        if (bank.rooms) remember(part, bank.rooms)
        // The coarse tile takes over at the same distance as above.
        part.drawRange.count = index.count
        part.boundingBox = box
        part.boundingSphere = box.getBoundingSphere(new T.Sphere())
        const mesh = new T.Mesh(part, m.material)
        mesh.matrixAutoUpdate = false
        mesh.renderOrder = m.renderOrder
        mesh.receiveShadow = true
        cullByBox(mesh, box, reach)
        mesh.onBeforeRender = (_, scene, camera) => {
          if (part.drawRange.count > 0 && part.drawRange.count < index.count) return // one-triangle warm-up
          part.drawRange.count = camera.position.distanceTo(g.boundingSphere.center) >= reachOf(camera) ? 0 : index.count
        }
        // The next pass may warm the entire bank with just one triangle.
        // Leave its full range available between pictures, even after a distant view.
        mesh.onAfterRender = () => {
          if (!part.drawRange.count) part.drawRange.count = index.count
        }
        scene.add(mesh)
      }
    })
  }
  // Needles, leaves and moss spread under the trees that were planted, and grass where the map
  // and the satellites have it. The worker may have the four bytes for each corner ready, tile by tile.
  function shelter(near, rows, count, share, species, total, cover, greens) {
    if (!near) {
      // The page needs every corner, including the cuts. Reopen the full
      // view here so a phone need not retain it after uploading the pieces.
      const beside = laid.map(({ parts, length }, tile) => {
        const { array } = parts[0].geometry.attributes.position
        return besideGrid(new Float32Array(array.buffer, array.byteOffset, length), tile, dim)
      })
      near = groves(rows, count, share, species, total, cover, beside, dim, greens)
    }
    laid.forEach(({ parts }, i) => {
      if (!near[i]) return
      let grove
      for (const { geometry, first, count } of parts) {
        if (first != null) {
          const bytes = pieceOf(near[i], 4, first, count)
          grove = new T.InterleavedBufferAttribute(new T.InterleavedBuffer(bytes, 4), 4, 0, true)
        }
        geometry.setAttribute('grove', grove)
      }
    })
  }
  return { lay, shelter }
}

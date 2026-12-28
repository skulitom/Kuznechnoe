import * as T from 'three'
import { tileGrid, tilesAcross } from './terrainGrid.js'
import { cullByBox } from './spatialBatches.js'
import { coarseStep, gridFaces, remember, terrainLevels } from './stretches.js'
import { besideGrid, groves } from './groveGround.js'

// Geometry arrives once the ground has been cut. Shade arrives later, after planting.
export function terrainMeshes(scene, dim, grounds, uses, software = false) {
  const { n, points: corners } = tileGrid(dim)
  const fine = new T.Uint16BufferAttribute(gridFaces(n), 1)
  const { middle, coarse } = terrainLevels(n)
  const dry = new T.BufferAttribute(new Float32Array(corners), 1)
  const boxOf = ([x, y, z, u, v, w]) => new T.Box3(new T.Vector3(x, y, z), new T.Vector3(u, v, w))
  const laid = []
  // Lay the tiles once their shapes are known. See groundTiles.js.
  function lay(shapes) {
    // Most tiles have no local trails or infill. A cut bank can add many
    // corners. Size the shared zeros for the largest tile that needs them.
    let empty = 0
    for (const shape of shapes) if (!shape.fill) empty = Math.max(empty, shape.position.length / 3)
    const blank = new T.BufferAttribute(new Uint8Array(4 * empty), 4, true)
    shapes.forEach((shape, i) => {
      const row = Math.floor(i / tilesAcross), col = i % tilesAcross
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.BufferAttribute(shape.position, 3))
      g.setAttribute('normal', new T.BufferAttribute(shape.normal, 3))
      g.setAttribute('uv', new T.BufferAttribute(shape.uv, 2))
      g.setAttribute('wet', shape.wet ? new T.BufferAttribute(shape.wet, 1) : dry)
      g.setAttribute('fillDepth', shape.fill ? new T.BufferAttribute(shape.fill, 4, true) : blank)
      const near = shape.index ? new T.BufferAttribute(shape.index, 1) : fine
      g.setIndex(near)
      if (shape.rooms) remember(g, shape.rooms)
      if (shape.middleRooms) remember(g, shape.middleRooms, undefined, middle)
      if (shape.coarseRooms) remember(g, shape.coarseRooms, coarseStep, coarse)
      g.userData.full = near
      g.boundingSphere = new T.Sphere(new T.Vector3(...shape.sphere), shape.sphere[3])
      g.boundingBox = boxOf(shape.box)
      const m = new T.Mesh(g, grounds[uses[i]])
      const tile = [g]
      laid.push(tile)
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
      // Reuse the tile's vertex buffers. At the exact same distance the
      // coarse index covers the entire tile, including these cut-outs.
      for (const bank of shape.banks) {
        const part = new T.BufferGeometry(), box = boxOf(bank.box), index = new T.BufferAttribute(bank.index, 1)
        for (const [name, attr] of Object.entries(g.attributes)) part.setAttribute(name, attr)
        tile.push(part)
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
        cullByBox(mesh, box)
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
      const beside = laid.map(([g], tile) => besideGrid(g.attributes.position.array, tile, dim))
      near = groves(rows, count, share, species, total, cover, beside, dim, greens)
    }
    laid.forEach((tile, i) => {
      if (!near[i]) return
      const grove = new T.InterleavedBufferAttribute(new T.InterleavedBuffer(near[i], 4), 4, 0, true)
      for (const g of tile) g.setAttribute('grove', grove)
    })
  }
  return { lay, shelter }
}

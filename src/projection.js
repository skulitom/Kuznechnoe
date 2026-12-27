import { pieceAt, pieces, stripSize } from './sceneAssets.js'
import { windowAspect } from './windowShadows.js'
import * as T from 'three'
import { indexedNormals } from './meshNormals.js'

// Map a point on a wall to the original photograph. Four measured corners
// (top left, top right, bottom right, bottom left) determine the homography.
export function photoPlane([x0, y0], [x1, y1], [x2, y2], [x3, y3]) {
  const a = x1 - x2,
    b = x3 - x2,
    c = x0 - x1 + x2 - x3
  const d = y1 - y2,
    e = y3 - y2,
    f = y0 - y1 + y2 - y3
  const det = a * e - b * d
  if (Math.abs(det) < 0.001) throw Error('Photo plane needs four distinct corners')
  const g = (c * e - b * f) / det,
    h = (a * f - c * d) / det
  return (s, t) => {
    const k = 1 + g * s + h * t
    return [
      (x0 + ((1 + g) * x1 - x0) * s + ((1 + h) * x3 - x0) * t) / k,
      (y0 + ((1 + g) * y1 - y0) * s + ((1 + h) * y3 - y0) * t) / k,
    ]
  }
}

export function panels(scene, texture, name) {
  const positions = [],
    uv = [],
    index = []
  const [width, height] = texture.userData?.size ?? [texture.image.width, texture.image.height]
  // Layouts always measure pixels in the original. On the published strip
  // the same pixels have moved horizontally and vertically without scaling.
  const strip = name && stripSize(name)
  const parts = strip && width === strip[0] && height === strip[1] && pieces[name]
  const litPanels = []
  function add(surface, project, columns = 1, rows = 1, glass = null) {
    const base = positions.length / 3
    let dx = 0, dy = 0
    if (glass) litPanels.push({ base, columns, rows, glass })
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= columns; i++) {
        const s = i / columns,
          t = j / rows
        const p = surface(s, t)
        if (p.isVector3) positions.push(p.x, p.y, p.z)
        else positions.push(...p)
        const [x, y] = project(s, t)
        if (parts && i === 0 && j === 0) {
          const part = parts.findIndex(([l, top, w, h]) => x >= l && x <= l + w && y >= top && y <= top + h)
          if (part < 0) throw new Error('Missing strip for ' + name + ' at ' + x + ', ' + y)
          dx = pieceAt(name, part) - parts[part][0]
          dy = -parts[part][1]
        }
        uv.push((x + dx) / width, 1 - (y + dy) / height)
        if (i < columns && j < rows) {
          const p = base + j * (columns + 1) + i,
            q = p + columns + 1
          index.push(p, q, p + 1, q, q + 1, p + 1)
        }
      }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    if (litPanels.length) {
      const room = new Float32Array(positions.length), aspects = new Float32Array(positions.length / 3)
      for (const { base, columns, rows, glass } of litPanels) {
        // A staircase is always lit. Rooms go by where they are.
        const [cx, cy, w, h, always] = glass
        let k = base * 3
        if (always == null) {
          const right = k + columns * 3, bottom = k + (columns + 1) * rows * 3
          const width = Math.hypot(positions[right] - positions[k], positions[right + 2] - positions[k + 2]) * w
          const aspect = windowAspect(width, (positions[k + 1] - positions[bottom + 1]) * h)
          aspects.fill(aspect, base, base + (columns + 1) * (rows + 1))
        }
        const n = Math.sin(positions[k] * 12.89 + positions[k+1] * 3.3 + positions[k+2] * 7.41) * 44752
        for (let j = 0; j <= rows; j++)
          for (let i = 0; i <= columns; i++) {
            room[k++] = (i / columns - cx) / w
            room[k++] = (j / rows - cy) / h
            room[k++] = always ?? n - Math.floor(n)
          }
      }
      geo.setAttribute('roomAspect', new T.BufferAttribute(aspects, 1))
      geo.setAttribute('room', new T.BufferAttribute(room, 3))
    }
    geo.setIndex(index)
    // The wall has copies of them. Whoever holds on to add() need not hold these.
    positions.length = uv.length = index.length = 0
    indexedNormals(geo)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 8
    const mesh = new T.Mesh(
      geo,
      new T.MeshLambertMaterial({
        map: texture,
        side: T.DoubleSide,
        emissive: 0xffffff,
        emissiveMap: texture,
        emissiveIntensity: 0.32,
        // The photographs lie millimetres in front of a wall or of trim, so they carry the bias of the boxes.
        polygonOffset: true,
        polygonOffsetUnits: -3,
      }),
    )
    if (litPanels.length) mesh.material.userData.homeWindows = 'house'
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  return { add, finish }
}

// Each 1500 × 1000 source is masked into a 1536 × 960 cell, two per row.
// Project surfaces with subdivisions so the perspective correction holds
// between all four corners even when the original view was very oblique.
export function photoWall(panels3d, local) {
  return (tile, corners, left, width, lower, upper, offset = 0.021, cols = 3, rows = 2, glass = null) => {
    const sample = photoPlane(...corners)
    panels3d.add(
      (s, t) => local(left + width * s, upper - t * (upper - lower), offset),
      (s, t) => {
        const [x, y] = sample(s, t)
        return [x + (tile % 2) * 1536, y + Math.floor(tile / 2) * 960]
      },
      cols,
      rows,
      glass,
    )
  }
}
